import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import {
  Box, CssBaseline, AppBar, Toolbar, Typography, IconButton, Stack, Skeleton,
  BottomNavigation, BottomNavigationAction, ToggleButton, ToggleButtonGroup, Tooltip,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import Sidebar, {
  SIDEBAR_WIDTH,
  SIDEBAR_COLLAPSED_WIDTH,
  SALES_EMPLOYEE_IDS,
} from './components/Sidebar';
import { buildTheme } from './theme';
import { translations } from './translations';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  saveAuthSession,
  setupAxiosAuth,
} from './lib/auth';
import Login from './pages/Login';
import axios from 'axios';

// Page components are code-split and loaded on first visit.
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Inventory = lazy(() => import('./pages/Inventory'));
const ShopsCustomers = lazy(() => import('./pages/ShopsCustomers'));
const Sales = lazy(() => import('./pages/Sales'));
const InvoiceHistory = lazy(() => import('./pages/InvoiceHistory'));
const PurchaseBills = lazy(() => import('./pages/PurchaseBills'));
const Reports = lazy(() => import('./pages/Reports'));
const DamageManagement = lazy(() => import('./pages/DamageManagement'));
const CompanyReturns = lazy(() => import('./pages/CompanyReturns'));
const Employees = lazy(() => import('./pages/Employees'));
const TopSellingAnalytics = lazy(() => import('./pages/TopSellingAnalytics'));
const Settings = lazy(() => import('./pages/Settings'));

const THEME_STORAGE_KEY = 'theme_mode';
const SHOP_TITLE = 'মেসার্স মৌসুমী স্টোর্স';

const ROUTES = {
  dashboard: '/dashboard',
  inventory: '/inventory',
  shops: '/shops',
  sales: '/sales',
  invoice_history: '/invoice-history',
  purchase_bills: '/purchase-bills',
  top_selling: '/top-selling',
  damage_management: '/damage-management',
  company_returns: '/company-returns',
  employees: '/employees',
  reports: '/reports',
  settings: '/settings',
};

const getTabFromPath = (pathname) => {
  const clean = pathname.replace(/\/+$/, '');
  return Object.keys(ROUTES).find((id) => ROUTES[id] === clean) || 'dashboard';
};

const readStoredThemeMode = () => {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

const BOTTOM_NAV_ITEMS = [
  { value: 'dashboard', icon: <DashboardOutlinedIcon /> },
  { value: 'sales', icon: <PointOfSaleOutlinedIcon /> },
  { value: 'inventory', icon: <Inventory2OutlinedIcon /> },
];

function PageFallback() {
  return (
    <Stack spacing={2} aria-busy="true" aria-label="Loading page">
      <Skeleton variant="rounded" height={40} width={240} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rounded" height={104} sx={{ flex: 1 }} />
        ))}
      </Stack>
      <Skeleton variant="rounded" height={360} />
    </Stack>
  );
}

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [lang, setLang] = useState('bn');
  const [user, setUser] = useState(() => (getStoredToken() ? getStoredUser() : null));
  const [authChecking, setAuthChecking] = useState(() => Boolean(getStoredToken()));

  const [themeMode, setThemeMode] = useState(readStoredThemeMode);
  const theme = useMemo(() => buildTheme(themeMode), [themeMode]);

  const handleLogout = useCallback(() => {
    clearAuthSession();
    setUser(null);
    setAuthChecking(false);
  }, []);

  const handleLogin = useCallback((token, loggedInUser) => {
    saveAuthSession(token, loggedInUser);
    setUser(loggedInUser);
    setAuthChecking(false);
  }, []);

  useEffect(() => {
    setupAxiosAuth(handleLogout);
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    axios
      .get('/api/auth/me')
      .then((res) => {
        saveAuthSession(token, res.data);
        setUser(res.data);
      })
      .catch(() => {
        clearAuthSession();
        setUser(null);
      })
      .finally(() => {
        setAuthChecking(false);
      });
  }, [handleLogout]);

  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // Storage unavailable (private mode, quota); the toggle still works for this session.
    }
  }, [themeMode]);

  const toggleThemeMode = () => setThemeMode((m) => (m === 'dark' ? 'light' : 'dark'));

  const [activeTab, setActiveTab] = useState(() => getTabFromPath(window.location.pathname));

  const currentRole = user?.role || 'Sales Employee';

  // Route guard: redirect Sales Employee away from admin-only tabs
  useEffect(() => {
    if (user && currentRole !== 'Super Admin' && !SALES_EMPLOYEE_IDS.includes(activeTab)) {
      setActiveTab('dashboard');
    }
  }, [user, currentRole, activeTab]);

  const isFirstSync = useRef(true);
  useEffect(() => {
    if (!user) return;
    const target = ROUTES[activeTab] || ROUTES.dashboard;
    if (window.location.pathname !== target) {
      const method = isFirstSync.current ? 'replaceState' : 'pushState';
      window.history[method]({ tab: activeTab }, '', target);
    }
    isFirstSync.current = false;
  }, [activeTab, user]);

  useEffect(() => {
    const handlePopState = () => setActiveTab(getTabFromPath(window.location.pathname));
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const t = (key) => translations[lang]?.[key] || translations.en?.[key] || key;

  const handleDrawerToggle = () => setMobileOpen((open) => !open);
  const handleCollapseToggle = () => setSidebarCollapsed((c) => !c);

  const sidebarWidth = sidebarCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;
  const pageLabel = t(activeTab) || activeTab;
  const roleLabel = currentRole === 'Super Admin'
    ? (lang === 'bn' ? 'সুপার এডমিন' : 'Super Admin')
    : (lang === 'bn' ? 'সেলস কর্মী' : 'Sales Employee');

  const renderPage = () => {
    if (currentRole !== 'Super Admin' && !SALES_EMPLOYEE_IDS.includes(activeTab)) {
      return <Dashboard setActiveTab={setActiveTab} lang={lang} />;
    }
    switch (activeTab) {
      case 'dashboard': return <Dashboard setActiveTab={setActiveTab} lang={lang} />;
      case 'sales': return <Sales lang={lang} />;
      case 'inventory': return <Inventory lang={lang} userRole={currentRole} />;
      case 'shops': return <ShopsCustomers lang={lang} />;
      case 'invoice_history': return <InvoiceHistory lang={lang} />;
      case 'purchase_bills': return <PurchaseBills lang={lang} />;
      case 'top_selling': return <TopSellingAnalytics lang={lang} />;
      case 'damage_management': return <DamageManagement lang={lang} userName={user?.name} userRole={currentRole} />;
      case 'company_returns': return <CompanyReturns lang={lang} userName={user?.name} />;
      case 'employees': return <Employees lang={lang} currentUserId={user?.id} />;
      case 'reports': return <Reports lang={lang} />;
      case 'settings': return <Settings lang={lang} setLang={setLang} userRole={currentRole} />;
      default: return <Dashboard setActiveTab={setActiveTab} lang={lang} />;
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {authChecking ? (
        <Box sx={{ p: 4 }}>
          <PageFallback />
        </Box>
      ) : !user ? (
        <Login
          onLogin={handleLogin}
          lang={lang}
          setLang={setLang}
          themeMode={themeMode}
          toggleThemeMode={toggleThemeMode}
        />
      ) : (
        <Box sx={{ display: 'flex', minHeight: '100dvh', bgcolor: 'background.default' }}>
          {/* Top App Bar */}
          <AppBar
            position="fixed"
            color="inherit"
            elevation={0}
            sx={{
              zIndex: (theme) => theme.zIndex.appBar,
              left: { xs: 0, md: sidebarWidth },
              width: { xs: '100%', md: `calc(100% - ${sidebarWidth}px)` },
              right: 0,
              bgcolor: 'background.paper',
              color: 'text.primary',
              borderBottom: 1,
              borderColor: 'divider',
              transition: 'left 200ms ease-out, width 200ms ease-out',
            }}
          >
            <Toolbar sx={{ gap: { xs: 1, sm: 1.5 }, minHeight: { xs: 56, sm: 64 } }}>
              <IconButton
                color="inherit"
                aria-label="open navigation menu"
                edge="start"
                onClick={handleDrawerToggle}
                sx={{ display: { md: 'none' } }}
              >
                <MenuIcon />
              </IconButton>

              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography
                  component="div"
                  noWrap
                  sx={{ fontWeight: 600, fontSize: { xs: '0.95rem', sm: '1.05rem' }, lineHeight: 1.3 }}
                >
                  {SHOP_TITLE}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap component="div">
                  {pageLabel}
                </Typography>
              </Box>

              <ToggleButtonGroup
                size="small"
                exclusive
                value={lang}
                onChange={(_, value) => value && setLang(value)}
                aria-label="language"
                sx={{ '& .MuiToggleButton-root': { px: 1.25, py: 0.5, fontWeight: 600, fontSize: '0.75rem', minWidth: 44 } }}
              >
                <ToggleButton value="bn" aria-label="Bangla">BN</ToggleButton>
                <ToggleButton value="en" aria-label="English">EN</ToggleButton>
              </ToggleButtonGroup>

              <Tooltip title={themeMode === 'dark' ? 'Light mode' : 'Dark mode'}>
                <IconButton
                  onClick={toggleThemeMode}
                  aria-label={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}
                >
                  {themeMode === 'dark' ? <LightModeOutlinedIcon fontSize="small" /> : <DarkModeOutlinedIcon fontSize="small" />}
                </IconButton>
              </Tooltip>

              <Typography
                variant="body2"
                sx={{ fontWeight: 600, color: 'primary.main', display: { xs: 'none', sm: 'block' } }}
              >
                {roleLabel}
              </Typography>

              <Tooltip title={lang === 'bn' ? 'লগআউট' : 'Sign Out'}>
                <IconButton
                  onClick={handleLogout}
                  aria-label={lang === 'bn' ? 'লগআউট' : 'Sign Out'}
                  sx={{ border: 1, borderColor: 'divider', borderRadius: 2, color: 'error.main' }}
                >
                  <LogoutOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Toolbar>
          </AppBar>

          {/* Sidebar */}
          <Sidebar
            currentRole={currentRole}
            userName={user?.name}
            onLogout={handleLogout}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            mobileOpen={mobileOpen}
            handleDrawerToggle={handleDrawerToggle}
            collapsed={sidebarCollapsed}
            onToggleCollapse={handleCollapseToggle}
            lang={lang}
          />

          {/* Main Content */}
          <Box
            component="main"
            sx={{
              flexGrow: 1,
              minWidth: 0,
              p: { xs: 1.5, sm: 3 },
              pt: { xs: 1.5, sm: 3 },
              pb: { xs: '96px', lg: 3 },
              mt: { xs: '56px', sm: '64px' },
              transition: 'width 200ms ease-out',
            }}
          >
            <Suspense fallback={<PageFallback />}>{renderPage()}</Suspense>
          </Box>

          {/* Mobile fixed bottom navigation */}
          <Box
            sx={{
              display: { xs: 'block', lg: 'none' },
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              width: '100%',
              zIndex: (theme) => theme.zIndex.appBar,
              bgcolor: 'background.paper',
              borderTop: 1,
              borderColor: 'divider',
              pb: 'env(safe-area-inset-bottom)',
            }}
          >
            <BottomNavigation
              showLabels
              value={BOTTOM_NAV_ITEMS.some((item) => item.value === activeTab) ? activeTab : 'menu_drawer'}
              onChange={(event, newValue) => {
                if (newValue === 'menu_drawer') {
                  setMobileOpen(true);
                } else {
                  setActiveTab(newValue);
                }
              }}
              sx={{
                bgcolor: 'transparent',
                height: 64,
                '& .MuiBottomNavigationAction-root': { minWidth: 'auto', px: 0 },
                '& .MuiBottomNavigationAction-root.Mui-selected': { color: 'primary.main' },
              }}
            >
              {BOTTOM_NAV_ITEMS.map((item) => (
                <BottomNavigationAction
                  key={item.value}
                  label={t(item.value)}
                  value={item.value}
                  icon={item.icon}
                />
              ))}
              <BottomNavigationAction label={t('app_menu')} value="menu_drawer" icon={<MenuIcon />} />
            </BottomNavigation>
          </Box>
        </Box>
      )}
    </ThemeProvider>
  );
}
