import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControl, FormControlLabel, IconButton, InputLabel, MenuItem, Paper, Select,
  Stack, Switch, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TextField, Tooltip, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import axios from 'axios';

const EMPTY_FORM = {
  name: '',
  username: '',
  phone: '',
  role: 'Sales Employee',
  password: '',
  is_active: true,
};

export default function Employees({ lang = 'bn', currentUserId }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [employees, setEmployees] = useState([]);
  const [alert, setAlert] = useState({ type: '', msg: '' });
  const [dialog, setDialog] = useState({ open: false, employee: null });
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const copy = lang === 'bn'
    ? {
        title: 'কর্মী ও অ্যাকাউন্ট ব্যবস্থাপনা',
        add: 'নতুন কর্মী যোগ করুন',
        edit: 'কর্মীর তথ্য সম্পাদনা',
        colName: 'নাম',
        colUsername: 'ইউজারনেম',
        colPhone: 'ফোন',
        colRole: 'পদবী',
        colStatus: 'স্ট্যাটাস',
        colAction: 'অ্যাকশন',
        admin: 'সুপার এডমিন',
        salesRole: 'সেলস কর্মী',
        active: 'সক্রিয়',
        inactive: 'নিষ্ক্রিয়',
        password: 'পাসওয়ার্ড',
        newPasswordOpt: 'নতুন পাসওয়ার্ড (পরিবর্তন করতে চাইলে দিন)',
        save: 'সংরক্ষণ',
        cancel: 'বাতিল',
        del: 'মুছুন',
        confirmDel: 'আপনি কি নিশ্চিতভাবে এই অ্যাকাউন্টটি মুছে ফেলতে চান?',
        loadFailed: 'কর্মীর তালিকা লোড করা যায়নি।',
        saveFailed: 'সংরক্ষণ করা যায়নি।',
        required: 'নাম, ইউজারনেম এবং কমপক্ষে ৪ অক্ষরের পাসওয়ার্ড দিন।',
      }
    : {
        title: 'Staff & Account Management',
        add: 'Add Employee',
        edit: 'Edit Employee',
        colName: 'Name',
        colUsername: 'Username',
        colPhone: 'Phone',
        colRole: 'Role',
        colStatus: 'Status',
        colAction: 'Action',
        admin: 'Super Admin',
        salesRole: 'Sales Employee',
        active: 'Active',
        inactive: 'Disabled',
        password: 'Password',
        newPasswordOpt: 'New Password (leave blank to keep current)',
        save: 'Save',
        cancel: 'Cancel',
        del: 'Delete',
        confirmDel: 'Are you sure you want to delete this account?',
        loadFailed: 'Failed to load employees.',
        saveFailed: 'Failed to save.',
        required: 'Name, username, and password (min 4 chars) are required.',
      };

  const loadEmployees = useCallback(async () => {
    try {
      const res = await axios.get('/api/employees');
      setEmployees(res.data || []);
    } catch (err) {
      console.error('Failed to load employees', err);
      setAlert({ type: 'error', msg: copy.loadFailed });
    }
  }, [copy.loadFailed]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setDialog({ open: true, employee: null });
  };

  const openEdit = (emp) => {
    setForm({
      name: emp.name || '',
      username: emp.username || '',
      phone: emp.phone || '',
      role: emp.role || 'Sales Employee',
      password: '',
      is_active: Boolean(emp.is_active),
    });
    setDialog({ open: true, employee: emp });
  };

  const handleSave = async () => {
    const editing = Boolean(dialog.employee);
    if (!form.name.trim() || (!editing && (!form.username.trim() || form.password.length < 4))) {
      setAlert({ type: 'error', msg: copy.required });
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await axios.put(`/api/employees/${dialog.employee.id}`, {
          name: form.name.trim(),
          phone: form.phone.trim(),
          role: form.role,
          password: form.password || null,
          is_active: form.is_active,
        });
      } else {
        await axios.post('/api/employees', {
          name: form.name.trim(),
          username: form.username.trim(),
          phone: form.phone.trim(),
          role: form.role,
          password: form.password,
          is_active: form.is_active,
        });
      }
      setDialog({ open: false, employee: null });
      loadEmployees();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.detail || copy.saveFailed });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (emp) => {
    if (!window.confirm(copy.confirmDel)) return;
    try {
      await axios.delete(`/api/employees/${emp.id}`);
      loadEmployees();
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.detail || copy.saveFailed });
    }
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
        <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
          {copy.title}
        </Typography>
        <Button variant="contained" startIcon={<AddOutlinedIcon />} onClick={openCreate} sx={{ fontWeight: 600 }}>
          {copy.add}
        </Button>
      </Stack>

      {alert.msg && (
        <Alert severity={alert.type || 'info'} sx={{ mb: 3 }} onClose={() => setAlert({ type: '', msg: '' })}>
          {alert.msg}
        </Alert>
      )}

      <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colName}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colUsername}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colPhone}</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{copy.colRole}</TableCell>
                <TableCell align="center" sx={{ fontWeight: 600 }}>{copy.colStatus}</TableCell>
                <TableCell align="center" sx={{ fontWeight: 600 }}>{copy.colAction}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {employees.map((emp) => (
                <TableRow key={emp.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{emp.name}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace' }}>{emp.username}</TableCell>
                  <TableCell>{emp.phone || '—'}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={emp.role === 'Super Admin' ? copy.admin : copy.salesRole}
                      color={emp.role === 'Super Admin' ? 'primary' : 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      size="small"
                      label={emp.is_active ? copy.active : copy.inactive}
                      color={emp.is_active ? 'success' : 'default'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Stack direction="row" spacing={0.5} justifyContent="center">
                      <Tooltip title={copy.edit}>
                        <IconButton size="small" onClick={() => openEdit(emp)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {emp.id !== currentUserId && (
                        <Tooltip title={copy.del}>
                          <IconButton size="small" color="error" onClick={() => handleDelete(emp)}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={dialog.open} onClose={() => setDialog({ open: false, employee: null })} maxWidth="sm" fullWidth fullScreen={isMobile}>
        <DialogTitle sx={{ fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{dialog.employee ? copy.edit : copy.add}</span>
          <IconButton size="small" onClick={() => setDialog({ open: false, employee: null })}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label={copy.colName}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              fullWidth
            />
            <TextField
              label={copy.colUsername}
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              disabled={Boolean(dialog.employee)}
              required
              fullWidth
            />
            <TextField
              label={copy.colPhone}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              fullWidth
            />
            <FormControl fullWidth size="small">
              <InputLabel id="emp-role-label">{copy.colRole}</InputLabel>
              <Select
                labelId="emp-role-label"
                value={form.role}
                label={copy.colRole}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <MenuItem value="Super Admin">{copy.admin}</MenuItem>
                <MenuItem value="Sales Employee">{copy.salesRole}</MenuItem>
              </Select>
            </FormControl>
            <TextField
              type="password"
              label={dialog.employee ? copy.newPasswordOpt : copy.password}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required={!dialog.employee}
              fullWidth
            />
            <FormControlLabel
              control={
                <Switch
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                />
              }
              label={copy.active}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDialog({ open: false, employee: null })} color="inherit">
            {copy.cancel}
          </Button>
          <Button variant="contained" onClick={handleSave} disabled={saving} sx={{ fontWeight: 600 }}>
            {copy.save}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
