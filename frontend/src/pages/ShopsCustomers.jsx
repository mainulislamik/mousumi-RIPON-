import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton,
  Paper, Stack, Tab, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Tabs, TextField, Tooltip, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import CloseIcon from '@mui/icons-material/Close';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import SearchIcon from '@mui/icons-material/Search';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import axios from 'axios';
import { formatNumber, formatTaka } from '../lib/format';

const EMPTY_FORM = { name: '', phone: '', address: '' };

function PartyDialog({ state, onClose, onSaved, copy, fullScreen }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const editing = Boolean(state.record);
  const isCustomer = state.kind === 'customers';

  useEffect(() => {
    if (!state.open) return;
    const r = state.record;
    setForm(r ? { name: r.name || '', phone: r.phone || '', address: r.address || '' } : EMPTY_FORM);
    setError('');
  }, [state.open, state.record]);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const save = async () => {
    const name = form.name.trim();
    if (!name) {
      setError(copy.nameRequired);
      return;
    }

    const endpoint = isCustomer ? '/api/customers' : '/api/shops';
    const payload = {
      name,
      phone: form.phone.trim(),
      address: form.address.trim(),
    };

    setSaving(true);
    setError('');
    try {
      if (editing) {
        await axios.put(`${endpoint}/${state.record.id}`, payload);
      } else {
        await axios.post(endpoint, payload);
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

  const title = editing
    ? (isCustomer ? copy.editCustomer : copy.editShop)
    : (isCustomer ? copy.addCustomer : copy.addShop);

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
        <span>{title}</span>
        <IconButton onClick={onClose} disabled={saving} size="small" edge="end" aria-label={copy.cancel}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers={fullScreen}>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error && <Alert severity="error" variant="outlined">{error}</Alert>}
          <TextField
            label={copy.colName}
            value={form.name}
            onChange={update('name')}
            required
            fullWidth
            autoFocus
          />
          <TextField
            label={copy.colPhone}
            value={form.phone}
            onChange={update('phone')}
            fullWidth
          />
          <TextField
            label={copy.colAddress}
            value={form.address}
            onChange={update('address')}
            multiline
            rows={2}
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, borderTop: fullScreen ? 1 : 0, borderColor: 'divider' }}>
        <Button onClick={onClose} disabled={saving} color="inherit" sx={{ fontWeight: 500 }}>
          {copy.cancel}
        </Button>
        <Button variant="contained" onClick={save} disabled={saving} sx={{ fontWeight: 600, minWidth: 100 }}>
          {copy.save}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function ShopsCustomers({ lang = 'bn' }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [tab, setTab] = useState('customers');
  const [customers, setCustomers] = useState([]);
  const [shops, setShops] = useState([]);
  const [search, setSearch] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [dialog, setDialog] = useState({ open: false, kind: 'customers', record: null });

  const loadParties = useCallback(async () => {
    try {
      const [custRes, shopRes] = await Promise.all([
        axios.get('/api/customers'),
        axios.get('/api/shops'),
      ]);
      setCustomers(custRes.data || []);
      setShops(shopRes.data || []);
      setLoadFailed(false);
    } catch (err) {
      console.error('Failed to load customers and shops', err);
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    loadParties();
  }, [loadParties]);

  const copy = lang === 'bn'
    ? {
        title: 'দোকান ও ক্রেতা তালিকা',
        customersTab: 'ক্রেতা তালিকা',
        shopsTab: 'দোকান তালিকা',
        totalCustomers: 'মোট ক্রেতা',
        totalShops: 'নিবন্ধিত দোকান',
        totalPurchases: 'মোট বিক্রি',
        addCustomer: 'ক্রেতা যোগ করুন',
        editCustomer: 'ক্রেতা সম্পাদনা',
        addShop: 'দোকান যোগ করুন',
        editShop: 'দোকান সম্পাদনা',
        search: 'নাম, ফোন বা ঠিকানা দিয়ে খুঁজুন',
        colName: 'নাম',
        colPhone: 'ফোন নম্বর',
        colAddress: 'ঠিকানা',
        colInvoices: 'ইনভয়েস',
        colTotal: 'মোট ক্রয়',
        colLastDate: 'সর্বশেষ ক্রয়',
        colAction: 'অ্যাকশন',
        edit: 'সম্পাদনা',
        save: 'সংরক্ষণ',
        cancel: 'বাতিল',
        nameRequired: 'নাম অবশ্যই দিতে হবে।',
        saveFailed: 'সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।',
        loadFailed: 'দোকান ও ক্রেতার তথ্য লোড করা যায়নি।',
        emptyCustomers: 'এখনও কোনো ক্রেতা নেই। বিক্রি করলে ক্রেতার তথ্য স্বয়ংক্রিয়ভাবে এখানে যোগ হবে।',
        emptyShops: 'এখনও কোনো দোকান নিবন্ধিত নেই।',
      }
    : {
        title: 'Shops & Customers',
        customersTab: 'Customers',
        shopsTab: 'Shops',
        totalCustomers: 'Total Customers',
        totalShops: 'Registered Shops',
        totalPurchases: 'Total Purchases',
        addCustomer: 'Add Customer',
        editCustomer: 'Edit Customer',
        addShop: 'Add Shop',
        editShop: 'Edit Shop',
        search: 'Search by name, phone or address',
        colName: 'Name',
        colPhone: 'Phone',
        colAddress: 'Address',
        colInvoices: 'Invoices',
        colTotal: 'Total Spent',
        colLastDate: 'Last Purchase',
        colAction: 'Action',
        edit: 'Edit',
        save: 'Save',
        cancel: 'Cancel',
        nameRequired: 'Name is required.',
        saveFailed: 'Failed to save. Please try again.',
        loadFailed: 'Failed to load shops and customers.',
        emptyCustomers: 'No customers yet. Customers added during sales will appear here automatically.',
        emptyShops: 'No registered shops yet.',
      };

  const activeRows = tab === 'customers' ? customers : shops;
  const query = search.trim().toLowerCase();

  const filteredRows = useMemo(
    () =>
      activeRows.filter((r) => {
        if (!query) return true;
        return (
          (r.name || '').toLowerCase().includes(query) ||
          (r.phone || '').toLowerCase().includes(query) ||
          (r.address || '').toLowerCase().includes(query)
        );
      }),
    [activeRows, query]
  );

  const totalSpentAll = useMemo(
    () =>
      [...customers, ...shops].reduce((sum, item) => sum + (Number(item.total_spent) || 0), 0),
    [customers, shops]
  );

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Typography variant="h5" sx={{ fontWeight: 600, color: 'text.primary' }}>
          {copy.title}
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddOutlinedIcon />}
          onClick={() => setDialog({ open: true, kind: tab, record: null })}
          sx={{ fontWeight: 600 }}
        >
          {tab === 'customers' ? copy.addCustomer : copy.addShop}
        </Button>
      </Stack>

      {loadFailed && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {copy.loadFailed}
        </Alert>
      )}

      {/* Summary cards */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
          gap: 2,
          mb: 3,
        }}
      >
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              {copy.totalCustomers}
            </Typography>
            <PeopleOutlineIcon fontSize="small" color="primary" />
          </Stack>
          <Typography sx={{ mt: 1.5, fontSize: '1.5rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
            {formatNumber(customers.length)}
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              {copy.totalShops}
            </Typography>
            <StorefrontOutlinedIcon fontSize="small" color="warning" />
          </Stack>
          <Typography sx={{ mt: 1.5, fontSize: '1.5rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
            {formatNumber(shops.length)}
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            {copy.totalPurchases}
          </Typography>
          <Typography sx={{ mt: 1.5, fontSize: '1.5rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
            {formatTaka(totalSpentAll)}
          </Typography>
        </Paper>
      </Box>

      <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'stretch', sm: 'center' }}
          spacing={2}
          sx={{ px: 2.5, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tabs
            value={tab}
            onChange={(_, val) => setTab(val)}
            sx={{ minHeight: 40, '& .MuiTab-root': { minHeight: 40, fontWeight: 600 } }}
          >
            <Tab value="customers" label={`${copy.customersTab} (${formatNumber(customers.length)})`} />
            <Tab value="shops" label={`${copy.shopsTab} (${formatNumber(shops.length)})`} />
          </Tabs>

          <TextField
            size="small"
            placeholder={copy.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: { xs: '100%', sm: 280 } }}
            InputProps={{
              startAdornment: <SearchIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />,
            }}
          />
        </Stack>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colName}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colPhone}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colAddress}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colInvoices}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colTotal}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colLastDate}</TableCell>
                <TableCell align="center" sx={{ fontWeight: 600 }}>{copy.colAction}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                    {tab === 'customers' ? copy.emptyCustomers : copy.emptyShops}
                  </TableCell>
                </TableRow>
              ) : (
                filteredRows.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{row.name}</TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>
                      {row.phone || '—'}
                    </TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>{row.address || '—'}</TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                      {formatNumber(row.invoice_count || 0)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {formatTaka(row.total_spent || 0)}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                      {row.last_purchase
                        ? new Date(row.last_purchase).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')
                        : '—'}
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title={copy.edit}>
                        <IconButton
                          size="small"
                          aria-label={copy.edit}
                          onClick={() => setDialog({ open: true, kind: tab, record: row })}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <PartyDialog
        state={dialog}
        onClose={() => setDialog((d) => ({ ...d, open: false }))}
        onSaved={loadParties}
        copy={copy}
        fullScreen={isMobile}
      />
    </Box>
  );
}
