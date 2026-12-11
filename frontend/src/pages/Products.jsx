import React, { useEffect, useMemo, useState } from 'react';
import {
  Box, Typography, Paper, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TextField, InputAdornment, ToggleButton, ToggleButtonGroup, Stack
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ViewModuleOutlinedIcon from '@mui/icons-material/ViewModuleOutlined';
import TableRowsOutlinedIcon from '@mui/icons-material/TableRowsOutlined';
import axios from 'axios';
import { translations } from '../translations';
import StockStatusBadge from '../components/StockStatusBadge';
import { formatNumber, formatTaka } from '../lib/format';
import { getLowStockThreshold, stockStatus } from '../lib/stock';

export default function Products({ lang = 'bn' }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState('grid');

  const t = (key) => translations[lang]?.[key] || translations['en']?.[key] || key;
  const threshold = getLowStockThreshold();

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const res = await axios.get('/api/damage/products');
        setProducts(res.data);
      } catch (err) {
        console.error("Failed to load products", err);
      }
    };
    loadProducts();
  }, []);

  const rows = useMemo(
    () => products.map((p) => ({ ...p, status: stockStatus(p.sellable_stock, threshold) })),
    [products, threshold]
  );

  const counts = useMemo(
    () => rows.reduce((acc, row) => ({ ...acc, [row.status]: acc[row.status] + 1 }), { in: 0, low: 0, out: 0 }),
    [rows]
  );

  const query = search.trim().toLowerCase();
  const filtered = rows.filter((p) => {
    const matchesStatus = filter === 'all' || p.status === filter;
    const matchesSearch = !query || p.name.toLowerCase().includes(query) || p.sku.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  const copy = lang === 'bn'
    ? {
        search: 'পণ্য বা SKU দিয়ে খুঁজুন',
        all: 'সব',
        in: 'স্টকে আছে',
        low: 'স্টক কম',
        out: 'স্টক শেষ',
        gridView: 'গ্রিড ভিউ',
        tableView: 'টেবিল ভিউ',
        available: 'বিক্রয়যোগ্য',
        damaged: (n) => `${formatNumber(n)} টি ড্যামেজ`,
        price: 'দাম',
        empty: 'কোনো পণ্য পাওয়া যায়নি।',
        showing: (n, total) => `${formatNumber(n)} / ${formatNumber(total)} টি পণ্য`,
      }
    : {
        search: 'Search by name or SKU',
        all: 'All',
        in: 'In stock',
        low: 'Low stock',
        out: 'Out of stock',
        gridView: 'Grid view',
        tableView: 'Table view',
        available: 'Available',
        damaged: (n) => `${formatNumber(n)} damaged`,
        price: 'Price',
        empty: 'No products found.',
        showing: (n, total) => `${formatNumber(n)} of ${formatNumber(total)} products`,
      };

  const filterOptions = [
    { value: 'all', label: copy.all, count: rows.length },
    { value: 'in', label: copy.in, count: counts.in },
    { value: 'low', label: copy.low, count: counts.low },
    { value: 'out', label: copy.out, count: counts.out },
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" flexWrap="wrap" useFlexGap gap={1} sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 600, color: 'text.primary' }}>
          {t('products') || 'Products & Inventory'}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
          {copy.showing(filtered.length, rows.length)}
        </Typography>
      </Stack>

      {/* Search, stock status filter and view switch */}
      <Paper variant="outlined" sx={{ p: 2, mb: 3, borderRadius: 2 }}>
        <Stack
          direction={{ xs: 'column', lg: 'row' }}
          alignItems={{ xs: 'stretch', lg: 'center' }}
          justifyContent="space-between"
          spacing={2}
        >
          <TextField
            size="small"
            placeholder={copy.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: { xs: '100%', lg: 320 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }}
          />

          <Stack direction="row" spacing={2} alignItems="center" useFlexGap flexWrap="wrap" justifyContent="space-between">
            <ToggleButtonGroup
              size="small"
              exclusive
              value={filter}
              onChange={(_, value) => value && setFilter(value)}
              aria-label={copy.all}
              sx={{ flexWrap: 'wrap', gap: 0.5, '& .MuiToggleButton-root': { border: 0, borderRadius: '8px !important', px: 1.5, textTransform: 'none', fontWeight: 500 } }}
            >
              {filterOptions.map((opt) => (
                <ToggleButton key={opt.value} value={opt.value}>
                  {opt.label}
                  <Box component="span" sx={{ ml: 1, color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
                    {formatNumber(opt.count)}
                  </Box>
                </ToggleButton>
              ))}
            </ToggleButtonGroup>

            <ToggleButtonGroup
              size="small"
              exclusive
              value={view}
              onChange={(_, value) => value && setView(value)}
              aria-label="view"
              sx={{ '& .MuiToggleButton-root': { borderRadius: '8px !important', px: 1 } }}
            >
              <ToggleButton value="grid" aria-label={copy.gridView} title={copy.gridView}>
                <ViewModuleOutlinedIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton value="table" aria-label={copy.tableView} title={copy.tableView}>
                <TableRowsOutlinedIcon fontSize="small" />
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        </Stack>
      </Paper>

      {view === 'grid' ? (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(232px, 1fr))',
            gap: 2,
          }}
        >
          {filtered.length === 0 && (
            <Typography sx={{ gridColumn: '1 / -1', py: 6, textAlign: 'center', color: 'text.secondary' }}>
              {copy.empty}
            </Typography>
          )}
          {filtered.map((p) => (
            <Card
              key={p.id}
              variant="outlined"
              sx={{ p: 2, borderRadius: 2, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {p.name}
                </Typography>
                <StockStatusBadge status={p.status} lang={lang} />
              </Stack>

              <Box
                component="code"
                sx={{ alignSelf: 'flex-start', fontFamily: 'monospace', fontSize: '0.8125rem', color: 'primary.main', bgcolor: 'action.hover', px: 0.75, py: 0.25, borderRadius: 1 }}
              >
                {p.sku}
              </Box>

              <Stack direction="row" justifyContent="space-between" alignItems="flex-end" sx={{ mt: 'auto', pt: 2, borderTop: 1, borderColor: 'divider' }}>
                <Box>
                  <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>{copy.available}</Typography>
                  <Typography sx={{ fontSize: '1.125rem', fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                    {formatNumber(p.sellable_stock)} {t('pcs')}
                  </Typography>
                  {p.damaged_stock > 0 && (
                    <Typography variant="caption" sx={{ display: 'block', color: 'error.main', fontWeight: 500 }}>
                      {copy.damaged(p.damaged_stock)}
                    </Typography>
                  )}
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>{copy.price}</Typography>
                  <Typography sx={{ fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                    {formatTaka(p.price)}
                  </Typography>
                </Box>
              </Stack>
            </Card>
          ))}
        </Box>
      ) : (
        <Paper variant="outlined" sx={{ p: { xs: 1, sm: 2 }, borderRadius: 2 }}>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 640 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('product_name')}</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('sku')}</TableCell>
                  <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{copy.price}</TableCell>
                  <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('available_stock')}</TableCell>
                  <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('damaged_stock')}</TableCell>
                  <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('status')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((p) => (
                  <TableRow key={p.id} hover>
                    <TableCell sx={{ fontWeight: 500, color: 'text.primary' }}>{p.name}</TableCell>
                    <TableCell>
                      <Box component="code" sx={{ fontFamily: 'monospace', fontSize: '0.8125rem', color: 'primary.main', bgcolor: 'action.hover', px: 0.75, py: 0.25, borderRadius: 1 }}>
                        {p.sku}
                      </Box>
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{formatTaka(p.price)}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', color: 'text.primary' }}>
                      {formatNumber(p.sellable_stock)} {t('pcs')}
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: p.damaged_stock > 0 ? 600 : 400, color: p.damaged_stock > 0 ? 'error.main' : 'text.secondary' }}>
                      {formatNumber(p.damaged_stock)} {t('pcs')}
                    </TableCell>
                    <TableCell align="right">
                      <StockStatusBadge status={p.status} lang={lang} />
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      {copy.empty}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
}
