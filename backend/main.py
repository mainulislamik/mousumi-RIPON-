import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from fastapi import FastAPI, Depends, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, inspect, text
from datetime import datetime, timedelta
from typing import List, Optional

import models
from database import engine, get_db, SessionLocal

from pydantic import BaseModel

AUTH_SECRET = os.getenv("AUTH_SECRET") or hashlib.sha256(
    (os.getenv("DATABASE_URL", "stockmanagement-secret") + ":mousumi-pos").encode("utf-8")
).hexdigest()
TOKEN_TTL_SECONDS = 7 * 24 * 3600


def _hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120000)
    return f"{base64.urlsafe_b64encode(salt).decode()}${base64.urlsafe_b64encode(dk).decode()}"


def _verify_password(password: str, stored: str) -> bool:
    try:
        salt_b64, dk_b64 = stored.split("$", 1)
        salt = base64.urlsafe_b64decode(salt_b64.encode())
        expected = base64.urlsafe_b64decode(dk_b64.encode())
        actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120000)
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


def _create_token(emp: models.Employee) -> str:
    payload = {
        "sub": emp.id,
        "username": emp.username,
        "role": emp.role,
        "exp": int(time.time()) + TOKEN_TTL_SECONDS,
    }
    raw = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode("utf-8")).decode("ascii").rstrip("=")
    sig = base64.urlsafe_b64encode(hmac.new(AUTH_SECRET.encode("utf-8"), raw.encode("ascii"), hashlib.sha256).digest()).decode("ascii").rstrip("=")
    return f"{raw}.{sig}"


def _decode_token(token: str) -> Optional[dict]:
    try:
        raw, sig = token.split(".", 1)
        expected_sig = base64.urlsafe_b64encode(
            hmac.new(AUTH_SECRET.encode("utf-8"), raw.encode("ascii"), hashlib.sha256).digest()
        ).decode("ascii").rstrip("=")
        if not hmac.compare_digest(sig, expected_sig):
            return None
        padded = raw + "=" * (-len(raw) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def get_current_user(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)) -> models.Employee:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Authentication required.")
    token = authorization.split(" ", 1)[1].strip()
    payload = _decode_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired session.")
    emp = db.query(models.Employee).filter(models.Employee.id == payload.get("sub")).first()
    if not emp or not emp.is_active:
        raise HTTPException(status_code=401, detail="Account is inactive or not found.")
    return emp


def require_admin(user: models.Employee = Depends(get_current_user)) -> models.Employee:
    if user.role != "Super Admin":
        raise HTTPException(status_code=403, detail="Super Admin access required.")
    return user


class LoginPayload(BaseModel):
    username: str
    password: str


class ChangePasswordPayload(BaseModel):
    current_password: str
    new_password: str


class EmployeeCreate(BaseModel):
    name: str
    username: str
    phone: Optional[str] = ""
    role: str = "Sales Employee"
    password: str
    is_active: bool = True


class EmployeeUpdate(BaseModel):
    name: str
    phone: Optional[str] = ""
    role: str = "Sales Employee"
    password: Optional[str] = None
    is_active: bool = True


class PurchaseItemCreate(BaseModel):
    product_id: int
    quantity: int
    unit_cost: float


class PurchaseBillCreate(BaseModel):
    supplier_name: str
    bill_no: Optional[str] = ""
    notes: Optional[str] = ""
    items: List[PurchaseItemCreate]


class InvoiceItemCreate(BaseModel):
    product_id: int
    quantity: int
    unit_price: float

class CustomerCreate(BaseModel):
    name: str
    phone: Optional[str] = ""
    address: Optional[str] = ""


class ShopWrite(BaseModel):
    name: str
    phone: Optional[str] = ""
    address: Optional[str] = ""

class InvoiceCreate(BaseModel):
    shop_id: Optional[int] = None
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    customer_address: Optional[str] = None
    payment_method: str = "cash"
    reference: Optional[str] = "ক্যাশ সেলস"
    discount: float = 0.0
    transport_fee: float = 0.0
    paid_amount: Optional[float] = None
    items: List[InvoiceItemCreate]

models.Base.metadata.create_all(bind=engine)


def _ensure_schema():
    """Ensure columns added after initial table creation exist on existing DBs."""
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    statements = []
    if "invoices" in tables:
        cols = {c["name"] for c in inspector.get_columns("invoices")}
        alter_invoices = {
            "customer_id": "ALTER TABLE invoices ADD COLUMN customer_id INTEGER REFERENCES customers(id)",
            "discount": "ALTER TABLE invoices ADD COLUMN discount DOUBLE PRECISION DEFAULT 0.0",
            "transport_fee": "ALTER TABLE invoices ADD COLUMN transport_fee DOUBLE PRECISION DEFAULT 0.0",
            "paid_amount": "ALTER TABLE invoices ADD COLUMN paid_amount DOUBLE PRECISION",
            "due_amount": "ALTER TABLE invoices ADD COLUMN due_amount DOUBLE PRECISION DEFAULT 0.0",
            "payment_method": "ALTER TABLE invoices ADD COLUMN payment_method VARCHAR DEFAULT 'cash'",
            "reference": "ALTER TABLE invoices ADD COLUMN reference VARCHAR DEFAULT 'ক্যাশ সেলস'",
        }
        statements.extend(stmt for col, stmt in alter_invoices.items() if col not in cols)

    if "damage_returns" in tables:
        dr_cols = {c["name"] for c in inspector.get_columns("damage_returns")}
        if "customer_id" not in dr_cols:
            statements.append("ALTER TABLE damage_returns ADD COLUMN customer_id INTEGER REFERENCES customers(id)")
            statements.append("ALTER TABLE damage_returns ALTER COLUMN shop_id DROP NOT NULL")

    if statements:
        with engine.begin() as conn:
            for stmt in statements:
                conn.execute(text(stmt))


def _ensure_default_admin():
    """Seed initial Super Admin account when employees table is empty."""
    db = SessionLocal()
    try:
        if db.query(models.Employee).count() == 0:
            admin = models.Employee(
                name="Super Admin",
                username="admin",
                phone="",
                role="Super Admin",
                password_hash=_hash_password(os.getenv("DEFAULT_ADMIN_PASSWORD", "admin123")),
                is_active=True,
            )
            db.add(admin)
            db.commit()
    finally:
        db.close()


_ensure_schema()
_ensure_default_admin()

app = FastAPI(title="Stock Management & Analytics System", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Welcome to Stock Management & Analytics API"}


# --- AUTHENTICATION ENDPOINTS ---
@app.post("/api/auth/login")
def login(payload: LoginPayload, db: Session = Depends(get_db)):
    username = payload.username.strip().lower()
    emp = db.query(models.Employee).filter(func.lower(models.Employee.username) == username).first()
    if not emp or not _verify_password(payload.password, emp.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password.")
    if not emp.is_active:
        raise HTTPException(status_code=403, detail="This account is disabled.")
    return {
        "token": _create_token(emp),
        "user": {
            "id": emp.id,
            "name": emp.name,
            "username": emp.username,
            "phone": emp.phone or "",
            "role": emp.role,
        },
    }


@app.get("/api/auth/me")
def get_me(user: models.Employee = Depends(get_current_user)):
    return {
        "id": user.id,
        "name": user.name,
        "username": user.username,
        "phone": user.phone or "",
        "role": user.role,
    }


@app.post("/api/auth/change-password")
def change_password(
    payload: ChangePasswordPayload,
    user: models.Employee = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not _verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if len(payload.new_password or "") < 4:
        raise HTTPException(status_code=400, detail="New password must be at least 4 characters.")
    user.password_hash = _hash_password(payload.new_password)
    db.commit()
    return {"message": "Password changed successfully"}


# --- SEED DATA ENDPOINT ---
@app.post("/api/seed")
def seed_database(db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    existing = db.query(models.Product).first()
    if existing:
        return {"message": "Database already seeded"}
    
    # Clear existing
    db.query(models.AuditLog).delete()
    db.query(models.DamageDispatch).delete()
    db.query(models.DamageReturn).delete()
    db.query(models.InvoiceItem).delete()
    db.query(models.Invoice).delete()
    db.query(models.Product).delete()
    db.query(models.Shop).delete()
    db.commit()

    # Products
    p1 = models.Product(name="ABC Router", sku="RT-1001", sellable_stock=50, damaged_stock=0, price=2500.0, cost=1800.0)
    p2 = models.Product(name="XYZ Switch 8Port", sku="SW-2008", sellable_stock=30, damaged_stock=0, price=1200.0, cost=850.0)
    p3 = models.Product(name="Pro Cat6 Cable 305m", sku="CB-3006", sellable_stock=15, damaged_stock=0, price=6500.0, cost=5000.0)
    p4 = models.Product(name="Fiber ONU Gpon", sku="ON-4001", sellable_stock=40, damaged_stock=0, price=2200.0, cost=1600.0)
    db.add_all([p1, p2, p3, p4])
    db.commit()

    # Shops
    s1 = models.Shop(name="ABC Electronics", phone="01711112222", address="Dhaka")
    s2 = models.Shop(name="City Computer", phone="01822223333", address="Chittagong")
    db.add_all([s1, s2])
    db.commit()

    # Invoices (Completed sales)
    inv1 = models.Invoice(shop_id=s1.id, total_amount=7500.0, status="completed", created_at=datetime.utcnow() - timedelta(days=2))
    inv2 = models.Invoice(shop_id=s2.id, total_amount=4800.0, status="completed", created_at=datetime.utcnow() - timedelta(days=5))
    inv3 = models.Invoice(shop_id=s1.id, total_amount=2500.0, status="cancelled", created_at=datetime.utcnow() - timedelta(days=1)) # Cancelled should not inflate stats
    db.add_all([inv1, inv2, inv3])
    db.commit()

    # Invoice Items
    ii1 = models.InvoiceItem(invoice_id=inv1.id, product_id=p1.id, quantity=3, unit_price=2500.0, total_price=7500.0)
    ii2 = models.InvoiceItem(invoice_id=inv2.id, product_id=p2.id, quantity=4, unit_price=1200.0, total_price=4800.0)
    ii3 = models.InvoiceItem(invoice_id=inv3.id, product_id=p1.id, quantity=1, unit_price=2500.0, total_price=2500.0)
    db.add_all([ii1, ii2, ii3])
    db.commit()

    # Audit Log
    log = models.AuditLog(action="SEED", details="Database seeded with initial demo data", user="System")
    db.add(log)
    db.commit()

    return {"message": "Database seeded successfully"}

# --- TOP SELLING PRODUCTS ANALYTICS ---
@app.get("/api/analytics/top-selling")
def get_top_selling_products(
    filter: str = Query("all_time", description="today, last_7_days, last_30_days, this_month, last_month, custom, all_time"),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    user: models.Employee = Depends(get_current_user),
):
    now = datetime.utcnow()
    query_start = None

    if filter == "today":
        query_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif filter == "last_7_days":
        query_start = now - timedelta(days=7)
    elif filter == "last_30_days":
        query_start = now - timedelta(days=30)
    elif filter == "this_month":
        query_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    elif filter == "last_month":
        last_month_end = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0) - timedelta(days=1)
        query_start = last_month_end.replace(day=1)
        now = last_month_end.replace(hour=23, minute=59, second=59)
    elif filter == "custom" and start_date and end_date:
        query_start = datetime.fromisoformat(start_date)
        now = datetime.fromisoformat(end_date)

    # Base query for completed sales only
    q = db.query(
        models.Product.id,
        models.Product.name,
        models.Product.sku,
        models.Product.sellable_stock,
        models.Product.damaged_stock,
        func.sum(models.InvoiceItem.quantity).label("total_qty_sold"),
        func.sum(models.InvoiceItem.total_price).label("total_sales_amount"),
        func.count(models.Invoice.id.distinct()).label("invoice_count")
    ).join(models.InvoiceItem, models.Product.id == models.InvoiceItem.product_id)\
     .join(models.Invoice, models.InvoiceItem.invoice_id == models.Invoice.id)\
     .filter(models.Invoice.status == "completed")

    if query_start:
        q = q.filter(models.Invoice.created_at >= query_start)
    if filter == "last_month" and 'now' in locals():
        q = q.filter(models.Invoice.created_at <= now)

    if search:
        search_str = f"%{search}%"
        q = q.filter((models.Product.name.ilike(search_str)) | (models.Product.sku.ilike(search_str)))

    q = q.group_by(models.Product.id).order_by(func.sum(models.InvoiceItem.quantity).desc())
    results = q.all()

    ranked_products = []
    for rank, r in enumerate(results, start=1):
        ranked_products.append({
            "rank": rank,
            "product_id": r.id,
            "product_name": r.name,
            "sku": r.sku,
            "sellable_stock": r.sellable_stock,
            "damaged_stock": r.damaged_stock,
            "total_quantity_sold": int(r.total_qty_sold or 0),
            "total_sales_amount": float(r.total_sales_amount or 0.0),
            "invoice_count": int(r.invoice_count or 0)
        })

    return ranked_products

# --- DAMAGE MANAGEMENT ENDPOINTS ---

class ProductWrite(BaseModel):
    name: str
    sku: str
    sellable_stock: int = 0
    price: float = 0.0
    cost: float = 0.0
    user: str = "Super Admin"

@app.get("/api/damage/products")
def get_products_stock(db: Session = Depends(get_db), user: models.Employee = Depends(get_current_user)):
    products = db.query(models.Product).order_by(models.Product.id.desc()).all()
    return [{
        "id": p.id,
        "name": p.name,
        "sku": p.sku,
        "sellable_stock": p.sellable_stock,
        "damaged_stock": p.damaged_stock,
        "price": p.price or 0.0,
        "cost": p.cost or 0.0
    } for p in products]

@app.post("/api/products")
def create_product(payload: ProductWrite, db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    name, sku = payload.name.strip(), payload.sku.strip()
    if not name or not sku:
        raise HTTPException(status_code=400, detail="Product name and SKU are required.")
    if payload.sellable_stock < 0 or payload.price < 0 or payload.cost < 0:
        raise HTTPException(status_code=400, detail="Stock, price and cost cannot be negative.")
    if db.query(models.Product).filter(models.Product.sku == sku).first():
        raise HTTPException(status_code=409, detail="A product with this SKU already exists.")

    product = models.Product(
        name=name, sku=sku, sellable_stock=payload.sellable_stock,
        damaged_stock=0, price=payload.price, cost=payload.cost
    )
    db.add(product)
    db.add(models.AuditLog(
        action="PRODUCT_CREATE",
        details=f"Created product {name} (SKU: {sku}) with {payload.sellable_stock} sellable pieces.",
        user=user.name
    ))
    db.commit()
    db.refresh(product)
    return {"id": product.id, "message": "Product created successfully"}

@app.put("/api/products/{product_id}")
def update_product(product_id: int, payload: ProductWrite, db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    name, sku = payload.name.strip(), payload.sku.strip()
    if not name or not sku:
        raise HTTPException(status_code=400, detail="Product name and SKU are required.")
    if payload.sellable_stock < 0 or payload.price < 0 or payload.cost < 0:
        raise HTTPException(status_code=400, detail="Stock, price and cost cannot be negative.")
    clash = db.query(models.Product).filter(models.Product.sku == sku, models.Product.id != product_id).first()
    if clash:
        raise HTTPException(status_code=409, detail="A product with this SKU already exists.")

    changes = []
    if product.name != name:
        changes.append(f"name {product.name} -> {name}")
    if product.sku != sku:
        changes.append(f"SKU {product.sku} -> {sku}")
    if product.sellable_stock != payload.sellable_stock:
        changes.append(f"sellable stock {product.sellable_stock} -> {payload.sellable_stock}")
    if product.price != payload.price:
        changes.append(f"price {product.price} -> {payload.price}")
    if product.cost != payload.cost:
        changes.append(f"cost {product.cost} -> {payload.cost}")

    product.name, product.sku = name, sku
    product.sellable_stock, product.price, product.cost = payload.sellable_stock, payload.price, payload.cost

    if changes:
        db.add(models.AuditLog(
            action="PRODUCT_UPDATE",
            details=f"Updated product {name} (SKU: {sku}): " + "; ".join(changes) + ".",
            user=user.name
        ))
    db.commit()
    return {"id": product.id, "message": "Product updated successfully"}


@app.delete("/api/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    has_refs = (
        db.query(models.InvoiceItem).filter(models.InvoiceItem.product_id == product_id).first()
        or db.query(models.DamageReturn).filter(models.DamageReturn.product_id == product_id).first()
        or db.query(models.DamageDispatch).filter(models.DamageDispatch.product_id == product_id).first()
        or db.query(models.PurchaseBillItem).filter(models.PurchaseBillItem.product_id == product_id).first()
    )
    if has_refs:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete product with existing sales, purchase, or damage records.",
        )
    db.add(models.AuditLog(
        action="PRODUCT_DELETE",
        details=f"Deleted product {product.name} (SKU: {product.sku}).",
        user=user.name,
    ))
    db.delete(product)
    db.commit()
    return {"message": "Product deleted successfully"}

def _party_stats(db: Session, fk_column):
    """Aggregate completed invoice counts, totals, and latest dates per shop/customer id."""
    rows = (
        db.query(
            fk_column.label("party_id"),
            func.count(models.Invoice.id).label("invoice_count"),
            func.coalesce(func.sum(models.Invoice.total_amount), 0.0).label("total_spent"),
            func.max(models.Invoice.created_at).label("last_purchase"),
        )
        .filter(fk_column.isnot(None), models.Invoice.status == "completed")
        .group_by(fk_column)
        .all()
    )
    return {
        r.party_id: {
            "invoice_count": int(r.invoice_count or 0),
            "total_spent": float(r.total_spent or 0.0),
            "last_purchase": r.last_purchase.isoformat() if r.last_purchase else None,
        }
        for r in rows
    }


@app.get("/api/customers")
def get_customers(search: Optional[str] = None, db: Session = Depends(get_db), user: models.Employee = Depends(get_current_user)):
    q = db.query(models.Customer)
    if search:
        s_str = f"%{search}%"
        q = q.filter((models.Customer.name.ilike(s_str)) | (models.Customer.phone.ilike(s_str)))
    customers = q.order_by(models.Customer.id.desc()).all()
    stats = _party_stats(db, models.Invoice.customer_id)
    return [
        {
            "id": c.id,
            "name": c.name or "",
            "phone": c.phone or "",
            "address": c.address or "",
            **stats.get(c.id, {"invoice_count": 0, "total_spent": 0.0, "last_purchase": None}),
        }
        for c in customers
    ]


@app.post("/api/customers")
def create_customer(payload: CustomerCreate, db: Session = Depends(get_db), user: models.Employee = Depends(get_current_user)):
    name = payload.name.strip()
    phone = (payload.phone or "").strip() or None
    address = (payload.address or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Customer name is required.")
    if phone and db.query(models.Customer).filter(models.Customer.phone == phone).first():
        raise HTTPException(status_code=409, detail="A customer with this phone number already exists.")
    customer = models.Customer(name=name, phone=phone, address=address)
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return {"id": customer.id, "message": "Customer created successfully"}


@app.put("/api/customers/{customer_id}")
def update_customer(customer_id: int, payload: CustomerCreate, db: Session = Depends(get_db), user: models.Employee = Depends(get_current_user)):
    customer = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found.")
    name = payload.name.strip()
    phone = (payload.phone or "").strip() or None
    address = (payload.address or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Customer name is required.")
    if phone:
        clash = db.query(models.Customer).filter(
            models.Customer.phone == phone, models.Customer.id != customer_id
        ).first()
        if clash:
            raise HTTPException(status_code=409, detail="A customer with this phone number already exists.")
    customer.name = name
    customer.phone = phone
    customer.address = address
    db.commit()
    return {"id": customer.id, "message": "Customer updated successfully"}


@app.get("/api/shops")
def get_shops(search: Optional[str] = None, db: Session = Depends(get_db), user: models.Employee = Depends(get_current_user)):
    q = db.query(models.Shop)
    if search:
        s_str = f"%{search}%"
        q = q.filter((models.Shop.name.ilike(s_str)) | (models.Shop.phone.ilike(s_str)))
    shops = q.order_by(models.Shop.id.desc()).all()
    stats = _party_stats(db, models.Invoice.shop_id)
    return [
        {
            "id": s.id,
            "name": s.name or "",
            "phone": s.phone or "",
            "address": s.address or "",
            **stats.get(s.id, {"invoice_count": 0, "total_spent": 0.0, "last_purchase": None}),
        }
        for s in shops
    ]


@app.post("/api/shops")
def create_shop(payload: ShopWrite, db: Session = Depends(get_db), user: models.Employee = Depends(get_current_user)):
    name = payload.name.strip()
    phone = (payload.phone or "").strip()
    address = (payload.address or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Shop name is required.")
    shop = models.Shop(name=name, phone=phone, address=address)
    db.add(shop)
    db.commit()
    db.refresh(shop)
    return {"id": shop.id, "message": "Shop created successfully"}


@app.put("/api/shops/{shop_id}")
def update_shop(shop_id: int, payload: ShopWrite, db: Session = Depends(get_db), user: models.Employee = Depends(get_current_user)):
    shop = db.query(models.Shop).filter(models.Shop.id == shop_id).first()
    if not shop:
        raise HTTPException(status_code=404, detail="Shop not found.")
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Shop name is required.")
    shop.name = name
    shop.phone = (payload.phone or "").strip()
    shop.address = (payload.address or "").strip()
    db.commit()
    return {"id": shop.id, "message": "Shop updated successfully"}

@app.post("/api/damage/return-entry")
def create_damage_return(
    product_id: int,
    damaged_quantity: int,
    reason: str,
    received_by: str,
    shop_id: Optional[int] = None,
    customer_id: Optional[int] = None,
    remarks: Optional[str] = None,
    db: Session = Depends(get_db),
    user: models.Employee = Depends(get_current_user),
):
    if damaged_quantity <= 0:
        raise HTTPException(status_code=400, detail="Damaged quantity must be greater than zero.")
    if not shop_id and not customer_id:
        raise HTTPException(status_code=400, detail="Please select a shop or customer.")

    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    party_name = ""
    if shop_id:
        shop = db.query(models.Shop).filter(models.Shop.id == shop_id).first()
        if not shop:
            raise HTTPException(status_code=404, detail="Shop not found.")
        party_name = shop.name
    if customer_id:
        customer = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
        if not customer:
            raise HTTPException(status_code=404, detail="Customer not found.")
        party_name = customer.name

    # IMPORTANT: Damaged products must NEVER be added to normal available inventory.
    # Maintain two separate stock quantities: Available / Sellable Stock vs Damaged Stock.
    current_damage = int(getattr(product, 'damaged_stock', 0) or 0)
    product.damaged_stock = current_damage + int(damaged_quantity)

    damage_return = models.DamageReturn(
        shop_id=shop_id,
        customer_id=customer_id,
        product_id=product_id,
        damaged_quantity=damaged_quantity,
        reason=reason,
        remarks=remarks,
        received_by=received_by or user.name
    )
    db.add(damage_return)

    audit = models.AuditLog(
        action="DAMAGE_RETURN_ENTRY",
        details=f"Received {damaged_quantity} damaged pieces of {product.name} (SKU: {product.sku}) from {party_name}. Reason: {reason}",
        user=received_by or user.name
    )
    db.add(audit)
    db.commit()

    return {"message": "Damage return recorded successfully", "new_damaged_stock": product.damaged_stock}

@app.post("/api/damage/dispatch-company")
def dispatch_damage_to_company(
    company_name: str,
    product_id: int,
    quantity_sent: int,
    dispatched_by: str,
    reference_no: Optional[str] = None,
    remarks: Optional[str] = None,
    db: Session = Depends(get_db),
    user: models.Employee = Depends(require_admin),
):
    if quantity_sent <= 0:
        raise HTTPException(status_code=400, detail="Quantity sent must be greater than zero.")
    
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    
    current_damage = int(getattr(product, 'damaged_stock', 0) or 0)
    if quantity_sent > current_damage:
        raise HTTPException(status_code=400, detail=f"Cannot dispatch {quantity_sent} pieces. Only {current_damage} damaged pieces available in stock.")

    # Deduct from damaged stock
    product.damaged_stock = current_damage - int(quantity_sent)

    dispatch = models.DamageDispatch(
        company_name=company_name,
        product_id=product_id,
        quantity_sent=quantity_sent,
        reference_no=reference_no,
        remarks=remarks,
        dispatched_by=dispatched_by or user.name
    )
    db.add(dispatch)

    audit = models.AuditLog(
        action="DAMAGE_COMPANY_DISPATCH",
        details=f"Dispatched {quantity_sent} damaged pieces of {product.name} (SKU: {product.sku}) to supplier/company {company_name}.",
        user=dispatched_by or user.name
    )
    db.add(audit)
    db.commit()

    return {"message": "Damage dispatch to company recorded successfully", "remaining_damaged_stock": product.damaged_stock}

@app.get("/api/damage/reports")
def get_damage_reports(db: Session = Depends(get_db), user: models.Employee = Depends(get_current_user)):
    returns = db.query(models.DamageReturn).order_by(models.DamageReturn.return_date.desc()).all()
    dispatches = db.query(models.DamageDispatch).order_by(models.DamageDispatch.dispatch_date.desc()).all()
    products = db.query(models.Product).all()

    total_damaged_received = sum(r.damaged_quantity for r in returns)
    total_damaged_dispatched = sum(d.quantity_sent for d in dispatches)
    pending_damaged_stock = sum(p.damaged_stock for p in products)

    product_wise = {}
    for r in returns:
        pname = r.product.name if r.product else "Unknown"
        product_wise[pname] = product_wise.get(pname, 0) + r.damaged_quantity

    shop_wise = {}
    for r in returns:
        sname = r.shop.name if r.shop else (r.customer.name if r.customer else "Unknown")
        shop_wise[sname] = shop_wise.get(sname, 0) + r.damaged_quantity

    company_wise = {}
    for d in dispatches:
        cname = d.company_name
        company_wise[cname] = company_wise.get(cname, 0) + d.quantity_sent

    return {
        "summary": {
            "total_damaged_received": total_damaged_received,
            "total_damaged_dispatched": total_damaged_dispatched,
            "pending_damaged_stock": pending_damaged_stock
        },
        "product_wise_damage": product_wise,
        "shop_wise_damage": shop_wise,
        "company_wise_returns": company_wise,
        "returns_history": [{
            "id": r.id,
            "shop_name": r.shop.name if r.shop else (r.customer.name if r.customer else ""),
            "product_name": r.product.name if r.product else "",
            "sku": r.product.sku if r.product else "",
            "damaged_quantity": r.damaged_quantity,
            "return_date": r.return_date,
            "reason": r.reason,
            "received_by": r.received_by,
            "remarks": r.remarks
        } for r in returns],
        "dispatches_history": [{
            "id": d.id,
            "company_name": d.company_name,
            "product_name": d.product.name if d.product else "",
            "sku": d.product.sku if d.product else "",
            "quantity_sent": d.quantity_sent,
            "dispatch_date": d.dispatch_date,
            "reference_no": d.reference_no,
            "dispatched_by": d.dispatched_by,
            "remarks": d.remarks
        } for d in dispatches]
    }

@app.get("/api/audit-logs")
def get_audit_logs(db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    logs = db.query(models.AuditLog).order_by(models.AuditLog.timestamp.desc()).all()
    return [{
        "id": l.id,
        "action": l.action,
        "details": l.details,
        "user": l.user,
        "timestamp": l.timestamp
    } for l in logs]

@app.post("/api/invoices")
def create_invoice(payload: InvoiceCreate, db: Session = Depends(get_db), user: models.Employee = Depends(get_current_user)):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Cart is empty.")

    shop = None
    if payload.shop_id:
        shop = db.query(models.Shop).filter(models.Shop.id == payload.shop_id).first()
        if not shop:
            raise HTTPException(status_code=404, detail="Shop not found.")

    # Validate products and stock before mutating any rows
    validated_items = []
    for item_data in payload.items:
        if item_data.quantity <= 0:
            raise HTTPException(status_code=400, detail="Item quantity must be greater than zero.")
        product = db.query(models.Product).filter(models.Product.id == item_data.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item_data.product_id} not found.")
        current_stock = int(getattr(product, 'sellable_stock', 0) or 0)
        if current_stock < item_data.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient sellable stock for {product.name}.")
        validated_items.append((product, current_stock, item_data))

    customer_id = None
    cust_phone = (payload.customer_phone or "").strip()
    cust_name = (payload.customer_name or "").strip()
    cust_address = (payload.customer_address or "").strip()
    if cust_phone:
        customer = db.query(models.Customer).filter(models.Customer.phone == cust_phone).first()
        if not customer:
            customer = models.Customer(
                name=cust_name or "Unknown",
                phone=cust_phone,
                address=cust_address,
            )
            db.add(customer)
            db.flush()
        else:
            if cust_name and not customer.name:
                customer.name = cust_name
            if cust_address and not customer.address:
                customer.address = cust_address
        customer_id = customer.id
    elif cust_name and not shop:
        customer = models.Customer(
            name=cust_name,
            phone=None,
            address=cust_address,
        )
        db.add(customer)
        db.flush()
        customer_id = customer.id

    subtotal = sum(item.quantity * item.unit_price for item in payload.items)
    discount = max(0.0, float(payload.discount or 0.0))
    transport_fee = max(0.0, float(payload.transport_fee or 0.0))
    total_amount = max(0.0, subtotal - discount + transport_fee)
    if payload.paid_amount is None:
        paid_amount = total_amount
    else:
        paid_amount = max(0.0, min(total_amount, float(payload.paid_amount)))
    due_amount = max(0.0, total_amount - paid_amount)
    reference = (payload.reference or "").strip() or "ক্যাশ সেলস"

    invoice = models.Invoice(
        shop_id=payload.shop_id,
        customer_id=customer_id,
        discount=discount,
        transport_fee=transport_fee,
        total_amount=total_amount,
        paid_amount=paid_amount,
        due_amount=due_amount,
        payment_method=payload.payment_method or "cash",
        reference=reference,
        status="completed"
    )
    db.add(invoice)
    db.flush()

    for product, current_stock, item_data in validated_items:
        setattr(product, 'sellable_stock', current_stock - item_data.quantity)
        item_total = item_data.quantity * item_data.unit_price
        inv_item = models.InvoiceItem(
            invoice_id=invoice.id,
            product_id=product.id,
            quantity=item_data.quantity,
            unit_price=item_data.unit_price,
            total_price=item_total
        )
        db.add(inv_item)

    db.commit()
    db.refresh(invoice)
    return {
        "message": "Invoice created successfully",
        "invoice_id": invoice.id,
        "total_amount": total_amount,
        "discount": discount,
        "transport_fee": transport_fee,
        "paid_amount": paid_amount,
        "due_amount": due_amount,
        "reference": reference,
    }

@app.get("/api/invoices")
def get_invoices(db: Session = Depends(get_db), user: models.Employee = Depends(get_current_user)):
    invoices = db.query(models.Invoice).order_by(models.Invoice.created_at.desc()).all()
    result = []
    for inv in invoices:
        shop = db.query(models.Shop).filter(models.Shop.id == inv.shop_id).first() if inv.shop_id else None
        customer = db.query(models.Customer).filter(models.Customer.id == inv.customer_id).first() if inv.customer_id else None
        items = []
        for ii in inv.items:
            prod = db.query(models.Product).filter(models.Product.id == ii.product_id).first()
            items.append({
                "product_id": ii.product_id,
                "name": prod.name if prod else "Unknown",
                "sku": prod.sku if prod else "",
                "quantity": ii.quantity,
                "unit_price": ii.unit_price,
                "total_price": ii.total_price
            })
        party_name = shop.name if shop else (customer.name if customer else "Walk-in Customer")
        party_phone = shop.phone if shop else (customer.phone if customer else "")
        party_address = shop.address if shop else (customer.address if customer else "")
        subtotal = sum(float(i["total_price"] or 0.0) for i in items)
        total_amount = float(inv.total_amount or 0.0)
        discount = float(inv.discount) if getattr(inv, "discount", None) is not None else max(0.0, subtotal - total_amount)
        transport_fee = float(inv.transport_fee or 0.0) if getattr(inv, "transport_fee", None) is not None else 0.0
        paid_amount = float(inv.paid_amount) if getattr(inv, "paid_amount", None) is not None else total_amount
        due_amount = float(inv.due_amount) if getattr(inv, "due_amount", None) is not None else max(0.0, total_amount - paid_amount)
        result.append({
            "id": inv.id,
            "shop_id": inv.shop_id,
            "customer_id": inv.customer_id,
            "shop_name": party_name,
            "shop_phone": party_phone,
            "shop_address": party_address,
            "subtotal": subtotal,
            "discount": discount,
            "transport_fee": transport_fee,
            "total_amount": total_amount,
            "paid_amount": paid_amount,
            "due_amount": due_amount,
            "payment_method": getattr(inv, "payment_method", None) or "cash",
            "reference": getattr(inv, "reference", None) or "ক্যাশ সেলস",
            "status": inv.status,
            "created_at": inv.created_at.isoformat() if getattr(inv, 'created_at', None) is not None else "",
            "items": items
        })
    return result


@app.post("/api/invoices/{invoice_id}/cancel")
def cancel_invoice(invoice_id: int, db: Session = Depends(get_db), user: models.Employee = Depends(get_current_user)):
    invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found.")
    if invoice.status == "cancelled":
        raise HTTPException(status_code=400, detail="Invoice is already cancelled.")
    for item in invoice.items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if product:
            product.sellable_stock = int(product.sellable_stock or 0) + int(item.quantity or 0)
    invoice.status = "cancelled"
    db.add(models.AuditLog(
        action="INVOICE_CANCEL",
        details=f"Cancelled invoice #{invoice.id} (total {invoice.total_amount}) and restored stock.",
        user=user.name,
    ))
    db.commit()
    return {"message": "Invoice cancelled and stock restored", "invoice_id": invoice.id}


# --- PURCHASE BILLS (STOCK IN) ---
@app.get("/api/purchase-bills")
def get_purchase_bills(db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    bills = db.query(models.PurchaseBill).order_by(models.PurchaseBill.created_at.desc()).all()
    result = []
    for b in bills:
        items = []
        for bi in b.items:
            prod = db.query(models.Product).filter(models.Product.id == bi.product_id).first()
            items.append({
                "product_id": bi.product_id,
                "name": prod.name if prod else "Unknown",
                "sku": prod.sku if prod else "",
                "quantity": bi.quantity,
                "unit_cost": bi.unit_cost,
                "total_cost": bi.total_cost,
            })
        result.append({
            "id": b.id,
            "supplier_name": b.supplier_name,
            "bill_no": b.bill_no or "",
            "total_amount": b.total_amount,
            "notes": b.notes or "",
            "created_by": b.created_by,
            "created_at": b.created_at.isoformat() if b.created_at else "",
            "items": items,
        })
    return result


@app.post("/api/purchase-bills")
def create_purchase_bill(payload: PurchaseBillCreate, db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    supplier_name = payload.supplier_name.strip()
    if not supplier_name:
        raise HTTPException(status_code=400, detail="Supplier name is required.")
    if not payload.items:
        raise HTTPException(status_code=400, detail="Purchase bill has no items.")

    validated = []
    for item_data in payload.items:
        if item_data.quantity <= 0 or item_data.unit_cost < 0:
            raise HTTPException(status_code=400, detail="Quantity must be positive and unit cost non-negative.")
        product = db.query(models.Product).filter(models.Product.id == item_data.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item_data.product_id} not found.")
        validated.append((product, item_data))

    total_amount = sum(i.quantity * i.unit_cost for _, i in validated)
    bill = models.PurchaseBill(
        supplier_name=supplier_name,
        bill_no=(payload.bill_no or "").strip(),
        total_amount=total_amount,
        notes=(payload.notes or "").strip(),
        created_by=user.name,
    )
    db.add(bill)
    db.flush()

    for product, item_data in validated:
        product.sellable_stock = int(product.sellable_stock or 0) + int(item_data.quantity)
        if item_data.unit_cost > 0:
            product.cost = float(item_data.unit_cost)
            if not product.price:
                product.price = float(item_data.unit_cost)
        db.add(models.PurchaseBillItem(
            bill_id=bill.id,
            product_id=product.id,
            quantity=item_data.quantity,
            unit_cost=item_data.unit_cost,
            total_cost=item_data.quantity * item_data.unit_cost,
        ))

    db.add(models.AuditLog(
        action="PURCHASE_BILL_CREATE",
        details=f"Recorded purchase bill #{bill.id} from {supplier_name} (total {total_amount}).",
        user=user.name,
    ))
    db.commit()
    db.refresh(bill)
    return {"message": "Purchase bill recorded and stock updated", "bill_id": bill.id, "total_amount": total_amount}


# --- EMPLOYEES MANAGEMENT ---
@app.get("/api/employees")
def get_employees(db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    employees = db.query(models.Employee).order_by(models.Employee.id.asc()).all()
    return [
        {
            "id": e.id,
            "name": e.name,
            "username": e.username,
            "phone": e.phone or "",
            "role": e.role,
            "is_active": bool(e.is_active),
            "created_at": e.created_at.isoformat() if e.created_at else "",
        }
        for e in employees
    ]


@app.post("/api/employees")
def create_employee(payload: EmployeeCreate, db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    name = payload.name.strip()
    username = payload.username.strip().lower()
    if not name or not username or len(payload.password or "") < 4:
        raise HTTPException(status_code=400, detail="Name, username, and password (min 4 chars) are required.")
    if payload.role not in ("Super Admin", "Sales Employee"):
        raise HTTPException(status_code=400, detail="Invalid role.")
    if db.query(models.Employee).filter(func.lower(models.Employee.username) == username).first():
        raise HTTPException(status_code=409, detail="An employee with this username already exists.")
    emp = models.Employee(
        name=name,
        username=username,
        phone=(payload.phone or "").strip(),
        role=payload.role,
        password_hash=_hash_password(payload.password),
        is_active=bool(payload.is_active),
    )
    db.add(emp)
    db.commit()
    db.refresh(emp)
    return {"id": emp.id, "message": "Employee created successfully"}


@app.put("/api/employees/{employee_id}")
def update_employee(employee_id: int, payload: EmployeeUpdate, db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    emp = db.query(models.Employee).filter(models.Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found.")
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Name is required.")
    if payload.role not in ("Super Admin", "Sales Employee"):
        raise HTTPException(status_code=400, detail="Invalid role.")
    if emp.role == "Super Admin" and (payload.role != "Super Admin" or not payload.is_active):
        other_admins = db.query(models.Employee).filter(
            models.Employee.id != emp.id,
            models.Employee.role == "Super Admin",
            models.Employee.is_active.is_(True),
        ).count()
        if other_admins == 0:
            raise HTTPException(status_code=400, detail="Cannot deactivate or demote the last active Super Admin.")
    emp.name = name
    emp.phone = (payload.phone or "").strip()
    emp.role = payload.role
    emp.is_active = bool(payload.is_active)
    if payload.password:
        if len(payload.password) < 4:
            raise HTTPException(status_code=400, detail="Password must be at least 4 characters.")
        emp.password_hash = _hash_password(payload.password)
    db.commit()
    return {"id": emp.id, "message": "Employee updated successfully"}


@app.delete("/api/employees/{employee_id}")
def delete_employee(employee_id: int, db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    if employee_id == user.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own active account.")
    emp = db.query(models.Employee).filter(models.Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found.")
    if emp.role == "Super Admin" and emp.is_active:
        other_admins = db.query(models.Employee).filter(
            models.Employee.id != emp.id,
            models.Employee.role == "Super Admin",
            models.Employee.is_active.is_(True),
        ).count()
        if other_admins == 0:
            raise HTTPException(status_code=400, detail="Cannot delete the last active Super Admin.")
    db.delete(emp)
    db.commit()
    return {"message": "Employee deleted successfully"}


# --- LIVE REPORTS SUMMARY ---
@app.get("/api/reports/summary")
def get_reports_summary(db: Session = Depends(get_db), user: models.Employee = Depends(require_admin)):
    products = db.query(models.Product).all()
    completed_invoices = db.query(models.Invoice).filter(models.Invoice.status == "completed").all()
    purchase_bills = db.query(models.PurchaseBill).all()
    damage_returns = db.query(models.DamageReturn).all()

    total_sellable = sum(int(p.sellable_stock or 0) for p in products)
    total_damaged = sum(int(p.damaged_stock or 0) for p in products)
    inventory_value = sum(int(p.sellable_stock or 0) * float(p.cost or 0.0) for p in products)
    total_sales = sum(float(i.total_amount or 0.0) for i in completed_invoices)
    total_due = sum(float(getattr(i, "due_amount", 0.0) or 0.0) for i in completed_invoices)
    total_purchases = sum(float(b.total_amount or 0.0) for b in purchase_bills)
    total_damaged_returned = sum(int(r.damaged_quantity or 0) for r in damage_returns)

    return {
        "totals": {
            "products_count": len(products),
            "sellable_stock": total_sellable,
            "damaged_stock": total_damaged,
            "inventory_value": inventory_value,
            "sales_count": len(completed_invoices),
            "total_sales": total_sales,
            "total_due": total_due,
            "purchases_count": len(purchase_bills),
            "total_purchases": total_purchases,
            "damaged_returned": total_damaged_returned,
        },
        "overview_bars": [
            {"key": "sellable", "value": total_sellable},
            {"key": "sales", "value": sum(int(ii.quantity or 0) for inv in completed_invoices for ii in inv.items)},
            {"key": "purchases", "value": sum(int(bi.quantity or 0) for b in purchase_bills for bi in b.items)},
            {"key": "damaged", "value": total_damaged},
        ],
    }
