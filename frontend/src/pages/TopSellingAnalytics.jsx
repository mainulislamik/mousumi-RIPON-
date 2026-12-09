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

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 3, color: '#0f172a' }}>
        📊 Top Selling Products Analytics
      </Typography>

      {/* Filters and Search Header */}
      <Paper sx={{ p: 2, mb: 3, backgroundColor: '#ffffff', borderRadius: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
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
          <Grid item xs={12} md={4}>
            <Typography variant="body2" color="textSecondary" align="right">
              Showing top products calculated from <strong>Completed Sales</strong> only.
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {/* Visual Chart for Top 10 */}
      <Paper sx={{ p: 3, mb: 3, borderRadius: 2 }}>
        <Typography variant="h6" sx={{ mb: 2, fontSize: '1rem', fontWeight: 'bold', color: '#334155' }}>
          🏆 Top Selling Products (Visual Chart)
        </Typography>
        {data.slice(0, 10).map((item, idx) => (
          <Box key={item.product_id} sx={{ mb: 1.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                #{idx + 1} {item.product_name} <span style={{ color: '#64748b' }}>({item.sku})</span>
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#0284c7' }}>
                {item.total_quantity_sold} Pcs Sold ({item.total_sales_amount.toLocaleString()} BDT)
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={(item.total_quantity_sold / maxQty) * 100}
              sx={{ height: 10, borderRadius: 5, backgroundColor: '#f1f5f9', '& .MuiLinearProgress-bar': { backgroundColor: '#0284c7' } }}
            />
          </Box>
        ))}
      </Paper>

      {/* Table Data */}
      <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
        <Table>
          <TableHead sx={{ backgroundColor: '#f8fafc' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>Rank</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Product Name</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Product Code / SKU</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }} align="right">Total Quantity Sold</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }} align="right">Total Sales Amount</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }} align="right">Available Stock</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }} align="right">Invoice Count</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} align="center">Loading rankings...</TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center">No sales records found for this period.</TableCell>
              </TableRow>
            ) : (
              data.map((row) => (
                <TableRow key={row.product_id} hover>
                  <TableCell>
                    <Chip
                      label={`#${row.rank}`}
                      size="small"
                      color={row.rank <= 3 ? "primary" : "default"}
                      sx={{ fontWeight: 'bold' }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{row.product_name}</TableCell>
                  <TableCell><code style={{ color: '#0284c7' }}>{row.sku}</code></TableCell>
                  <TableCell align="right" sx={{ fontWeight: 'bold', color: '#16a34a' }}>
                    {row.total_quantity_sold}
                  </TableCell>
                  <TableCell align="right">৳ {row.total_sales_amount.toLocaleString()}</TableCell>
                  <TableCell align="right">
                    <Chip label={`${row.sellable_stock} Pcs`} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell align="right">{row.invoice_count} Invoices</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
