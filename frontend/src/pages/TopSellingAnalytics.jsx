import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, MenuItem, Select, FormControl, InputLabel,
  TextField, Card, CardContent, Grid, Chip, LinearProgress,
} from '@mui/material';
import axios from 'axios';
import { translations } from '../translations';
import { formatNumber, formatTaka } from '../lib/format';

export default function TopSellingAnalytics({ lang = 'bn' }) {
  const [filter, setFilter] = useState('all_time');
  const [search, setSearch] = useState('');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const t = (key) => translations[lang]?.[key] || translations.en?.[key] || key;

  const copy = lang === 'bn'
    ? {
        title: 'সেরা বিক্রীত পণ্যের বিশ্লেষণ',
        basedOn: 'সম্পন্ন বিক্রির ভিত্তিতে',
        breakdown: 'শীর্ষ ১০ পণ্যের পারফরম্যান্স',
        sold: 'বিক্রীত',
        invoicesSuffix: 'টি ইনভয়েস',
      }
    : {
        title: 'Top Selling Products Analytics',
        basedOn: 'Based on Completed Sales',
        breakdown: 'Top Selling Performance Breakdown',
        sold: 'Sold',
        invoicesSuffix: 'Invoices',
      };

  useEffect(() => {
    let active = true;
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const res = await axios.get('/api/analytics/top-selling', {
          params: { filter, search },
        });
        if (active) setData(res.data || []);
      } catch (err) {
        console.error('Failed to fetch top selling data', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchAnalytics();
    return () => {
      active = false;
    };
  }, [filter, search]);

  const maxQty = data.length > 0 ? Math.max(1, ...data.map((d) => d.total_quantity_sold)) : 1;
  const totalRevenue = data.reduce((acc, d) => acc + Number(d.total_sales_amount || 0), 0);
  const totalUnits = data.reduce((acc, d) => acc + Number(d.total_quantity_sold || 0), 0);

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: 'text.primary' }}>
        {copy.title}
      </Typography>

      {/* KPI Metric Summary Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card variant="outlined" sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography color="text.secondary" variant="subtitle2" sx={{ fontWeight: 600 }}>
                {t('total_revenue')}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main', mt: 1, fontVariantNumeric: 'tabular-nums' }}>
                {formatTaka(totalRevenue)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card variant="outlined" sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography color="text.secondary" variant="subtitle2" sx={{ fontWeight: 600 }}>
                {t('total_units')}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'success.main', mt: 1, fontVariantNumeric: 'tabular-nums' }}>
                {formatNumber(totalUnits)} {t('pcs')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card variant="outlined" sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography color="text.secondary" variant="subtitle2" sx={{ fontWeight: 600 }}>
                {t('active_products')}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary', mt: 1, fontVariantNumeric: 'tabular-nums' }}>
                {formatNumber(data.length)} {t('items')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters and Search Header */}
      <Paper variant="outlined" sx={{ p: 2.5, mb: 3, borderRadius: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={5}>
            <TextField
              fullWidth
              size="small"
              label={t('search_product')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth size="small">
              <InputLabel id="top-selling-filter-label">{t('date_filter')}</InputLabel>
              <Select
                labelId="top-selling-filter-label"
                value={filter}
                label={t('date_filter')}
                onChange={(e) => setFilter(e.target.value)}
              >
                <MenuItem value="today">{t('today')}</MenuItem>
                <MenuItem value="last_7_days">{t('last_7_days')}</MenuItem>
                <MenuItem value="last_30_days">{t('last_30_days')}</MenuItem>
                <MenuItem value="this_month">{t('this_month')}</MenuItem>
                <MenuItem value="last_month">{t('last_month')}</MenuItem>
                <MenuItem value="all_time">{t('all_time')}</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={3}>
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: { xs: 'left', md: 'right' } }}>
              {copy.basedOn}
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {/* Visual Breakdown for Top 10 */}
      <Paper variant="outlined" sx={{ p: 3, mb: 3, borderRadius: 2 }}>
        <Typography variant="h6" sx={{ mb: 2.5, fontSize: '1rem', fontWeight: 700, color: 'text.primary' }}>
          {copy.breakdown}
        </Typography>
        {data.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            {t('no_records')}
          </Typography>
        ) : (
          data.slice(0, 10).map((item, idx) => (
            <Box key={item.product_id} sx={{ mb: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5, gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                  #{idx + 1} {item.product_name}{' '}
                  <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>
                    ({item.sku})
                  </Box>
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main', fontVariantNumeric: 'tabular-nums' }}>
                  {formatNumber(item.total_quantity_sold)} {copy.sold} ({formatTaka(item.total_sales_amount)})
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={(item.total_quantity_sold / maxQty) * 100}
                sx={{ height: 8, borderRadius: 4, bgcolor: 'action.hover' }}
              />
            </Box>
          ))
        )}
      </Paper>

      {/* Table Data */}
      <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>{t('rank')}</TableCell>
              <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>{t('product_name')}</TableCell>
              <TableCell sx={{ fontWeight: 600, color: 'text.secondary' }}>{t('sku')}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, color: 'text.secondary' }}>{t('units_sold')}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, color: 'text.secondary' }}>{t('sales_amount')}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, color: 'text.secondary' }}>{t('available_stock')}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, color: 'text.secondary' }}>{t('invoice_count')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                  {t('loading')}
                </TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                  {t('no_records')}
                </TableCell>
              </TableRow>
            ) : (
              data.map((row) => (
                <TableRow key={row.product_id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                  <TableCell>
                    <Chip
                      label={`#${row.rank}`}
                      size="small"
                      color={row.rank <= 3 ? 'primary' : 'default'}
                      sx={{ fontWeight: 700 }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>{row.product_name}</TableCell>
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
                      {row.sku}
                    </Box>
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: 'success.main', fontVariantNumeric: 'tabular-nums' }}>
                    {formatNumber(row.total_quantity_sold)}
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    {formatTaka(row.total_sales_amount)}
                  </TableCell>
                  <TableCell align="right">
                    <Chip label={`${formatNumber(row.sellable_stock)} ${t('pcs')}`} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell align="right" sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
                    {formatNumber(row.invoice_count)} {copy.invoicesSuffix}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
