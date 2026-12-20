from sqlalchemy import Boolean, Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    sku = Column(String, unique=True, index=True)
    sellable_stock = Column(Integer, default=0)
    damaged_stock = Column(Integer, default=0)
    price = Column(Float, default=0.0)
    cost = Column(Float, default=0.0)

    invoice_items = relationship("InvoiceItem", back_populates="product")
    damage_returns = relationship("DamageReturn", back_populates="product")
    damage_dispatches = relationship("DamageDispatch", back_populates="product")

class Shop(Base):
    __tablename__ = "shops"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    phone = Column(String, index=True)
    address = Column(String)

    invoices = relationship("Invoice", back_populates="shop")
    damage_returns = relationship("DamageReturn", back_populates="shop")

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    phone = Column(String, unique=True, index=True)
    address = Column(String)

    invoices = relationship("Invoice", back_populates="customer")

class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    discount = Column(Float, default=0.0)
    transport_fee = Column(Float, default=0.0)
    total_amount = Column(Float, default=0.0)
    paid_amount = Column(Float, default=0.0)
    due_amount = Column(Float, default=0.0)
    payment_method = Column(String, default="cash")
    reference = Column(String, default="ক্যাশ সেলস")
    status = Column(String, default="completed") # completed, cancelled, returned
    created_at = Column(DateTime, default=datetime.utcnow)

    shop = relationship("Shop", back_populates="invoices")
    customer = relationship("Customer", back_populates="invoices")
    items = relationship("InvoiceItem", back_populates="invoice", cascade="all, delete-orphan")

class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"))
    product_id = Column(Integer, ForeignKey("products.id"))
    quantity = Column(Integer, default=1)
    unit_price = Column(Float, default=0.0)
    total_price = Column(Float, default=0.0)

    invoice = relationship("Invoice", back_populates="items")
    product = relationship("Product", back_populates="invoice_items")

class DamageReturn(Base):
    __tablename__ = "damage_returns"

    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    product_id = Column(Integer, ForeignKey("products.id"))
    damaged_quantity = Column(Integer, default=0)
    return_date = Column(DateTime, default=datetime.utcnow)
    reason = Column(String)
    remarks = Column(Text, nullable=True)
    received_by = Column(String)

    shop = relationship("Shop", back_populates="damage_returns")
    customer = relationship("Customer")
    product = relationship("Product", back_populates="damage_returns")

class DamageDispatch(Base):
    __tablename__ = "damage_dispatches"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String)
    product_id = Column(Integer, ForeignKey("products.id"))
    quantity_sent = Column(Integer, default=0)
    dispatch_date = Column(DateTime, default=datetime.utcnow)
    reference_no = Column(String, nullable=True)
    remarks = Column(Text, nullable=True)
    dispatched_by = Column(String)

    product = relationship("Product", back_populates="damage_dispatches")

class Employee(Base):
    __tablename__ = "employees"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    username = Column(String, unique=True, index=True)
    phone = Column(String, default="")
    role = Column(String, default="Sales Employee")  # Super Admin, Sales Employee
    password_hash = Column(String)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class PurchaseBill(Base):
    __tablename__ = "purchase_bills"

    id = Column(Integer, primary_key=True, index=True)
    supplier_name = Column(String, index=True)
    bill_no = Column(String, default="")
    total_amount = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    created_by = Column(String, default="Super Admin")
    created_at = Column(DateTime, default=datetime.utcnow)

    items = relationship("PurchaseBillItem", back_populates="bill", cascade="all, delete-orphan")


class PurchaseBillItem(Base):
    __tablename__ = "purchase_bill_items"

    id = Column(Integer, primary_key=True, index=True)
    bill_id = Column(Integer, ForeignKey("purchase_bills.id"))
    product_id = Column(Integer, ForeignKey("products.id"))
    quantity = Column(Integer, default=1)
    unit_cost = Column(Float, default=0.0)
    total_cost = Column(Float, default=0.0)

    bill = relationship("PurchaseBill", back_populates="items")
    product = relationship("Product")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    action = Column(String)
    details = Column(Text)
    user = Column(String)
    timestamp = Column(DateTime, default=datetime.utcnow)
