import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, FormControl, Grid, InputLabel,
  MenuItem, Paper, Select, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import axios from 'axios';
import { translations } from '../translations';
import { formatNumber } from '../lib/format';

export default function CompanyReturns({ lang = 'bn', userName = 'Super Admin' }) {
  const [products, setProducts] = useState([]);
  const [reports, setReports] = useState({ summary: {}, dispatches_history: [] });
  const [alert, setAlert] = useState({ type: '', msg: '' });
  const [form, setForm] = useState({
    company_name: '',
    product_id: '',
    quantity_sent: 1,
    reference_no: '',
    remarks: '',
    dispatched_by: userName,
  });

  const t = (key) => translations[lang]?.[key] || translations.en?.[key] || key;

  const copy = lang === 'bn'
    ? {
        title: 'কোম্পানি / সাপ্লায়ার রিটার্ন',
        availableDamaged: 'মজুদ ড্যামেজ',
        historyTitle: 'কোম্পানিতে প্রেরণের ইতিহাস',
        colDate: 'তারিখ',
        colSupplier: 'সাপ্লায়ার / কোম্পানি',
        colProduct: 'পণ্য',
        colSent: 'প্রেরিত পরিমাণ',
        colRef: 'রেফারেন্স',
        colBy: 'প্রেরণকারী',
        noDispatches: 'কোম্পানিতে পাঠানোর কোনো রেকর্ড নেই।',
        success: (rem) => `সাপ্লায়ারকে ড্যামেজ সফলভাবে পাঠানো হয়েছে। অবশিষ্ট ড্যামেজ স্টক: ${rem}`,
        failed: 'সাপ্লায়ারকে পাঠানো যায়নি।',
      }
    : {
        title: 'Company / Supplier Returns',
        availableDamaged: 'Available Damaged',
        historyTitle: 'Company Dispatches History',
        colDate: 'Date',
        colSupplier: 'Supplier / Company',
        colProduct: 'Product',
        colSent: 'Quantity Sent',
        colRef: 'Reference',
        colBy: 'Dispatched By',
        noDispatches: 'No dispatch records found.',
        success: (rem) => `Dispatched to company successfully. Remaining Damaged Stock: ${rem}`,
        failed: 'Failed to dispatch.',
      };

  const loadData = useCallback(async () => {
    try {
      const [prodRes, repRes] = await Promise.all([
        axios.get('/api/damage/products'),
        axios.get('/api/damage/reports'),
      ]);
      setProducts(prodRes.data || []);
      setReports(repRes.data || { summary: {}, dispatches_history: [] });
    } catch (err) {
      console.error('Failed to load company returns data', err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert({ type: '', msg: '' });
    try {
      const res = await axios.post('/api/damage/dispatch-company', null, { params: form });
      setAlert({ type: 'success', msg: copy.success(res.data.remaining_damaged_stock) });
      setForm({ ...form, company_name: '', quantity_sent: 1, reference_no: '', remarks: '' });
      loadData();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.detail || copy.failed });
    }
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: 'text.primary' }}>
        {copy.title}
      </Typography>

      {alert.msg && (
        <Alert severity={alert.type} sx={{ mb: 3 }} onClose={() => setAlert({ type: '', msg: '' })}>
          {alert.msg}
        </Alert>
      )}

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6}>
          <Card variant="outlined" sx={{ borderRadius: 2, borderLeft: '4px solid', borderLeftColor: 'error.main' }}>
            <CardContent>
              <Typography color="text.secondary" variant="subtitle2" sx={{ fontWeight: 600 }}>
                {t('damaged_stock')}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'error.main', mt: 1, fontVariantNumeric: 'tabular-nums' }}>
                {formatNumber(reports.summary?.pending_damaged_stock || 0)} {t('pcs')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6}>
          <Card variant="outlined" sx={{ borderRadius: 2, borderLeft: '4px solid', borderLeftColor: 'primary.main' }}>
            <CardContent>
              <Typography color="text.secondary" variant="subtitle2" sx={{ fontWeight: 600 }}>
                {t('dispatched_stock')}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main', mt: 1, fontVariantNumeric: 'tabular-nums' }}>
                {formatNumber(reports.summary?.total_damaged_dispatched || 0)} {t('pcs')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 3.5 }, borderRadius: 2, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2.5, fontWeight: 700, color: 'text.primary' }}>
          {t('dispatch_supplier')}
        </Typography>
        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={2.5}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                size="small"
                label={t('supplier_name')}
                required
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth size="small" required>
                <InputLabel id="cr-product-label">{t('select_damaged_prod')}</InputLabel>
                <Select
                  labelId="cr-product-label"
                  value={form.product_id}
                  label={t('select_damaged_prod')}
                  onChange={(e) => setForm({ ...form, product_id: e.target.value })}
                >
                  {products.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name} [{p.sku}] - {copy.availableDamaged}: {p.damaged_stock} {t('pcs')}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                size="small"
                label={t('quantity_dispatch')}
                type="number"
                required
                inputProps={{ min: 1 }}
                value={form.quantity_sent}
                onChange={(e) => setForm({ ...form, quantity_sent: parseInt(e.target.value, 10) || 0 })}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                size="small"
                label={t('reference_no')}
                value={form.reference_no}
                onChange={(e) => setForm({ ...form, reference_no: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                size="small"
                label={t('dispatched_by')}
                value={form.dispatched_by}
                onChange={(e) => setForm({ ...form, dispatched_by: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                multiline
                rows={2}
                label={t('remarks')}
                value={form.remarks}
                onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <Button type="submit" variant="contained" color="secondary" sx={{ px: 4, py: 1, fontWeight: 600 }}>
                {t('submit_dispatch')}
              </Button>
            </Grid>
          </Grid>
        </Box>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <Box sx={{ px: 2.5, py: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem' }}>
            {copy.historyTitle}
          </Typography>
        </Box>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colDate}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colSupplier}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colProduct}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colSent}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colRef}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colBy}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(reports.dispatches_history || []).length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    {copy.noDispatches}
                  </TableCell>
                </TableRow>
              ) : (
                reports.dispatches_history.map((d, idx) => (
                  <TableRow key={d.id || idx} hover>
                    <TableCell>{new Date(d.dispatch_date || d.created_at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{d.company_name}</TableCell>
                    <TableCell>{d.product_name}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'primary.main' }}>{formatNumber(d.quantity_sent)}</TableCell>
                    <TableCell>{d.reference_no || '-'}</TableCell>
                    <TableCell>{d.dispatched_by}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
