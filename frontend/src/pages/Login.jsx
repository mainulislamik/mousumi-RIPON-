import React, { useState } from 'react';
import {
  Alert, Box, Button, IconButton, InputAdornment, Paper, Stack, TextField,
  ToggleButton, ToggleButtonGroup, Tooltip, Typography,
} from '@mui/material';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import axios from 'axios';

export default function Login({ onLogin, lang = 'bn', setLang, themeMode = 'light', toggleThemeMode }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const copy = lang === 'bn'
    ? {
        shopTitle: 'মেসার্স মৌসুমী স্টোর্স',
        subtitle: 'স্টক ম্যানেজমেন্ট ও বিলিং সিস্টেম',
        heading: 'অ্যাকাউন্টে লগইন করুন',
        username: 'ইউজারনেম',
        password: 'পাসওয়ার্ড',
        submit: 'লগইন করুন',
        submitting: 'যাচাই হচ্ছে...',
        required: 'ইউজারনেম ও পাসওয়ার্ড দিন।',
        failed: 'ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।',
      }
    : {
        shopTitle: 'M/S Mousumi Stores',
        subtitle: 'Stock Management & Billing System',
        heading: 'Sign in to continue',
        username: 'Username',
        password: 'Password',
        submit: 'Sign In',
        submitting: 'Signing in...',
        required: 'Username and password are required.',
        failed: 'Invalid username or password.',
      };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError(copy.required);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('/api/auth/login', {
        username: username.trim(),
        password,
      });
      onLogin(res.data.token, res.data.user);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : copy.failed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        bgcolor: 'background.default',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        position: 'relative',
      }}
    >
      <Stack direction="row" spacing={1} sx={{ position: 'absolute', top: 16, right: 16 }}>
        <ToggleButtonGroup
          size="small"
          exclusive
          value={lang}
          onChange={(_, val) => val && setLang(val)}
          aria-label="language"
          sx={{ '& .MuiToggleButton-root': { px: 1.25, py: 0.5, fontWeight: 600, fontSize: '0.75rem' } }}
        >
          <ToggleButton value="bn">BN</ToggleButton>
          <ToggleButton value="en">EN</ToggleButton>
        </ToggleButtonGroup>
        <Tooltip title={themeMode === 'dark' ? 'Light mode' : 'Dark mode'}>
          <IconButton
            onClick={toggleThemeMode}
            aria-label="toggle theme"
            sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}
          >
            {themeMode === 'dark' ? <LightModeOutlinedIcon fontSize="small" /> : <DarkModeOutlinedIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
      </Stack>

      <Paper variant="outlined" sx={{ width: '100%', maxWidth: 400, p: { xs: 3, sm: 4 }, borderRadius: 3 }}>
        <Stack alignItems="center" spacing={1} sx={{ mb: 3, textAlign: 'center' }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              display: 'grid',
              placeItems: 'center',
              mb: 0.5,
            }}
          >
            <LockOutlinedIcon />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
            {copy.shopTitle}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {copy.subtitle}
          </Typography>
        </Stack>

        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: 'text.primary' }}>
          {copy.heading}
        </Typography>

        {error && (
          <Alert severity="error" variant="outlined" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <TextField
              label={copy.username}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              fullWidth
              required
            />
            <TextField
              label={copy.password}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              fullWidth
              required
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword((s) => !s)}
                      edge="end"
                      size="small"
                      aria-label="toggle password visibility"
                    >
                      {showPassword ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={loading}
              fullWidth
              sx={{ py: 1.25, fontWeight: 600 }}
            >
              {loading ? copy.submitting : copy.submit}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
}
