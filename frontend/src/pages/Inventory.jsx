import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, Card, CardContent, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Chip
} from '@mui/material';
import axios from 'axios';
import { translations } from '../translations';

export default function Inventory({ lang = 'bn' }) {
  const [products, setProducts] = useState([]);
  const t = (key) => translations[lang]?.[key] || translations['en']?.[key] || key;

  useEffect(() => {
    axios.get('/api/damage/products')
      .then(res => setProducts(res.data))
      .catch(err => console.error(err));
  }, []);

  const totalSellable = products.reduce((acc, p) => acc + p.sellable_stock, 0);
  const totalDamaged = products.reduce((acc, p) => acc + p.damaged_stock, 0);

  return (
    <Box sx={{ p: { xs: 1, sm: 2 } }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3, color: '#0f172a' }}>
        {t('inventory') || 'Inventory Management'}
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6}>
          <Card sx={{ borderRadius: 2, borderLeft: '4px solid #16a34a' }}>
            <CardContent>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600 }}>
                {lang === 'bn' ? 'মোট বিক্রয়যোগ্য স্টক (Sellable)' : 'Total Sellable Stock'}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#15803d', mt: 1 }}>
                {totalSellable} {lang === 'bn' ? 'পিস' : 'Pcs'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6}>
          <Card sx={{ borderRadius: 2, borderLeft: '4px solid #ef4444' }}>
            <CardContent>
              <Typography color="textSecondary" variant="subtitle2" sx={{ fontWeight: 600 }}>
                {lang === 'bn' ? 'মোট ড্যামেজ স্টক (Damaged)' : 'Total Damaged Stock'}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#b91c1c', mt: 1 }}>
                {totalDamaged} {lang === 'bn' ? 'পিস' : 'Pcs'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper sx={{ p: { xs: 1, sm: 2.5 }, borderRadius: 2 }}>
        <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
          {lang === 'bn' ? 'স্টক লেভেল বিবরণী' : 'Stock Level Summary'}
        </Typography>
        <TableContainer>
          <Table size="small">
            <TableHead sx={{ backgroundColor: '#f8fafc' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>{t('product_name')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>{t('sku')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">{t('available_stock')}</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">{t('damaged_stock')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {products.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                  <TableCell><code style={{ color: '#0284c7', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>{p.sku}</code></TableCell>
                  <TableCell align="right">
                    <Chip label={`${p.sellable_stock} Pcs`} size="small" color="success" variant="outlined" />
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: p.damaged_stock > 0 ? '#b91c1c' : '#64748b' }}>
                    {p.damaged_stock} Pcs
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}
