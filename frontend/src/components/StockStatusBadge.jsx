import React from 'react';
import { Box } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { STOCK_STATUS_LABELS, STOCK_STATUS_TONES } from '../lib/stock';

// One stock status as a quiet tinted tag with a colored dot. Colors come from the theme palette.
export default function StockStatusBadge({ status, lang = 'bn' }) {
  const tone = STOCK_STATUS_TONES[status] || 'success';
  const label = STOCK_STATUS_LABELS[lang]?.[status] || STOCK_STATUS_LABELS.en[status];

  return (
    <Box
      component="span"
      sx={(theme) => ({
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1,
        height: 24,
        px: 1,
        borderRadius: 1,
        fontSize: '0.75rem',
        fontWeight: 500,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        color: theme.palette.text.primary,
        bgcolor: alpha(theme.palette[tone].main, theme.palette.mode === 'dark' ? 0.16 : 0.1),
      })}
    >
      <Box
        component="span"
        aria-hidden="true"
        sx={(theme) => ({ width: 6, height: 6, borderRadius: '50%', bgcolor: theme.palette[tone].main, flexShrink: 0 })}
      />
      {label}
    </Box>
  );
}
