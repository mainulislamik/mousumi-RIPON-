import React from 'react';
import {
  Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText,
  Divider, Box, Typography, IconButton, Tooltip, useTheme
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import TrendingUpOutlinedIcon from '@mui/icons-material/TrendingUpOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import { translations } from '../translations';

export const SIDEBAR_WIDTH = 260;
export const SIDEBAR_COLLAPSED_WIDTH = 72;

const MOBILE_DRAWER_Z_INDEX = 1450;

const NAV_ICONS = {
  dashboard: DashboardOutlinedIcon,
  inventory: Inventory2OutlinedIcon,
  shops: StorefrontOutlinedIcon,
  sales: PointOfSaleOutlinedIcon,
  invoice_history: ReceiptLongOutlinedIcon,
  purchase_bills: DescriptionOutlinedIcon,
  top_selling: TrendingUpOutlinedIcon,
  damage_management: ReportProblemOutlinedIcon,
  company_returns: LocalShippingOutlinedIcon,
  employees: GroupOutlinedIcon,
  reports: BarChartOutlinedIcon,
  settings: SettingsOutlinedIcon,
};

export const SUPER_ADMIN_IDS = [
  'dashboard', 'sales', 'inventory', 'shops', 'invoice_history', 'purchase_bills',
  'top_selling', 'damage_management', 'company_returns', 'employees', 'reports', 'settings',
];

export const SALES_EMPLOYEE_IDS = [
  'dashboard', 'sales', 'inventory', 'shops', 'invoice_history', 'damage_management',
];

export default function Sidebar({
  currentRole,
  userName,
  onLogout,
  activeTab,
  setActiveTab,
  mobileOpen,
  handleDrawerToggle,
  collapsed = false,
  onToggleCollapse,
  lang = 'bn',
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const primary = theme.palette.primary.main;

  const t = (key) => translations[lang]?.[key] || translations.en?.[key] || key;

  const menuIds = currentRole === 'Super Admin' ? SUPER_ADMIN_IDS : SALES_EMPLOYEE_IDS;

  const glassPaperSx = {
    boxSizing: 'border-box',
    width: SIDEBAR_WIDTH,
    backgroundImage: 'none',
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.85)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    borderRight: 1,
    borderColor: 'divider',
    overflowX: 'hidden',
    transition: 'width 200ms ease-out',
  };

  const navItemSx = {
    position: 'relative',
    mx: 1,
    borderRadius: 2,
    minHeight: 44,
    color: 'text.secondary',
    transition: 'background-color 150ms ease-out, color 150ms ease-out',
    '& .MuiListItemIcon-root': { color: 'inherit', transition: 'color 150ms ease-out' },
    '&:hover': {
      backgroundColor: alpha(primary, 0.08),
      color: 'text.primary',
    },
    '&.Mui-selected': {
      color: 'primary.main',
      backgroundColor: alpha(primary, 0.14),
      '&:hover': { backgroundColor: alpha(primary, 0.18) },
    },
    '&.Mui-selected::before': {
      content: '""',
      position: 'absolute',
      left: 0,
      top: 10,
      bottom: 10,
      width: 3,
      borderRadius: 2,
      backgroundColor: 'primary.main',
    },
  };

  const renderContent = (isCollapsed) => (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box
        sx={{
          px: isCollapsed ? 1 : 2,
          py: 2,
          minHeight: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          gap: 1,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        {!isCollapsed && (
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600, fontSize: '1rem', lineHeight: 1.3 }} noWrap>
              {lang === 'bn' ? 'স্টক ম্যানেজমেন্ট' : 'Stock Management'}
            </Typography>
            <Typography variant="caption" color="text.secondary" component="div" noWrap>
              {lang === 'bn' ? 'ইনভেন্টরি ও বিলিং' : 'Inventory & billing'}
            </Typography>
          </Box>
        )}

        {/* Desktop: collapse toggle */}
        <IconButton
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          size="small"
          sx={{ display: { xs: 'none', md: 'inline-flex' }, flexShrink: 0 }}
        >
          {isCollapsed ? <ChevronRightIcon fontSize="small" /> : <ChevronLeftIcon fontSize="small" />}
        </IconButton>

        {/* Mobile: close button */}
        <IconButton
          onClick={handleDrawerToggle}
          aria-label="close navigation menu"
          size="small"
          sx={{ display: { md: 'none' }, flexShrink: 0 }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {!isCollapsed && (
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="caption" color="text.secondary" display="block">
            {t('role') || 'Role'}
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }} noWrap>
            {userName || (currentRole === 'Super Admin' ? 'Super Admin' : 'Staff')}
          </Typography>
          <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 600 }}>
            {currentRole === 'Super Admin'
              ? (lang === 'bn' ? 'সুপার এডমিন' : 'Super Admin')
              : (lang === 'bn' ? 'সেলস কর্মী' : 'Sales Employee')}
          </Typography>
        </Box>
      )}

      {!isCollapsed && <Divider />}

      <List component="div" aria-label="main navigation" sx={{ py: 1, flexGrow: 1, overflowY: 'auto' }}>
        {menuIds.map((id) => {
          const Icon = NAV_ICONS[id];
          const label = t(id);
          const selected = activeTab === id;

          const button = (
            <ListItemButton
              selected={selected}
              aria-current={selected ? 'page' : undefined}
              aria-label={isCollapsed ? label : undefined}
              onClick={() => {
                setActiveTab(id);
                if (mobileOpen) handleDrawerToggle();
              }}
              sx={{
                ...navItemSx,
                justifyContent: isCollapsed ? 'center' : 'flex-start',
                px: isCollapsed ? 0 : 1.5,
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: isCollapsed ? 0 : 40,
                  justifyContent: 'center',
                  color: 'inherit',
                }}
              >
                <Icon fontSize="small" />
              </ListItemIcon>
              {!isCollapsed && (
                <ListItemText
                  primary={label}
                  primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: selected ? 600 : 500, noWrap: true }}
                />
              )}
            </ListItemButton>
          );

          return (
            <ListItem key={id} disablePadding sx={{ display: 'block' }}>
              {isCollapsed ? (
                <Tooltip title={label} placement="right" arrow>
                  {button}
                </Tooltip>
              ) : (
                button
              )}
            </ListItem>
          );
        })}
      </List>

      {onLogout && (
        <>
          <Divider />
          <List sx={{ py: 1 }}>
            <ListItem disablePadding sx={{ display: 'block' }}>
              {isCollapsed ? (
                <Tooltip title={lang === 'bn' ? 'লগআউট' : 'Sign Out'} placement="right" arrow>
                  <ListItemButton
                    onClick={onLogout}
                    sx={{ ...navItemSx, justifyContent: 'center', px: 0, color: 'error.main' }}
                  >
                    <ListItemIcon sx={{ minWidth: 0, justifyContent: 'center', color: 'inherit' }}>
                      <LogoutOutlinedIcon fontSize="small" />
                    </ListItemIcon>
                  </ListItemButton>
                </Tooltip>
              ) : (
                <ListItemButton onClick={onLogout} sx={{ ...navItemSx, px: 1.5, color: 'error.main' }}>
                  <ListItemIcon sx={{ minWidth: 40, justifyContent: 'center', color: 'inherit' }}>
                    <LogoutOutlinedIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText
                    primary={lang === 'bn' ? 'লগআউট' : 'Sign Out'}
                    primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: 600 }}
                  />
                </ListItemButton>
              )}
            </ListItem>
          </List>
        </>
      )}
    </Box>
  );

  return (
    <Box
      component="nav"
      aria-label="sidebar"
      sx={{
        width: { md: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH },
        flexShrink: { md: 0 },
        transition: 'width 200ms ease-out',
      }}
    >
      {/* Mobile temporary drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          zIndex: MOBILE_DRAWER_Z_INDEX,
          '& .MuiDrawer-paper': { ...glassPaperSx, zIndex: MOBILE_DRAWER_Z_INDEX },
        }}
      >
        {renderContent(false)}
      </Drawer>

      {/* Desktop persistent, collapsible drawer */}
      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: 'none', md: 'block' },
          '& .MuiDrawer-paper': {
            ...glassPaperSx,
            width: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
          },
        }}
      >
        {renderContent(collapsed)}
      </Drawer>
    </Box>
  );
}
