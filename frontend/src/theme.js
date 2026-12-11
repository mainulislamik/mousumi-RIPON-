import { createTheme } from '@mui/material/styles';

// Surface and text tokens per mode. Light keeps the original slate ramp.
const tokens = {
  light: {
    bgDefault: '#f8fafc',
    bgPaper: '#ffffff',
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    textMuted: '#64748b',
    hairline: 'rgba(15, 23, 42, 0.08)',
    hairlineStrong: 'rgba(15, 23, 42, 0.16)',
    hoverFill: 'rgba(15, 23, 42, 0.04)',
    outlinedHover: '#f8fafc',
    primary: '#0284c7',
    primaryDark: '#0369a1',
  },
  dark: {
    bgDefault: '#0b1120',
    bgPaper: '#111a2e',
    textPrimary: '#f1f5f9',
    textSecondary: '#cbd5e1',
    textMuted: '#94a3b8',
    hairline: 'rgba(148, 163, 184, 0.16)',
    hairlineStrong: 'rgba(148, 163, 184, 0.28)',
    hoverFill: 'rgba(241, 245, 249, 0.06)',
    outlinedHover: '#17213a',
    primary: '#38bdf8',
    primaryDark: '#0ea5e9',
  },
};

const focusRing = (c) => `2px solid ${c}`;

const fontFamily = "'Hind Siliguri', system-ui, -apple-system, 'Segoe UI', sans-serif";

export function buildTheme(mode = 'light') {
  const t = tokens[mode] ? tokens[mode] : tokens.light;
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: {
        main: t.primary,
        dark: t.primaryDark,
        contrastText: isDark ? '#0b1120' : '#ffffff',
      },
      secondary: {
        main: '#6366f1',
        dark: '#4f46e5',
        contrastText: '#ffffff',
      },
      text: {
        primary: t.textPrimary,
        secondary: t.textSecondary,
        disabled: t.textMuted,
      },
      background: {
        default: t.bgDefault,
        paper: t.bgPaper,
      },
      divider: t.hairline,
    },

    shape: {
      borderRadius: 8,
    },

    spacing: 8,

    typography: {
      fontFamily,
      fontSize: 14,
      fontWeightLight: 400,
      fontWeightRegular: 400,
      fontWeightMedium: 500,
      fontWeightBold: 600,
      h1: { fontSize: '2.25rem', fontWeight: 600, lineHeight: 1.25, letterSpacing: '-0.02em' },
      h2: { fontSize: '1.75rem', fontWeight: 600, lineHeight: 1.3, letterSpacing: '-0.01em' },
      h3: { fontSize: '1.5rem', fontWeight: 600, lineHeight: 1.35, letterSpacing: 0 },
      h4: { fontSize: '1.25rem', fontWeight: 600, lineHeight: 1.4, letterSpacing: 0 },
      h5: { fontSize: '1.125rem', fontWeight: 600, lineHeight: 1.45, letterSpacing: 0 },
      h6: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.5, letterSpacing: 0 },
      subtitle1: { fontSize: '1rem', fontWeight: 500, lineHeight: 1.5, letterSpacing: 0 },
      subtitle2: { fontSize: '0.875rem', fontWeight: 500, lineHeight: 1.5, letterSpacing: 0 },
      body1: { fontSize: '1rem', lineHeight: 1.6, letterSpacing: 0 },
      body2: { fontSize: '0.875rem', lineHeight: 1.6, letterSpacing: 0 },
      button: { fontSize: '0.875rem', fontWeight: 500, lineHeight: 1.5, letterSpacing: 0, textTransform: 'none' },
      caption: { fontSize: '0.75rem', lineHeight: 1.5, letterSpacing: 0 },
      overline: { fontSize: '0.75rem', lineHeight: 1.5, letterSpacing: 0, textTransform: 'none' },
    },

    // Hairline borders and surface steps instead of shadows.
    shadows: Array(25).fill('none'),

    components: {
      MuiCssBaseline: {
        styleOverrides: {
          ':root': {
            colorScheme: mode,
          },
          body: {
            fontFamily,
            WebkitFontSmoothing: 'antialiased',
            MozOsxFontSmoothing: 'grayscale',
          },
        },
      },

      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
          },
        },
      },

      MuiCard: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            borderRadius: 12,
            border: `1px solid ${t.hairline}`,
            boxShadow: 'none',
            backgroundColor: t.bgPaper,
            transition: 'border-color 150ms ease-out',
          },
        },
      },

      MuiCardContent: {
        styleOverrides: {
          root: {
            padding: 20,
            '&:last-child': {
              paddingBottom: 20,
            },
          },
        },
      },

      MuiCardHeader: {
        styleOverrides: {
          root: {
            padding: 20,
          },
        },
      },

      MuiButtonBase: {
        styleOverrides: {
          root: {
            '&.Mui-focusVisible': {
              outline: focusRing(t.primary),
              outlineOffset: 2,
            },
          },
        },
      },

      MuiButton: {
        defaultProps: {
          disableElevation: true,
          disableRipple: false,
        },
        styleOverrides: {
          root: {
            borderRadius: 8,
            padding: '8px 16px',
            minHeight: 36,
            boxShadow: 'none',
            transition: 'background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out',
            '&:hover': {
              boxShadow: 'none',
            },
            '&:active': {
              transform: 'scale(0.98)',
            },
          },
          sizeSmall: {
            minHeight: 32,
            padding: '4px 12px',
            fontSize: '0.8125rem',
          },
          sizeLarge: {
            minHeight: 40,
            padding: '8px 20px',
            fontSize: '0.9375rem',
          },
          containedPrimary: {
            '&:hover': {
              backgroundColor: t.primaryDark,
            },
          },
          containedSecondary: {
            '&:hover': {
              backgroundColor: '#4f46e5',
            },
          },
          outlined: {
            borderColor: t.hairline,
            color: t.textPrimary,
            backgroundColor: t.bgPaper,
            '&:hover': {
              borderColor: t.hairlineStrong,
              backgroundColor: t.outlinedHover,
            },
          },
          text: {
            color: t.textSecondary,
            '&:hover': {
              color: t.textPrimary,
              backgroundColor: t.hoverFill,
            },
          },
        },
      },

      MuiIconButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            padding: 8,
            color: t.textSecondary,
            transition: 'background-color 150ms ease-out, color 150ms ease-out',
            '&:hover': {
              color: t.textPrimary,
              backgroundColor: t.hoverFill,
            },
          },
        },
      },

      MuiTextField: {
        defaultProps: {
          size: 'small',
        },
      },

      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            backgroundColor: t.bgPaper,
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: t.hairline,
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: t.hairlineStrong,
            },
          },
        },
      },

      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            fontWeight: 500,
          },
        },
      },

      MuiDivider: {
        styleOverrides: {
          root: {
            borderColor: t.hairline,
          },
        },
      },
    },
  });
}

// Default export stays the light theme for any existing consumers.
const theme = buildTheme('light');

export default theme;
