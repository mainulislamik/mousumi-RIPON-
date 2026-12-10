import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, Card, CardContent, Button, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Chip
} from '@mui/material';
import axios from 'axios';
import { translations } from '../translations';

export default function Dashboard({ setActiveTab, lang = 'bn' }) {
  const [stats, setStats] = useState({
    total_products: 0,
    total_revenue: 0,
    total_shops: 0,
    total_damaged: 0
  });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const t = (key) => translations[lang]?.[key] || translations['en']?.[key] || key;

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [prodRes, shopRes, analyticsRes] = await Promise.all([
        axios.get('/api/damage/products'),
        axios.get('/api/shops'),
        axios.get('/api/analytics/top-selling?filter=all_time')
      ]);

      const prods = prodRes.data;
      const shops = shopRes.data;
      const analytics = analyticsRes.data;

      const totalRev = analytics.reduce((acc, curr) => acc + curr.total_sales_amount, 0);
      const totalDam = prods.reduce((acc, curr) => acc + curr.damaged_stock, 0);

      setStats({
        total_products: prods.length,
        total_revenue: totalRev,
        total_shops: shops.length,
        total_damaged: totalDam
      });
      setProducts(prods);
    } catch (err) {
      console.error("Failed to load dashboard data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  return (
    <Box sx={{ p: { xs: 1, sm: 2 } }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: '#0f172a', letterSpacing: '-0.5px', fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
        {t('system_overview')} - {t('dashboard')}
      </Typography>

      {/* KPI Metric Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={6} md={3}>
          <Card sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0', borderLeft: '4px solid #0284c7', height: '100%' }}>
            <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('total_revenue')}</Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#0369a1', mt: 1, fontSize: { xs: '1.1rem', sm: '1.5rem' } }}>
                ৳ {stats.total_revenue.toLocaleString()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={6} md={3}>
          <Card sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0', borderLeft: '4px solid #16a34a', height: '100%' }}>
            <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('active_products')}</Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#15803d', mt: 1, fontSize: { xs: '1.1rem', sm: '1.5rem' } }}>
                {stats.total_products} {lang === 'bn' ? 'টি' : 'Items'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={6} md={3}>
          <Card sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0', borderLeft: '4px solid #eab308', height: '100%' }}>
            <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('shops')}</Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#a16207', mt: 1, fontSize: { xs: '1.1rem', sm: '1.5rem' } }}>
                {stats.total_shops} {lang === 'bn' ? 'টি' : 'Shops'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={6} md={3}>
          <Card sx={{ borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0', borderLeft: '4px solid #ef4444', height: '100%' }}>
            <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{t('damaged_stock')}</Typography>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#b91c1c', mt: 1, fontSize: { xs: '1.1rem', sm: '1.5rem' } }}>
                {stats.total_damaged} {lang === 'bn' ? 'পিস' : 'Pcs'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Quick Action Navigation Panels */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2.5, borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0', height: '100%' }}>
            <Typography variant="h6" sx={{ mb: 1, fontWeight: 700, color: '#0f172a', fontSize: '1.1rem' }}>{t('top_selling')}</Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2, fontSize: '0.875rem' }}>
              {lang === 'bn' ? 'সেরা বিক্রীত পণ্য, আয়ের হিসাব এবং বিক্রয়ের ট্রেন্ড ট্র্যাক করুন।' : 'Track top performing products, revenue breakdowns, and sales trends.'}
            </Typography>
            <Button variant="contained" color="primary" size="small" onClick={() => setActiveTab('top_selling')} sx={{ fontWeight: 600 }}>
              {t('top_selling')}
            </Button>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2.5, borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0', height: '100%' }}>
            <Typography variant="h6" sx={{ mb: 1, fontWeight: 700, color: '#0f172a', fontSize: '1.1rem' }}>{t('damage_management')}</Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2, fontSize: '0.875rem' }}>
              {lang === 'bn' ? 'দোকানের ড্যামেজ রিটার্ন এন্ট্রি ও সাপ্লায়ারের কাছে প্রেরণের হিসাব রাখুন।' : 'Record shop damage returns and dispatch defective items to suppliers.'}
            </Typography>
            <Button variant="contained" color="secondary" size="small" onClick={() => setActiveTab('damage_management')} sx={{ fontWeight: 600 }}>
              {t('damage_management')}
            </Button>
          </Paper>
        </Grid>
      </Grid>

      {/* Current Inventory Stock Overview Table */}
      <Paper sx={{ p: { xs: 1.5, sm: 2.5 }, borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)', border: '1px solid #e2e8f0' }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, color: '#0f172a', fontSize: '1.1rem' }}>{t('inventory_status')}</Typography>
        <TableContainer>
          <Table size="small">
            <TableHead sx={{ backgroundColor: '#f8fafc' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: '#475569' }}>{t('product_name')}</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569' }}>{t('sku')}</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569' }} align="right">{t('available_stock')}</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569' }} align="right">{t('damaged_stock')}</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#475569' }} align="right">Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell sx={{ fontWeight: 600, color: '#0f172a' }}>{p.name}</TableCell>
                  <TableCell><code style={{ color: '#0284c7', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>{p.sku}</code></TableCell>
                  <TableCell align="right">
                    <Chip label={`${p.sellable_stock} Pcs`} size="small" variant="outlined" color="success" />
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: p.damaged_stock > 0 ? '#b91c1c' : '#64748b' }}>
                    {p.damaged_stock} Pcs
                  </TableCell>
                  <TableCell align="right">
                    {p.sellable_stock <= 10 ? (
                      <Chip label={t('low_stock')} size="small" color="warning" />
                    ) : (
                      <Chip label={t('in_stock')} size="small" color="success" variant="outlined" />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
