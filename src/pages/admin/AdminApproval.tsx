import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  Avatar,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  Divider,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  CheckCircle,
  Cancel,
  Visibility,
  School,
  Work,
  LocationOn,
  Email,
  Phone,
  CalendarToday
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

interface Alumni {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone_number?: string;
  faculty?: string;
  department?: string;
  graduation_year?: number;
  membership_status: string;
  created_at: string;
  current_job?: any;
  address?: any;
  profile_photo?: string;
  bio?: string;
}

const AdminApproval: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [alumni, setAlumni] = useState<Alumni[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [viewDialog, setViewDialog] = useState<Alumni | null>(null);
  const [rejectDialog, setRejectDialog] = useState<Alumni | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    const checkAdminAccess = async () => {
      if (!user) {
        navigate('/login');
        return;
      }

      try {
        const { data } = await supabase
          .from('users')
          .select('role')
          .eq('id', user.id)
          .single();

        if (!data || data.role !== 'admin') {
          navigate('/dashboard');
          return;
        }
      } catch (error) {
        console.error('Access check failed:', error);
        navigate('/dashboard');
      }
    };

    checkAdminAccess();
  }, [user, navigate]);

  useEffect(() => {
    fetchPendingAlumni();
  }, []);

  const fetchPendingAlumni = async () => {
    setLoading(true);
    try {
      const { data: alumniData, error } = await supabase
        .from('alumni')
        .select(`
          *,
          users!inner(email)
        `)
        .eq('membership_status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedData = alumniData?.map(item => ({
        ...item,
        email: item.users?.email
      })) || [];

      setAlumni(formattedData);
    } catch (error) {
      console.error('Error fetching pending alumni:', error);
    }
    setLoading(false);
  };

  const handleApprove = async (alumniId: string) => {
    setActionLoading(alumniId);
    try {
      const { error } = await supabase
        .from('alumni')
        .update({ 
          admin_approval_status: 'approved',
          admin_approval_date: new Date().toISOString(),
          membership_status: 'active',
          membership_start_date: new Date().toISOString()
        })
        .eq('id', alumniId);
      if (error) throw error;
      await fetchPendingAlumni();
    } catch (error) {
      console.error('Error approving alumni:', error);
    }
    setActionLoading(null);
  };

  const handleReject = async () => {
    if (!rejectDialog) return;
    setActionLoading(rejectDialog.id);
    try {
      const { error } = await supabase
        .from('alumni')
        .update({ 
          admin_approval_status: 'rejected',
          admin_approval_date: new Date().toISOString(),
          membership_status: 'inactive',
          rejection_reason: rejectReason
        })
        .eq('id', rejectDialog.id);
      if (error) throw error;
      await fetchPendingAlumni();
      setRejectDialog(null);
      setRejectReason('');
    } catch (error) {
      console.error('Error rejecting alumni:', error);
    }
    setActionLoading(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'success';
      case 'pending': return 'warning';
      case 'inactive': return 'error';
      default: return 'default';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Aktif';
      case 'pending': return 'Beklemede';
      case 'inactive': return 'Reddedildi';
      default: return status;
    }
  };

  return (
    <Box minHeight="100vh" bgcolor="#fafafa">
      <Box bgcolor="white" borderBottom="1px solid #eee">
        <Box maxWidth="1200px" mx="auto" px={3} py={3}>
          <Box display="flex" alignItems="center" gap={2}>
            <CheckCircle sx={{ fontSize: 32, color: '#ff9800' }} />
            <Box>
              <Typography variant="h4" fontWeight={300} color="#1a1a1a">
                Üyelik Onayları
              </Typography>
              <Typography variant="body1" color="#666">
                Bekleyen mezun başvurularını inceleyin ve onaylayın
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      <Box maxWidth="1200px" mx="auto" px={3} py={4}>
        <Card elevation={0} sx={{ border: '1px solid #eee', borderRadius: 3 }}>
          <Box p={3} borderBottom="1px solid #eee">
            <Box display="flex" alignItems="center" justifyContent="between">
              <Typography variant="h6" fontWeight={500} color="#1a1a1a">
                Bekleyen Başvurular ({alumni.length})
              </Typography>
            </Box>
            {alumni.length > 0 && (
              <Alert severity="info" sx={{ mt: 2, borderRadius: 2 }}>
                {alumni.length} mezun başvurusu onayınızı bekliyor
              </Alert>
            )}
          </Box>

          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600, color: '#666' }}>Mezun</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: '#666' }}>Eğitim Bilgileri</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: '#666' }}>İletişim</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: '#666' }}>Başvuru Tarihi</TableCell>
                  <TableCell sx={{ fontWeight: 600, color: '#666' }}>İşlemler</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                      <CircularProgress size={32} />
                      <Typography variant="body2" color="#666" sx={{ mt: 2 }}>
                        Başvurular yükleniyor...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : alumni.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                      <CheckCircle sx={{ fontSize: 48, color: '#ccc', mb: 2 }} />
                      <Typography variant="h6" color="#666" gutterBottom>
                        Bekleyen başvuru yok
                      </Typography>
                      <Typography variant="body2" color="#999">
                        Tüm başvurular incelenmiş durumda
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  alumni.map((alumniItem) => (
                    <TableRow key={alumniItem.id} hover>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={2}>
                          <Avatar 
                            src={alumniItem.profile_photo}
                            sx={{ width: 40, height: 40, bgcolor: '#f5f5f5', color: '#666' }}
                          >
                            {alumniItem.first_name?.charAt(0)}{alumniItem.last_name?.charAt(0)}
                          </Avatar>
                          <Box>
                            <Typography variant="body1" fontWeight={500} color="#1a1a1a">
                              {alumniItem.first_name} {alumniItem.last_name}
                            </Typography>
                            <Chip
                              label={getStatusText(alumniItem.membership_status)}
                              size="small"
                              color={getStatusColor(alumniItem.membership_status) as any}
                              variant="outlined"
                            />
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box>
                          <Typography variant="body2" fontWeight={500}>
                            {alumniItem.faculty || 'Fakülte belirtilmemiş'}
                          </Typography>
                          <Typography variant="caption" color="#666">
                            {alumniItem.department || 'Bölüm belirtilmemiş'}
                          </Typography>
                          {alumniItem.graduation_year && (
                            <Typography variant="caption" color="#666" display="block">
                              Mezuniyet: {alumniItem.graduation_year}
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box>
                          <Typography variant="body2" display="flex" alignItems="center" gap={1} mb={0.5}>
                            <Email sx={{ fontSize: 14, color: '#666' }} />
                            {alumniItem.email || 'Email yok'}
                          </Typography>
                          {alumniItem.phone_number && (
                            <Typography variant="body2" display="flex" alignItems="center" gap={1}>
                              <Phone sx={{ fontSize: 14, color: '#666' }} />
                              {alumniItem.phone_number}
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" display="flex" alignItems="center" gap={1}>
                          <CalendarToday sx={{ fontSize: 14, color: '#666' }} />
                          {new Date(alumniItem.created_at).toLocaleDateString('tr-TR')}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box display="flex" gap={1}>
                          <Tooltip title="Detayları Görüntüle">
                            <IconButton
                              size="small"
                              onClick={() => setViewDialog(alumniItem)}
                              sx={{ color: '#666' }}
                            >
                              <Visibility fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Onayla">
                            <IconButton
                              size="small"
                              onClick={() => handleApprove(alumniItem.id)}
                              sx={{ color: '#4caf50' }}
                              disabled={actionLoading === alumniItem.id}
                            >
                              {actionLoading === alumniItem.id ? (
                                <CircularProgress size={16} />
                              ) : (
                                <CheckCircle fontSize="small" />
                              )}
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Reddet">
                            <IconButton
                              size="small"
                              onClick={() => setRejectDialog(alumniItem)}
                              sx={{ color: '#f44336' }}
                              disabled={actionLoading === alumniItem.id}
                            >
                              <Cancel fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Box>

      {/* View Details Dialog */}
      <Dialog 
        open={!!viewDialog} 
        onClose={() => setViewDialog(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" gap={2}>
            <Avatar 
              src={viewDialog?.profile_photo}
              sx={{ width: 48, height: 48 }}
            >
              {viewDialog?.first_name?.charAt(0)}{viewDialog?.last_name?.charAt(0)}
            </Avatar>
            <Box>
              <Typography variant="h6">
                {viewDialog?.first_name} {viewDialog?.last_name}
              </Typography>
              <Typography variant="body2" color="#666">
                Üyelik Başvuru Detayları
              </Typography>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent>
          {viewDialog && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" gutterBottom fontWeight={600}>
                  Kişisel Bilgiler
                </Typography>
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Email sx={{ fontSize: 16, color: '#666' }} />
                  <Typography variant="body2">{viewDialog.email || 'Belirtilmemiş'}</Typography>
                </Box>
                {viewDialog.phone_number && (
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <Phone sx={{ fontSize: 16, color: '#666' }} />
                    <Typography variant="body2">{viewDialog.phone_number}</Typography>
                  </Box>
                )}
                {viewDialog.address && (
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <LocationOn sx={{ fontSize: 16, color: '#666' }} />
                    <Typography variant="body2">
                      {typeof viewDialog.address === 'object' 
                        ? `${viewDialog.address.city || ''} ${viewDialog.address.country || ''}`.trim()
                        : viewDialog.address
                      }
                    </Typography>
                  </Box>
                )}
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle2" gutterBottom fontWeight={600}>
                  Eğitim Bilgileri
                </Typography>
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <School sx={{ fontSize: 16, color: '#666' }} />
                  <Typography variant="body2">{viewDialog.faculty || 'Belirtilmemiş'}</Typography>
                </Box>
                <Typography variant="body2" color="#666" ml={3}>
                  {viewDialog.department || 'Bölüm belirtilmemiş'}
                </Typography>
                {viewDialog.graduation_year && (
                  <Typography variant="body2" color="#666" ml={3}>
                    Mezuniyet Yılı: {viewDialog.graduation_year}
                  </Typography>
                )}
              </Grid>

              {viewDialog.current_job && (
                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle2" gutterBottom fontWeight={600}>
                    Mevcut İş Bilgileri
                  </Typography>
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <Work sx={{ fontSize: 16, color: '#666' }} />
                    <Typography variant="body2">
                      {typeof viewDialog.current_job === 'object'
                        ? `${viewDialog.current_job.title || ''} - ${viewDialog.current_job.company || ''}`
                        : viewDialog.current_job
                      }
                    </Typography>
                  </Box>
                </Grid>
              )}

              {viewDialog.bio && (
                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle2" gutterBottom fontWeight={600}>
                    Hakkında
                  </Typography>
                  <Typography variant="body2" color="#666">
                    {viewDialog.bio}
                  </Typography>
                </Grid>
              )}
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialog(null)}>Kapat</Button>
          <Button 
            onClick={() => {
              if (viewDialog) {
                handleApprove(viewDialog.id);
                setViewDialog(null);
              }
            }}
            variant="contained"
            color="success"
            disabled={!!actionLoading}
          >
            Onayla
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={!!rejectDialog} onClose={() => setRejectDialog(null)}>
        <DialogTitle>Başvuruyu Reddet</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="#666" mb={2}>
            {rejectDialog?.first_name} {rejectDialog?.last_name} adlı mezunun başvurusunu reddetmek istediğinizden emin misiniz?
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Red nedeni (isteğe bağlı)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialog(null)}>İptal</Button>
          <Button 
            onClick={handleReject}
            color="error"
            variant="contained"
            disabled={!!actionLoading}
          >
            Reddet
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminApproval;
