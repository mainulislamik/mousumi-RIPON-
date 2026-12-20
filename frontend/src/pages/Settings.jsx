import React, { useState } from 'react';
import {
  Box, Typography, Paper, Grid, Button, Switch, FormControlLabel,
  TextField, Alert, Card, CardContent, Stack,
} from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import LanguageIcon from '@mui/icons-material/Language';
import StorageIcon from '@mui/icons-material/Storage';
import LockResetOutlinedIcon from '@mui/icons-material/LockResetOutlined';
import axios from 'axios';
import { translations } from '../translations';
import { getLowStockThreshold, saveLowStockThreshold } from '../lib/stock';

const NOTIF_STORAGE_KEY = 'notifications_enabled';

function readStoredNotifications() {
  try {
    const val = window.localStorage.getItem(NOTIF_STORAGE_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export default function Settings({ lang = 'bn', setLang, userRole = 'Super Admin' }) {
  const isAdmin = userRole === 'Super Admin';
  const [lowStockThreshold, setLowStockThreshold] = useState(() => getLowStockThreshold());
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => readStoredNotifications());
  const [alert, setAlert] = useState({ type: '', msg: '' });

  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [pwSaving, setPwSaving] = useState(false);

  const t = (key) => translations[lang]?.[key] || translations.en?.[key] || key;

  const copy = lang === 'bn'
    ? {
        langTitle: 'ভাষা ও সাধারণ সেটিংস',
        sysLang: 'সিস্টেমের ভাষা (Language)',
        thresholdLabel: 'লো-স্টক অ্যালার্ট লিমিট',
        notifLabel: 'রিয়েল-টাইম নোটিফিকেশন সচল রাখুন',
        saveBtn: 'পরিবর্তনসমূহ সংরক্ষণ করুন',
        maintTitle: 'ডাটাবেজ ও সিস্টেম রক্ষণাবেক্ষণ',
        seedTitle: 'টেস্ট ডাটা সিড করুন (Seed Database)',
        seedDesc: 'ডাটাবেজ খালি থাকলে প্রাথমিক ডেমো পণ্য, দোকান ও ইনভয়েস ডাটা লোড করুন।',
        seedBtn: 'সিড করুন',
        confirmSeed: 'আপনি কি নিশ্চিতভাবে ডেমো ডাটা সিড করতে চান?',
        seedSuccess: 'ডাটাবেজ সফলভাবে সিড করা হয়েছে।',
        seedFailed: 'ডাটাবেজ সিড করা যায়নি।',
        sysInfoTitle: 'সিস্টেম তথ্য',
        sysVersion: 'ভার্সন: মেসার্স মৌসুমী স্টোর্স POS v2.6.0',
        sysStack: 'ব্যাকএন্ড: FastAPI + PostgreSQL | ফ্রন্টএন্ড: React + MUI',
        pwTitle: 'পাসওয়ার্ড পরিবর্তন',
        currentPw: 'বর্তমান পাসওয়ার্ড',
        newPw: 'নতুন পাসওয়ার্ড',
        confirmPw: 'নতুন পাসওয়ার্ড নিশ্চিত করুন',
        changePwBtn: 'পাসওয়ার্ড আপডেট করুন',
        pwMismatch: 'নতুন পাসওয়ার্ড দুটি মিলছে না।',
        pwShort: 'নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।',
        pwSuccess: 'পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে!',
        pwFailed: 'পাসওয়ার্ড পরিবর্তন করা যায়নি।',
      }
    : {
        langTitle: 'Language & General Preferences',
        sysLang: 'System Language',
        thresholdLabel: 'Low Stock Alert Threshold',
        notifLabel: 'Enable Real-Time Notifications',
        saveBtn: 'Save Changes',
        maintTitle: 'Database & System Maintenance',
        seedTitle: 'Seed Initial Sample Data',
        seedDesc: 'Load initial sample products, shops, and invoice records when database is empty.',
        seedBtn: 'Run Seeder',
        confirmSeed: 'Are you sure you want to seed initial demo data?',
        seedSuccess: 'Database seeded successfully.',
        seedFailed: 'Failed to seed database.',
        sysInfoTitle: 'System Information',
        sysVersion: 'Version: M/S Mousumi Stores POS v2.6.0',
        sysStack: 'Backend: FastAPI + PostgreSQL | Frontend: React + MUI',
        pwTitle: 'Change Password',
        currentPw: 'Current Password',
        newPw: 'New Password',
        confirmPw: 'Confirm New Password',
        changePwBtn: 'Update Password',
        pwMismatch: 'New passwords do not match.',
        pwShort: 'New password must be at least 4 characters.',
        pwSuccess: 'Password changed successfully!',
        pwFailed: 'Failed to change password.',
      };

  const handleSeedDatabase = async () => {
    if (!window.confirm(copy.confirmSeed)) return;
    try {
      const res = await axios.post('/api/seed');
      setAlert({ type: 'success', msg: res.data?.message || copy.seedSuccess });
    } catch (err) {
      console.error(err);
      setAlert({ type: 'error', msg: err.response?.data?.detail || copy.seedFailed });
    }
  };

  const handleSaveSettings = () => {
    const parsed = parseInt(lowStockThreshold, 10);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setAlert({
        type: 'error',
        msg: lang === 'bn' ? 'লো-স্টক লিমিট ০ বা তার বেশি হতে হবে।' : 'Low stock threshold must be 0 or greater.',
      });
      return;
    }
    saveLowStockThreshold(parsed);
    setLowStockThreshold(parsed);
    try {
      window.localStorage.setItem(NOTIF_STORAGE_KEY, String(notificationsEnabled));
    } catch {
      // Ignore storage failure
    }
    setAlert({
      type: 'success',
      msg: lang === 'bn' ? 'সেটিংস সফলভাবে সংরক্ষণ করা হয়েছে!' : 'Settings saved successfully!',
    });
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.new_password.length < 4) {
      setAlert({ type: 'error', msg: copy.pwShort });
      return;
    }
    if (pwForm.new_password !== pwForm.confirm_password) {
      setAlert({ type: 'error', msg: copy.pwMismatch });
      return;
    }
    setPwSaving(true);
    try {
      await axios.post('/api/auth/change-password', {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      setAlert({ type: 'success', msg: copy.pwSuccess });
    } catch (err) {
      setAlert({ type: 'error', msg: err.response?.data?.detail || copy.pwFailed });
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: 'text.primary', display: 'flex', alignItems: 'center', gap: 1 }}>
        <SettingsIcon color="primary" />
        {t('settings') || 'System Settings'}
      </Typography>

      {alert.msg && (
        <Alert severity={alert.type} sx={{ mb: 3 }} onClose={() => setAlert({ type: '', msg: '' })}>
          {alert.msg}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* General & Language Preferences */}
        <Grid item xs={12} md={6}>
          <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, height: '100%' }}>
            <Typography variant="h6" sx={{ mb: 2.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1, color: 'text.primary' }}>
              <LanguageIcon color="primary" />
              {copy.langTitle}
            </Typography>

            <Stack spacing={3}>
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                  {copy.sysLang}
                </Typography>
                <Stack direction="row" spacing={2}>
                  <Button
                    variant={lang === 'bn' ? 'contained' : 'outlined'}
                    onClick={() => setLang && setLang('bn')}
                    sx={{ fontWeight: 600, flex: 1 }}
                  >
                    বাংলা (Bangla)
                  </Button>
                  <Button
                    variant={lang === 'en' ? 'contained' : 'outlined'}
                    onClick={() => setLang && setLang('en')}
                    sx={{ fontWeight: 600, flex: 1 }}
                  >
                    English
                  </Button>
                </Stack>
              </Box>

              <TextField
                fullWidth
                size="small"
                label={copy.thresholdLabel}
                type="number"
                inputProps={{ min: 0 }}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={notificationsEnabled}
                    onChange={(e) => setNotificationsEnabled(e.target.checked)}
                    color="primary"
                  />
                }
                label={copy.notifLabel}
              />

              <Button variant="contained" color="primary" onClick={handleSaveSettings} sx={{ fontWeight: 700 }}>
                {copy.saveBtn}
              </Button>
            </Stack>
          </Paper>
        </Grid>

        {/* Security & Maintenance */}
        <Grid item xs={12} md={6}>
          <Stack spacing={3}>
            <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1, color: 'text.primary' }}>
                <LockResetOutlinedIcon color="primary" />
                {copy.pwTitle}
              </Typography>
              <Box component="form" onSubmit={handlePasswordChange}>
                <Stack spacing={2}>
                  <TextField
                    size="small"
                    type="password"
                    label={copy.currentPw}
                    value={pwForm.current_password}
                    onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                    required
                    fullWidth
                  />
                  <TextField
                    size="small"
                    type="password"
                    label={copy.newPw}
                    value={pwForm.new_password}
                    onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                    required
                    fullWidth
                  />
                  <TextField
                    size="small"
                    type="password"
                    label={copy.confirmPw}
                    value={pwForm.confirm_password}
                    onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
                    required
                    fullWidth
                  />
                  <Button type="submit" variant="outlined" disabled={pwSaving} sx={{ fontWeight: 600 }}>
                    {copy.changePwBtn}
                  </Button>
                </Stack>
              </Box>
            </Paper>

            <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1, color: 'text.primary' }}>
                <StorageIcon color="primary" />
                {copy.maintTitle}
              </Typography>
              <Stack spacing={2}>
                {isAdmin && (
                  <Card variant="outlined" sx={{ borderRadius: 2 }}>
                    <CardContent>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                        {copy.seedTitle}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {copy.seedDesc}
                      </Typography>
                      <Button variant="outlined" color="warning" size="small" onClick={handleSeedDatabase} sx={{ fontWeight: 600 }}>
                        {copy.seedBtn}
                      </Button>
                    </CardContent>
                  </Card>
                )}

                <Card variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                      {copy.sysInfoTitle}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {copy.sysVersion}
                      <br />
                      {copy.sysStack}
                    </Typography>
                  </CardContent>
                </Card>
              </Stack>
            </Paper>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}
