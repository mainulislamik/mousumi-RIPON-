import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControl, Grid, IconButton, InputLabel, MenuItem, Paper, Select, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField,
  Tooltip, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import axios from 'axios';
import { formatNumber, formatTaka } from '../lib/format';

export default function PurchaseBills({ lang = 'bn' }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [bills, setBills] = useState([]);
  const [products, setProducts] = useState([]);
  const [alert, setAlert] = useState({ type: '', msg: '' });
  const [selectedBill, setSelectedBill] = useState(null);

  const [supplierName, setSupplierName] = useState('');
  const [billNo, setBillNo] = useState('');
  const [notes, setNotes] = useState('');
  const [pickProductId, setPickProductId] = useState('');
  const [pickQty, setPickQty] = useState('1');
  const [pickCost, setPickCost] = useState('');
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  const copy = lang === 'bn'
    ? {
        title: 'ক্রয় বিল ও স্টক ইন',
        newBill: 'নতুন ক্রয় বিল তৈরি করুন',
        supplier: 'সাপ্লায়ার / কোম্পানির নাম *',
        billNo: 'বিল / চালান নং',
        notes: 'নোট (ঐচ্ছিক)',
        selectProduct: 'পণ্য নির্বাচন করুন',
        qty: 'পরিমাণ',
        unitCost: 'ক্রয়মূল্য (প্রতি পিস)',
        addLine: 'আইটেম যোগ করুন',
        colProduct: 'পণ্য',
        colQty: 'পরিমাণ',
        colCost: 'দর',
        colTotal: 'মোট',
        submit: 'ক্রয় বিল সংরক্ষণ ও স্টক যোগ করুন',
        historyTitle: 'ক্রয় বিলের ইতিহাস',
        colDate: 'তারিখ',
        colBillNo: 'বিল নং',
        colSupplier: 'সাপ্লায়ার',
        colItems: 'পণ্যসমূহ',
        colAmount: 'মোট টাকা',
        colAction: 'অ্যাকশন',
        details: 'বিস্তারিত',
        close: 'বন্ধ করুন',
        empty: 'এখনও কোনো ক্রয় বিল নেই।',
        totalBills: 'মোট ক্রয় বিল',
        totalSpend: 'মোট ক্রয় মূল্য',
        pieces: 'পিস',
        saveSuccess: 'ক্রয় বিল সংরক্ষিত হয়েছে এবং পণ্যের স্টক বৃদ্ধি পেয়েছে!',
        saveFailed: 'ক্রয় বিল সংরক্ষণ করা যায়নি।',
        missingFields: 'সাপ্লায়ারের নাম এবং কমপক্ষে একটি পণ্য যোগ করুন।',
        invalidLine: 'সঠিক পণ্য, পরিমাণ (১+) ও ক্রয়মূল্য দিন।',
      }
    : {
        title: 'Purchase Bills & Stock In',
        newBill: 'Record New Purchase Bill',
        supplier: 'Supplier / Company Name *',
        billNo: 'Bill / Challan No.',
        notes: 'Notes (Optional)',
        selectProduct: 'Select Product',
        qty: 'Qty',
        unitCost: 'Unit Cost (৳)',
        addLine: 'Add Item',
        colProduct: 'Product',
        colQty: 'Qty',
        colCost: 'Unit Cost',
        colTotal: 'Total',
        submit: 'Save Purchase Bill & Add Stock',
        historyTitle: 'Purchase Bills History',
        colDate: 'Date',
        colBillNo: 'Bill #',
        colSupplier: 'Supplier',
        colItems: 'Items',
        colAmount: 'Total Amount',
        colAction: 'Action',
        details: 'Details',
        close: 'Close',
        empty: 'No purchase bills recorded yet.',
        totalBills: 'Total Purchase Bills',
        totalSpend: 'Total Purchase Amount',
        pieces: 'pcs',
        saveSuccess: 'Purchase bill saved and sellable stock updated!',
        saveFailed: 'Failed to save purchase bill.',
        missingFields: 'Supplier name and at least one item are required.',
        invalidLine: 'Select a product, positive quantity, and valid cost.',
      };

  const loadData = useCallback(async () => {
    try {
      const [billsRes, prodRes] = await Promise.all([
        axios.get('/api/purchase-bills'),
        axios.get('/api/damage/products'),
      ]);
      setBills(billsRes.data || []);
      setProducts(prodRes.data || []);
    } catch (err) {
      console.error('Failed to load purchase bills', err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectProduct = (pid) => {
    setPickProductId(pid);
    const prod = products.find((p) => p.id === pid);
    if (prod) {
      setPickCost(String(prod.cost ?? prod.price ?? 0));
    }
  };

  const handleAddLine = () => {
    const prod = products.find((p) => p.id === pickProductId);
    const qty = parseInt(pickQty, 10);
    const cost = parseFloat(pickCost);
    if (!prod || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(cost) || cost < 0) {
      setAlert({ type: 'error', msg: copy.invalidLine });
      return;
    }
    const existing = items.find((i) => i.product_id === prod.id);
    if (existing) {
      setItems(items.map((i) => (
        i.product_id === prod.id ? { ...i, quantity: i.quantity + qty, unit_cost: cost } : i
      )));
    } else {
      setItems([...items, { product_id: prod.id, name: prod.name, sku: prod.sku, quantity: qty, unit_cost: cost }]);
    }
    setPickProductId('');
    setPickQty('1');
    setPickCost('');
    setAlert({ type: '', msg: '' });
  };

  const billTotal = items.reduce((sum, i) => sum + i.quantity * i.unit_cost, 0);
  const totalSpendAll = bills.reduce((sum, b) => sum + Number(b.total_amount || 0), 0);

  const handleSaveBill = async (e) => {
    e.preventDefault();
    if (!supplierName.trim() || items.length === 0) {
      setAlert({ type: 'error', msg: copy.missingFields });
      return;
    }
    setSaving(true);
    setAlert({ type: '', msg: '' });
    try {
      await axios.post('/api/purchase-bills', {
        supplier_name: supplierName.trim(),
        bill_no: billNo.trim(),
        notes: notes.trim(),
        items: items.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
          unit_cost: i.unit_cost,
        })),
      });
      setSupplierName('');
      setBillNo('');
      setNotes('');
      setItems([]);
      setAlert({ type: 'success', msg: copy.saveSuccess });
      loadData();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setAlert({ type: 'error', msg: typeof detail === 'string' ? detail : copy.saveFailed });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: 'text.primary' }}>
        {copy.title}
      </Typography>

      {alert.msg && (
        <Alert severity={alert.type || 'info'} sx={{ mb: 3 }} onClose={() => setAlert({ type: '', msg: '' })}>
          {alert.msg}
        </Alert>
      )}

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                {copy.totalBills}
              </Typography>
              <DescriptionOutlinedIcon fontSize="small" color="primary" />
            </Stack>
            <Typography sx={{ mt: 1, fontSize: '1.5rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              {formatNumber(bills.length)}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} sm={6}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              {copy.totalSpend}
            </Typography>
            <Typography sx={{ mt: 1, fontSize: '1.5rem', fontWeight: 700, color: 'primary.main', fontVariantNumeric: 'tabular-nums' }}>
              {formatTaka(totalSpendAll)}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* New Purchase Bill Form */}
      <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3 }, borderRadius: 2, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2.5, fontWeight: 600 }}>
          {copy.newBill}
        </Typography>
        <Box component="form" onSubmit={handleSaveBill}>
          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid item xs={12} md={5}>
              <TextField
                fullWidth
                size="small"
                label={copy.supplier}
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                required
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                size="small"
                label={copy.billNo}
                value={billNo}
                onChange={(e) => setBillNo(e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                size="small"
                label={copy.notes}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Grid>
          </Grid>

          <Grid container spacing={2} alignItems="center" sx={{ mb: 2 }}>
            <Grid item xs={12} md={5}>
              <FormControl fullWidth size="small">
                <InputLabel id="purchase-prod-label">{copy.selectProduct}</InputLabel>
                <Select
                  labelId="purchase-prod-label"
                  value={pickProductId}
                  label={copy.selectProduct}
                  onChange={(e) => handleSelectProduct(e.target.value)}
                >
                  {products.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name} [{p.sku}] ({formatNumber(p.sellable_stock)} {copy.pieces})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} md={2}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label={copy.qty}
                inputProps={{ min: 1 }}
                value={pickQty}
                onChange={(e) => setPickQty(e.target.value)}
              />
            </Grid>
            <Grid item xs={6} md={3}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label={copy.unitCost}
                inputProps={{ min: 0, step: '0.01' }}
                value={pickCost}
                onChange={(e) => setPickCost(e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={2}>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<AddOutlinedIcon />}
                onClick={handleAddLine}
                sx={{ fontWeight: 600 }}
              >
                {copy.addLine}
              </Button>
            </Grid>
          </Grid>

          {items.length > 0 && (
            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5, mb: 2.5 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>{copy.colProduct}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colQty}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colCost}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colTotal}</TableCell>
                    <TableCell align="center" sx={{ width: 56 }} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.product_id}>
                      <TableCell sx={{ fontWeight: 500 }}>
                        {item.name} ({item.sku})
                      </TableCell>
                      <TableCell align="right">{formatNumber(item.quantity)} {copy.pieces}</TableCell>
                      <TableCell align="right">{formatTaka(item.unit_cost)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>
                        {formatTaka(item.quantity * item.unit_cost)}
                      </TableCell>
                      <TableCell align="center">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setItems(items.filter((i) => i.product_id !== item.product_id))}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} spacing={2}>
            <Typography variant="h6" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              {copy.colAmount}: {formatTaka(billTotal)}
            </Typography>
            <Button type="submit" variant="contained" disabled={saving || items.length === 0} sx={{ fontWeight: 600 }}>
              {copy.submit}
            </Button>
          </Stack>
        </Box>
      </Paper>

      {/* Purchase Bills History */}
      <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <Box sx={{ px: 2.5, py: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>
            {copy.historyTitle}
          </Typography>
        </Box>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colBillNo}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colSupplier}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colItems}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colDate}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colAmount}</TableCell>
                <TableCell align="center" sx={{ fontWeight: 600 }}>{copy.colAction}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {bills.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    {copy.empty}
                  </TableCell>
                </TableRow>
              ) : (
                bills.map((b) => (
                  <TableRow key={b.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{b.bill_no || `#${b.id}`}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{b.supplier_name}</TableCell>
                    <TableCell color="text.secondary">
                      {(b.items || []).length} {lang === 'bn' ? 'টি আইটেম' : 'items'}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                      {b.created_at ? new Date(b.created_at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB') : '—'}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                      {formatTaka(b.total_amount)}
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title={copy.details}>
                        <IconButton size="small" onClick={() => setSelectedBill(b)}>
                          <VisibilityOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={Boolean(selectedBill)} onClose={() => setSelectedBill(null)} maxWidth="sm" fullWidth fullScreen={isMobile}>
        {selectedBill && (
          <>
            <DialogTitle sx={{ fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{selectedBill.supplier_name} ({selectedBill.bill_no || `#${selectedBill.id}`})</span>
              <IconButton size="small" onClick={() => setSelectedBill(null)}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </DialogTitle>
            <DialogContent dividers>
              {selectedBill.notes && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {selectedBill.notes}
                </Typography>
              )}
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colProduct}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colQty}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colCost}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colTotal}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(selectedBill.items || []).map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell>{item.name} ({item.sku})</TableCell>
                        <TableCell align="right">{formatNumber(item.quantity)} {copy.pieces}</TableCell>
                        <TableCell align="right">{formatTaka(item.unit_cost)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>{formatTaka(item.total_cost)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedBill(null)}>{copy.close}</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}
