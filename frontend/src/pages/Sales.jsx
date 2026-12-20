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
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import axios from 'axios';
import { translations } from '../translations';
import StockStatusBadge from '../components/StockStatusBadge';
import { formatTaka, formatNumber } from '../lib/format';
import { getLowStockThreshold, stockStatus } from '../lib/stock';
import { openMousumiMemo } from '../lib/memo';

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
  const [transportFee, setTransportFee] = useState(0);
  const [paidAmount, setPaidAmount] = useState('');
  const [paidTouched, setPaidTouched] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [alert, setAlert] = useState({ type: '', msg: '' });
  const [historyOpen, setHistoryOpen] = useState(false);

  const t = (key) => translations[lang]?.[key] || translations['en']?.[key] || key;

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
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
  const discountVal = Math.max(0, parseFloat(discount || 0) || 0);
  const transportVal = Math.max(0, parseFloat(transportFee || 0) || 0);
  const grandTotal = Math.max(0, subtotal - discountVal + transportVal);
  const effectivePaid = paidTouched
    ? Math.max(0, Math.min(grandTotal, parseFloat(paidAmount || 0) || 0))
    : grandTotal;
  const dueAmount = Math.max(0, grandTotal - effectivePaid);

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
        discount: discountVal,
        transport_fee: transportVal,
        paid_amount: effectivePaid,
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
        discount: res.data.discount ?? discountVal,
        transport_fee: res.data.transport_fee ?? transportVal,
        total_amount: res.data.total_amount,
        paid_amount: res.data.paid_amount ?? effectivePaid,
        due_amount: res.data.due_amount ?? dueAmount,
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

      openMousumiMemo(newInv, shops);

      setCart([]);
      setSelectedShop('');
      setCustomerPhone('');
      setCustomerName('');
      setCustomerAddress('');
      setDiscount(0);
      setTransportFee(0);
      setPaidAmount('');
      setPaidTouched(false);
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
        discount: 'ছাড় (−) (৳)',
        transport: 'পরিবহন / অন্যান্য (+) (৳)',
        grand: 'সর্বমোট',
        paid: 'জমা (৳)',
        due: 'বাকি',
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
        discount: 'Discount (−) (৳)',
        transport: 'Transport / Others (+) (৳)',
        grand: 'Grand total',
        paid: 'Paid (৳)',
        due: 'Due',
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
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <ShoppingCartOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>{copy.cart}</Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
              {formatNumber(itemCount)} {copy.items}
            </Typography>
          </Stack>

          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
            sx={{
              mb: 2,
              px: 1.5,
              py: 0.75,
              borderRadius: 1.5,
              bgcolor: 'action.hover',
              color: 'text.secondary',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <Stack direction="row" alignItems="center" spacing={0.75}>
              <CalendarTodayOutlinedIcon sx={{ fontSize: 15 }} />
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.primary' }}>
                {now.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}
              </Typography>
            </Stack>
            <Stack direction="row" alignItems="center" spacing={0.75}>
              <AccessTimeOutlinedIcon sx={{ fontSize: 15 }} />
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                {now.toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: true,
                })}
              </Typography>
            </Stack>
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

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>{copy.transport}</Typography>
              <TextField
                size="small"
                type="number"
                value={transportFee}
                onChange={(e) => setTransportFee(e.target.value)}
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

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>{copy.paid}</Typography>
              <TextField
                size="small"
                type="number"
                value={paidTouched ? paidAmount : grandTotal}
                onChange={(e) => {
                  setPaidTouched(true);
                  setPaidAmount(e.target.value);
                }}
                onBlur={() => {
                  if (paidTouched && paidAmount === '') {
                    setPaidTouched(false);
                  }
                }}
                inputProps={{ min: 0, max: grandTotal, style: { textAlign: 'right', fontVariantNumeric: 'tabular-nums' } }}
                sx={{ width: 120 }}
              />
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" sx={{ color: dueAmount > 0 ? 'error.main' : 'text.secondary', fontWeight: dueAmount > 0 ? 600 : 400 }}>
                {copy.due}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: dueAmount > 0 ? 'error.main' : 'text.primary',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {formatTaka(dueAmount)}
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
                      <TableCell sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>#{inv.id}</TableCell>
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
                          onClick={() => openMousumiMemo(inv, shops)}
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
