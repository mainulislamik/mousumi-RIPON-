import React, { useState } from 'react';
import {
  Box, Typography, Paper, Grid, Button, Switch, FormControlLabel,
  TextField, Divider, Alert, Card, CardContent, Stack
} from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import LanguageIcon from '@mui/icons-material/Language';
import StorageIcon from '@mui/icons-material/Storage';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import SecurityIcon from '@mui/icons-material/Security';
import axios from 'axios';
import { translations } from '../translations';
import { getLowStockThreshold, saveLowStockThreshold } from '../lib/stock';

export default function Settings({ lang = 'bn', setLang }) {
  const [lowStockThreshold, setLowStockThreshold] = useState(() => getLowStockThreshold());
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [alert, setAlert] = useState({ type: '', msg: '' });

  const t = (key) => translations[lang]?.[key] || translations['en']?.[key] || key;

  const handleSeedDatabase = async () => {
    try {
      await axios.post('/api/seed');
      setAlert({ type: 'success', msg: lang === 'bn' ? 'ডাটাবেজ সফলভাবে সিড করা হয়েছে।' : 'Database seeded successfully.' });
    } catch (err) {
      console.error(err);
      setAlert({ type: 'error', msg: 'Failed to seed database.' });
    }
  };

  const handleSaveSettings = () => {
    const parsed = parseInt(lowStockThreshold, 10);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setAlert({ type: 'error', msg: lang === 'bn' ? 'লো-স্টক লিমিট ০ বা তার বেশি হতে হবে।' : 'Low stock threshold must be 0 or greater.' });
      return;
    }
    saveLowStockThreshold(parsed);
    setLowStockThreshold(parsed);
    setAlert({ type: 'success', msg: lang === 'bn' ? 'সেটিংস সফলভাবে সংরক্ষণ করা হয়েছে!' : 'Settings saved successfully!' });
  };

  return (
    <Box sx={{ p: { xs: 1, sm: 3 } }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 1 }}>
        <SettingsIcon color="primary" fontSize="large" />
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
          <Paper sx={{ p: 3, borderRadius: 3, height: '100%', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
            <Typography variant="h6" sx={{ mb: 2.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
              <LanguageIcon color="primary" />
              {lang === 'bn' ? 'ভাষা ও সাধারণ সেটিংস' : 'Language & General Preferences'}
            </Typography>

            <Stack spacing={3}>
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                  {lang === 'bn' ? 'সিস্টেমের ভাষা (Language)' : 'System Language'}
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
                label={lang === 'bn' ? 'লো-স্টক অ্যালার্ট লিমিট' : 'Low Stock Alert Threshold'}
                type="number"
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
                label={lang === 'bn' ? 'রিয়েল-টাইম নোটিফিকেশন সচল রাখুন' : 'Enable Real-Time Notifications'}
              />

              <Button variant="contained" color="primary" onClick={handleSaveSettings} sx={{ fontWeight: 700 }}>
                {lang === 'bn' ? 'পরিবর্তনসমূহ সংরক্ষণ করুন' : 'Save Changes'}
              </Button>
            </Stack>
          </Paper>
        </Grid>

        {/* Database & System Maintenance */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3, borderRadius: 3, height: '100%', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <Box>
              <Typography variant="h6" sx={{ mb: 2.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                <StorageIcon color="primary" />
                {lang === 'bn' ? 'ডাটাবেজ ও সিস্টেম রক্ষণাবেক্ষণ' : 'Database & System Maintenance'}
              </Typography>

              <Stack spacing={2.5}>
                <Card variant="outlined" sx={{ borderRadius: 2, borderColor: '#e2e8f0' }}>
                  <CardContent>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                      {lang === 'bn' ? 'টেস্ট ডাটা সিড করুন (Seed Database)' : 'Seed Initial Sample Data'}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                      {lang === 'bn' ? 'সিস্টেমের প্রাথমিক ডেমো পণ্য, দোকান এবং রিটার্ন ডাটা পুনরায় লোড করুন।' : 'Reload initial sample products, shops, and return records into the database.'}
                    </Typography>
                    <Button variant="outlined" color="warning" size="small" onClick={handleSeedDatabase} sx={{ fontWeight: 600 }}>
                      {lang === 'bn' ? 'সিড করুন' : 'Run Seeder'}
                    </Button>
                  </CardContent>
                </Card>

                <Card variant="outlined" sx={{ borderRadius: 2, borderColor: '#e2e8f0' }}>
                  <CardContent>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                      {lang === 'bn' ? 'সিস্টেম ইনফো' : 'System Information'}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Version: StockWhisk POS v2.5.0 (Docker Production)<br />
                      Backend: FastAPI + SQLAlchemy + PostgreSQL<br />
                      Frontend: React + Material-UI + Recharts
                    </Typography>
                  </CardContent>
                </Card>
              </Stack>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
