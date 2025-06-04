import React, { useEffect } from 'react';
import { Box, AppBar, Toolbar, Typography, IconButton, Avatar, Paper, Grid, LinearProgress, List, ListItem, ListItemIcon, ListItemText, InputBase, Divider, ListItemButton, Button } from '@mui/material';
import { Home, Group, Event, Message, CardMembership, HelpOutline, Notifications, Settings, Person, Search } from '@mui/icons-material';
import { NavLink, useNavigate, useLocation, Outlet } from 'react-router-dom';
import AlumniProfile from '../alumni/Profile';
import { useAuthStore } from '../../store/authStore';

const menuLinks = [
  { label: 'Profilim', to: '/profile', icon: <Person /> },
  { label: 'Akış', to: '/dashboard', icon: <Home /> },
  { label: 'Üyeler', to: '/alumni', icon: <Group /> },
  { label: 'Etkinlikler', to: '/events', icon: <Event /> },
  { label: 'Mezun Kartım', to: '/card', icon: <CardMembership /> },
];

const user = {
  name: 'Emre Aktepe',
  location: 'İstanbul, Türkiye',
  avatar: '',
  profileCompletion: 85,
  lastUpdate: '23 Temmuz 2024 11.23',
  role: 'alumni', // default, will be replaced if real user data exists
};

const AlumniDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, user, isLoading } = useAuthStore();

  useEffect(() => {
    if (!isLoading && user && !profile) {
      navigate('/onboarding', { replace: true });
    }
  }, [user, profile, isLoading, navigate]);

  const quickLinks = [
    { icon: <Home />, label: 'Akış', to: '/dashboard' },
    { icon: <Person />, label: 'Alumni Dashboard', to: '/dashboard' },
    { icon: <Group />, label: 'Üyeler', to: '/alumni' },
    { icon: <Event />, label: 'Etkinlikler', to: '/events' },
    { icon: <Message />, label: 'Mesajlar', to: '/messages' },
    { icon: <CardMembership />, label: 'Mezun Kartım', to: '/card' },
    { icon: <HelpOutline />, label: 'Destek / Bilgi Edinme', to: '/support' },
  ];
  if (user.role === 'admin') {
    quickLinks.push({ icon: <Settings />, label: 'Admin Dashboard', to: '/admin' });
  }

  if (!profile) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Profilinizi tamamlamadan devam edemezsiniz.
        </Typography>
        <Button variant="contained" color="primary" onClick={() => navigate('/onboarding')}>
          Profili Tamamla
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#fafbfc', minHeight: '100vh' }}>
      <AppBar position="static" elevation={0} sx={{ bgcolor: '#b71c1c', color: '#fff', borderBottom: '1px solid #eee' }}>
        <Toolbar sx={{ justifyContent: 'space-between', minHeight: 56, px: { xs: 1, md: 4 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar src="/gsu-logo.png" alt="GSU" sx={{ width: 40, height: 40, bgcolor: '#fff', color: '#b71c1c', fontWeight: 700, fontSize: 20 }}>
              BÜ
            </Avatar>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', letterSpacing: 1, mr: 2 }}>
              Bilgi Alumni
            </Typography>
            <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 2 }}>
              <NavLink to="/" style={{ textDecoration: 'none', color: '#fff', fontWeight: 500, opacity: 0.8, marginRight: 8 }}>Ana Sayfa</NavLink>
              <NavLink to="/alumni" style={{ textDecoration: 'none', color: '#fff', fontWeight: 500, opacity: 0.8, marginRight: 8 }}>Mezunlar</NavLink>
              <NavLink to="/events" style={{ textDecoration: 'none', color: '#fff', fontWeight: 500, opacity: 0.8, marginRight: 8 }}>Etkinlikler</NavLink>
              <NavLink to="/career" style={{ textDecoration: 'none', color: '#fff', fontWeight: 500, opacity: 0.8, marginRight: 8 }}>Kariyer</NavLink>
              <NavLink to="/news" style={{ textDecoration: 'none', color: '#fff', fontWeight: 500, opacity: 0.8, marginRight: 8 }}>Haberler</NavLink>
              <NavLink to="/forum" style={{ textDecoration: 'none', color: '#fff', fontWeight: 500, opacity: 0.8 }}>Forum</NavLink>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton color="inherit" onClick={() => navigate('/notifications')}><Notifications /></IconButton>
            <IconButton color="inherit" onClick={() => navigate('/messages')}><Message /></IconButton>
            <IconButton color="inherit" onClick={() => navigate('/settings')}><Settings /></IconButton>
            <IconButton color="inherit" onClick={() => navigate('/profile')}>
              <Avatar sx={{ width: 32, height: 32, bgcolor: '#fff', color: '#b71c1c' }}>
                <Person />
              </Avatar>
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Genel Bakış Alanı */}
      <Box sx={{ bgcolor: '#F7E37B', py: 5, px: { xs: 2, md: 8 } }}>
        <Grid container alignItems="center" spacing={4}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Paper elevation={0} sx={{ display: 'flex', alignItems: 'center', p: 2, bgcolor: 'transparent', boxShadow: 'none' }}>
              <Avatar src={user.avatar} sx={{ width: 64, height: 64, mr: 2, bgcolor: '#eee', color: '#888' }} />
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>{user.name}</Typography>
                <Typography variant="body2" color="text.secondary">{user.location}</Typography>
              </Box>
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 2 }}>Genel Bakış</Typography>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <Paper elevation={0} sx={{ p: 2, bgcolor: 'transparent', boxShadow: 'none', textAlign: 'right' }}>
              <InputBase
                placeholder="Arama yap..."
                sx={{ bgcolor: '#fff', px: 2, py: 1, borderRadius: 2, width: '100%', maxWidth: 220, fontSize: 16, boxShadow: 1 }}
                startAdornment={<Search sx={{ mr: 1, color: '#bbb' }} />}
              />
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>Profil Doluluk Oranı</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LinearProgress variant="determinate" value={user.profileCompletion} sx={{ flex: 1, height: 8, borderRadius: 5, bgcolor: '#fff' }} />
                  <Typography variant="body2" sx={{ minWidth: 32, fontWeight: 700 }}>{user.profileCompletion}%</Typography>
                </Box>
                <Typography variant="caption" color="text.secondary">Son güncelleme<br />{user.lastUpdate}</Typography>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {/* Alt Kutu Alanı ve içerik */}
      <Grid container spacing={4} sx={{ mt: 0, px: { xs: 2, md: 8 }, pt: 4 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper elevation={1} sx={{ p: 3, borderRadius: 4 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>Hızlı Erişim</Typography>
            <List>
              {quickLinks.map((link, i) => (
                <ListItemButton key={link.label} sx={{ borderRadius: 2, mb: 0.5 }} onClick={() => navigate(link.to)}>
                  <ListItemIcon sx={{ minWidth: 36, color: '#F7E37B' }}>{link.icon}</ListItemIcon>
                  <ListItemText primary={link.label} />
                </ListItemButton>
              ))}
            </List>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Outlet />
        </Grid>
      </Grid>
    </Box>
  );
};

export default AlumniDashboard; 