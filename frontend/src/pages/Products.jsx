import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, TextField, InputAdornment
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import axios from 'axios';
import { translations } from '../translations';

export default function Products({ lang = 'bn' }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const t = (key) => translations[lang]?.[key] || translations['en']?.[key] || key;

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/damage/products');
      setProducts(res.data);
    } catch (err) {
      console.error("Failed to load products", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.sku.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Box sx={{ p: { xs: 1, sm: 2 } }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: '#0f172a' }}>
        {t('products') || 'Products & Inventory'}
      </Typography>

      <Paper sx={{ p: 2, mb: 3, borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)' }}>
        <TextField
          fullWidth
          size="small"
          placeholder={lang === 'bn' ? 'পণ্য বা SKU দিয়ে খুঁজুন...' : 'Search products or SKU...'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" />
              </InputAdornment>
            ),
          }}
        />
      </Paper>

      <Paper sx={{ p: { xs: 1, sm: 2.5 }, borderRadius: 2, boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)' }}>
        <TableContainer>
          <Table size="small">
            <TableHead sx={{ backgroundColor: '#f8fafc' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>{t('product_name')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{t('sku')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">{t('available_stock')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">{t('damaged_stock')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredProducts.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                  <TableCell><code style={{ color: '#0284c7', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>{p.sku}</code></TableCell>
                  <TableCell align="right">
                    <Chip label={`${p.sellable_stock} Pcs`} size="small" variant="outlined" color="success" />
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: p.damaged_stock > 0 ? '#b91c1c' : '#64748b' }}>
                    {p.damaged_stock} Pcs
                  </TableCell>
                  <TableCell align="right">
                    {p.sellable_stock <= 10 ? (
                      <Chip label={t('low_stock')} size="small" color="warning" />
                    ) : (
                      <Chip label={t('in_stock')} size="small" color="success" variant="outlined" />
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {filteredProducts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 3, color: '#64748b' }}>
                    {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি।' : 'No products found.'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
