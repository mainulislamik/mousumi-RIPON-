import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Card, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  InputAdornment, LinearProgress, Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Tabs, TextField, Tooltip, Typography,
  useMediaQuery, useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import SearchIcon from '@mui/icons-material/Search';
import ViewModuleOutlinedIcon from '@mui/icons-material/ViewModuleOutlined';
import TableRowsOutlinedIcon from '@mui/icons-material/TableRowsOutlined';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import axios from 'axios';
import { translations } from '../translations';
import StockStatusBadge from '../components/StockStatusBadge';
import { formatNumber, formatTaka } from '../lib/format';
import { getLowStockThreshold, stockStatus, STOCK_STATUS_TONES } from '../lib/stock';

const EMPTY_FORM = { name: '', sku: '', sellable_stock: '0', cost: '0' };

const codeSx = {
  fontFamily: 'monospace',
  fontSize: '0.8125rem',
  color: 'text.primary',
  bgcolor: 'action.hover',
  px: 1,
  py: 0.25,
  borderRadius: 1,
  display: 'inline-block',
};

const figureSx = { fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' };

function ProductDialog({ state, onClose, onSaved, copy, t, fullScreen }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const editing = Boolean(state.product);

  useEffect(() => {
    if (!state.open) return;
    const p = state.product;
    setForm(p
      ? { name: p.name, sku: p.sku, sellable_stock: String(p.sellable_stock), cost: String(p.cost) }
      : EMPTY_FORM);
    setError('');
  }, [state.open, state.product]);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const save = async () => {
    const name = form.name.trim();
    const sku = form.sku.trim();
    const stock = Number(form.sellable_stock);
    const cost = Number(form.cost);

    if (!name || !sku) {
      setError(copy.required);
      return;
    }
    if ([stock, cost].some((n) => !Number.isFinite(n) || n < 0)) {
      setError(copy.invalidNumber);
      return;
    }

    const payload = { name, sku, sellable_stock: Math.trunc(stock), cost, price: cost };
    setSaving(true);
    setError('');
    try {
      if (editing) {
        await axios.put(`/api/products/${state.product.id}`, payload);
      } else {
        await axios.post('/api/products', payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : copy.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const removeProduct = async () => {
    if (!editing || !window.confirm(copy.confirmDelete)) return;
    setSaving(true);
    setError('');
    try {
      await axios.delete(`/api/products/${state.product.id}`);
      onSaved();
      onClose();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : copy.deleteFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={state.open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      fullScreen={fullScreen}
      PaperProps={{ sx: { backgroundImage: 'none', borderRadius: fullScreen ? 0 : 3 } }}
    >
      <DialogTitle sx={{ fontWeight: 600, pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{editing ? copy.editProduct : copy.addProduct}</span>
        <IconButton onClick={onClose} disabled={saving} size="small" edge="end" aria-label={copy.cancel}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers={fullScreen}>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error && <Alert severity="error" variant="outlined">{error}</Alert>}
          <TextField
            label={t('product_name')}
            value={form.name}
            onChange={update('name')}
            required
            fullWidth
            autoFocus
          />
          <TextField
            label={t('sku')}
            value={form.sku}
            onChange={update('sku')}
            required
            fullWidth
          />
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
            <TextField
              label={copy.stockLabel}
              type="number"
              value={form.sellable_stock}
              onChange={update('sellable_stock')}
              inputProps={{ min: 0, step: 1 }}
            />
            <TextField
              label={copy.unitPrice}
              type="number"
              value={form.cost}
              onChange={update('cost')}
              inputProps={{ min: 0, step: '0.01' }}
            />
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, borderTop: fullScreen ? 1 : 0, borderColor: 'divider', justifyContent: editing ? 'space-between' : 'flex-end' }}>
        {editing && (
          <Button
            onClick={removeProduct}
            disabled={saving}
            color="error"
            startIcon={<DeleteOutlineIcon />}
            sx={{ fontWeight: 500 }}
          >
            {copy.delete}
          </Button>
        )}
        <Stack direction="row" spacing={1}>
          <Button onClick={onClose} disabled={saving} color="inherit" sx={{ fontWeight: 500 }}>
            {copy.cancel}
          </Button>
          <Button variant="contained" onClick={save} disabled={saving} sx={{ fontWeight: 600, minWidth: 100 }}>
            {copy.save}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
}

export default function Inventory({ lang = 'bn', userRole = 'Super Admin' }) {
  const isAdmin = userRole === 'Super Admin';
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const fullScreenDialog = isMobile;
  const [products, setProducts] = useState([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [view, setView] = useState(() => localStorage.getItem('inventory_view') || 'table');
  const [dialog, setDialog] = useState({ open: false, product: null });

  const t = (key) => translations[lang]?.[key] || translations.en?.[key] || key;
  const threshold = getLowStockThreshold();

  const loadProducts = useCallback(async () => {
    try {
      const res = await axios.get('/api/damage/products');
      setProducts(res.data);
      setLoadFailed(false);
    } catch (err) {
      console.error('Failed to load products', err);
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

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

  const query = search.trim().toLowerCase();
  const visibleRows = rows.filter((p) => {
    const matchesTab = tab === 'all'
      || (tab === 'damaged' ? p.damaged_stock > 0 : p.status === tab);
    const matchesSearch = !query
      || p.name.toLowerCase().includes(query)
      || p.sku.toLowerCase().includes(query);
    return matchesTab && matchesSearch;
  });

  const copy = lang === 'bn'
    ? {
        title: 'ইনভেন্টরি ম্যানেজমেন্ট',
        sellable: 'মোট বিক্রয়যোগ্য স্টক',
        damaged: 'মোট ড্যামেজ স্টক',
        level: 'স্টক লেভেল',
        search: 'পণ্য বা কোড (SKU) দিয়ে খুঁজুন',
        all: 'সব',
        in: 'স্টকে আছে',
        low: 'স্টক কম',
        out: 'স্টক শেষ',
        damagedTab: 'ড্যামেজ আছে',
        gridView: 'গ্রিড ভিউ',
        tableView: 'টেবিল ভিউ',
        addProduct: 'পণ্য যোগ করুন',
        editProduct: 'পণ্য সম্পাদনা',
        edit: 'সম্পাদনা',
        unitPrice: 'দাম',
        sellPrice: '',
        stockLabel: 'বিক্রয়যোগ্য স্টক',
        available: 'বিক্রয়যোগ্য',
        damagedCount: (n) => `${formatNumber(n)} টি ড্যামেজ`,
        save: 'সংরক্ষণ',
        cancel: 'বাতিল',
        delete: 'মুছুন',
        confirmDelete: 'আপনি কি নিশ্চিতভাবে এই পণ্যটি মুছে ফেলতে চান?',
        deleteFailed: 'এই পণ্যটি মুছে ফেলা যায়নি (বিক্রি বা ড্যামেজ রেকর্ড থাকতে পারে)।',
        required: 'পণ্যের নাম ও SKU দিতে হবে।',
        invalidNumber: 'স্টক ও দাম শূন্য বা তার বেশি হতে হবে।',
        saveFailed: 'সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।',
        loadFailed: 'পণ্যের তালিকা লোড করা যায়নি।',
        empty: 'এই ফিল্টারে কোনো পণ্য নেই।',
        showing: (n, total) => `${formatNumber(n)} / ${formatNumber(total)} টি পণ্য`,
      }
    : {
        title: 'Inventory Management',
        sellable: 'Total sellable stock',
        damaged: 'Total damaged stock',
        level: 'Stock level',
        search: 'Search by name or SKU',
        all: 'All',
        in: 'In stock',
        low: 'Low stock',
        out: 'Out of stock',
        damagedTab: 'With damage',
        gridView: 'Grid view',
        tableView: 'Table view',
        addProduct: 'Add product',
        editProduct: 'Edit product',
        edit: 'Edit',
        unitPrice: 'Price',
        sellPrice: '',
        stockLabel: 'Sellable stock',
        available: 'Available',
        damagedCount: (n) => `${formatNumber(n)} damaged`,
        save: 'Save',
        cancel: 'Cancel',
        delete: 'Delete',
        confirmDelete: 'Are you sure you want to delete this product?',
        deleteFailed: 'Could not delete product (it may have existing sales or damage records).',
        required: 'Product name and SKU are required.',
        invalidNumber: 'Stock and prices must be zero or more.',
        saveFailed: 'Could not save. Please try again.',
        loadFailed: 'Could not load the product list.',
        empty: 'No products in this filter.',
        showing: (n, total) => `${formatNumber(n)} of ${formatNumber(total)} products`,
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

  const openDialog = (product = null) => setDialog({ open: true, product });
  const closeDialog = () => setDialog((d) => ({ ...d, open: false }));

  const editButton = (p) => (
    isAdmin ? (
      <Tooltip title={copy.edit}>
        <IconButton size="small" onClick={() => openDialog(p)} aria-label={`${copy.edit}: ${p.name}`}>
          <EditOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    ) : null
  );

  const removeProduct = async () => {
    if (!editing || !window.confirm(copy.confirmDelete)) return;
    setSaving(true);
    setError('');
    try {
      await axios.delete(`/api/products/${state.product.id}`);
      onSaved();
      onClose();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : copy.deleteFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, color: 'text.primary' }}>
            {t('inventory') || copy.title}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}>
            {copy.showing(visibleRows.length, rows.length)}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ alignSelf: { xs: 'stretch', sm: 'center' } }}>
          <Tooltip title={view === 'grid' ? copy.tableView : copy.gridView}>
            <IconButton
              onClick={() =>
                setView((v) => {
                  const next = v === 'grid' ? 'table' : 'grid';
                  localStorage.setItem('inventory_view', next);
                  return next;
                })
              }
              aria-label={view === 'grid' ? copy.tableView : copy.gridView}
              sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}
            >
              {view === 'grid'
                ? <TableRowsOutlinedIcon fontSize="small" />
                : <ViewModuleOutlinedIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
          {isAdmin && (
            <Button
              variant="contained"
              startIcon={<AddOutlinedIcon />}
              onClick={() => openDialog(null)}
              sx={{ fontWeight: 600, flexGrow: { xs: 1, sm: 0 } }}
            >
              {copy.addProduct}
            </Button>
          )}
        </Stack>
      </Stack>

      {loadFailed && (
        <Alert severity="error" variant="outlined" sx={{ mb: 3 }}>{copy.loadFailed}</Alert>
      )}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2, mb: 3 }}>
        {summary.map((item) => (
          <Paper key={item.label} variant="outlined" sx={{ p: 2.5, borderRadius: 2, minWidth: 0, backgroundImage: 'none' }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Box aria-hidden="true" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: item.color }} />
              <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>{item.label}</Typography>
            </Stack>
            <Typography sx={{ mt: 1.5, fontSize: { xs: '1.25rem', sm: '1.5rem' }, ...figureSx }}>
              {item.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      {/* Glass toolbar: search, view switch and stock status tabs */}
      <Paper
        variant="outlined"
        sx={(th) => ({
          borderRadius: 2,
          minWidth: 0,
          backgroundImage: 'none',
          bgcolor: alpha(th.palette.background.paper, th.palette.mode === 'dark' ? 0.6 : 0.72),
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          overflow: 'hidden',
        })}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          alignItems={{ xs: 'stretch', md: 'center' }}
          justifyContent="space-between"
          spacing={2}
          sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}
        >
          <TextField
            size="small"
            placeholder={copy.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            inputProps={{ 'aria-label': copy.search }}
            sx={{ width: { xs: '100%', md: 360 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }}
          />
        </Stack>

        <Box sx={{ px: { xs: 0.5, sm: 2 } }}>
          <Tabs
            value={tab}
            onChange={(_, value) => setTab(value)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            aria-label={copy.level}
            sx={{
              minHeight: 44,
              '& .MuiTab-root': {
                minHeight: 44,
                minWidth: 'auto',
                px: { xs: 1, sm: 1.5 },
                fontSize: { xs: '0.8125rem', sm: '0.875rem' },
                textTransform: 'none',
                fontWeight: 500,
                color: 'text.secondary',
              },
              '& .MuiTab-root.Mui-selected': { color: 'text.primary' },
            }}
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
      </Paper>

      {view === 'grid' ? (
        <Box sx={{ mt: 3, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(256px, 1fr))', gap: 2 }}>
          {visibleRows.length === 0 && (
            <Typography sx={{ gridColumn: '1 / -1', py: 6, textAlign: 'center', color: 'text.secondary' }}>
              {copy.empty}
            </Typography>
          )}
          {visibleRows.map((p) => {
            const ratio = Math.min(100, (p.sellable_stock / maxSellable) * 100);
            const removeProduct = async () => {
    if (!editing || !window.confirm(copy.confirmDelete)) return;
    setSaving(true);
    setError('');
    try {
      await axios.delete(`/api/products/${state.product.id}`);
      onSaved();
      onClose();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : copy.deleteFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
              <Card key={p.id} variant="outlined" sx={{ p: 2, borderRadius: 2, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0, backgroundImage: 'none' }}>
                <Box
                  aria-hidden="true"
                  sx={{ height: 96, borderRadius: 1.5, bgcolor: 'action.hover', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'text.secondary' }}
                >
                  <Inventory2OutlinedIcon />
                </Box>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle2" noWrap sx={{ fontWeight: 600, color: 'text.primary' }}>
                      {p.name}
                    </Typography>
                    <Box component="code" sx={{ ...codeSx, mt: 0.5 }}>{p.sku}</Box>
                  </Box>
                  <Stack direction="row" alignItems="center" spacing={0.5} sx={{ flexShrink: 0 }}>
                    <StockStatusBadge status={p.status} lang={lang} />
                    {editButton(p)}
                  </Stack>
                </Stack>

                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                  <Box>
                    <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>{copy.unitPrice}</Typography>
                    <Typography sx={figureSx}>{formatTaka(p.cost)}</Typography>
                  </Box>
                </Box>

                <Box sx={{ mt: 'auto', pt: 2, borderTop: 1, borderColor: 'divider' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={1}>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>{copy.available}</Typography>
                    <Typography sx={{ fontWeight: 600, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                      {formatNumber(p.sellable_stock)} {t('pcs')}
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={ratio}
                    color={STOCK_STATUS_TONES[p.status]}
                    aria-label={`${p.name}: ${formatNumber(p.sellable_stock)} ${t('pcs')}`}
                    sx={{ mt: 1, height: 6, borderRadius: 3, bgcolor: 'action.hover' }}
                  />
                  {p.damaged_stock > 0 && (
                    <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'error.main', fontWeight: 500 }}>
                      {copy.damagedCount(p.damaged_stock)}
                    </Typography>
                  )}
                </Box>
              </Card>
            );
          })}
        </Box>
      ) : isMobile ? (
        <Stack spacing={1.5} sx={{ mt: 3 }}>
          {visibleRows.length === 0 && (
            <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', color: 'text.secondary', borderRadius: 2 }}>
              {copy.empty}
            </Paper>
          )}
          {visibleRows.map((p) => (
            <Paper
              key={p.id}
              variant="outlined"
              sx={{
                p: 2,
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                justify: 'space-between',
                gap: 1.5,
                backgroundImage: 'none',
              }}
            >
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
                  <Typography variant="subtitle2" noWrap sx={{ fontWeight: 600, color: 'text.primary' }}>
                    {p.name}
                  </Typography>
                  <StockStatusBadge status={p.status} lang={lang} />
                </Stack>
                <Stack direction="row" alignItems="center" spacing={1.5} flexWrap="wrap">
                  <Box component="code" sx={codeSx}>{p.sku}</Box>
                  <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                    {formatTaka(p.cost)}
                  </Typography>
                </Stack>
              </Box>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                    {formatNumber(p.sellable_stock)} {t('pcs')}
                  </Typography>
                  {p.damaged_stock > 0 && (
                    <Typography variant="caption" sx={{ color: 'error.main', display: 'block', fontWeight: 500 }}>
                      {formatNumber(p.damaged_stock)} ড্যামেজ
                    </Typography>
                  )}
                </Box>
                {editButton(p)}
              </Stack>
            </Paper>
          ))}
        </Stack>
      ) : (
        <Paper variant="outlined" sx={{ mt: 3, p: { xs: 1, sm: 2 }, borderRadius: 2, minWidth: 0, backgroundImage: 'none' }}>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 880 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('product_name')}</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('sku')}</TableCell>
                  <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{copy.unitPrice}</TableCell>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 500, minWidth: 200 }}>{copy.level}</TableCell>
                  <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('damaged_stock')}</TableCell>
                  <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 500 }}>{t('status')}</TableCell>
                  <TableCell align="right" sx={{ width: 56 }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleRows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>{copy.empty}</TableCell>
                  </TableRow>
                )}
                {visibleRows.map((p) => {
                  const ratio = Math.min(100, (p.sellable_stock / maxSellable) * 100);
                  const removeProduct = async () => {
    if (!editing || !window.confirm(copy.confirmDelete)) return;
    setSaving(true);
    setError('');
    try {
      await axios.delete(`/api/products/${state.product.id}`);
      onSaved();
      onClose();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : copy.deleteFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
                    <TableRow key={p.id} hover>
                      <TableCell sx={{ fontWeight: 500, color: 'text.primary' }}>{p.name}</TableCell>
                      <TableCell><Box component="code" sx={codeSx}>{p.sku}</Box></TableCell>
                      <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', color: 'text.secondary' }}>{formatTaka(p.cost)}</TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" spacing={2}>
                          <LinearProgress
                            variant="determinate"
                            value={ratio}
                            color={STOCK_STATUS_TONES[p.status]}
                            aria-label={`${p.name}: ${formatNumber(p.sellable_stock)} ${t('pcs')}`}
                            sx={{ flex: 1, minWidth: 96, height: 6, borderRadius: 3, bgcolor: 'action.hover' }}
                          />
                          <Typography variant="body2" sx={{ minWidth: 72, textAlign: 'right', ...figureSx }}>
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
                      <TableCell align="right">{editButton(p)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      <ProductDialog
        state={dialog}
        onClose={closeDialog}
        onSaved={loadProducts}
        copy={copy}
        t={t}
        fullScreen={fullScreenDialog}
      />
    </Box>
  );
}
