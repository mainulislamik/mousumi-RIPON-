import React, { useState, useEffect } from 'react';
import {
  Autocomplete, Box, Typography, Paper, Button, TextField, Alert,
  IconButton, Divider, Stack, Dialog, DialogTitle, DialogContent, DialogActions,
  FormControl, InputLabel, Select, MenuItem, ToggleButton, ToggleButtonGroup,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import SearchIcon from '@mui/icons-material/Search';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import axios from 'axios';
import { translations } from '../translations';
import StockStatusBadge from '../components/StockStatusBadge';
import { formatTaka, formatNumber } from '../lib/format';
import { getLowStockThreshold, stockStatus } from '../lib/stock';

export default function Sales({ lang = 'bn' }) {
  const [shops, setShops] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [selectedShop, setSelectedShop] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [alert, setAlert] = useState({ type: '', msg: '' });
  const [historyOpen, setHistoryOpen] = useState(false);

  const t = (key) => translations[lang]?.[key] || translations['en']?.[key] || key;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [shopsRes, prodRes, invRes, custRes] = await Promise.all([
        axios.get('/api/shops'),
        axios.get('/api/damage/products'),
        axios.get('/api/invoices'),
        axios.get('/api/customers').catch(() => ({ data: [] }))
      ]);
      setShops(shopsRes.data);
      setCustomers(custRes.data || []);
      const prodsWithPrice = prodRes.data.map(p => ({
        ...p,
        price: p.price || 2500
      }));
      setProducts(prodsWithPrice);
      setInvoices(invRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddToCart = (product) => {
    if (product.sellable_stock <= 0) {
      setAlert({ type: 'error', msg: lang === 'bn' ? 'স্টকে পর্যাপ্ত পণ্য নেই।' : 'Out of stock.' });
      return;
    }
    const existing = cart.find(item => item.product_id === product.id);
    if (existing) {
      if (existing.quantity + 1 > product.sellable_stock) {
        setAlert({ type: 'error', msg: lang === 'bn' ? 'স্টক সীমা অতিক্রম করেছে।' : 'Stock limit exceeded.' });
        return;
      }
      setCart(cart.map(item => item.product_id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { product_id: product.id, name: product.name, sku: product.sku, quantity: 1, price: product.price || 2500, stock: product.sellable_stock }]);
    }
  };

  const handleQuantityChange = (product_id, delta) => {
    setCart(cart.map(item => {
      if (item.product_id === product_id) {
        const currentQty = parseInt(item.quantity, 10) || 0;
        const newQty = currentQty + delta;
        if (newQty <= 0) return null;
        if (newQty > item.stock) {
          setAlert({ type: 'error', msg: lang === 'bn' ? 'স্টক সীমা অতিক্রম করেছে।' : 'Stock limit exceeded.' });
          return item;
        }
        return { ...item, quantity: newQty };
      }
      return item;
    }).filter(Boolean));
  };

  const handleQuantityInput = (product_id, rawValue) => {
    if (rawValue === '') {
      setCart(cart.map(item => (item.product_id === product_id ? { ...item, quantity: '' } : item)));
      return;
    }
    const digitsOnly = rawValue.replace(/[^0-9]/g, '');
    if (digitsOnly === '') return;
    const parsed = parseInt(digitsOnly, 10);
    setCart(cart.map(item => {
      if (item.product_id === product_id) {
        if (parsed > item.stock) {
          setAlert({ type: 'error', msg: lang === 'bn' ? 'স্টক সীমা অতিক্রম করেছে।' : 'Stock limit exceeded.' });
          return { ...item, quantity: item.stock };
        }
        return { ...item, quantity: parsed };
      }
      return item;
    }));
  };

  const handleQuantityBlur = (product_id) => {
    setCart(cart.map(item => {
      if (item.product_id === product_id) {
        const parsed = parseInt(item.quantity, 10);
        if (!Number.isFinite(parsed) || parsed < 1) {
          return { ...item, quantity: 1 };
        }
        return { ...item, quantity: Math.min(parsed, item.stock) };
      }
      return item;
    }));
  };

  const handleRemoveItem = (product_id) => {
    setCart(cart.filter(item => item.product_id !== product_id));
  };

  const subtotal = cart.reduce((acc, curr) => acc + ((parseInt(curr.quantity, 10) || 0) * curr.price), 0);
  const grandTotal = Math.max(0, subtotal - parseFloat(discount || 0));

  // Mousumi Stores Cash Memo Print Function (Exact user template integration)
  const openMousumiMemo = (inv) => {
    const shopObj = shops.find(s => s.id === inv.shop_id) || { name: inv.shop_name, phone: inv.shop_phone, address: inv.shop_address };
    const dateStr = new Date(inv.created_at || Date.now()).toLocaleDateString('bn-BD');
    const memoNoStr = String(inv.id + 420);

    const itemsHtml = inv.items.map((item, idx) => `
      <tr>
        <td class="c-sl">${idx + 1}</td>
        <td><b>${item.name}</b> <span style="font-size:12px;color:#5b6275;">(SKU: ${item.sku})</span></td>
        <td class="c-qty">${item.quantity}</td>
        <td class="c-unit">পিস</td>
        <td class="c-rate">৳${item.unit_price.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
        <td class="c-amt">৳${item.total_price.toLocaleString('en-IN', {minimumFractionDigits:2})}</td>
      </tr>
    `).join('');

    const sub = inv.items.reduce((acc, i) => acc + i.total_price, 0);
    const grand = inv.total_amount;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="bn">
      <head>
      <meta charset="UTF-8">
      <title>মেসার্স মৌসুমী স্টোর্স - ক্যাশমেমো #${memoNoStr}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@700;800&display=swap" rel="stylesheet">
      <style>
        :root{
          --brand:#1f2f8f;
          --brand-2:#3b4fd1;
          --accent:#e8ecff;
          --ink:#1b1f2a;
          --muted:#5b6275;
          --line:#cfd5ea;
        }
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:'Hind Siliguri',sans-serif;background:#fff;color:var(--ink);padding:20px}
        .page{width:210mm;min-height:297mm;margin:0 auto;background:#fff;padding:12mm 14mm;display:flex;flex-direction:column;position:relative;overflow:hidden}
        .page::before{content:"MS";position:absolute;font:800 260px/1 'Noto Serif Bengali',serif;color:rgba(31,47,143,.035);top:42%;left:50%;transform:translate(-50%,-50%) rotate(-18deg);pointer-events:none}
        .head{display:flex;align-items:center;gap:16px}
        .logo{width:74px;height:74px;flex:none;border-radius:50%;background:linear-gradient(135deg,var(--brand-2),var(--brand));color:#fff;display:grid;place-items:center;font:700 30px/1 Arial,sans-serif;box-shadow:0 0 0 4px var(--accent)}
        .title-wrap{flex:1}
        .tag{display:inline-block;background:var(--brand);color:#fff;font-size:13px;font-weight:600;padding:2px 14px;border-radius:20px;letter-spacing:.5px}
        .shop{font:800 38px/1.15 'Noto Serif Bengali',serif;color:var(--brand);margin:4px 0 2px}
        .prop{font-size:14px;color:var(--muted)}
        .prop b{color:var(--ink)}
        .memo-no{text-align:right;flex:none}
        .memo-no small{display:block;font-size:12px;color:var(--muted)}
        .memo-no span{font:700 26px 'Hind Siliguri',sans-serif;color:#c0262d}
        .dealer{margin-top:10px;background:var(--accent);border-radius:8px;padding:7px 12px;font-size:13px;line-height:1.5}
        .dealer b{color:var(--brand)}
        .addr{display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:13.5px;margin-top:6px;padding-bottom:8px;border-bottom:3px double var(--brand)}
        .info{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;margin:12px 0}
        .field{display:flex;align-items:flex-end;gap:6px;font-size:14px}
        .field label{white-space:nowrap;font-weight:600;color:var(--brand)}
        .field span{flex:1;border-bottom:1px dotted #8a90a8;padding-bottom:2px;font-weight:600}
        .full{grid-column:1/-1}
        table{width:100%;border-collapse:collapse;font-size:14px;margin-top:10px}
        thead th{background:var(--brand);color:#fff;font-weight:600;padding:7px 6px}
        thead th:first-child{border-radius:6px 0 0 0}
        thead th:last-child{border-radius:0 6px 0 0}
        tbody td{border-bottom:1px solid var(--line);padding:6px;height:34px}
        tbody tr:nth-child(even){background:#f7f8fd}
        .c-sl{width:44px;text-align:center}
        .c-qty{width:70px;text-align:center}.c-unit{width:70px;text-align:center}.c-rate{width:110px;text-align:right}.c-amt{width:120px;text-align:right}
        .bottom{display:flex;gap:20px;margin-top:15px}
        .words{flex:1;font-size:14px}
        .words label{font-weight:600;color:var(--brand)}
        .words .val{border-bottom:1px dotted #8a90a8;min-height:48px;padding:4px 0}
        .totals{width:270px;font-size:14px}
        .totals .row{display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-bottom:1px solid var(--line)}
        .totals .grand{background:var(--brand);color:#fff;border-radius:6px;font-weight:700;font-size:16px;margin:4px 0;padding:8px 10px}
        .totals .due{color:#c0262d;font-weight:700}
        .sign{margin-top:60px;display:flex;justify-content:space-between;font-size:14px}
        .sign div{width:190px;text-align:center;border-top:1px solid var(--ink);padding-top:4px}
        .foot{text-align:center;font-size:12px;color:var(--muted);margin-top:20px}
        @page{size:A4;margin:0}
        @media print{
          body{padding:0}
          *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
        }
      </style>
      </head>
      <body>
      <div class="page">
        <div class="head">
          <div class="logo">MS</div>
          <div class="title-wrap">
            <span class="tag">ক্যাশমেমো</span>
            <div class="shop">মেসার্স মৌসুমী স্টোর্স</div>
            <div class="prop">প্রোঃ <b>খন্দকার জিয়াউর রহমান (রিপন)</b></div>
          </div>
          <div class="memo-no">
            <small>মেমো নং</small>
            <span>${memoNoStr}</span>
          </div>
        </div>
        <div class="dealer">
          <b>ডিলারঃ</b> কিয়াম মেটাল ইন্ডাস্ট্রিজ, নাসির গ্লাস, ওশিলা গ্লাস, (RFL) ইটালিয়ানো মেলামাইন, টপার, উইনার, ডিপলেইউ প্লাস্টিক কোম্পানী
        </div>
        <div class="addr">
          <span>📍 সদর রোড, বাকেরগঞ্জ</span>
          <span>📞 ০১৭৬৭-৯৫০৭০৭, ০১৭২২-২৪১৯৫৭ (আলামিন)</span>
        </div>
        <div class="info">
          <div class="field"><label>সূত্রঃ</label><span>ক্যাশ সেলস</span></div>
          <div class="field"><label>তারিখঃ</label><span>${dateStr}</span></div>
          <div class="field"><label>নামঃ</label><span>${shopObj.name || 'সাধারণ ক্রেতা'}</span></div>
          <div class="field"><label>মোবাইলঃ</label><span>${shopObj.phone || ''}</span></div>
          <div class="field full"><label>ঠিকানাঃ</label><span>${shopObj.address || 'বাকেরগঞ্জ, বরিশাল'}</span></div>
        </div>
        <table>
          <thead>
            <tr>
              <th class="c-sl">ক্রঃ</th>
              <th style="text-align:left">মালের বিবরণ</th>
              <th class="c-qty">পরিমাণ</th>
              <th class="c-unit">একক</th>
              <th class="c-rate">দর (৳)</th>
              <th class="c-amt">টাকা</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
        <div class="bottom">
          <div class="words">
            <label>কথায়ঃ</label>
            <div class="val">টাকা মাত্র।</div>
            <div style="margin-top:10px;"><label>পেমেন্ট মেথড:</label> <span>${inv.payment_method || 'Cash'}</span></div>
          </div>
          <div class="totals">
            <div class="row"><span>মোট</span><span>৳${sub.toLocaleString('en-IN', {minimumFractionDigits:2})}</span></div>
            <div class="row"><span>ছাড় (−)</span><span>৳0.00</span></div>
            <div class="row"><span>পরিবহন/অন্যান্য (+)</span><span>৳0.00</span></div>
            <div class="row grand"><span>সর্বমোট</span><span>৳${grand.toLocaleString('en-IN', {minimumFractionDigits:2})}</span></div>
            <div class="row"><span>জমা</span><span>৳${grand.toLocaleString('en-IN', {minimumFractionDigits:2})}</span></div>
            <div class="row due"><span>বাকি</span><span>৳0.00</span></div>
          </div>
        </div>
        <div class="sign">
          <div>ক্রেতার স্বাক্ষর</div>
          <div>বিক্রেতার স্বাক্ষর</div>
        </div>
        <div class="foot">বিক্রিত মাল ফেরত নেওয়া হয় না। আপনার সহযোগিতার জন্য ধন্যবাদ।</div>
      </div>
      <script>
        window.onload = function() { window.print(); }
      <\/script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleCompleteSale = async () => {
    const cleanPhone = customerPhone.trim();
    const cleanName = customerName.trim();
    const cleanAddress = customerAddress.trim();

    if (!selectedShop && !cleanPhone && !cleanName) {
      setAlert({
        type: 'error',
        msg: lang === 'bn' ? 'দোকান নির্বাচন করুন অথবা ক্রেতার নাম/ফোন দিন।' : 'Please select a shop or enter customer name/phone.'
      });
      return;
    }
    if (cart.length === 0) {
      setAlert({ type: 'error', msg: lang === 'bn' ? 'কার্টে কোনো পণ্য নেই।' : 'Cart is empty.' });
      return;
    }

    const normalizedCart = cart.map((i) => ({
      ...i,
      quantity: Math.max(1, parseInt(i.quantity, 10) || 1)
    }));

    try {
      const shopId = selectedShop ? parseInt(selectedShop, 10) : null;
      const selectedShopObj = shopId ? shops.find((s) => s.id === shopId) : null;
      const payload = {
        shop_id: shopId,
        customer_name: cleanName || null,
        customer_phone: cleanPhone || null,
        customer_address: cleanAddress || null,
        payment_method: paymentMethod,
        discount: parseFloat(discount || 0),
        items: normalizedCart.map(i => ({
          product_id: i.product_id,
          quantity: i.quantity,
          unit_price: i.price
        }))
      };

      const res = await axios.post('/api/invoices', payload);
      setAlert({ type: 'success', msg: lang === 'bn' ? 'বিল ও বিক্রি সফলভাবে সম্পন্ন হয়েছে!' : 'Sale completed & invoice generated successfully!' });

      const newInv = {
        id: res.data.invoice_id,
        shop_id: shopId,
        shop_name: selectedShopObj?.name || cleanName || 'সাধারণ ক্রেতা',
        shop_phone: selectedShopObj?.phone || cleanPhone || '',
        shop_address: selectedShopObj?.address || cleanAddress || '',
        total_amount: res.data.total_amount,
        payment_method: paymentMethod,
        created_at: new Date().toISOString(),
        items: normalizedCart.map(i => ({
          product_id: i.product_id,
          name: i.name,
          sku: i.sku,
          quantity: i.quantity,
          unit_price: i.price,
          total_price: i.quantity * i.price
        }))
      };

      openMousumiMemo(newInv);

      setCart([]);
      setSelectedShop('');
      setCustomerPhone('');
      setCustomerName('');
      setCustomerAddress('');
      setDiscount(0);
      fetchData();
    } catch (err) {
      console.error(err);
      setAlert({ type: 'error', msg: err.response?.data?.detail || 'Failed to complete sale.' });
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const threshold = getLowStockThreshold();
  const itemCount = cart.reduce((acc, item) => acc + (parseInt(item.quantity, 10) || 0), 0);

  const copy = lang === 'bn'
    ? {
        history: 'ইনভয়েস হিস্ট্রি ও মেমো প্রিন্ট',
        catalog: 'পণ্য ক্যাটালগ',
        search: 'পণ্যের নাম বা SKU দিয়ে খুঁজুন',
        cart: 'কার্ট ও বিলিং',
        items: 'টি আইটেম',
        customer: 'দোকান / ক্রেতা *',
        payment: 'পেমেন্ট মেথড',
        subtotal: 'সাব-টোটাল',
        discount: 'ডিসকাউন্ট (৳)',
        grand: 'সর্বমোট',
        complete: 'বিক্রি সম্পন্ন করুন ও ক্যাশমেমো প্রিন্ট',
        emptyCart: 'কার্ট খালি আছে।',
        emptyCatalog: 'কোনো পণ্য পাওয়া যায়নি।',
        each: 'প্রতি পিস',
        pieces: 'পিস',
        methods: { cash: 'ক্যাশ' },
        close: 'বন্ধ করুন',
        historyTitle: 'মেসার্স মৌসুমী স্টোর্স - ইনভয়েস হিস্ট্রি ও ক্যাশমেমো প্রিন্ট',
        colMemo: 'মেমো নং',
        colCustomer: 'দোকান / ক্রেতা',
        colDate: 'তারিখ',
        colAmount: 'টাকা',
        colAction: 'অ্যাকশন',
        noInvoice: 'কোনো ইনভয়েস পাওয়া যায়নি।',
        printMemo: 'মেমো প্রিন্ট',
      }
    : {
        history: 'Invoice History & Memo Print',
        catalog: 'Product Catalog',
        search: 'Search by name or SKU',
        cart: 'Cart & Billing',
        items: 'items',
        customer: 'Select Shop / Customer *',
        payment: 'Payment method',
        subtotal: 'Subtotal',
        discount: 'Discount (৳)',
        grand: 'Grand total',
        complete: 'Complete Sale & Print Cash Memo',
        emptyCart: 'Cart is empty.',
        emptyCatalog: 'No products found.',
        each: 'each',
        pieces: 'pcs',
        methods: { cash: 'Cash' },
        close: 'Close',
        historyTitle: 'Invoice History & Cash Memo Print',
        colMemo: 'Memo #',
        colCustomer: 'Customer',
        colDate: 'Date',
        colAmount: 'Amount',
        colAction: 'Action',
        noInvoice: 'No invoices found.',
        printMemo: 'Print Memo',
      };

  const paymentOptions = ['cash'];

  const cartPanelSx = { p: 2.5, borderRadius: 2, minWidth: 0 };

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Typography variant="h5" sx={{ fontWeight: 600, color: 'text.primary' }}>
          {t('sales') || 'POS & Billing'}
        </Typography>
        <Button
          variant="outlined"
          startIcon={<ReceiptLongOutlinedIcon />}
          onClick={() => setHistoryOpen(true)}
          sx={{ fontWeight: 500 }}
        >
          {copy.history}
        </Button>
      </Stack>

      {alert.msg && (
        <Alert severity={alert.type} sx={{ mb: 3 }} onClose={() => setAlert({ type: '', msg: '' })}>
          {alert.msg}
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 400px' },
          gap: 3,
          alignItems: 'start',
        }}
      >
        {/* Catalog: fixed list view */}
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, minWidth: 0 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={2}
            sx={{ mb: 2.5 }}
          >
            <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>{copy.catalog}</Typography>
            <TextField
              size="small"
              placeholder={copy.search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{ width: { xs: '100%', sm: 320 } }}
              InputProps={{
                startAdornment: <SearchIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />,
              }}
            />
          </Stack>

          <Box
            sx={{
              maxHeight: { lg: 'calc(100vh - 280px)' },
              overflowY: { lg: 'auto' },
              pr: { lg: 0.5 },
              pb: 0.5,
            }}
          >
            {filteredProducts.length === 0 ? (
              <Typography sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>
                {copy.emptyCatalog}
              </Typography>
            ) : (
              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell>{lang === 'bn' ? 'পণ্যের নাম' : 'Product'}</TableCell>
                      <TableCell>{lang === 'bn' ? 'কোড' : 'SKU'}</TableCell>
                      <TableCell align="right">{lang === 'bn' ? 'মূল্য' : 'Price'}</TableCell>
                      <TableCell align="right">{lang === 'bn' ? 'স্টক' : 'Stock'}</TableCell>
                      <TableCell align="center">{lang === 'bn' ? 'স্ট্যাটাস' : 'Status'}</TableCell>
                      <TableCell align="center">{lang === 'bn' ? 'অ্যাকশন' : 'Action'}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredProducts.map((prod) => {
                      const status = stockStatus(prod.sellable_stock, threshold);
                      const out = status === 'out';
                      return (
                        <TableRow key={prod.id} hover sx={{ opacity: out ? 0.6 : 1 }}>
                          <TableCell sx={{ fontWeight: 600 }}>{prod.name}</TableCell>
                          <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{prod.sku}</TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                            {formatTaka(prod.price || 2500)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                            {formatNumber(prod.sellable_stock)} {copy.pieces}
                          </TableCell>
                          <TableCell align="center">
                            <StockStatusBadge status={status} lang={lang} />
                          </TableCell>
                          <TableCell align="center">
                            <Button
                              variant="contained"
                              size="small"
                              onClick={() => handleAddToCart(prod)}
                              disabled={out}
                            >
                              {lang === 'bn' ? 'কার্ট' : 'Add'}
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        </Paper>

        {/* Cart and billing */}
        <Paper
          variant="outlined"
          sx={{ ...cartPanelSx, position: { lg: 'sticky' }, top: { lg: 88 } }}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2.5 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <ShoppingCartOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>{copy.cart}</Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
              {formatNumber(itemCount)} {copy.items}
            </Typography>
          </Stack>

          {shops.length > 0 && (
            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
              <InputLabel>{copy.customer}</InputLabel>
              <Select
                value={selectedShop}
                label={copy.customer}
                onChange={(e) => setSelectedShop(e.target.value)}
              >
                <MenuItem value="">{lang === 'bn' ? 'নতুন / সাধারণ ক্রেতা' : 'Walk-in / Customer Info'}</MenuItem>
                {shops.map((s) => (
                  <MenuItem key={s.id} value={s.id}>{s.name} ({s.phone})</MenuItem>
                ))}
              </Select>
            </FormControl>
          )}

          {!selectedShop && (
            <Stack spacing={1.5} sx={{ mb: 2.5 }}>
              <Autocomplete
                freeSolo
                size="small"
                options={customers}
                getOptionLabel={(opt) => (typeof opt === 'string' ? opt : opt.phone || '')}
                renderOption={(props, opt) => (
                  <li {...props} key={opt.id}>
                    {opt.phone}{opt.name ? ` — ${opt.name}` : ''}
                  </li>
                )}
                inputValue={customerPhone}
                onInputChange={(_, newVal, reason) => {
                  if (reason === 'input' || reason === 'clear') {
                    setCustomerPhone(newVal);
                  }
                }}
                onChange={(_, val) => {
                  if (val && typeof val === 'object') {
                    setCustomerPhone(val.phone || '');
                    setCustomerName(val.name || '');
                    setCustomerAddress(val.address || '');
                  }
                }}
                renderInput={(params) => (
                  <TextField {...params} label={lang === 'bn' ? 'ক্রেতার ফোন নম্বর' : 'Customer Phone'} />
                )}
              />
              <TextField
                size="small"
                label={lang === 'bn' ? 'ক্রেতার নাম' : 'Customer Name'}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                fullWidth
              />
              <TextField
                size="small"
                label={lang === 'bn' ? 'ঠিকানা (ঐচ্ছিক)' : 'Address (Optional)'}
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                fullWidth
              />
            </Stack>
          )}

          {/* Cart lines */}
          <Box sx={{ maxHeight: 320, overflowY: 'auto', borderTop: 1, borderColor: 'divider' }}>
            {cart.length === 0 ? (
              <Typography align="center" sx={{ py: 6, color: 'text.secondary' }}>
                {copy.emptyCart}
              </Typography>
            ) : (
              cart.map((item) => (
                <Box
                  key={item.product_id}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr) auto auto',
                    alignItems: 'center',
                    gap: 1.5,
                    py: 1.5,
                    borderBottom: 1,
                    borderColor: 'divider',
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" noWrap sx={{ fontWeight: 500, color: 'text.primary' }}>{item.name}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
                      {formatTaka(item.price)} {copy.each}
                    </Typography>
                  </Box>

                  <Stack direction="row" alignItems="center" sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 0.5 }}>
                    <IconButton size="small" aria-label="decrease quantity" onClick={() => handleQuantityChange(item.product_id, -1)}>
                      <RemoveIcon fontSize="small" />
                    </IconButton>
                    <TextField
                      variant="standard"
                      size="small"
                      value={item.quantity}
                      onChange={(e) => handleQuantityInput(item.product_id, e.target.value)}
                      onBlur={() => handleQuantityBlur(item.product_id)}
                      inputProps={{
                        inputMode: 'numeric',
                        pattern: '[0-9]*',
                        'aria-label': 'quantity',
                        style: {
                          textAlign: 'center',
                          fontWeight: 500,
                          fontSize: '0.875rem',
                          fontVariantNumeric: 'tabular-nums',
                          padding: 0,
                        },
                      }}
                      InputProps={{ disableUnderline: true }}
                      sx={{
                        width: 44,
                        '& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button': { display: 'none' },
                      }}
                    />
                    <IconButton size="small" aria-label="increase quantity" onClick={() => handleQuantityChange(item.product_id, 1)}>
                      <AddIcon fontSize="small" />
                    </IconButton>
                  </Stack>

                  <Stack direction="row" alignItems="center" spacing={0.5}>
                    <Typography variant="body2" sx={{ minWidth: 80, textAlign: 'right', fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                      {formatTaka((parseInt(item.quantity, 10) || 0) * item.price)}
                    </Typography>
                    <IconButton size="small" aria-label="remove item" onClick={() => handleRemoveItem(item.product_id)} sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Box>
              ))
            )}
          </Box>

          {/* Payment mode */}
          <Typography variant="caption" component="div" sx={{ mt: 2.5, mb: 1, color: 'text.secondary' }}>
            {copy.payment}
          </Typography>
          <ToggleButtonGroup
            fullWidth
            size="small"
            exclusive
            value={paymentMethod}
            onChange={(_, value) => value && setPaymentMethod(value)}
            aria-label={copy.payment}
            sx={{ '& .MuiToggleButton-root': { textTransform: 'none', fontWeight: 500, borderRadius: '8px !important', borderColor: 'divider' } }}
          >
            {paymentOptions.map((key) => (
              <ToggleButton key={key} value={key} sx={{ flex: 1 }}>
                {copy.methods[key]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          {/* Totals */}
          <Stack spacing={1.5} sx={{ mt: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>{copy.subtotal}</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                {formatTaka(subtotal)}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>{copy.discount}</Typography>
              <TextField
                size="small"
                type="number"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                inputProps={{ min: 0, style: { textAlign: 'right', fontVariantNumeric: 'tabular-nums' } }}
                sx={{ width: 120 }}
              />
            </Box>

            <Divider />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.primary' }}>{copy.grand}</Typography>
              <Typography sx={{ fontSize: { xs: '1.5rem', sm: '1.75rem' }, fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                {formatTaka(grandTotal)}
              </Typography>
            </Box>
          </Stack>

          <Button
            variant="contained"
            color="primary"
            fullWidth
            size="large"
            startIcon={<PointOfSaleIcon />}
            onClick={handleCompleteSale}
            disabled={cart.length === 0}
            sx={{ mt: 2.5, py: 1.5, fontWeight: 600 }}
          >
            {copy.complete}
          </Button>
        </Paper>
      </Box>

      {/* Invoice History Dialog */}
      <Dialog open={historyOpen} onClose={() => setHistoryOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>
          {copy.historyTitle}
        </DialogTitle>
        <DialogContent dividers>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{copy.colMemo}</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{copy.colCustomer}</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{copy.colDate}</TableCell>
                  <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{copy.colAmount}</TableCell>
                  <TableCell align="center" sx={{ color: 'text.secondary', fontWeight: 500 }}>{copy.colAction}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      {copy.noInvoice}
                    </TableCell>
                  </TableRow>
                ) : (
                  invoices.map((inv) => (
                    <TableRow key={inv.id} hover>
                      <TableCell sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>#{inv.id + 420}</TableCell>
                      <TableCell>{inv.shop_phone ? `${inv.shop_name} (${inv.shop_phone})` : inv.shop_name}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{new Date(inv.created_at).toLocaleString()}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                        {formatTaka(inv.total_amount)}
                      </TableCell>
                      <TableCell align="center">
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<PrintOutlinedIcon />}
                          onClick={() => openMousumiMemo(inv)}
                          sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}
                        >
                          {copy.printMemo}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHistoryOpen(false)} sx={{ fontWeight: 500 }}>
            {copy.close}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
