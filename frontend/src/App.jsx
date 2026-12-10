import React, { useState } from 'react';
import { Box, CssBaseline, AppBar, Toolbar, Typography, IconButton, Button, Container, Paper, BottomNavigation, BottomNavigationAction } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import InventoryIcon from '@mui/icons-material/Inventory';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import TopSellingAnalytics from './pages/TopSellingAnalytics';
import DamageManagement from './pages/DamageManagement';
import { translations } from './translations';
import axios from 'axios';

const drawerWidth = 260;

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentRole, setRole] = useState('Super Admin');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [lang, setLang] = useState('bn');
  const [seeded, setSeeded] = useState(false);

  const t = (key) => translations[lang][key] || key;

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const seedDatabase = async () => {
    try {
      await axios.post('/api/seed');
      setSeeded(true);
      alert(lang === 'bn' ? "ডেমো ডাটা সফলভাবে সিড করা হয়েছে!" : "Database seeded successfully with demo data!");
      window.location.reload();
    } catch (err) {
      console.error(err);
      alert("Error seeding database");
    }
  };

  return (
    <Box sx={{ display: 'flex', pb: { xs: '80px', md: 0 }, minHeight: '100vh', position: 'relative' }}>
      <CssBaseline />
      
      {/* App Bar */}
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          backgroundColor: '#ffffff',
          color: '#0f172a',
          boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)',
          zIndex: (theme) => theme.zIndex.drawer + 1
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, fontWeight: 'bold', fontSize: { xs: '1rem', sm: '1.25rem' } }}>
            {activeTab === 'dashboard' && t('dashboard')}
            {activeTab === 'products' && t('products')}
            {activeTab === 'inventory' && t('inventory')}
            {activeTab === 'sales' && t('sales')}
            {activeTab === 'top_selling' && t('top_selling')}
            {activeTab === 'damage_management' && t('damage_management')}
            {activeTab !== 'dashboard' && activeTab !== 'products' && activeTab !== 'inventory' && activeTab !== 'sales' && activeTab !== 'top_selling' && activeTab !== 'damage_management' && activeTab.toUpperCase()}
          </Typography>

          {/* Language Toggle Button */}
          <Button
            variant="outlined"
            size="small"
            onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
            sx={{ mr: 1, fontWeight: 'bold', fontSize: '0.75rem', minWidth: '45px' }}
          >
            {lang === 'en' ? 'বাংলা' : 'EN'}
          </Button>

          <Button variant="outlined" color="primary" size="small" onClick={seedDatabase} sx={{ mr: 2, fontWeight: 600, display: { xs: 'none', md: 'inline-flex' } }}>
            {t('seed_data')}
          </Button>

          <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#0284c7', display: { xs: 'none', sm: 'block' } }}>
            {currentRole}
          </Typography>
        </Toolbar>
      </AppBar>

      {/* Sidebar Navigation */}
      <Sidebar
        currentRole={currentRole}
        setRole={setRole}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mobileOpen={mobileOpen}
        handleDrawerToggle={handleDrawerToggle}
        lang={lang}
      />

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 1.5, sm: 3 },
          width: { md: `calc(100% - ${drawerWidth}px)` },
          backgroundColor: '#f8fafc',
          minHeight: '100vh',
          mt: 8,
          mb: { xs: 4, md: 0 }
        }}
      >
        {activeTab === 'dashboard' && <Dashboard setActiveTab={setActiveTab} lang={lang} />}
        {activeTab === 'products' && <Products lang={lang} />}
        {activeTab === 'inventory' && <Inventory lang={lang} />}
        {activeTab === 'sales' && <Sales lang={lang} />}
        {activeTab === 'top_selling' && <TopSellingAnalytics lang={lang} />}
        {activeTab === 'damage_management' && <DamageManagement lang={lang} />}
        {activeTab !== 'dashboard' && activeTab !== 'products' && activeTab !== 'inventory' && activeTab !== 'sales' && activeTab !== 'top_selling' && activeTab !== 'damage_management' && (
          <Container maxWidth="md" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                Module: {activeTab.replace('_', ' ').toUpperCase()}
              </Typography>
              <Typography color="textSecondary">
                {lang === 'bn' ? 'এই মডিউলটি স্টক ম্যানেজমেন্ট সিস্টেমে সফলভাবে সংযুক্ত রয়েছে।' : 'This module is fully integrated into the Stock Management framework.'}
              </Typography>
            </Paper>
          </Container>
        )}
      </Box>

      {/* Mobile App-Like Bottom Navigation Bar (Strictly Fixed) */}
      <Box
        sx={{
          display: { xs: 'block', lg: 'none' },
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          width: '100%',
          zIndex: 99999,
          backgroundColor: '#ffffff',
          borderTop: '1px solid #cbd5e1',
          boxShadow: '0 -4px 20px rgba(0,0,0,0.2)',
          transform: 'translate3d(0,0,0)'
        }}
      >
        <BottomNavigation
          value={['dashboard', 'products', 'inventory', 'sales'].includes(activeTab) ? activeTab : 'menu_drawer'}
          onChange={(event, newValue) => {
            if (newValue === 'menu_drawer') {
              setMobileOpen(true);
            } else {
              setActiveTab(newValue);
            }
          }}
          sx={{ backgroundColor: '#ffffff', height: '64px', '& .MuiBottomNavigationAction-root': { minWidth: 'auto', p: 0 } }}
        >
          <BottomNavigationAction label={t('dashboard')} value="dashboard" icon={<DashboardIcon />} sx={{ '&.Mui-selected': { color: '#0284c7' } }} />
          <BottomNavigationAction label={t('products')} value="products" icon={<ShoppingBagIcon />} sx={{ '&.Mui-selected': { color: '#0284c7' } }} />
          <BottomNavigationAction label={t('inventory')} value="inventory" icon={<InventoryIcon />} sx={{ '&.Mui-selected': { color: '#0284c7' } }} />
          <BottomNavigationAction label={t('sales')} value="sales" icon={<ReceiptLongIcon />} sx={{ '&.Mui-selected': { color: '#0284c7' } }} />
          <BottomNavigationAction label={t('app_menu')} value="menu_drawer" icon={<MenuIcon />} sx={{ '&.Mui-selected': { color: '#0284c7' } }} />
        </BottomNavigation>
      </Box>
    </Box>
  );
}
