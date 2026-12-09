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
      setAlert({ type: 'success', msg: `Damage return recorded! New Damaged Stock: ${res.data.new_damaged_stock}` });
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
      setAlert({ type: 'success', msg: `Dispatched to company! Remaining Damaged Stock: ${res.data.remaining_damaged_stock}` });
      setDispatchForm({ ...dispatchForm, quantity_sent: 1, company_name: '', reference_no: '', remarks: '' });
      loadData();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.detail || "Failed to dispatch" });
    }
  };

  const selectedDispatchProd = products.find(p => p.id === dispatchForm.product_id);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 3, color: '#0f172a' }}>
        🛠️ Damage & Return Management
      </Typography>

      {alert.msg && (
        <Alert severity={alert.type} sx={{ mb: 3 }} onClose={() => setAlert({ type: '', msg: '' })}>
          {alert.msg}
        </Alert>
      )}

      {/* Stock Quantity Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderLeft: '5px solid #10b981', backgroundColor: '#f0fdf4' }}>
            <CardContent>
              <Typography color="textSecondary" variant="subtitle2">Total Sellable / Available Stock</Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#15803d' }}>
                {products.reduce((acc, p) => acc + p.sellable_stock, 0)} Pcs
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderLeft: '5px solid #ef4444', backgroundColor: '#fef2f2' }}>
            <CardContent>
              <Typography color="textSecondary" variant="subtitle2">Current Damaged Stock (Isolated)</Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#b91c1c' }}>
                {reports.summary?.pending_damaged_stock || 0} Pcs
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderLeft: '5px solid #0284c7', backgroundColor: '#f0f9ff' }}>
            <CardContent>
              <Typography color="textSecondary" variant="subtitle2">Total Dispatched to Company</Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#0369a1' }}>
                {reports.summary?.total_damaged_dispatched || 0} Pcs
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper sx={{ mb: 3 }}>
        <Tabs value={activeTab} onChange={(e, val) => setActiveTab(val)} indicatorColor="primary" textColor="primary">
          <Tab label="A. Shop Damage Return Entry" />
          <Tab label="B. Return to Supplier / Company" />
          <Tab label="C. Damage Stock Inventory" />
          <Tab label="D. Reports & Audit History" />
        </Tabs>
      </Paper>

      {/* TAB 0: SHOP DAMAGE RETURN ENTRY */}
      {activeTab === 0 && (
        <Paper sx={{ p: 3, borderRadius: 2 }}>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>Create Damage Return Entry (From Shop)</Typography>
          <Box component="form" onSubmit={handleReturnSubmit}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <FormControl fullWidth size="small" required>
                  <InputLabel>Select Shop</InputLabel>
                  <Select
                    value={returnForm.shop_id}
                    label="Select Shop"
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
                  label="Reason for Damage"
                  required
                  value={returnForm.reason}
                  onChange={(e) => setReturnForm({ ...returnForm, reason: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Received By (Employee/Admin)"
                  value={returnForm.received_by}
                  onChange={(e) => setReturnForm({ ...returnForm, received_by: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  size="small"
                  label="Remarks (Optional)"
                  multiline
                  rows={2}
                  value={returnForm.remarks}
                  onChange={(e) => setReturnForm({ ...returnForm, remarks: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <Button variant="contained" color="error" type="submit" size="large">
                  Save Damage Return Entry
                </Button>
              </Grid>
            </Grid>
          </Box>
        </Paper>
      )}

      {/* TAB 1: COMPANY RETURN / DISPATCH */}
      {activeTab === 1 && (
        <Paper sx={{ p: 3, borderRadius: 2 }}>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>Dispatch Damaged Products to Company / Supplier</Typography>
          <Box component="form" onSubmit={handleDispatchSubmit}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  size="small"
                  label="Company / Supplier Name"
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
                    {products.filter(p => p.damaged_stock > 0).map(p => (
                      <MenuItem key={p.id} value={p.id}>{p.name} [{p.sku}] - Available Damaged: {p.damaged_stock} Pcs</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Quantity to Send"
                  type="number"
                  required
                  value={dispatchForm.quantity_sent}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, quantity_sent: parseInt(e.target.value) || 0 })}
                  helperText={selectedDispatchProd ? `Max available damaged: ${selectedDispatchProd.damaged_stock} Pcs` : ''}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Reference / Challan No (Optional)"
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
                <Button variant="contained" color="primary" type="submit" size="large">
                  Confirm Company Dispatch
                </Button>
              </Grid>
            </Grid>
          </Box>
        </Paper>
      )}

      {/* TAB 2: SEPARATE STOCK VIEW */}
      {activeTab === 2 && (
        <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
          <Table>
            <TableHead sx={{ backgroundColor: '#f8fafc' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold' }}>Product Name</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>SKU</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }} align="right">Sellable Stock (Available)</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }} align="right">Damaged Stock (Isolated)</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id}>
                  <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                  <TableCell><code>{p.sku}</code></TableCell>
                  <TableCell align="right">
                    <Chip label={`${p.sellable_stock} Pcs`} color="success" size="small" />
                  </TableCell>
                  <TableCell align="right">
                    <Chip
                      label={`${p.damaged_stock} Pcs`}
                      color={p.damaged_stock > 0 ? "error" : "default"}
                      size="small"
                      sx={{ fontWeight: 'bold' }}
                    />
                  </TableCell>
                  <TableCell>
                    {p.damaged_stock > 0 ? (
                      <Chip label="Pending Action" size="small" color="warning" variant="outlined" />
                    ) : (
                      <Chip label="No Damaged Stock" size="small" color="default" variant="outlined" />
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
        <Box>
          <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>Shop Return History</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#f8fafc' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold' }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Shop</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Product</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Qty</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Reason</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Received By</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {reports.returns_history.map(r => (
                    <TableRow key={r.id}>
                      <TableCell>{new Date(r.return_date).toLocaleDateString()}</TableCell>
                      <TableCell>{r.shop_name}</TableCell>
                      <TableCell>{r.product_name} ({r.sku})</TableCell>
                      <TableCell><Chip label={`${r.damaged_quantity} Pcs`} size="small" color="error" /></TableCell>
                      <TableCell>{r.reason}</TableCell>
                      <TableCell>{r.received_by}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>Company Dispatch History</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ backgroundColor: '#f8fafc' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold' }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Company / Supplier</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Product</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Qty Sent</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Ref No</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Dispatched By</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {reports.dispatches_history.map(d => (
                    <TableRow key={d.id}>
                      <TableCell>{new Date(d.dispatch_date).toLocaleDateString()}</TableCell>
                      <TableCell>{d.company_name}</TableCell>
                      <TableCell>{d.product_name} ({d.sku})</TableCell>
                      <TableCell><Chip label={`${d.quantity_sent} Pcs`} size="small" color="primary" /></TableCell>
                      <TableCell>{d.reference_no || '-'}</TableCell>
                      <TableCell>{d.dispatched_by}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Box>
      )}
    </Box>
  );
}
