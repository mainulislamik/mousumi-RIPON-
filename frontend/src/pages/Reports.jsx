import React, { useEffect, useState } from 'react';
import { Alert, Box, Grid, Paper, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts';
import axios from 'axios';
import { formatNumber, formatTaka } from '../lib/format';
import { getLowStockThreshold, stockStatus } from '../lib/stock';

export default function Reports({ lang = 'bn' }) {
  const theme = useTheme();
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [loadFailed, setLoadFailed] = useState(false);

  const copy = lang === 'bn'
    ? {
        title: 'রিপোর্ট এবং বিশ্লেষণ',
        stockOverview: 'স্টক ও লেনদেন সারসংক্ষেপ (পিস)',
        statusDistribution: 'ইনভেন্টরি স্ট্যাটাস ডিস্ট্রিবিউশন',
        totalSales: 'মোট বিক্রয়',
        totalPurchases: 'মোট ক্রয় বিল',
        inventoryValue: 'মজুদ স্টকের মূল্য',
        totalDue: 'মোট বাকি',
        sellable: 'মজুদ',
        sales: 'বিক্রি',
        purchases: 'ক্রয়',
        damaged: 'ড্যামেজ',
        inStock: 'স্টকে আছে',
        lowStock: 'স্টক কম',
        outStock: 'স্টক শেষ',
        pieces: 'পিস',
        productsUnit: 'টি পণ্য',
        loadFailed: 'রিপোর্ট ডাটা লোড করা যায়নি।',
        noData: 'পর্যাপ্ত ডাটা নেই।',
      }
    : {
        title: 'Reports & Analytics',
        stockOverview: 'Stock & Transaction Overview (Pcs)',
        statusDistribution: 'Inventory Status Distribution',
        totalSales: 'Total Sales',
        totalPurchases: 'Total Purchases',
        inventoryValue: 'Stock Cost Value',
        totalDue: 'Total Due',
        sellable: 'Sellable',
        sales: 'Sold',
        purchases: 'Purchased',
        damaged: 'Damaged',
        inStock: 'In Stock',
        lowStock: 'Low Stock',
        outStock: 'Out of Stock',
        pieces: 'pcs',
        productsUnit: 'products',
        loadFailed: 'Failed to load report data.',
        noData: 'No data available.',
      };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [repRes, prodRes] = await Promise.all([
          axios.get('/api/reports/summary'),
          axios.get('/api/damage/products'),
        ]);
        if (!active) return;
        setSummary(repRes.data);
        setProducts(prodRes.data || []);
        setLoadFailed(false);
      } catch (err) {
        console.error('Failed to load reports', err);
        if (active) setLoadFailed(true);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const totals = summary?.totals || {};
  const threshold = getLowStockThreshold();

  const barData = (summary?.overview_bars || []).map((item) => ({
    name: copy[item.key] || item.key,
    value: item.value,
  }));

  const statusCounts = products.reduce(
    (acc, p) => {
      const s = stockStatus(p.sellable_stock, threshold);
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    },
    { in: 0, low: 0, out: 0 }
  );

  const pieData = [
    { name: copy.inStock, value: statusCounts.in, color: theme.palette.success.main },
    { name: copy.lowStock, value: statusCounts.low, color: theme.palette.warning.main },
    { name: copy.outStock, value: statusCounts.out, color: theme.palette.error.main },
  ].filter((d) => d.value > 0);

  const kpis = [
    { label: copy.totalSales, value: formatTaka(totals.total_sales || 0), color: 'primary.main' },
    { label: copy.totalPurchases, value: formatTaka(totals.total_purchases || 0), color: 'secondary.main' },
    { label: copy.inventoryValue, value: formatTaka(totals.inventory_value || 0), color: 'success.main' },
    { label: copy.totalDue, value: formatTaka(totals.total_due || 0), color: (totals.total_due || 0) > 0 ? 'error.main' : 'text.primary' },
  ];

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 3, fontWeight: 700, color: 'text.primary' }}>
        {copy.title}
      </Typography>

      {loadFailed && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {copy.loadFailed}
        </Alert>
      )}

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {kpis.map((kpi) => (
          <Grid item xs={12} sm={6} md={3} key={kpi.label}>
            <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                {kpi.label}
              </Typography>
              <Typography sx={{ mt: 1, fontSize: '1.35rem', fontWeight: 700, color: kpi.color, fontVariantNumeric: 'tabular-nums' }}>
                {kpi.value}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: 'text.primary' }}>
              {copy.stockOverview}
            </Typography>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -12, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                <XAxis dataKey="name" tick={{ fill: theme.palette.text.secondary, fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: theme.palette.text.secondary, fontSize: 12 }} />
                <Tooltip
                  formatter={(v) => [`${formatNumber(v)} ${copy.pieces}`, copy.stockOverview]}
                  contentStyle={{
                    backgroundColor: theme.palette.background.paper,
                    borderColor: theme.palette.divider,
                    color: theme.palette.text.primary,
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="value" fill={theme.palette.primary.main} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: 'text.primary' }}>
              {copy.statusDistribution}
            </Typography>
            {pieData.length === 0 ? (
              <Box sx={{ height: 280, display: 'grid', placeItems: 'center' }}>
                <Typography color="text.secondary">{copy.noData}</Typography>
              </Box>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={82}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v) => [`${formatNumber(v)} ${copy.productsUnit}`]}
                      contentStyle={{
                        backgroundColor: theme.palette.background.paper,
                        borderColor: theme.palette.divider,
                        color: theme.palette.text.primary,
                        borderRadius: 8,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <Stack direction="row" justifyContent="center" flexWrap="wrap" gap={2} sx={{ mt: 1 }}>
                  {pieData.map((entry) => (
                    <Stack key={entry.name} direction="row" alignItems="center" spacing={0.75}>
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: entry.color }} />
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                        {entry.name}: {formatNumber(entry.value)}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
