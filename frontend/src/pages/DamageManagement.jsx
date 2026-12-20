import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Paper, Grid, TextField, Button, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, MenuItem, Select,
  FormControl, InputLabel, Card, CardContent, Tabs, Tab, Alert, Chip,
} from '@mui/material';
import axios from 'axios';
import { translations } from '../translations';
import { formatNumber } from '../lib/format';

export default function DamageManagement({ lang = 'bn', userName = 'Super Admin', userRole = 'Super Admin' }) {
  const isAdmin = userRole === 'Super Admin';
  const [activeTab, setActiveTab] = useState(0);
  const [products, setProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [reports, setReports] = useState({ summary: {}, returns_history: [], dispatches_history: [] });
  const [alert, setAlert] = useState({ type: '', msg: '' });

  const t = (key) => translations[lang]?.[key] || translations.en?.[key] || key;

  const copy = lang === 'bn'
    ? {
        title: 'ড্যামেজ ও রিটার্ন ব্যবস্থাপনা',
        tab1: '১. দোকান/ক্রেতা রিটার্ন',
        tab2: '২. সাপ্লায়ারকে ফেরত',
        tab3: '৩. ড্যামেজ ইনভেন্টরি',
        tab4: '৪. অডিট রিপোর্ট',
        selectParty: 'দোকান / ক্রেতা নির্বাচন করুন',
        shopPrefix: 'দোকান',
        customerPrefix: 'ক্রেতা',
        currentDamaged: 'বর্তমান ড্যামেজ',
        availableDamaged: 'মজুদ ড্যামেজ',
        colId: 'আইডি',
        colProduct: 'পণ্যের নাম',
        colSku: 'এসকেইউ (SKU)',
        colSellable: 'বিক্রয়যোগ্য স্টক',
        colDamaged: 'ড্যামেজ স্টক',
        colStatus: 'স্ট্যাটাস',
        requiresReturn: 'ফেরত পাঠানো প্রয়োজন',
        optimal: 'স্বাভাবিক',
        returnsTitle: 'দোকান/ক্রেতা ড্যামেজ রিটার্ন ইতিহাস',
        dispatchesTitle: 'কোম্পানিতে প্রেরণের ইতিহাস',
        colDate: 'তারিখ',
        colParty: 'দোকান / ক্রেতা',
        colQty: 'পরিমাণ',
        colReason: 'কারণ',
        colReceivedBy: 'গ্রহণকারী',
        colSupplier: 'সাপ্লায়ার',
        colSent: 'প্রেরিত',
        colRef: 'রেফারেন্স',
        colDispatchedBy: 'প্রেরণকারী',
        noReturns: 'কোনো ড্যামেজ রিটার্ন রেকর্ড নেই।',
        noDispatches: 'কোম্পানিতে পাঠানোর কোনো রেকর্ড নেই।',
        returnSuccess: (qty) => `ড্যামেজ রিটার্ন সফলভাবে সংরক্ষিত হয়েছে। নতুন ড্যামেজ স্টক: ${qty}`,
        dispatchSuccess: (qty) => `সাপ্লায়ারকে ড্যামেজ সফলভাবে পাঠানো হয়েছে। অবশিষ্ট ড্যামেজ স্টক: ${qty}`,
        returnFailed: 'ড্যামেজ রিটার্ন সেভ করা যায়নি।',
        dispatchFailed: 'সাপ্লায়ারকে ডিসপ্যাচ করা যায়নি।',
      }
    : {
        title: 'Damage & Return Management',
        tab1: '1. Shop / Customer Return',
        tab2: '2. Return to Supplier',
        tab3: '3. Damaged Inventory',
        tab4: '4. Audit Reports',
        selectParty: 'Select Shop / Customer',
        shopPrefix: 'Shop',
        customerPrefix: 'Customer',
        currentDamaged: 'Current Damaged',
        availableDamaged: 'Available Damaged',
        colId: 'ID',
        colProduct: 'Product Name',
        colSku: 'SKU',
        colSellable: 'Sellable Stock',
        colDamaged: 'Damaged Stock',
        colStatus: 'Status',
        requiresReturn: 'Requires Return',
        optimal: 'Optimal',
        returnsTitle: 'Shop / Customer Damage Returns History',
        dispatchesTitle: 'Company Dispatches History',
        colDate: 'Date',
        colParty: 'Shop / Customer',
        colQty: 'Quantity',
        colReason: 'Reason',
        colReceivedBy: 'Received By',
        colSupplier: 'Supplier Name',
        colSent: 'Quantity Sent',
        colRef: 'Reference',
        colDispatchedBy: 'Dispatched By',
        noReturns: 'No return records found.',
        noDispatches: 'No dispatch records found.',
        returnSuccess: (qty) => `Damage return recorded successfully. New Damaged Stock: ${qty}`,
        dispatchSuccess: (qty) => `Dispatched to company successfully. Remaining Damaged Stock: ${qty}`,
        returnFailed: 'Failed to record return.',
        dispatchFailed: 'Failed to dispatch.',
      };

  const [returnForm, setReturnForm] = useState({
    party_key: '',
    product_id: '',
    damaged_quantity: 1,
    reason: '',
    remarks: '',
    received_by: userName,
  });

  const [dispatchForm, setDispatchForm] = useState({
    company_name: '',
    product_id: '',
    quantity_sent: 1,
    reference_no: '',
    remarks: '',
    dispatched_by: userName,
  });

  const loadData = useCallback(async () => {
    try {
      const [prodRes, shopRes, custRes, repRes] = await Promise.all([
        axios.get('/api/damage/products'),
        axios.get('/api/shops'),
        axios.get('/api/customers').catch(() => ({ data: [] })),
        axios.get('/api/damage/reports'),
      ]);
      setProducts(prodRes.data || []);
      setShops(shopRes.data || []);
      setCustomers(custRes.data || []);
      setReports(repRes.data || { summary: {}, returns_history: [], dispatches_history: [] });
    } catch (err) {
      console.error('Failed to load damage management data', err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    setAlert({ type: '', msg: '' });
    const [kind, rawId] = String(returnForm.party_key || '').split(':');
    const params = {
      product_id: returnForm.product_id,
      damaged_quantity: returnForm.damaged_quantity,
      reason: returnForm.reason,
      received_by: returnForm.received_by,
      remarks: returnForm.remarks,
    };
    if (kind === 'shop') params.shop_id = Number(rawId);
    if (kind === 'customer') params.customer_id = Number(rawId);

    try {
      const res = await axios.post('/api/damage/return-entry', null, { params });
      setAlert({ type: 'success', msg: copy.returnSuccess(res.data.new_damaged_stock) });
      setReturnForm({ ...returnForm, damaged_quantity: 1, reason: '', remarks: '' });
      loadData();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.detail || copy.returnFailed });
    }
  };

  const handleDispatchSubmit = async (e) => {
    e.preventDefault();
    setAlert({ type: '', msg: '' });
    try {
      const res = await axios.post('/api/damage/dispatch-company', null, { params: dispatchForm });
      setAlert({ type: 'success', msg: copy.dispatchSuccess(res.data.remaining_damaged_stock) });
      setDispatchForm({ ...dispatchForm, company_name: '', quantity_sent: 1, reference_no: '', remarks: '' });
      loadData();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.detail || copy.dispatchFailed });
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

      {/* Stock Quantity Summary Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card variant="outlined" sx={{ borderRadius: 2, borderLeft: '4px solid', borderLeftColor: 'success.main' }}>
            <CardContent>
              <Typography color="text.secondary" variant="subtitle2" sx={{ fontWeight: 600 }}>
                {t('sellable_stock')}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'success.main', mt: 1, fontVariantNumeric: 'tabular-nums' }}>
                {formatNumber(products.reduce((acc, p) => acc + Number(p.sellable_stock || 0), 0))} {t('pcs')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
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
        <Grid item xs={12} md={4}>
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

      <Paper variant="outlined" sx={{ mb: 3, borderRadius: 2, overflow: 'hidden' }}>
        <Tabs
          value={activeTab}
          onChange={(_, val) => setActiveTab(val)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          sx={{
            borderBottom: 1,
            borderColor: 'divider',
            bgcolor: 'background.paper',
            '& .MuiTab-root': { fontWeight: 600, minHeight: 48 },
          }}
        >
          <Tab label={copy.tab1} />
          {isAdmin && <Tab label={copy.tab2} />}
          <Tab label={copy.tab3} />
          <Tab label={copy.tab4} />
        </Tabs>
      </Paper>

      {/* TAB 0: SHOP / CUSTOMER DAMAGE RETURN ENTRY */}
      {activeTab === 0 && (
        <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 }, borderRadius: 2 }}>
          <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: 'text.primary' }}>
            {t('record_shop_return')}
          </Typography>
          <Box component="form" onSubmit={handleReturnSubmit}>
            <Grid container spacing={2.5}>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth size="small" required>
                  <InputLabel id="damage-party-label">{copy.selectParty}</InputLabel>
                  <Select
                    labelId="damage-party-label"
                    value={returnForm.party_key}
                    label={copy.selectParty}
                    onChange={(e) => setReturnForm({ ...returnForm, party_key: e.target.value })}
                  >
                    {shops.map((s) => (
                      <MenuItem key={`shop:${s.id}`} value={`shop:${s.id}`}>
                        [{copy.shopPrefix}] {s.name} {s.phone ? `(${s.phone})` : ''}
                      </MenuItem>
                    ))}
                    {customers.map((c) => (
                      <MenuItem key={`customer:${c.id}`} value={`customer:${c.id}`}>
                        [{copy.customerPrefix}] {c.name} {c.phone ? `(${c.phone})` : ''}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth size="small" required>
                  <InputLabel id="damage-product-label">{t('select_product')}</InputLabel>
                  <Select
                    labelId="damage-product-label"
                    value={returnForm.product_id}
                    label={t('select_product')}
                    onChange={(e) => setReturnForm({ ...returnForm, product_id: e.target.value })}
                  >
                    {products.map((p) => (
                      <MenuItem key={p.id} value={p.id}>
                        {p.name} [{p.sku}] - {copy.currentDamaged}: {p.damaged_stock}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label={t('damaged_quantity')}
                  type="number"
                  required
                  inputProps={{ min: 1 }}
                  value={returnForm.damaged_quantity}
                  onChange={(e) => setReturnForm({ ...returnForm, damaged_quantity: parseInt(e.target.value, 10) || 0 })}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label={t('reason')}
                  required
                  value={returnForm.reason}
                  onChange={(e) => setReturnForm({ ...returnForm, reason: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label={t('received_by')}
                  value={returnForm.received_by}
                  onChange={(e) => setReturnForm({ ...returnForm, received_by: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  size="small"
                  multiline
                  rows={2}
                  label={t('remarks')}
                  value={returnForm.remarks}
                  onChange={(e) => setReturnForm({ ...returnForm, remarks: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <Button type="submit" variant="contained" color="primary" sx={{ px: 4, py: 1, fontWeight: 600 }}>
                  {t('submit_return')}
                </Button>
              </Grid>
            </Grid>
          </Box>
        </Paper>
      )}

      {/* TAB 1: COMPANY RETURN DISPATCH */}
      {isAdmin && activeTab === 1 && (
        <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 }, borderRadius: 2 }}>
          <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: 'text.primary' }}>
            {t('dispatch_supplier')}
          </Typography>
          <Box component="form" onSubmit={handleDispatchSubmit}>
            <Grid container spacing={2.5}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  size="small"
                  label={t('supplier_name')}
                  required
                  value={dispatchForm.company_name}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, company_name: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth size="small" required>
                  <InputLabel id="dispatch-product-label">{t('select_damaged_prod')}</InputLabel>
                  <Select
                    labelId="dispatch-product-label"
                    value={dispatchForm.product_id}
                    label={t('select_damaged_prod')}
                    onChange={(e) => setDispatchForm({ ...dispatchForm, product_id: e.target.value })}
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
                  value={dispatchForm.quantity_sent}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, quantity_sent: parseInt(e.target.value, 10) || 0 })}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label={t('reference_no')}
                  value={dispatchForm.reference_no}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, reference_no: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label={t('dispatched_by')}
                  value={dispatchForm.dispatched_by}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, dispatched_by: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  size="small"
                  multiline
                  rows={2}
                  label={t('remarks')}
                  value={dispatchForm.remarks}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, remarks: e.target.value })}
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
      )}

      {/* DAMAGED STOCK INVENTORY */}
      {activeTab === (isAdmin ? 2 : 1) && (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>{copy.colId}</TableCell>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>{copy.colProduct}</TableCell>
                <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>{copy.colSku}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600, color: 'text.secondary' }}>{copy.colSellable}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600, color: 'text.secondary' }}>{copy.colDamaged}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600, color: 'text.secondary' }}>{copy.colStatus}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>#{p.id}</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>{p.name}</TableCell>
                  <TableCell>
                    <Box
                      component="code"
                      sx={{
                        fontFamily: 'monospace',
                        fontSize: '0.8125rem',
                        color: 'primary.main',
                        bgcolor: 'action.hover',
                        px: 1,
                        py: 0.25,
                        borderRadius: 1,
                      }}
                    >
                      {p.sku}
                    </Box>
                  </TableCell>
                  <TableCell align="right">
                    <Chip label={`${formatNumber(p.sellable_stock)} ${t('pcs')}`} size="small" variant="outlined" color="success" />
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: p.damaged_stock > 0 ? 'error.main' : 'text.secondary' }}>
                    {formatNumber(p.damaged_stock)} {t('pcs')}
                  </TableCell>
                  <TableCell align="right">
                    {p.damaged_stock > 0 ? (
                      <Chip label={copy.requiresReturn} size="small" color="error" />
                    ) : (
                      <Chip label={copy.optimal} size="small" color="success" variant="outlined" />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* REPORTS & AUDIT HISTORY */}
      {activeTab === (isAdmin ? 3 : 2) && (
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: 'text.primary' }}>
                {copy.returnsTitle}
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colDate}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colParty}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colProduct}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colQty}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colReason}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colReceivedBy}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(reports.returns_history || []).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                          {copy.noReturns}
                        </TableCell>
                      </TableRow>
                    ) : (
                      reports.returns_history.map((r, idx) => (
                        <TableRow key={r.id || idx}>
                          <TableCell>{new Date(r.return_date || r.created_at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{r.shop_name}</TableCell>
                          <TableCell>{r.product_name}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: 'error.main' }}>{formatNumber(r.damaged_quantity)}</TableCell>
                          <TableCell>{r.reason}</TableCell>
                          <TableCell>{r.received_by}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>

            <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: 'text.primary' }}>
                {copy.dispatchesTitle}
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colDate}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colSupplier}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colProduct}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colSent}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colRef}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colDispatchedBy}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(reports.dispatches_history || []).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                          {copy.noDispatches}
                        </TableCell>
                      </TableRow>
                    ) : (
                      reports.dispatches_history.map((d, idx) => (
                        <TableRow key={d.id || idx}>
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
          </Grid>
        </Grid>
      )}
    </Box>
  );
}
