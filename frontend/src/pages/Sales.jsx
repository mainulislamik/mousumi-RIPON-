import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, Button, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, FormControl, InputLabel, Select, MenuItem, TextField, Alert
} from '@mui/material';
import axios from 'axios';
import { translations } from '../translations';

export default function Sales({ lang = 'bn' }) {
  const [shops, setShops] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedShop, setSelectedShop] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [cart, setCart] = useState([]);
  const [alert, setAlert] = useState({ type: '', msg: '' });

  const t = (key) => translations[lang]?.[key] || translations['en']?.[key] || key;

  useEffect(() => {
    axios.get('/api/shops').then(res => setShops(res.data)).catch(err => console.error(err));
    axios.get('/api/damage/products').then(res => setProducts(res.data)).catch(err => console.error(err));
  }, []);

  const handleAddToCart = () => {
    if (!selectedProduct) return;
    const prod = products.find(p => p.id === parseInt(selectedProduct));
    if (!prod) return;

    // Check if already in cart
    const existing = cart.find(item => item.product_id === prod.id);
    if (existing) {
      setCart(cart.map(item => item.product_id === prod.id ? { ...item, quantity: item.quantity + parseInt(quantity) } : item));
    } else {
      setCart([...cart, { product_id: prod.id, name: prod.name, sku: prod.sku, quantity: parseInt(quantity), price: 2500 }]); // Default price simulation
    }
    setQuantity(1);
  };

  const totalAmount = cart.reduce((acc, curr) => acc + (curr.quantity * curr.price), 0);

  const handleCompleteSale = () => {
    if (!selectedShop) {
      setAlert({ type: 'error', msg: lang === 'bn' ? 'দোকান নির্বাচন করুন।' : 'Please select a shop.' });
      return;
    }
    if (cart.length === 0) {
      setAlert({ type: 'error', msg: lang === 'bn' ? 'কার্টে কোনো পণ্য নেই।' : 'Cart is empty.' });
      return;
    }
    setAlert({ type: 'success', msg: lang === 'bn' ? 'বিক্রি সফলভাবে সম্পন্ন হয়েছে!' : 'Sale completed successfully!' });
    setCart([]);
    setSelectedShop('');
  };

  return (
    <Box sx={{ p: { xs: 1, sm: 2 } }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: '#0f172a' }}>
        {t('sales') || 'Sales & Billing'}
      </Typography>

      {alert.msg && (
        <Alert severity={alert.type} sx={{ mb: 3 }} onClose={() => setAlert({ type: '', msg: '' })}>
          {alert.msg}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 2, mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
              {lang === 'bn' ? 'নতুন বিক্রি এন্ট্রি' : 'New Sale Billing'}
            </Typography>

            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
              <InputLabel>{lang === 'bn' ? 'দোকান / ক্রেতা নির্বাচন করুন' : 'Select Shop'}</InputLabel>
              <Select
                value={selectedShop}
                label={lang === 'bn' ? 'দোকান / ক্রেতা নির্বাচন করুন' : 'Select Shop'}
                onChange={(e) => setSelectedShop(e.target.value)}
              >
                {shops.map(s => (
                  <MenuItem key={s.id} value={s.id}>{s.name} ({s.phone})</MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
              <InputLabel>{lang === 'bn' ? 'পণ্য নির্বাচন করুন' : 'Select Product'}</InputLabel>
              <Select
                value={selectedProduct}
                label={lang === 'bn' ? 'পণ্য নির্বাচন করুন' : 'Select Product'}
                onChange={(e) => setSelectedProduct(e.target.value)}
              >
                {products.map(p => (
                  <MenuItem key={p.id} value={p.id}>{p.name} (SKU: {p.sku}) - {p.sellable_stock} Pcs</MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              size="small"
              type="number"
              label={lang === 'bn' ? 'পরিমাণ' : 'Quantity'}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              sx={{ mb: 2 }}
              inputProps={{ min: 1 }}
            />

            <Button variant="contained" color="primary" fullWidth onClick={handleAddToCart} sx={{ fontWeight: 600 }}>
              {lang === 'bn' ? 'কার্টে যোগ করুন' : 'Add to Cart'}
            </Button>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
              {lang === 'bn' ? 'বর্তমান কার্ট ও বিল' : 'Current Bill & Cart'}
            </Typography>

            <TableContainer sx={{ mb: 2 }}>
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#f8fafc' }}>
                  <TableRow>
                    <TableCell>{lang === 'bn' ? 'পণ্য' : 'Product'}</TableCell>
                    <TableCell align="right">{lang === 'bn' ? 'পরিমাণ' : 'Qty'}</TableCell>
                    <TableCell align="right">{lang === 'bn' ? 'মূল্য' : 'Price'}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {cart.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{item.name}</TableCell>
                      <TableCell align="right">{item.quantity}</TableCell>
                      <TableCell align="right">৳ {item.quantity * item.price}</TableCell>
                    </TableRow>
                  ))}
                  {cart.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} align="center" sx={{ py: 3, color: '#64748b' }}>
                        {lang === 'bn' ? 'কার্ট খালি আছে।' : 'Cart is empty.'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, textAlign: 'right', color: '#0284c7' }}>
              {lang === 'bn' ? 'মোট বিল:' : 'Total Amount:'} ৳ {totalAmount.toLocaleString()}
            </Typography>

            <Button variant="contained" color="success" fullWidth onClick={handleCompleteSale} disabled={cart.length === 0} sx={{ fontWeight: 600 }}>
              {lang === 'bn' ? 'বিক্রি সম্পন্ন করুন (Complete Sale)' : 'Complete Sale'}
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
