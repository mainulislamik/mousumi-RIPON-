import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, MenuItem, Select, FormControl, InputLabel,
  TextField, Card, CardContent, Grid, Chip, LinearProgress
} from '@mui/material';
import axios from 'axios';

export default function TopSellingAnalytics() {
  const [filter, setFilter] = useState('all_time');
  const [search, setSearch] = useState('');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/analytics/top-selling', {
        params: { filter, search }
      });
      setData(res.data);
    } catch (err) {
      console.error("Failed to fetch top selling data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [filter, search]);

  const maxQty = data.length > 0 ? Math.max(...data.map(d => d.total_quantity_sold)) : 1;
  const totalRevenue = data.reduce((acc, d) => acc + d.total_sales_amount, 0);
  const totalUnits = data.reduce((acc, d) => acc + d.total_quantity_sold, 0);

  return (
    <Box sx={{ p: 1 }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: '#0f172a', letterSpacing: '-0.5px' }}>
        Top Selling Products Analytics
      </Typography>

      {/* KPI Metric Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
            <CardContent>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600 }}>Total Sales Revenue</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#0369a1', mt: 1 }}>
                ৳ {totalRevenue.toLocaleString()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
            <CardContent>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600 }}>Total Units Sold</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#15803d', mt: 1 }}>
                {totalUnits.toLocaleString()} Pcs
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
            <CardContent>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600 }}>Active Selling Products</Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#475569', mt: 1 }}>
                {data.length} Items
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters and Search Header */}
      <Paper sx={{ p: 2.5, mb: 3, backgroundColor: '#ffffff', borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={5}>
            <TextField
              fullWidth
              size="small"
              label="Search Product Name or SKU"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Date Range Filter</InputLabel>
              <Select
                value={filter}
                label="Date Range Filter"
                onChange={(e) => setFilter(e.target.value)}
              >
                <MenuItem value="today">Today</MenuItem>
                <MenuItem value="last_7_days">Last 7 Days</MenuItem>
                <MenuItem value="last_30_days">Last 30 Days</MenuItem>
                <MenuItem value="this_month">This Month</MenuItem>
                <MenuItem value="last_month">Last Month</MenuItem>
                <MenuItem value="all_time">All Time</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <Typography variant="body2" color="textSecondary" align="right">
              Based on Completed Sales
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {/* Visual Chart for Top 10 */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
        <Typography variant="h6" sx={{ mb: 2.5, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
          Top Selling Performance Breakdown
        </Typography>
        {data.slice(0, 10).map((item, idx) => (
          <Box key={item.product_id} sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, color: '#334155' }}>
                #{idx + 1} {item.product_name} <span style={{ color: '#64748b', fontWeight: 400 }}>({item.sku})</span>
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#0284c7' }}>
                {item.total_quantity_sold} Sold (৳ {item.total_sales_amount.toLocaleString()})
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={(item.total_quantity_sold / maxQty) * 100}
              sx={{ height: 8, borderRadius: 4, backgroundColor: '#f1f5f9', '& .MuiLinearProgress-bar': { backgroundColor: '#0284c7', borderRadius: 4 } }}
            />
          </Box>
        ))}
      </Paper>

      {/* Table Data */}
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
        <Table>
          <TableHead sx={{ backgroundColor: '#f8fafc' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Rank</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#475569' }}>Product Name</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#475569' }}>SKU</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#475569' }} align="right">Units Sold</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#475569' }} align="right">Total Sales Amount</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#475569' }} align="right">Available Stock</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#475569' }} align="right">Invoice Count</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4, color: '#64748b' }}>Loading rankings...</TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4, color: '#64748b' }}>No sales records found for this period.</TableCell>
              </TableRow>
            ) : (
              data.map((row) => (
                <TableRow key={row.product_id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                  <TableCell>
                    <Chip
                      label={`#${row.rank}`}
                      size="small"
                      color={row.rank <= 3 ? "primary" : "default"}
                      sx={{ fontWeight: 700 }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: '#0f172a' }}>{row.product_name}</TableCell>
                  <TableCell><code style={{ color: '#0284c7', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>{row.sku}</code></TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: '#16a34a' }}>
                    {row.total_quantity_sold}
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>৳ {row.total_sales_amount.toLocaleString()}</TableCell>
                  <TableCell align="right">
                    <Chip label={`${row.sellable_stock} Pcs`} size="small" variant="outlined" sx={{ borderColor: '#cbd5e1', color: '#334155' }} />
                  </TableCell>
                  <TableCell align="right" sx={{ color: '#64748b' }}>{row.invoice_count} Invoices</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
