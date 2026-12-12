import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, TextField, Button, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, MenuItem, Select,
  FormControl, InputLabel, Card, CardContent, Tabs, Tab, Alert, Chip, Divider
} from '@mui/material';
import axios from 'axios';

export default function DamageManagement() {
  const [activeTab, setActiveTab] = useState(0);
  const [products, setProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [reports, setReports] = useState({ summary: {}, returns_history: [], dispatches_history: [] });
  const [alert, setAlert] = useState({ type: '', msg: '' });

  // Damage Return Form
  const [returnForm, setReturnForm] = useState({
    shop_id: '',
    product_id: '',
    damaged_quantity: 1,
    reason: '',
    remarks: '',
    received_by: 'Super Admin'
  });

  // Company Return Form
  const [dispatchForm, setDispatchForm] = useState({
    company_name: '',
    product_id: '',
    quantity_sent: 1,
    reference_no: '',
    remarks: '',
    dispatched_by: 'Super Admin'
  });

  const loadData = async () => {
    try {
      const [prodRes, shopRes, repRes] = await Promise.all([
        axios.get('/api/damage/products'),
        axios.get('/api/shops'),
        axios.get('/api/damage/reports')
      ]);
      setProducts(prodRes.data);
      setShops(shopRes.data);
      setReports(repRes.data);
    } catch (err) {
      console.error("Failed to load damage management data", err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    setAlert({ type: '', msg: '' });
    try {
      const res = await axios.post('/api/damage/return-entry', null, { params: returnForm });
      setAlert({ type: 'success', msg: `Damage return recorded successfully. New Damaged Stock: ${res.data.new_damaged_stock}` });
      setReturnForm({ ...returnForm, damaged_quantity: 1, reason: '', remarks: '' });
      loadData();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.detail || "Failed to record return" });
    }
  };

  const handleDispatchSubmit = async (e) => {
    e.preventDefault();
    setAlert({ type: '', msg: '' });
    try {
      const res = await axios.post('/api/damage/dispatch-company', null, { params: dispatchForm });
      setAlert({ type: 'success', msg: `Dispatched to company successfully. Remaining Damaged Stock: ${res.data.remaining_damaged_stock}` });
      setDispatchForm({ ...dispatchForm, company_name: '', quantity_sent: 1, reference_no: '', remarks: '' });
      loadData();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.detail || "Failed to dispatch" });
    }
  };

  const selectedDispatchProd = products.find(p => p.id === dispatchForm.product_id);

  return (
    <Box sx={{ p: 1 }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: '#0f172a', letterSpacing: '-0.5px' }}>
        Damage & Return Management
      </Typography>

      {alert.msg && (
        <Alert severity={alert.type} sx={{ mb: 3 }} onClose={() => setAlert({ type: '', msg: '' })}>
          {alert.msg}
        </Alert>
      )}

      {/* Stock Quantity Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0', borderLeft: '4px solid #10b981' }}>
            <CardContent>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600 }}>Total Sellable Stock</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#15803d', mt: 1 }}>
                {products.reduce((acc, p) => acc + p.sellable_stock, 0)} Pcs
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0', borderLeft: '4px solid #ef4444' }}>
            <CardContent>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600 }}>Current Damaged Stock</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#b91c1c', mt: 1 }}>
                {reports.summary?.pending_damaged_stock || 0} Pcs
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0', borderLeft: '4px solid #0284c7' }}>
            <CardContent>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600 }}>Total Dispatched to Company</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#0369a1', mt: 1 }}>
                {reports.summary?.total_damaged_dispatched || 0} Pcs
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper sx={{ mb: 3, borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <Tabs value={activeTab} onChange={(e, val) => setActiveTab(val)} indicatorColor="primary" textColor="primary" sx={{ borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
          <Tab label="1. Shop Damage Return" sx={{ fontWeight: 600 }} />
          <Tab label="2. Return to Supplier" sx={{ fontWeight: 600 }} />
          <Tab label="3. Damaged Inventory" sx={{ fontWeight: 600 }} />
          <Tab label="4. Audit Reports" sx={{ fontWeight: 600 }} />
        </Tabs>
      </Paper>

      {/* TAB 0: SHOP DAMAGE RETURN ENTRY */}
      {activeTab === 0 && (
        <Paper sx={{ p: 4, borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
          <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: '#0f172a' }}>Record Shop Damage Return</Typography>
          <Box component="form" onSubmit={handleReturnSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>Select Shop / Customer</InputLabel>
                  <Select
                    value={returnForm.shop_id}
                    label="Select Shop / Customer"
                    onChange={(e) => setReturnForm({ ...returnForm, shop_id: e.target.value })}
                  >
                    {shops.map(s => (
                      <MenuItem key={s.id} value={s.id}>{s.name} ({s.phone})</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>Select Product</InputLabel>
                  <Select
                    value={returnForm.product_id}
                    label="Select Product"
                    onChange={(e) => setReturnForm({ ...returnForm, product_id: e.target.value })}
                  >
                    {products.map(p => (
                      <MenuItem key={p.id} value={p.id}>{p.name} [{p.sku}] - Current Damaged: {p.damaged_stock}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Damaged Quantity"
                  type="number"
                  required
                  value={returnForm.damaged_quantity}
                  onChange={(e) => setReturnForm({ ...returnForm, damaged_quantity: parseInt(e.target.value) || 0 })}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Reason for Damage / Defect"
                  required
                  value={returnForm.reason}
                  onChange={(e) => setReturnForm({ ...returnForm, reason: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Received By"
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
                  label="Additional Remarks / Notes"
                  value={returnForm.remarks}
                  onChange={(e) => setReturnForm({ ...returnForm, remarks: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <Button type="submit" variant="contained" color="primary" sx={{ px: 4, py: 1, fontWeight: 600 }}>
                  Submit Damage Return Entry
                </Button>
              </Grid>
            </Grid>
          </Box>
        </Paper>
      )}

      {/* TAB 1: COMPANY RETURN DISPATCH */}
      {activeTab === 1 && (
        <Paper sx={{ p: 4, borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
          <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: '#0f172a' }}>Dispatch Damaged Stock to Manufacturer / Supplier</Typography>
          <Box component="form" onSubmit={handleDispatchSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  size="small"
                  label="Supplier / Company Name"
                  required
                  value={dispatchForm.company_name}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, company_name: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} md={6}>

                <FormControl fullWidth size="small" required>
                  <InputLabel>Select Damaged Product</InputLabel>
                  <Select
                    value={dispatchForm.product_id}
                    label="Select Damaged Product"
                    onChange={(e) => setDispatchForm({ ...dispatchForm, product_id: e.target.value })}
                  >
                    {products.map(p => (
                      <MenuItem key={p.id} value={p.id}>
                        {p.name} [{p.sku}] - Available Damaged: {p.damaged_stock} Pcs
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Quantity to Dispatch"
                  type="number"
                  required
                  value={dispatchForm.quantity_sent}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, quantity_sent: parseInt(e.target.value) || 0 })}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Reference / Memo No."
                  value={dispatchForm.reference_no}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, reference_no: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Dispatched By"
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
                  label="Remarks"
                  value={dispatchForm.remarks}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, remarks: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <Button type="submit" variant="contained" color="secondary" sx={{ px: 4, py: 1, fontWeight: 600 }}>
                  Dispatch to Supplier
                </Button>
              </Grid>
            </Grid>
          </Box>
        </Paper>
      )}

      {/* TAB 2: DAMAGED STOCK INVENTORY */}
      {activeTab === 2 && (
        <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
          <Table>
            <TableHead sx={{ backgroundColor: '#f8fafc' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Product ID</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Product Name</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569' }}>SKU</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569' }} align="right">Sellable Stock</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569' }} align="right">Damaged Stock</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569' }} align="right">Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>#{p.id}</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: '#0f172a' }}>{p.name}</TableCell>
                  <TableCell><code style={{ color: '#0284c7', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>{p.sku}</code></TableCell>
                  <TableCell align="right">
                    <Chip label={`${p.sellable_stock} Pcs`} size="small" variant="outlined" color="success" />
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: p.damaged_stock > 0 ? '#b91c1c' : '#64748b' }}>
                    {p.damaged_stock} Pcs
                  </TableCell>
                  <TableCell align="right">
                    {p.damaged_stock > 0 ? (
                      <Chip label="Requires Return" size="small" color="error" />
                    ) : (
                      <Chip label="Optimal" size="small" color="success" variant="outlined" />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* TAB 3: REPORTS & AUDIT HISTORY */}
      {activeTab === 3 && (
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Paper sx={{ p: 3, borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0', mb: 3 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: '#0f172a' }}>Shop Damage Returns History</Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead sx={{ backgroundColor: '#f8fafc' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Shop Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Quantity</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Reason</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Received By</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {reports.returns_history?.length === 0 ? (
                      <TableRow><TableCell colSpan={6} align="center">No return records found.</TableCell></TableRow>
                    ) : (
                      reports.returns_history?.map((r, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{new Date(r.return_date || r.created_at).toLocaleDateString()}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{r.shop_name}</TableCell>
                          <TableCell>{r.product_name}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: '#b91c1c' }}>{r.damaged_quantity}</TableCell>
                          <TableCell>{r.reason}</TableCell>
                          <TableCell>{r.received_by}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>

            <Paper sx={{ p: 3, borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: '#0f172a' }}>Company Dispatches History</Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead sx={{ backgroundColor: '#f8fafc' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Supplier Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Quantity Sent</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Reference</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Dispatched By</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {reports.dispatches_history?.length === 0 ? (
                      <TableRow><TableCell colSpan={6} align="center">No dispatch records found.</TableCell></TableRow>
                    ) : (
                      reports.dispatches_history?.map((d, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{new Date(d.dispatch_date || d.created_at).toLocaleDateString()}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{d.company_name}</TableCell>
                          <TableCell>{d.product_name}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: '#0369a1' }}>{d.quantity_sent}</TableCell>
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
