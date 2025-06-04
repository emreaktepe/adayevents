import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import {
  Box,
  Stepper,
  Step,
  StepLabel,
  Button,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Grid,
  Paper,
  Chip,
  Autocomplete,
  Alert
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { tr } from 'date-fns/locale';

const steps = ['Kişisel Bilgiler', 'Eğitim Bilgileri', 'İletişim ve Profesyonel', 'Özet'];

const faculties = [
  'İletişim Fakültesi',
  'Hukuk Fakültesi',
  'İşletme Fakültesi',
  'Mühendislik ve Doğa Bilimleri Fakültesi',
  'Mimarlık Fakültesi',
  'Sağlık Bilimleri Fakültesi',
  'Sosyal ve Beşeri Bilimler Fakültesi'
];

const skills = [
  'Proje Yönetimi',
  'Yazılım Geliştirme',
  'Grafik Tasarım',
  'Pazarlama',
  'Satış',
  'İnsan Kaynakları',
  'Finans',
  'Hukuk',
  'Eğitim'
];

const Onboarding: React.FC = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [emailNotConfirmed, setEmailNotConfirmed] = useState(false);
  const [formData, setFormData] = useState({
    // Personal Information
    first_name: '',
    last_name: '',
    maiden_name: '',
    gender: '',
    birth_date: null as Date | null,
    nationality: 'TC',
    tc_no: '',
    
    // Contact Information
    phone_number: '',
    mobile_number: '',
    address: {
      street: '',
      city: '',
      state: '',
      country: 'Türkiye',
      postal_code: ''
    },
    
    // Education Information
    student_number: '',
    faculty: '',
      department: '',
    program: '',
    enrollment_year: '',
    graduation_year: '',
    degree: 'bachelor',
    gpa: '',
    diploma_number: '',
    
    // Professional Information
    current_job: {
      title: '',
      company: '',
      industry: '',
      start_date: null as Date | null,
      location: ''
    },
    linkedin_url: '',
    instagram_url: '',
    twitter_url: '',
    youtube_url: '',
    website: '',
    preferences: [],
    contributions: [],
    other_info: '',
    
    // Profile
    bio: '',
    skills: [] as string[],
    interests: [] as string[],
    
    // Membership Information
    membership_type: 'regular' as 'regular' | 'honorary' | 'lifetime'
  });

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        const session = await supabase.auth.getSession();

        // 1. Oturum yoksa login'e yönlendir
        if (!session.data.session) {
          navigate('/login');
          return;
        }

        // 2. E-posta onaylı değilse uyarı göster
        if (!user || !user.email_confirmed_at) {
          setEmailNotConfirmed(true);
          setLoading(false);
          return;
        }

        // 3. Profil zaten varsa ana sayfaya yönlendir
        const { data: profile, error: profileError } = await supabase
          .from('alumni')
          .select('id, membership_status')
          .eq('user_id', user.id)
          .single();

        if (profileError && profileError.code !== 'PGRST116') throw profileError;
        if (profile) {
          navigate('/');
          return;
        }

        setLoading(false);
      } catch (error) {
        setError('Oturum kontrolü sırasında bir hata oluştu');
        setLoading(false);
      }
    };
    checkAuth();
  }, [navigate]);

  const handleNext = () => {
    if (validateStep(activeStep)) {
      setActiveStep((prevStep) => prevStep + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  const validateStep = (step: number) => {
    const newErrors: Record<string, string> = {};
    
    switch (step) {
      case 0: // Personal Information
        if (!formData.first_name) newErrors.first_name = 'Ad gereklidir';
        if (!formData.last_name) newErrors.last_name = 'Soyad gereklidir';
        if (!formData.birth_date) newErrors.birth_date = 'Doğum tarihi gereklidir';
        if (!formData.tc_no || formData.tc_no.length !== 11) {
          newErrors.tc_no = 'Geçerli TC Kimlik No giriniz';
        }
        break;
        
      case 1: // Education Information
        if (!formData.student_number) newErrors.student_number = 'Öğrenci numarası gereklidir';
        if (!formData.faculty) newErrors.faculty = 'Fakülte seçimi gereklidir';
        if (!formData.department) newErrors.department = 'Bölüm gereklidir';
        if (!formData.graduation_year) newErrors.graduation_year = 'Mezuniyet yılı gereklidir';
        break;
        
      case 2: // Contact and Professional
        if (!formData.mobile_number) newErrors.mobile_number = 'Telefon numarası gereklidir';
        if (!formData.address.city) newErrors.city = 'Şehir gereklidir';
        break;
    }
    
    setError(Object.values(newErrors)[0] || null);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError) throw authError;
      
      if (!user) {
        throw new Error('Kullanıcı oturumu bulunamadı');
      }

      const { error: profileError } = await supabase
        .from('alumni')
        .insert({
          user_id: user.id,
          first_name: formData.first_name,
          last_name: formData.last_name,
          maiden_name: formData.maiden_name,
          gender: formData.gender,
          birth_date: formData.birth_date,
          nationality: formData.nationality,
          tc_no: formData.tc_no,
          phone_number: formData.phone_number,
          mobile_number: formData.mobile_number,
          address: formData.address,
          student_number: formData.student_number,
          faculty: formData.faculty,
          department: formData.department,
          program: formData.program,
          enrollment_year: parseInt(formData.enrollment_year),
          graduation_year: parseInt(formData.graduation_year),
          degree: formData.degree,
          gpa: parseFloat(formData.gpa) || null,
          diploma_number: formData.diploma_number,
          current_job: formData.current_job,
          linkedin_url: formData.linkedin_url,
          instagram_url: formData.instagram_url,
          twitter_url: formData.twitter_url,
          youtube_url: formData.youtube_url,
          website: formData.website,
          preferences: formData.preferences,
          contributions: formData.contributions,
          other_info: formData.other_info,
          bio: formData.bio,
          skills: formData.skills,
          interests: formData.interests,
          membership_type: formData.membership_type,
          membership_status: 'pending',
          membership_start_date: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (profileError) throw profileError;

      navigate('/');
    } catch (error) {
      console.error('Onboarding error:', error);
      setError(error instanceof Error ? error.message : 'Bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const updateNestedFormData = (parent: string, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent as keyof typeof prev],
        [field]: value
      }
    }));
  };

  const renderStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Ad"
                name="first_name"
                value={formData.first_name}
                onChange={(e) => updateFormData('first_name', e.target.value)}
                error={!!error && error.includes('Ad')}
                helperText={error && error.includes('Ad') ? error : ''}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Soyad"
                name="last_name"
                value={formData.last_name}
                onChange={(e) => updateFormData('last_name', e.target.value)}
                error={!!error && error.includes('Soyad')}
                helperText={error && error.includes('Soyad') ? error : ''}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Kızlık Soyadı (Opsiyonel)"
                name="maiden_name"
                value={formData.maiden_name}
                onChange={(e) => updateFormData('maiden_name', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Cinsiyet</InputLabel>
                <Select
                  value={formData.gender}
                  onChange={(e) => updateFormData('gender', e.target.value)}
                  label="Cinsiyet"
                >
                  <MenuItem value="male">Erkek</MenuItem>
                  <MenuItem value="female">Kadın</MenuItem>
                  <MenuItem value="other">Diğer</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={tr}>
                <DatePicker
                  label="Doğum Tarihi"
                  value={formData.birth_date}
                  onChange={(date) => updateFormData('birth_date', date)}
                  renderInput={(params) => (
                    <TextField 
                      {...params} 
                      fullWidth
                      error={!!error && error.includes('Doğum tarihi')}
                      helperText={error && error.includes('Doğum tarihi') ? error : ''}
                    />
                  )}
                />
              </LocalizationProvider>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="TC Kimlik No"
                name="tc_no"
                value={formData.tc_no}
                onChange={(e) => updateFormData('tc_no', e.target.value)}
                error={!!error && error.includes('TC Kimlik')}
                helperText={error && error.includes('TC Kimlik') ? error : ''}
                inputProps={{ maxLength: 11 }}
                required
              />
            </Grid>
          </Grid>
        );

      case 1:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Öğrenci Numarası"
                name="student_number"
                value={formData.student_number}
                onChange={(e) => updateFormData('student_number', e.target.value)}
                error={!!error && error.includes('Öğrenci numarası')}
                helperText={error && error.includes('Öğrenci numarası') ? error : ''}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required error={!!error && error.includes('Fakülte')}>
                <InputLabel>Fakülte</InputLabel>
                <Select
                  value={formData.faculty}
                  onChange={(e) => updateFormData('faculty', e.target.value)}
                  label="Fakülte"
                >
                  {faculties.map((faculty) => (
                    <MenuItem key={faculty} value={faculty}>
                      {faculty}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Bölüm"
                name="department"
                value={formData.department}
                onChange={(e) => updateFormData('department', e.target.value)}
                error={!!error && error.includes('Bölüm')}
                helperText={error && error.includes('Bölüm') ? error : ''}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Program"
                name="program"
                value={formData.program}
                onChange={(e) => updateFormData('program', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Başlangıç Yılı"
                name="enrollment_year"
                type="number"
                value={formData.enrollment_year}
                onChange={(e) => updateFormData('enrollment_year', e.target.value)}
                inputProps={{ min: 1950, max: new Date().getFullYear() }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Mezuniyet Yılı"
                name="graduation_year"
                type="number"
                value={formData.graduation_year}
                onChange={(e) => updateFormData('graduation_year', e.target.value)}
                error={!!error && error.includes('Mezuniyet yılı')}
                helperText={error && error.includes('Mezuniyet yılı') ? error : ''}
                inputProps={{ min: 1950, max: new Date().getFullYear() }}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Derece</InputLabel>
                <Select
                  value={formData.degree}
                  onChange={(e) => updateFormData('degree', e.target.value)}
                  label="Derece"
                >
                  <MenuItem value="bachelor">Lisans</MenuItem>
                  <MenuItem value="master">Yüksek Lisans</MenuItem>
                  <MenuItem value="phd">Doktora</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Not Ortalaması (GPA)"
                name="gpa"
                type="number"
                value={formData.gpa}
                onChange={(e) => updateFormData('gpa', e.target.value)}
                inputProps={{ min: 0, max: 4, step: 0.01 }}
              />
            </Grid>
          </Grid>
        );

      case 2:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom>
                İletişim Bilgileri
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Cep Telefonu"
                name="mobile_number"
                value={formData.mobile_number}
                onChange={(e) => updateFormData('mobile_number', e.target.value)}
                error={!!error && error.includes('Telefon numarası')}
                helperText={error && error.includes('Telefon numarası') ? error : ''}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Sabit Telefon"
                name="phone_number"
                value={formData.phone_number}
                onChange={(e) => updateFormData('phone_number', e.target.value)}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Adres"
                name="street"
                multiline
                rows={2}
                value={formData.address.street}
                onChange={(e) => updateNestedFormData('address', 'street', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Şehir"
                name="city"
                value={formData.address.city}
                onChange={(e) => updateNestedFormData('address', 'city', e.target.value)}
                error={!!error && error.includes('Şehir')}
                helperText={error && error.includes('Şehir') ? error : ''}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Posta Kodu"
                name="postal_code"
                value={formData.address.postal_code}
                onChange={(e) => updateNestedFormData('address', 'postal_code', e.target.value)}
              />
            </Grid>
            
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                Profesyonel Bilgiler
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Mevcut Pozisyon"
                name="jobTitle"
                value={formData.current_job.title}
                onChange={(e) => updateNestedFormData('current_job', 'title', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Şirket"
                name="company"
                value={formData.current_job.company}
                onChange={(e) => updateNestedFormData('current_job', 'company', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Sektör"
                name="industry"
                value={formData.current_job.industry}
                onChange={(e) => updateNestedFormData('current_job', 'industry', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="LinkedIn URL"
                name="linkedin_url"
                value={formData.linkedin_url}
                onChange={(e) => updateFormData('linkedin_url', e.target.value)}
                placeholder="https://linkedin.com/in/kullanici-adi"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Instagram URL"
                name="instagram_url"
                value={formData.instagram_url}
                onChange={(e) => updateFormData('instagram_url', e.target.value)}
                placeholder="https://instagram.com/kullanici-adi"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Twitter URL"
                name="twitter_url"
                value={formData.twitter_url}
                onChange={(e) => updateFormData('twitter_url', e.target.value)}
                placeholder="https://twitter.com/kullanici-adi"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Youtube URL"
                name="youtube_url"
                value={formData.youtube_url}
                onChange={(e) => updateFormData('youtube_url', e.target.value)}
                placeholder="https://youtube.com/@kullanici-adi"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Web Sitesi"
                name="website"
                value={formData.website}
                onChange={(e) => updateFormData('website', e.target.value)}
                placeholder="https://..."
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Biyografi"
                name="bio"
                multiline
                rows={4}
                value={formData.bio}
                onChange={(e) => updateFormData('bio', e.target.value)}
                placeholder="Kendinizden kısaca bahsedin..."
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Autocomplete
                multiple
                options={skills}
                value={formData.skills}
                onChange={(event, newValue) => updateFormData('skills', newValue)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Yetenekler"
                    placeholder="Yeteneklerinizi seçin"
                  />
                )}
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => (
                    <Chip
                      key={index}
                      variant="outlined"
                      label={option}
                      {...getTagProps({ index })}
                    />
                  ))
                }
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="İlgi Alanları"
                name="interests"
                value={formData.interests.join(', ')}
                onChange={(e) => updateFormData('interests', e.target.value.split(',').map(i => i.trim()))}
                placeholder="Teknoloji, Spor, Müzik..."
                helperText="Virgülle ayırarak yazın"
              />
            </Grid>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                Tercihler
              </Typography>
              <Autocomplete
                multiple
                options={['Etkinliklerden haberdar olmak istiyorum', 'Mezunlarla iletişimde kalmak istiyorum', 'Kariyer fırsatlarından haberdar olmak istiyorum']}
                value={formData.preferences}
                onChange={(_, newValue) => updateFormData('preferences', newValue)}
                renderInput={(params) => (
                  <TextField {...params} label="Tercihler" placeholder="Tercih seçin" />
                )}
              />
            </Grid>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                Katkı Sağlayabileceğiniz Alanlar
              </Typography>
              <Autocomplete
                multiple
                options={['Etkinliklerde konuşmacı olabilirim', 'Mentorluk yapabilirim', 'Sosyal sorumluluk projelerine katılabilirim']}
                value={formData.contributions}
                onChange={(_, newValue) => updateFormData('contributions', newValue)}
                renderInput={(params) => (
                  <TextField {...params} label="Katkı Alanları" placeholder="Katkı seçin" />
                )}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Diğer Bilgiler"
                name="other_info"
                value={formData.other_info}
                onChange={(e) => updateFormData('other_info', e.target.value)}
                multiline
                rows={2}
                placeholder="Eklemek istediğiniz başka bir bilgi varsa yazabilirsiniz."
              />
            </Grid>
          </Grid>
        );

      case 3:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Profil Özeti
            </Typography>
            <Paper elevation={1} sx={{ p: 3, mb: 3 }}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Typography variant="subtitle1" color="primary" gutterBottom>
                    Kişisel Bilgiler
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Ad Soyad:</Typography>
                  <Typography variant="body1">{formData.first_name} {formData.last_name}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Doğum Tarihi:</Typography>
                  <Typography variant="body1">
                    {formData.birth_date ? new Date(formData.birth_date).toLocaleDateString('tr-TR') : '-'}
                  </Typography>
                </Grid>
                
                <Grid item xs={12} sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" color="primary" gutterBottom>
                    Eğitim Bilgileri
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Fakülte:</Typography>
                  <Typography variant="body1">{formData.faculty}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Mezuniyet:</Typography>
                  <Typography variant="body1">{formData.graduation_year}</Typography>
                </Grid>
                
                <Grid item xs={12} sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" color="primary" gutterBottom>
                    İletişim ve Profesyonel
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Telefon:</Typography>
                  <Typography variant="body1">{formData.mobile_number}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Şehir:</Typography>
                  <Typography variant="body1">{formData.address.city}</Typography>
                </Grid>
                {formData.current_job.title && (
                  <>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Pozisyon:</Typography>
                      <Typography variant="body1">{formData.current_job.title}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Şirket:</Typography>
                      <Typography variant="body1">{formData.current_job.company}</Typography>
                    </Grid>
                  </>
                )}
                <Grid item xs={12} sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" color="primary" gutterBottom>
                    Sosyal Medya
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">LinkedIn:</Typography>
                  <Typography variant="body1">{formData.linkedin_url}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Instagram:</Typography>
                  <Typography variant="body1">{formData.instagram_url}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Twitter:</Typography>
                  <Typography variant="body1">{formData.twitter_url}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Youtube:</Typography>
                  <Typography variant="body1">{formData.youtube_url}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Web Sitesi:</Typography>
                  <Typography variant="body1">{formData.website}</Typography>
                </Grid>
                <Grid item xs={12} sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" color="primary" gutterBottom>
                    Tercihler
                  </Typography>
                  <Typography variant="body2">{formData.preferences.join(', ')}</Typography>
                </Grid>
                <Grid item xs={12} sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" color="primary" gutterBottom>
                    Katkı
                  </Typography>
                  <Typography variant="body2">{formData.contributions.join(', ')}</Typography>
                </Grid>
                <Grid item xs={12} sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" color="primary" gutterBottom>
                    Diğer Bilgiler
                  </Typography>
                  <Typography variant="body2">{formData.other_info}</Typography>
                </Grid>
              </Grid>
            </Paper>
            
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            
            <Alert severity="info">
              Profilinizi tamamladıktan sonra yönetim tarafından onaylanacaktır. 
              Onay sürecinden sonra tüm mezun ağına erişim sağlayabileceksiniz.
            </Alert>
          </Box>
        );

      default:
        return 'Bilinmeyen adım';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (emailNotConfirmed) {
    return (
      <Box sx={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Paper elevation={3} sx={{ p: 4, maxWidth: 400, textAlign: 'center' }}>
          <Typography variant="h6" fontWeight={700} mb={2}>E-posta Onayı Gerekli</Typography>
          <Typography mb={2}>Lütfen e-posta adresinizi onaylayın. Onayladıktan sonra tekrar giriş yapabilirsiniz.</Typography>
          <Button variant="contained" onClick={() => window.location.href = '/login'}>Giriş Ekranına Dön</Button>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', mt: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" align="center" gutterBottom>
          Profilinizi Tamamlayın
        </Typography>
        
        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
        
        <Box sx={{ minHeight: 400 }}>
          {renderStepContent(activeStep)}
        </Box>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
          <Button
            disabled={activeStep === 0}
              onClick={handleBack}
            >
              Geri
          </Button>
          
          <Box>
            {activeStep === steps.length - 1 ? (
              <Button
                variant="contained"
                onClick={handleSubmit}
              disabled={loading}
              >
                {loading ? 'Kaydediliyor...' : 'Profili Tamamla'}
              </Button>
            ) : (
              <Button
                variant="contained"
                onClick={handleNext}
              >
                İleri
              </Button>
            )}
          </Box>
        </Box>
      </Paper>
    </Box>
  );
};

export default Onboarding; 