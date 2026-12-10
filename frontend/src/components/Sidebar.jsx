import React from 'react';
import {
  Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  Divider, Box, Typography, Select, MenuItem, FormControl, InputLabel
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import InventoryIcon from '@mui/icons-material/Inventory';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import StorefrontIcon from '@mui/icons-material/Storefront';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import HistoryIcon from '@mui/icons-material/History';
import DescriptionIcon from '@mui/icons-material/Description';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import PeopleIcon from '@mui/icons-material/People';
import InsertChartIcon from '@mui/icons-material/InsertChart';
import SettingsIcon from '@mui/icons-material/Settings';
import SecurityIcon from '@mui/icons-material/Security';

const drawerWidth = 260;

export default function Sidebar({ currentRole, setRole, activeTab, setActiveTab, mobileOpen, handleDrawerToggle }) {
  // Super Admin Navigation
  const superAdminMenu = [
    { id: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { id: 'products', label: 'Products', icon: <ShoppingBagIcon /> },
    { id: 'inventory', label: 'Inventory', icon: <InventoryIcon /> },
    { id: 'stock_in_out', label: 'Stock IN / OUT', icon: <CompareArrowsIcon /> },
    { id: 'shops', label: 'Shops / Customers', icon: <StorefrontIcon /> },
    { id: 'sales', label: 'Sales & Billing', icon: <ReceiptLongIcon /> },
    { id: 'invoice_history', label: 'Invoice History', icon: <HistoryIcon /> },
    { id: 'purchase_bills', label: 'Purchase Bills', icon: <DescriptionIcon /> },
    { id: 'top_selling', label: 'Top Selling Products', icon: <AssessmentIcon /> },
    { id: 'damage_management', label: 'Damage Management', icon: <ReportProblemIcon /> },
    { id: 'company_returns', label: 'Company Returns', icon: <LocalShippingIcon /> },
    { id: 'employees', label: 'Employees', icon: <PeopleIcon /> },
    { id: 'reports', label: 'Reports', icon: <InsertChartIcon /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon /> },
    { id: 'audit_logs', label: 'Audit Logs', icon: <SecurityIcon /> },
  ];

  // Sales Employee Navigation
  const salesEmployeeMenu = [
    { id: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { id: 'products', label: 'Product Search', icon: <ShoppingBagIcon /> },
    { id: 'inventory', label: 'Inventory', icon: <InventoryIcon /> },
    { id: 'shops', label: 'Shops / Customers', icon: <StorefrontIcon /> },
    { id: 'sales', label: 'Create Invoice', icon: <ReceiptLongIcon /> },
    { id: 'invoice_history', label: 'Invoice History', icon: <HistoryIcon /> },
    { id: 'damage_management', label: 'Damage Return Entry', icon: <ReportProblemIcon /> },
  ];

  const menuItems = currentRole === 'Super Admin' ? superAdminMenu : salesEmployeeMenu;

  const drawerContent = (
    <Box sx={{ overflow: 'auto' }}>
      <Box sx={{ p: 2, borderBottom: '1px solid #e2e8f0', backgroundColor: '#0f172a', color: '#fff' }}>
        <Typography variant="h6" align="center" sx={{ fontWeight: 'bold', color: '#38bdf8' }}>
          STOCK MANAGEMENT
        </Typography>
        <Typography variant="caption" display="block" align="center" sx={{ color: '#94a3b8' }}>
          Stock Management System
        </Typography>
      </Box>

      <Box sx={{ p: 2 }}>
        <FormControl fullWidth size="small">
          <InputLabel id="role-select-label">Switch Role</InputLabel>
          <Select
            labelId="role-select-label"
            value={currentRole}
            label="Switch Role"
            onChange={(e) => setRole(e.target.value)}
          >
            <MenuItem value="Super Admin">Super Admin</MenuItem>
            <MenuItem value="Sales Employee">Sales Employee</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Divider />

      <List>
        {menuItems.map((item) => (
          <ListItem key={item.id} disablePadding>
            <ListItemButton
              selected={activeTab === item.id}
              onClick={() => {
                setActiveTab(item.id);
                if (mobileOpen) handleDrawerToggle();
              }}
              sx={{
                '&.Mui-selected': {
                  backgroundColor: '#e0f2fe',
                  borderRight: '4px solid #0284c7',
                  '& .MuiListItemIcon-root': { color: '#0284c7' },
                  '& .MuiListItemText-primary': { color: '#0369a1', fontWeight: 'bold' }
                },
                '&:hover': {
                  backgroundColor: '#f1f5f9'
                }
              }}
            >
              <ListItemIcon sx={{ color: '#64748b', minWidth: 40 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: '0.9rem' }} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box component="nav" sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}>
      {/* Mobile drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth }
        }}
      >
        {drawerContent}
      </Drawer>

      {/* Desktop drawer */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', md: 'block' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth }
        }}
        open
      >
        {drawerContent}
      </Drawer>
    </Box>
  );
}
