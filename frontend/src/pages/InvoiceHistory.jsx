import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, IconButton, Paper, Stack, Tab, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Tabs, TextField, Tooltip, Typography,
  useMediaQuery, useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import axios from 'axios';
import { formatNumber, formatTaka } from '../lib/format';
import { openMousumiMemo } from '../lib/memo';

export default function InvoiceHistory({ lang = 'bn' }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [invoices, setInvoices] = useState([]);
  const [shops, setShops] = useState([]);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [actionMsg, setActionMsg] = useState({ type: '', text: '' });
  const [cancellingId, setCancellingId] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const loadInvoices = useCallback(async () => {
    try {
      const [invRes, shopRes] = await Promise.all([
        axios.get('/api/invoices'),
        axios.get('/api/shops').catch(() => ({ data: [] })),
      ]);
      setInvoices(invRes.data || []);
      setShops(shopRes.data || []);
      setLoadFailed(false);
    } catch (err) {
      console.error('Failed to load invoice history', err);
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const copy = lang === 'bn'
    ? {
        title: 'ইনভয়েস ইতিহাস ও ক্যাশমেমো',
        totalInvoices: 'মোট ইনভয়েস',
        totalSales: 'মোট বিক্রয়',
        avgBill: 'গড় বিল',
        all: 'সব',
        completed: 'সম্পন্ন',
        cancelled: 'বাতিল',
        search: 'মেমো, ক্রেতা বা ফোন খুঁজুন',
        colMemo: 'মেমো নং',
        colCustomer: 'দোকান / ক্রেতা',
        colItems: 'পণ্যসমূহ',
        colDate: 'তারিখ ও সময়',
        colStatus: 'স্ট্যাটাস',
        colAmount: 'সর্বমোট',
        colAction: 'অ্যাকশন',
        details: 'বিস্তারিত',
        printMemo: 'মেমো প্রিন্ট',
        empty: 'কোনো ইনভয়েস পাওয়া যায়নি।',
        loadFailed: 'ইনভয়েস তালিকা লোড করা যায়নি।',
        detailsTitle: (memo) => `ইনভয়েস বিস্তারিত — মেমো #${memo}`,
        customerLabel: 'ক্রেতা / দোকান',
        phoneLabel: 'ফোন',
        addressLabel: 'ঠিকানা',
        dateLabel: 'তারিখ',
        colProduct: 'পণ্যের নাম',
        colSku: 'কোড',
        colQty: 'পরিমাণ',
        colRate: 'দর',
        colTotal: 'মোট',
        close: 'বন্ধ করুন',
        pieces: 'পিস',
        subtotalLabel: 'মোট',
        discountLabel: 'ছাড় (−)',
        transportLabel: 'পরিবহন / অন্যান্য (+)',
        paidLabel: 'জমা',
        dueLabel: 'বাকি',
        cancelInvoice: 'বাতিল করুন',
        confirmCancel: (memo) => `মেমো #${memo} বাতিল করলে পণ্যের স্টক আবার যোগ হবে। আপনি কি নিশ্চিত?`,
        cancelSuccess: (memo) => `মেমো #${memo} বাতিল করা হয়েছে এবং স্টক ফেরত নেওয়া হয়েছে।`,
        cancelFailed: 'ইনভয়েস বাতিল করা যায়নি।',
      }
    : {
        title: 'Invoice History & Cash Memos',
        totalInvoices: 'Total Invoices',
        totalSales: 'Total Sales',
        avgBill: 'Average Bill',
        all: 'All',
        completed: 'Completed',
        cancelled: 'Cancelled',
        search: 'Search by memo #, customer, phone or item',
        colMemo: 'Memo #',
        colCustomer: 'Shop / Customer',
        colItems: 'Items',
        colDate: 'Date & Time',
        colStatus: 'Status',
        colAmount: 'Total',
        colAction: 'Action',
        details: 'Details',
        printMemo: 'Print Memo',
        empty: 'No invoices found.',
        loadFailed: 'Failed to load invoice history.',
        detailsTitle: (memo) => `Invoice Details — Memo #${memo}`,
        customerLabel: 'Customer / Shop',
        phoneLabel: 'Phone',
        addressLabel: 'Address',
        dateLabel: 'Date',
        colProduct: 'Product',
        colSku: 'SKU',
        colQty: 'Qty',
        colRate: 'Rate',
        colTotal: 'Total',
        close: 'Close',
        pieces: 'pcs',
        subtotalLabel: 'Subtotal',
        discountLabel: 'Discount (−)',
        transportLabel: 'Transport / Others (+)',
        paidLabel: 'Paid',
        dueLabel: 'Due',
        cancelInvoice: 'Cancel',
        confirmCancel: (memo) => `Cancelling Memo #${memo} will restore product stock. Continue?`,
        cancelSuccess: (memo) => `Memo #${memo} cancelled and stock restored.`,
        cancelFailed: 'Failed to cancel invoice.',
      };

  const completedInvoices = useMemo(
    () => invoices.filter((inv) => (inv.status || 'completed') === 'completed'),
    [invoices]
  );

  const totalSalesAmount = useMemo(
    () => completedInvoices.reduce((sum, inv) => sum + (Number(inv.total_amount) || 0), 0),
    [completedInvoices]
  );

  const avgBillAmount = completedInvoices.length > 0
    ? totalSalesAmount / completedInvoices.length
    : 0;

  const counts = useMemo(
    () => ({
      all: invoices.length,
      completed: completedInvoices.length,
      cancelled: invoices.filter((inv) => inv.status === 'cancelled').length,
    }),
    [invoices, completedInvoices]
  );

  const query = search.trim().toLowerCase();
  const visibleInvoices = useMemo(
    () =>
      invoices.filter((inv) => {
        const status = inv.status || 'completed';
        const matchesTab = tab === 'all' || status === tab;
        if (!matchesTab) return false;
        if (!query) return true;
        const memoStr = `#${inv.id}`;
        const itemsText = (inv.items || []).map((i) => `${i.name} ${i.sku}`).join(' ').toLowerCase();
        return (
          memoStr.includes(query) ||
          String(inv.id).includes(query) ||
          (inv.shop_name || '').toLowerCase().includes(query) ||
          (inv.shop_phone || '').toLowerCase().includes(query) ||
          itemsText.includes(query)
        );
      }),
    [invoices, tab, query]
  );

  const handleCancelInvoice = async (inv) => {
    if (!window.confirm(copy.confirmCancel(inv.id))) return;
    setCancellingId(inv.id);
    setActionMsg({ type: '', text: '' });
    try {
      await axios.post(`/api/invoices/${inv.id}/cancel`);
      setActionMsg({ type: 'success', text: copy.cancelSuccess(inv.id) });
      setSelectedInvoice(null);
      loadInvoices();
    } catch (err) {
      const detail = err.response?.data?.detail;
      setActionMsg({ type: 'error', text: typeof detail === 'string' ? detail : copy.cancelFailed });
    } finally {
      setCancellingId(null);
    }
  };

  const formatItemsSummary = (items = []) => {
    if (!items.length) return '—';
    const first = items[0];
    const summary = `${first.name} × ${formatNumber(first.quantity)}`;
    return items.length > 1 ? `${summary} (+${formatNumber(items.length - 1)})` : summary;
  };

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
      </Stack>

      {loadFailed && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {copy.loadFailed}
        </Alert>
      )}
      {actionMsg.text && (
        <Alert severity={actionMsg.type || 'info'} sx={{ mb: 3 }} onClose={() => setActionMsg({ type: '', text: '' })}>
          {actionMsg.text}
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
              {copy.totalInvoices}
            </Typography>
            <ReceiptLongOutlinedIcon fontSize="small" color="primary" />
          </Stack>
          <Typography sx={{ mt: 1.5, fontSize: '1.5rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
            {formatNumber(completedInvoices.length)}
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            {copy.totalSales}
          </Typography>
          <Typography sx={{ mt: 1.5, fontSize: '1.5rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
            {formatTaka(totalSalesAmount)}
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            {copy.avgBill}
          </Typography>
          <Typography sx={{ mt: 1.5, fontSize: '1.5rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
            {formatTaka(avgBillAmount)}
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
            <Tab value="all" label={`${copy.all} (${formatNumber(counts.all)})`} />
            <Tab value="completed" label={`${copy.completed} (${formatNumber(counts.completed)})`} />
            <Tab value="cancelled" label={`${copy.cancelled} (${formatNumber(counts.cancelled)})`} />
          </Tabs>

          <TextField
            size="small"
            placeholder={copy.search}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: { xs: '100%', sm: 320 } }}
            InputProps={{
              startAdornment: <SearchIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />,
            }}
          />
        </Stack>

        {isMobile ? (
          <Stack spacing={1.5} sx={{ p: 1.5 }}>
            {visibleInvoices.length === 0 ? (
              <Typography align="center" sx={{ py: 4, color: 'text.secondary' }}>
                {copy.empty}
              </Typography>
            ) : (
              visibleInvoices.map((inv) => {
                const status = inv.status || 'completed';
                return (
                  <Paper key={inv.id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                            #{inv.id}
                          </Typography>
                          <Chip
                            size="small"
                            label={status === 'completed' ? copy.completed : copy.cancelled}
                            color={status === 'completed' ? 'success' : 'default'}
                            variant="outlined"
                          />
                        </Stack>
                        <Typography variant="body2" sx={{ fontWeight: 600, mt: 0.5 }}>
                          {inv.shop_name}
                        </Typography>
                        {inv.shop_phone && (
                          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                            {inv.shop_phone}
                          </Typography>
                        )}
                      </Box>
                      <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                          {formatTaka(inv.total_amount)}
                        </Typography>
                        {(Number(inv.due_amount) || 0) > 0 && (
                          <Typography variant="caption" display="block" color="error.main" sx={{ fontWeight: 600 }}>
                            {copy.dueLabel}: {formatTaka(inv.due_amount)}
                          </Typography>
                        )}
                      </Box>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                      {formatItemsSummary(inv.items)}
                    </Typography>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1.5, pt: 1, borderTop: 1, borderColor: 'divider' }}>
                      <Typography variant="caption" color="text.secondary">
                        {inv.created_at ? new Date(inv.created_at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB') : '—'}
                      </Typography>
                      <Stack direction="row" spacing={1}>
                        <Button size="small" variant="text" onClick={() => setSelectedInvoice(inv)}>
                          {copy.details}
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<PrintOutlinedIcon />}
                          onClick={() => openMousumiMemo(inv, shops)}
                        >
                          {copy.printMemo}
                        </Button>
                      </Stack>
                    </Stack>
                  </Paper>
                );
              })
            )}
          </Stack>
        ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colMemo}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colCustomer}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colItems}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colDate}</TableCell>
                <TableCell align="center" sx={{ fontWeight: 600 }}>{copy.colStatus}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colAmount}</TableCell>
                <TableCell align="center" sx={{ fontWeight: 600 }}>{copy.colAction}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visibleInvoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                    {copy.empty}
                  </TableCell>
                </TableRow>
              ) : (
                visibleInvoices.map((inv) => {
                  const status = inv.status || 'completed';
                  return (
                    <TableRow key={inv.id} hover>
                      <TableCell sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                        #{inv.id}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {inv.shop_name}
                        </Typography>
                        {inv.shop_phone && (
                          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                            {inv.shop_phone}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary' }}>
                        {formatItemsSummary(inv.items)}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                        {inv.created_at
                          ? new Date(inv.created_at).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB')
                          : '—'}
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          size="small"
                          label={status === 'completed' ? copy.completed : copy.cancelled}
                          color={status === 'completed' ? 'success' : 'default'}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                        {formatTaka(inv.total_amount)}
                        {(Number(inv.due_amount) || 0) > 0 && (
                          <Typography variant="caption" display="block" color="error.main" sx={{ fontWeight: 600 }}>
                            {copy.dueLabel}: {formatTaka(inv.due_amount)}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={0.5} justifyContent="center" alignItems="center">
                          <Tooltip title={copy.details}>
                            <IconButton
                              size="small"
                              aria-label={copy.details}
                              onClick={() => setSelectedInvoice(inv)}
                            >
                              <VisibilityOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<PrintOutlinedIcon />}
                            onClick={() => openMousumiMemo(inv, shops)}
                            sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}
                          >
                            {copy.printMemo}
                          </Button>
                          {status === 'completed' && (
                            <Tooltip title={copy.cancelInvoice}>
                              <IconButton
                                size="small"
                                color="error"
                                aria-label={copy.cancelInvoice}
                                disabled={cancellingId === inv.id}
                                onClick={() => handleCancelInvoice(inv)}
                              >
                                <CancelOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
        )}
      </Paper>

      {/* Invoice Details Dialog */}
      <Dialog
        open={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        maxWidth="md"
        fullWidth
        fullScreen={isMobile}
      >
        {selectedInvoice && (
          <>
            <DialogTitle sx={{ fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{copy.detailsTitle(selectedInvoice.id)}</span>
              <IconButton size="small" onClick={() => setSelectedInvoice(null)} aria-label={copy.close}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={1} sx={{ mb: 2 }}>
                <Typography variant="body2">
                  <b>{copy.customerLabel}:</b> {selectedInvoice.shop_name}
                </Typography>
                {selectedInvoice.shop_phone && (
                  <Typography variant="body2">
                    <b>{copy.phoneLabel}:</b> {selectedInvoice.shop_phone}
                  </Typography>
                )}
                {selectedInvoice.shop_address && (
                  <Typography variant="body2">
                    <b>{copy.addressLabel}:</b> {selectedInvoice.shop_address}
                  </Typography>
                )}
                <Typography variant="body2" color="text.secondary">
                  <b>{copy.dateLabel}:</b>{' '}
                  {selectedInvoice.created_at
                    ? new Date(selectedInvoice.created_at).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB')
                    : '—'}
                </Typography>
              </Stack>

              <Divider sx={{ mb: 2 }} />

              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colProduct}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{copy.colSku}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colQty}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colRate}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>{copy.colTotal}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(selectedInvoice.items || []).map((item, idx) => (
                      <TableRow key={`${item.product_id}-${idx}`}>
                        <TableCell sx={{ fontWeight: 500 }}>{item.name}</TableCell>
                        <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>{item.sku}</TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                          {formatNumber(item.quantity)} {copy.pieces}
                        </TableCell>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                          {formatTaka(item.unit_price)}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                          {formatTaka(item.total_price)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <Stack spacing={0.75} sx={{ mt: 2, ml: 'auto', maxWidth: 280 }}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">{copy.subtotalLabel}:</Typography>
                  <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatTaka(selectedInvoice.subtotal ?? selectedInvoice.total_amount)}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">{copy.discountLabel}:</Typography>
                  <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatTaka(selectedInvoice.discount || 0)}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">{copy.transportLabel}:</Typography>
                  <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatTaka(selectedInvoice.transport_fee || 0)}
                  </Typography>
                </Stack>
                <Divider />
                <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{copy.colAmount}:</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {formatTaka(selectedInvoice.total_amount)}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">{copy.paidLabel}:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                    {formatTaka(selectedInvoice.paid_amount ?? selectedInvoice.total_amount)}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color={(Number(selectedInvoice.due_amount) || 0) > 0 ? 'error.main' : 'text.secondary'} sx={{ fontWeight: 600 }}>
                    {copy.dueLabel}:
                  </Typography>
                  <Typography variant="body2" color={(Number(selectedInvoice.due_amount) || 0) > 0 ? 'error.main' : 'text.primary'} sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {formatTaka(selectedInvoice.due_amount || 0)}
                  </Typography>
                </Stack>
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2, justifyContent: (selectedInvoice.status || 'completed') === 'completed' ? 'space-between' : 'flex-end' }}>
              {(selectedInvoice.status || 'completed') === 'completed' && (
                <Button
                  color="error"
                  startIcon={<CancelOutlinedIcon />}
                  disabled={cancellingId === selectedInvoice.id}
                  onClick={() => handleCancelInvoice(selectedInvoice)}
                >
                  {copy.cancelInvoice}
                </Button>
              )}
              <Stack direction="row" spacing={1}>
                <Button onClick={() => setSelectedInvoice(null)} color="inherit">
                  {copy.close}
                </Button>
                <Button
                  variant="contained"
                  startIcon={<PrintOutlinedIcon />}
                  onClick={() => openMousumiMemo(selectedInvoice, shops)}
                  sx={{ fontWeight: 600 }}
                >
                  {copy.printMemo}
                </Button>
              </Stack>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}
