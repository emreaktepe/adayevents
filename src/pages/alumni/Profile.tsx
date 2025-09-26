import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useAuth } from '../../hooks/useAuth.jsx';
import { supabase } from '../../lib/supabase';
import { Box, Card, CardContent, Typography, Avatar, Button, TextField, Grid, Alert, CircularProgress, Chip } from '@mui/material';
import { Edit as EditIcon, Save as SaveIcon, Cancel as CancelIcon, Logout as LogoutIcon } from '@mui/icons-material';
import { useDuesStatus } from '../../hooks/useDuesStatus';
import PaymentWarning from '../../components/dues/PaymentWarning';

const AlumniProfile: React.FC = () => {
  const { profile, user, isLoading, setProfile } = useAuthStore();
  const { logout } = useAuth();
  const { duesInfo, refreshDuesStatus } = useDuesStatus();
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (profile) {
      setEditData({ ...profile });
    }
  }, [profile]);

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!profile) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <Alert severity="error">Profil bulunamadı. Onboarding sürecini tamamlamanız gerekiyor.</Alert>
      </Box>
    );
  }

  const handleEdit = () => {
    setIsEditing(true);
    setError('');
    setSuccess('');
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditData({ ...profile });
    setError('');
  };

  const handleChange = (field: string, value: any) => {
    setEditData((prev: any) => ({
      ...prev,
      [field]: value
    }));
  };

  const handleNestedChange = (parent: string, field: string, value: any) => {
    setEditData((prev: any) => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
      }
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');

      const updateData = {
        first_name: editData.first_name,
        last_name: editData.last_name,
        phone_number: editData.phone_number,
        mobile_number: editData.mobile_number,
        bio: editData.bio,
        linkedin_url: editData.linkedin_url,
        website: editData.website,
        skills: editData.skills || [],
        interests: editData.interests || [],
        current_job: editData.current_job || {}
      };

      const { error: updateError, data } = await supabase
        .from('alumni')
        .update(updateData)
        .eq('id', profile.id)
        .select()
        .single();

      if (updateError) throw updateError;

      setProfile(data);
      setIsEditing(false);
      setSuccess('Profil başarıyla güncellendi!');
      
      // Success mesajını 3 saniye sonra gizle
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Güncelleme sırasında bir hata oluştu');
    } finally {
      setSaving(false);
    }
  };

  const getDisplayValue = (value: any, defaultValue = '-') => {
    if (!value) return defaultValue;
    if (typeof value === 'object') {
      if (value.title) return value.title;
      if (value.city) return value.city;
      return JSON.stringify(value);
    }
    return value;
  };

  // Parse reference member ids (JSON array or comma separated string)
  const getReferenceIds = (): string[] => {
    const raw: any = (profile as any)?.reference_member_ids;
    if (!raw) return [];
    try {
      if (Array.isArray(raw)) return raw as string[];
      const parsed = JSON.parse(raw as string);
      if (Array.isArray(parsed)) return parsed as string[];
    } catch (e) {
      // ignore
    }
    if (typeof raw === 'string') {
      return raw.split(',').map((s: string) => s.trim()).filter(Boolean);
    }
    return [];
  };

  return (
    <Box maxWidth="800px" mx="auto" p={3}>
      {/* Payment Warning */}
      {(duesInfo.hasOverduePayment || !duesInfo.isActive) && (
        <Box mb={3}>
          <PaymentWarning duesInfo={duesInfo} onPaymentConfirmed={refreshDuesStatus} />
        </Box>
      )}

      {/* Success/Error Messages */}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Profile Header */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box display="flex" alignItems="center" gap={3} mb={2}>
            <Avatar 
              sx={{ width: 80, height: 80 }}
              src={profile.profile_photo}
            >
              {profile.first_name?.charAt(0)}{profile.last_name?.charAt(0)}
            </Avatar>
            <Box flex={1}>
              <Typography variant="h4" gutterBottom>
                {profile.first_name} {profile.last_name}
              </Typography>
              <Typography variant="body1" color="text.secondary" gutterBottom>
                {getDisplayValue(profile.current_job?.title, 'Meslek bilgisi eklenmemiş')}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {profile.faculty} - {profile.department} ({profile.graduation_year})
              </Typography>
            </Box>
            <Box display="flex" gap={1}>
              <Button
                variant="outlined"
                startIcon={<LogoutIcon />}
                onClick={logout}
                color="error"
              >
                Çıkış
              </Button>
              <Button
                variant={isEditing ? "outlined" : "contained"}
                startIcon={isEditing ? <CancelIcon /> : <EditIcon />}
                onClick={isEditing ? handleCancel : handleEdit}
                disabled={saving}
              >
                {isEditing ? 'İptal' : 'Düzenle'}
              </Button>
              {isEditing && (
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={saving ? <CircularProgress size={20} /> : <SaveIcon />}
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? 'Kaydediliyor...' : 'Kaydet'}
                </Button>
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        {/* Kişisel Bilgiler */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Kişisel Bilgiler</Typography>
              
              {isEditing ? (
                <Box display="flex" flexDirection="column" gap={2}>
                  <TextField
                    label="Ad"
                    value={editData.first_name || ''}
                    onChange={(e) => handleChange('first_name', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Soyad"
                    value={editData.last_name || ''}
                    onChange={(e) => handleChange('last_name', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Telefon"
                    value={editData.phone_number || ''}
                    onChange={(e) => handleChange('phone_number', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Cep Telefonu"
                    value={editData.mobile_number || ''}
                    onChange={(e) => handleChange('mobile_number', e.target.value)}
                    fullWidth
                    size="small"
                  />
                </Box>
              ) : (
                <Box>
                  <Typography variant="body2" gutterBottom>
                    <strong>E-posta:</strong> {user?.email}
                  </Typography>
                  <Typography variant="body2" gutterBottom>
                    <strong>Telefon:</strong> {getDisplayValue(profile.phone_number)}
                  </Typography>
                  <Typography variant="body2" gutterBottom>
                    <strong>Cep Telefonu:</strong> {getDisplayValue(profile.mobile_number)}
                  </Typography>
                  <Typography variant="body2" gutterBottom>
                    <strong>Doğum Tarihi:</strong> {getDisplayValue(profile.birth_date)}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Üyelik Durumu:</strong> {profile.membership_status === 'pending' ? 'Beklemede' : profile.membership_status === 'active' ? 'Aktif' : 'Pasif'}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Eğitim Bilgileri */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Eğitim Bilgileri</Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Fakülte:</strong> {getDisplayValue(profile.faculty)}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Bölüm:</strong> {getDisplayValue(profile.department)}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Program:</strong> {getDisplayValue(profile.program)}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Mezuniyet Yılı:</strong> {getDisplayValue(profile.graduation_year)}
              </Typography>
              <Typography variant="body2" gutterBottom>
                <strong>Derece:</strong> {getDisplayValue(profile.degree)}
              </Typography>
              <Typography variant="body2">
                <strong>GPA:</strong> {getDisplayValue(profile.gpa)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Mesleki Bilgiler */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Mesleki Bilgiler</Typography>
              
              {isEditing ? (
                <Box display="flex" flexDirection="column" gap={2}>
                  <TextField
                    label="Mevcut Pozisyon"
                    value={editData.current_job?.title || ''}
                    onChange={(e) => handleNestedChange('current_job', 'title', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Şirket"
                    value={editData.current_job?.company || ''}
                    onChange={(e) => handleNestedChange('current_job', 'company', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="LinkedIn URL"
                    value={editData.linkedin_url || ''}
                    onChange={(e) => handleChange('linkedin_url', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Web Sitesi"
                    value={editData.website || ''}
                    onChange={(e) => handleChange('website', e.target.value)}
                    fullWidth
                    size="small"
                  />
                </Box>
              ) : (
                <Box>
                  <Typography variant="body2" gutterBottom>
                    <strong>Mevcut Pozisyon:</strong> {getDisplayValue(profile.current_job?.title)}
                  </Typography>
                  <Typography variant="body2" gutterBottom>
                    <strong>Şirket:</strong> {getDisplayValue(profile.current_job?.company)}
                  </Typography>
                  <Typography variant="body2" gutterBottom>
                    <strong>LinkedIn:</strong> {profile.linkedin_url ? (
                      <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" style={{ color: '#1976d2' }}>
                        {profile.linkedin_url}
                      </a>
                    ) : '-'}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Web Sitesi:</strong> {profile.website ? (
                      <a href={profile.website} target="_blank" rel="noopener noreferrer" style={{ color: '#1976d2' }}>
                        {profile.website}
                      </a>
                    ) : '-'}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Referanslar */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Referanslar</Typography>
              {getReferenceIds().length > 0 ? (
                <Box display="flex" flexWrap="wrap" gap={1}>
                  {getReferenceIds().map((refId: string, idx: number) => (
                    <Chip
                      key={idx}
                      label={`#${refId}`}
                      component="a"
                      clickable
                      href={`/alumni/view/${refId}`}
                      target="_blank"
                      rel="noreferrer"
                      sx={{ textDecoration: 'none' }}
                      color="primary"
                      variant="outlined"
                    />
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Henüz referans bilgisi eklenmemiş.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Biyografi ve Yetenekler */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Hakkımda</Typography>
              
              {isEditing ? (
                <Box display="flex" flexDirection="column" gap={2}>
                  <TextField
                    label="Biyografi"
                    value={editData.bio || ''}
                    onChange={(e) => handleChange('bio', e.target.value)}
                    multiline
                    rows={4}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Yetenekler (virgül ile ayırın)"
                    value={editData.skills ? editData.skills.join(', ') : ''}
                    onChange={(e) => handleChange('skills', e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean))}
                    fullWidth
                    size="small"
                    helperText="Örnek: JavaScript, React, Node.js"
                  />
                  <TextField
                    label="İlgi Alanları (virgül ile ayırın)"
                    value={editData.interests ? editData.interests.join(', ') : ''}
                    onChange={(e) => handleChange('interests', e.target.value.split(',').map((s: string) => s.trim()).filter(Boolean))}
                    fullWidth
                    size="small"
                    helperText="Örnek: Teknoloji, Spor, Müzik"
                  />
                </Box>
              ) : (
                <Box>
                  <Typography variant="body2" paragraph>
                    <strong>Biyografi:</strong><br />
                    {profile.bio || 'Henüz bir biyografi eklenmemiş.'}
                  </Typography>
                  
                  <Typography variant="body2" gutterBottom>
                    <strong>Yetenekler:</strong>
                  </Typography>
                  <Box display="flex" flexWrap="wrap" gap={1} mb={2}>
                    {profile.skills && profile.skills.length > 0 ? (
                      profile.skills.map((skill: string, index: number) => (
                        <Chip key={index} label={skill} size="small" variant="outlined" />
                      ))
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Henüz yetenek eklenmemiş.
                      </Typography>
                    )}
                  </Box>
                  
                  <Typography variant="body2" gutterBottom>
                    <strong>İlgi Alanları:</strong>
                  </Typography>
                  <Box display="flex" flexWrap="wrap" gap={1}>
                    {profile.interests && profile.interests.length > 0 ? (
                      profile.interests.map((interest: string, index: number) => (
                        <Chip key={index} label={interest} size="small" color="primary" variant="outlined" />
                      ))
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Henüz ilgi alanı eklenmemiş.
                      </Typography>
                    )}
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AlumniProfile;