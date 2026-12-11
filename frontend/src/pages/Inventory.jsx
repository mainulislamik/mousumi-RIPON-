import React, { useEffect, useMemo, useState } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Tabs, Tab, LinearProgress, Stack
} from '@mui/material';
import axios from 'axios';
import { translations } from '../translations';
import StockStatusBadge from '../components/StockStatusBadge';
import { formatNumber } from '../lib/format';
import { getLowStockThreshold, stockStatus, STOCK_STATUS_TONES } from '../lib/stock';

export default function Inventory({ lang = 'bn' }) {
  const [products, setProducts] = useState([]);
  const [tab, setTab] = useState('all');

  const t = (key) => translations[lang]?.[key] || translations['en']?.[key] || key;
  const threshold = getLowStockThreshold();

  useEffect(() => {
    axios.get('/api/damage/products')
      .then(res => setProducts(res.data))
      .catch(err => console.error(err));
  }, []);

  const rows = useMemo(
    () => products.map((p) => ({ ...p, status: stockStatus(p.sellable_stock, threshold) })),
    [products, threshold]
  );

  const totalSellable = rows.reduce((acc, p) => acc + p.sellable_stock, 0);
  const totalDamaged = rows.reduce((acc, p) => acc + p.damaged_stock, 0);
  const maxSellable = Math.max(1, ...rows.map((p) => p.sellable_stock));

  const counts = {
    all: rows.length,
    in: rows.filter((p) => p.status === 'in').length,
    low: rows.filter((p) => p.status === 'low').length,
    out: rows.filter((p) => p.status === 'out').length,
    damaged: rows.filter((p) => p.damaged_stock > 0).length,
  };

  const visibleRows = rows.filter((p) => {
    if (tab === 'all') return true;
    if (tab === 'damaged') return p.damaged_stock > 0;
    return p.status === tab;
  });

  const copy = lang === 'bn'
    ? {
        title: 'ইনভেন্টরি ম্যানেজমেন্ট',
        sellable: 'মোট বিক্রয়যোগ্য স্টক',
        damaged: 'মোট ড্যামেজ স্টক',
        level: 'স্টক লেভেল',
        all: 'সব',
        in: 'স্টকে আছে',
        low: 'স্টক কম',
        out: 'স্টক শেষ',
        damagedTab: 'ড্যামেজ আছে',
        empty: 'এই ফিল্টারে কোনো পণ্য নেই।',
      }
    : {
        title: 'Inventory Management',
        sellable: 'Total sellable stock',
        damaged: 'Total damaged stock',
        level: 'Stock level',
        all: 'All',
        in: 'In stock',
        low: 'Low stock',
        out: 'Out of stock',
        damagedTab: 'With damage',
        empty: 'No products in this filter.',
      };

  const tabs = [
    { value: 'all', label: copy.all, count: counts.all },
    { value: 'in', label: copy.in, count: counts.in },
    { value: 'low', label: copy.low, count: counts.low },
    { value: 'out', label: copy.out, count: counts.out },
    { value: 'damaged', label: copy.damagedTab, count: counts.damaged },
  ];

  const summary = [
    { label: copy.sellable, value: `${formatNumber(totalSellable)} ${t('pcs')}`, color: 'success.main' },
    { label: copy.damaged, value: `${formatNumber(totalDamaged)} ${t('pcs')}`, color: 'error.main' },
  ];

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 600, color: 'text.primary', mb: 3 }}>
        {t('inventory') || copy.title}
      </Typography>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2, mb: 3 }}>
        {summary.map((item) => (
          <Paper key={item.label} variant="outlined" sx={{ p: 2.5, borderRadius: 2, minWidth: 0 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Box aria-hidden="true" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: item.color }} />
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>{item.label}</Typography>
            </Stack>
            <Typography sx={{ mt: 1.5, fontSize: { xs: '1.25rem', sm: '1.5rem' }, fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
              {item.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      <Paper variant="outlined" sx={{ borderRadius: 2, minWidth: 0 }}>
        <Box sx={{ px: { xs: 1, sm: 2 }, borderBottom: 1, borderColor: 'divider' }}>
          <Tabs
            value={tab}
            onChange={(_, value) => setTab(value)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            aria-label={copy.level}
            sx={{ minHeight: 48, '& .MuiTab-root': { minHeight: 48, px: 1.5, textTransform: 'none', fontWeight: 500, color: 'text.secondary' }, '& .MuiTab-root.Mui-selected': { color: 'text.primary' } }}
          >
            {tabs.map((item) => (
              <Tab
                key={item.value}
                value={item.value}
                label={
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <span>{item.label}</span>
                    <Box component="span" sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums', fontWeight: 400 }}>
                      {formatNumber(item.count)}
                    </Box>
                  </Stack>
                }
              />
            ))}
          </Tabs>
        </Box>

        <TableContainer sx={{ p: { xs: 1, sm: 2 } }}>
          <Table size="small" sx={{ minWidth: 560 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('product_name')}</TableCell>
                <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('sku')}</TableCell>
                <TableCell sx={{ color: 'text.secondary', fontWeight: 500, minWidth: 200 }}>{copy.level}</TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('damaged_stock')}</TableCell>
                <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('status')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visibleRows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>{copy.empty}</TableCell>
                </TableRow>
              )}
              {visibleRows.map((p) => {
                const ratio = Math.min(100, (p.sellable_stock / maxSellable) * 100);
                return (
                  <TableRow key={p.id} hover>
                    <TableCell sx={{ fontWeight: 500, color: 'text.primary' }}>{p.name}</TableCell>
                    <TableCell>
                      <Box component="code" sx={{ fontFamily: 'monospace', fontSize: '0.8125rem', color: 'primary.main', bgcolor: 'action.hover', px: 0.75, py: 0.25, borderRadius: 1 }}>
                        {p.sku}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={2}>
                        <LinearProgress
                          variant="determinate"
                          value={ratio}
                          color={STOCK_STATUS_TONES[p.status]}
                          aria-label={`${p.name}: ${formatNumber(p.sellable_stock)} ${t('pcs')}`}
                          sx={{ flex: 1, minWidth: 96, height: 6, borderRadius: 3, bgcolor: 'action.hover' }}
                        />
                        <Typography variant="body2" sx={{ minWidth: 72, textAlign: 'right', fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                          {formatNumber(p.sellable_stock)} {t('pcs')}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: p.damaged_stock > 0 ? 600 : 400, color: p.damaged_stock > 0 ? 'error.main' : 'text.secondary' }}>
                      {formatNumber(p.damaged_stock)} {t('pcs')}
                    </TableCell>
                    <TableCell align="right">
                      <StockStatusBadge status={p.status} lang={lang} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
