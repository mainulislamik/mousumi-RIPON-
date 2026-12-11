// Low stock rule shared by Dashboard, Products, Inventory and Settings.
export const DEFAULT_LOW_STOCK_THRESHOLD = 10;
const THRESHOLD_KEY = 'low_stock_threshold';

export function getLowStockThreshold() {
  try {
    const stored = parseInt(window.localStorage.getItem(THRESHOLD_KEY), 10);
    return Number.isFinite(stored) && stored >= 0 ? stored : DEFAULT_LOW_STOCK_THRESHOLD;
  } catch {
    return DEFAULT_LOW_STOCK_THRESHOLD;
  }
}

export function saveLowStockThreshold(value) {
  try {
    window.localStorage.setItem(THRESHOLD_KEY, String(value));
  } catch {
    // Storage unavailable; the value applies to this session only.
  }
}

// 'out' when nothing is sellable, 'low' at or below the threshold, otherwise 'in'.
export function stockStatus(sellableStock, threshold = getLowStockThreshold()) {
  if (sellableStock <= 0) return 'out';
  if (sellableStock <= threshold) return 'low';
  return 'in';
}

export const STOCK_STATUS_LABELS = {
  en: { in: 'In stock', low: 'Low stock', out: 'Out of stock' },
  bn: { in: 'স্টকে আছে', low: 'স্টক কম', out: 'স্টক শেষ' },
};

export const STOCK_STATUS_TONES = {
  in: 'success',
  low: 'warning',
  out: 'error',
};
