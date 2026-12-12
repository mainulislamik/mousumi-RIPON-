import React, { useEffect, useMemo, useState } from 'react';
import {
  Box, Typography, Paper, Button, Stack, LinearProgress, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import LeaderboardOutlinedIcon from '@mui/icons-material/LeaderboardOutlined';
import AssignmentReturnOutlinedIcon from '@mui/icons-material/AssignmentReturnOutlined';
import axios from 'axios';
import { translations } from '../translations';
import StockStatusBadge from '../components/StockStatusBadge';
import { formatNumber, formatTaka, bucketByDay, lastDays } from '../lib/format';
import { getLowStockThreshold, stockStatus, STOCK_STATUS_TONES } from '../lib/stock';

const TREND_DAYS = 14;

// Tonal gradient: one hue, fading into the surface. No glow, no second hue.
function KpiCard({ icon, label, value, caption, tone }) {
  return (
    <Paper
      variant="outlined"
      sx={(theme) => {
        const color = theme.palette[tone].main;
        const strength = theme.palette.mode === 'dark' ? 0.18 : 0.12;
        return {
          p: 2.5,
          borderRadius: 2,
          minWidth: 0,
          background: `linear-gradient(135deg, ${alpha(color, strength)} 0%, ${alpha(color, 0)} 75%), ${theme.palette.background.paper}`,
          borderColor: 'divider',
        };
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>{label}</Typography>
        <Box
          sx={(theme) => ({
            width: 32,
            height: 32,
            borderRadius: 1,
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            color: theme.palette[tone].main,
            bgcolor: alpha(theme.palette[tone].main, theme.palette.mode === 'dark' ? 0.2 : 0.14),
          })}
        >
          {icon}
        </Box>
      </Stack>
      <Typography
        sx={{
          mt: 2,
          fontSize: { xs: '1.25rem', sm: '1.5rem' },
          fontWeight: 600,
          lineHeight: 1.25,
          color: 'text.primary',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </Typography>
      <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary' }} noWrap>
        {caption}
      </Typography>
    </Paper>
  );
}

export default function Dashboard({ setActiveTab, lang = 'bn' }) {
  const theme = useTheme();
  const [stats, setStats] = useState({
    total_products: 0,
    total_revenue: 0,
    total_shops: 0,
    total_damaged: 0
  });
  const [products, setProducts] = useState([]);
  const [trend, setTrend] = useState([]);

  const t = (key) => translations[lang]?.[key] || translations['en']?.[key] || key;
  const threshold = getLowStockThreshold();

  const loadDashboardData = async () => {
    try {
      const [prodRes, shopRes, custRes, analyticsRes, invoiceRes] = await Promise.all([
        axios.get('/api/damage/products'),
        axios.get('/api/shops'),
        axios.get('/api/customers').catch(() => ({ data: [] })),
        axios.get('/api/analytics/top-selling?filter=all_time'),
        axios.get('/api/invoices')
      ]);

      const prods = prodRes.data;
      const shops = shopRes.data;
      const customers = custRes.data || [];
      const analytics = analyticsRes.data;

      const totalRev = analytics.reduce((acc, curr) => acc + curr.total_sales_amount, 0);
      const totalDam = prods.reduce((acc, curr) => acc + curr.damaged_stock, 0);

      const completed = invoiceRes.data.filter((inv) => (inv.status || 'completed') === 'completed');
      setTrend(bucketByDay(completed, lastDays(TREND_DAYS), (inv) => inv.created_at, (inv) => inv.total_amount));

      setStats({
        total_products: prods.length,
        total_revenue: totalRev,
        total_shops: shops.length + customers.length,
        total_damaged: totalDam
      });
      setProducts(prods);
    } catch (err) {
      console.error("Failed to load dashboard data", err);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const rows = useMemo(
    () => products.map((p) => ({ ...p, status: stockStatus(p.sellable_stock, threshold) })),
    [products, threshold]
  );

  const statusCounts = useMemo(
    () => rows.reduce((acc, row) => ({ ...acc, [row.status]: acc[row.status] + 1 }), { in: 0, low: 0, out: 0 }),
    [rows]
  );
  const damagedProducts = rows.filter((row) => row.damaged_stock > 0).length;
  const trendTotal = trend.reduce((acc, day) => acc + day.value, 0);

  const copy = lang === 'bn'
    ? {
        trend: `বিক্রির প্রবণতা, গত ${TREND_DAYS} দিন`,
        trendTotal: 'মোট',
        stockStatus: 'স্টক অবস্থা',
        allTime: 'সব সময়ের হিসাব',
        lowStock: (n) => `${n} টি স্টক কম`,
        registered: 'নিবন্ধিত দোকান',
        affected: (n) => `${n} টি পণ্যে ড্যামেজ আছে`,
        empty: 'এখনও কোনো পণ্য নেই।',
      }
    : {
        trend: `Sales trend, last ${TREND_DAYS} days`,
        trendTotal: 'Total',
        stockStatus: 'Stock status',
        allTime: 'All time, completed sales',
        lowStock: (n) => `${n} low stock`,
        registered: 'Registered shops',
        affected: (n) => `${n} products with damage`,
        empty: 'No products yet.',
      };

  const statusOrder = ['in', 'low', 'out'];

  const quickActions = [
    { key: 'sales', icon: <PointOfSaleOutlinedIcon />, primary: true },
    { key: 'inventory', icon: <Inventory2OutlinedIcon /> },
    { key: 'top_selling', icon: <LeaderboardOutlinedIcon /> },
    { key: 'damage_management', icon: <AssignmentReturnOutlinedIcon /> },
  ];

  return (
    <Box>
      {/* Title and quick actions */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Typography variant="h5" sx={{ fontWeight: 600, color: 'text.primary' }}>
          {t('system_overview')} - {t('dashboard')}
        </Typography>
        <Stack direction="row" useFlexGap flexWrap="wrap" gap={1}>
          {quickActions.map((action) => (
            <Button
              key={action.key}
              variant={action.primary ? 'contained' : 'outlined'}
              color="primary"
              size="small"
              startIcon={action.icon}
              onClick={() => setActiveTab(action.key)}
              sx={{ fontWeight: 500 }}
            >
              {t(action.key)}
            </Button>
          ))}
        </Stack>
      </Stack>

      {/* KPI row */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
          gap: 2,
          mb: 3,
        }}
      >
        <KpiCard
          tone="primary"
          icon={<PointOfSaleOutlinedIcon fontSize="small" />}
          label={t('total_revenue')}
          value={formatTaka(stats.total_revenue)}
          caption={copy.allTime}
        />
        <KpiCard
          tone="success"
          icon={<CategoryOutlinedIcon fontSize="small" />}
          label={t('active_products')}
          value={`${formatNumber(stats.total_products)} ${t('items')}`}
          caption={copy.lowStock(statusCounts.low)}
        />
        <KpiCard
          tone="warning"
          icon={<StorefrontOutlinedIcon fontSize="small" />}
          label={t('shops')}
          value={formatNumber(stats.total_shops)}
          caption={copy.registered}
        />
        <KpiCard
          tone="error"
          icon={<ReportProblemOutlinedIcon fontSize="small" />}
          label={t('damaged_stock')}
          value={`${formatNumber(stats.total_damaged)} ${t('pcs')}`}
          caption={copy.affected(damagedProducts)}
        />
      </Box>

      {/* Chart and stock status */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 2fr) minmax(0, 1fr)' },
          gap: 2,
          mb: 3,
          alignItems: 'stretch',
        }}
      >
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, minWidth: 0 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="baseline" flexWrap="wrap" useFlexGap gap={1} sx={{ mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>{copy.trend}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
              {copy.trendTotal}: <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }}>{formatTaka(trendTotal)}</Box>
            </Typography>
          </Stack>
          <Box sx={{ width: '100%', height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={theme.palette.divider} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                  minTickGap={24}
                  tick={{ fill: theme.palette.text.secondary, fontSize: 12 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={(v) => formatNumber(v)}
                  tick={{ fill: theme.palette.text.secondary, fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value) => [formatTaka(value), copy.trendTotal]}
                  cursor={{ stroke: theme.palette.divider }}
                  contentStyle={{
                    backgroundColor: theme.palette.background.paper,
                    border: `1px solid ${theme.palette.divider}`,
                    borderRadius: 8,
                    fontSize: 13,
                    color: theme.palette.text.primary,
                    boxShadow: 'none',
                  }}
                  labelStyle={{ color: theme.palette.text.secondary }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={theme.palette.primary.main}
                  strokeWidth={2}
                  fill={theme.palette.primary.main}
                  fillOpacity={0.1}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </Box>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, minWidth: 0 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem', mb: 2.5 }}>{copy.stockStatus}</Typography>
          <Stack spacing={2.5}>
            {statusOrder.map((status) => {
              const count = statusCounts[status];
              const share = rows.length ? (count / rows.length) * 100 : 0;
              return (
                <Box key={status}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                    <StockStatusBadge status={status} lang={lang} />
                    <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {formatNumber(count)}
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={share}
                    color={STOCK_STATUS_TONES[status]}
                    sx={{ height: 6, borderRadius: 3, bgcolor: 'action.hover' }}
                  />
                </Box>
              );
            })}
          </Stack>
          <Typography variant="caption" sx={{ display: 'block', mt: 3, color: 'text.secondary' }}>
            {lang === 'bn' ? `মোট ${formatNumber(rows.length)} টি পণ্য` : `${formatNumber(rows.length)} products in total`}
          </Typography>
        </Paper>
      </Box>

      {/* Inventory status table */}
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem', mb: 2 }}>{t('inventory_status')}</Typography>
        <TableContainer>
          <Table size="small" sx={{ minWidth: 480 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('product_name')}</TableCell>
                <TableCell sx={{ color: 'text.secondary', fontWeight: 500, display: { xs: 'none', md: 'table-cell' } }}>{t('sku')}</TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('available_stock')}</TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('damaged_stock')}</TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('status')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>{copy.empty}</TableCell>
                </TableRow>
              )}
              {rows.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell sx={{ fontWeight: 500, color: 'text.primary' }}>{p.name}</TableCell>
                  <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                    <Box
                      component="code"
                      sx={{ fontFamily: 'monospace', fontSize: '0.8125rem', color: 'primary.main', bgcolor: 'action.hover', px: 0.75, py: 0.25, borderRadius: 1 }}
                    >
                      {p.sku}
                    </Box>
                  </TableCell>
                  <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', color: 'text.primary' }}>
                    {formatNumber(p.sellable_stock)} {t('pcs')}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: p.damaged_stock > 0 ? 600 : 400, color: p.damaged_stock > 0 ? 'error.main' : 'text.secondary' }}
                  >
                    {formatNumber(p.damaged_stock)} {t('pcs')}
                  </TableCell>
                  <TableCell align="right">
                    <StockStatusBadge status={p.status} lang={lang} />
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
