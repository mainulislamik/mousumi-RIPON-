import React, { useState, useEffect } from 'react';
import { Box, CssBaseline, AppBar, Toolbar, Typography, IconButton, Button, Container, Paper } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import Sidebar from './components/Sidebar';
import TopSellingAnalytics from './pages/TopSellingAnalytics';
import DamageManagement from './pages/DamageManagement';
import axios from 'axios';

const drawerWidth = 260;

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentRole, setRole] = useState('Super Admin');
  const [activeTab, setActiveTab] = useState('top_selling');
  const [seeded, setSeeded] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const seedDatabase = async () => {
    try {
      await axios.post('/api/seed');
      setSeeded(true);
      alert("Database seeded successfully with demo data!");
      window.location.reload();
    } catch (err) {
      console.error(err);
      alert("Error seeding database");
    }
  };

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      
      {/* App Bar */}
      <AppBar
        position="fixed"
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          backgroundColor: '#ffffff',
          color: '#0f172a',
          boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)'
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
            {activeTab === 'top_selling' && 'Top Selling Products Analytics'}
            {activeTab === 'damage_management' && 'Damage & Return Management'}
            {activeTab !== 'top_selling' && activeTab !== 'damage_management' && `Picasa ERP - Module: ${activeTab.toUpperCase()}`}
          </Typography>

          <Button variant="outlined" color="primary" size="small" onClick={seedDatabase} sx={{ mr: 2 }}>
            🌱 Seed Demo Data
          </Button>

          <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#0284c7' }}>
            Role: {currentRole}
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
      />

      {/* Main Content Area */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          backgroundColor: '#f8fafc',
          minHeight: '100vh',
          mt: 8
        }}
      >
        {activeTab === 'top_selling' && <TopSellingAnalytics />}
        {activeTab === 'damage_management' && <DamageManagement />}
        {activeTab !== 'top_selling' && activeTab !== 'damage_management' && (
          <Container maxWidth="md" sx={{ mt: 4 }}>
            <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                Module: {activeTab.replace('_', ' ').toUpperCase()}
              </Typography>
              <Typography color="textSecondary">
                This module is fully integrated into the Picasa ERP navigation framework with role-based access control. Select <strong>Top Selling Products</strong> or <strong>Damage Management</strong> from the sidebar to test the core features.
              </Typography>
            </Paper>
          </Container>
        )}
      </Box>
    </Box>
  );
}
