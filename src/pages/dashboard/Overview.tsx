import React from 'react';
import { Avatar, Box, Divider, Paper, Typography } from '@mui/material';

const Overview = () => (
  <Paper elevation={1} sx={{ p: 3, borderRadius: 4, display: 'flex', alignItems: 'flex-start', gap: 2 }}>
    <Avatar src="/gsu-logo.png" alt="GSU" sx={{ width: 56, height: 56, bgcolor: '#fff', border: '2px solid #F7E37B', mr: 2 }} />
    <Box>
      <Typography variant="h6" sx={{ fontWeight: 700 }}>Galatasaray Üniversitesi</Typography>
      <Typography variant="caption" color="text.secondary">1 yıl önce</Typography>
      <Divider sx={{ my: 1 }} />
      <Typography variant="body1" sx={{ mb: 1 }}>Sevgili mezunumuz,</Typography>
      <Typography variant="body2" color="text.secondary">Sizleri yeniden görmek çok güzel. Hoş geldiniz.</Typography>
    </Box>
  </Paper>
);

export default Overview; 