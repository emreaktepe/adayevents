import React, { useState, ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Alert,
  SelectChangeEvent
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { tr } from 'date-fns/locale';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';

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

interface FormData {
  firstName: string;
  lastName: string;
  maidenName: string;
  gender: string;
  birthDate: Date | null;
  nationality: string;
  tcNo: string;
  phoneNumber: string;
  mobileNumber: string;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  studentNumber: string;
  faculty: string;
  department: string;
  program: string;
  enrollmentYear: string;
  graduationYear: string;
  degree: string;
  gpa: string;
  diplomaNumber: string;
  currentJob: {
    title: string;
    company: string;
    industry: string;
    startDate: Date | null;
    location: string;
  };
  linkedinUrl: string;
  website: string;
  bio: string;
  skills: string[];
  interests: string[];
}

const OnboardingForm: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    maidenName: '',
    gender: '',
    birthDate: null,
    nationality: 'TC',
    tcNo: '',
    phoneNumber: '',
    mobileNumber: '',
    address: {
      street: '',
      city: '',
      state: '',
      country: 'Türkiye',
      postalCode: ''
    },
    studentNumber: '',
    faculty: '',
    department: '',
    program: '',
    enrollmentYear: '',
    graduationYear: '',
    degree: 'bachelor',
    gpa: '',
    diplomaNumber: '',
    currentJob: {
      title: '',
      company: '',
      industry: '',
      startDate: null,
      location: ''
    },
    linkedinUrl: '',
    website: '',
    bio: '',
    skills: [],
    interests: []
  });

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
      case 0: // Kişisel Bilgiler
        if (!formData.firstName) newErrors.firstName = 'Ad gereklidir';
        if (!formData.lastName) newErrors.lastName = 'Soyad gereklidir';
        if (!formData.birthDate) newErrors.birthDate = 'Doğum tarihi gereklidir';
        if (!formData.tcNo || formData.tcNo.length !== 11) {
          newErrors.tcNo = 'Geçerli TC Kimlik No giriniz';
        }
        break;
        
      case 1: // Eğitim Bilgileri
        if (!formData.studentNumber) newErrors.studentNumber = 'Öğrenci numarası gereklidir';
        if (!formData.faculty) newErrors.faculty = 'Fakülte seçimi gereklidir';
        if (!formData.department) newErrors.department = 'Bölüm gereklidir';
        if (!formData.graduationYear) newErrors.graduationYear = 'Mezuniyet yılı gereklidir';
        break;
        
      case 2: // İletişim ve Profesyonel
        if (!formData.mobileNumber) newErrors.mobileNumber = 'Telefon numarası gereklidir';
        if (!formData.address.city) newErrors.city = 'Şehir gereklidir';
        break;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const response = await api.post('/auth/onboarding/complete', formData);
      navigate('/dashboard');
    } catch (error: any) {
      setErrors({ general: error.response?.data?.error || 'Bir hata oluştu' });
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field: keyof FormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const updateNestedFormData = (parent: keyof FormData, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [parent]: {
        ...(prev[parent] as Record<string, any>),
        [field]: value
      }
    }));
  };

  const handleTextChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    updateFormData(name as keyof FormData, value);
  };

  const handleSelectChange = (e: SelectChangeEvent) => {
    const { name, value } = e.target;
    updateFormData(name as keyof FormData, value);
  };

  const handleDateChange = (date: Date | null) => {
    updateFormData('birthDate', date);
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
                name="firstName"
                value={formData.firstName}
                onChange={handleTextChange}
                error={!!errors.firstName}
                helperText={errors.firstName}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Soyad"
                name="lastName"
                value={formData.lastName}
                onChange={handleTextChange}
                error={!!errors.lastName}
                helperText={errors.lastName}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Kızlık Soyadı (Opsiyonel)"
                name="maidenName"
                value={formData.maidenName}
                onChange={handleTextChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Cinsiyet</InputLabel>
                <Select
                  name="gender"
                  value={formData.gender}
                  onChange={handleSelectChange}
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
                  value={formData.birthDate}
                  onChange={handleDateChange}
                  renderInput={(params) => (
                    <TextField 
                      {...params} 
                      fullWidth
                      error={!!errors.birthDate}
                      helperText={errors.birthDate}
                    />
                  )}
                />
              </LocalizationProvider>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="TC Kimlik No"
                name="tcNo"
                value={formData.tcNo}
                onChange={handleTextChange}
                error={!!errors.tcNo}
                helperText={errors.tcNo}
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
                name="studentNumber"
                value={formData.studentNumber}
                onChange={handleTextChange}
                error={!!errors.studentNumber}
                helperText={errors.studentNumber}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required error={!!errors.faculty}>
                <InputLabel>Fakülte</InputLabel>
                <Select
                  name="faculty"
                  value={formData.faculty}
                  onChange={handleSelectChange}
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
                onChange={handleTextChange}
                error={!!errors.department}
                helperText={errors.department}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Program"
                name="program"
                value={formData.program}
                onChange={handleTextChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Başlangıç Yılı"
                name="enrollmentYear"
                type="number"
                value={formData.enrollmentYear}
                onChange={handleTextChange}
                inputProps={{ min: 1950, max: new Date().getFullYear() }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Mezuniyet Yılı"
                name="graduationYear"
                type="number"
                value={formData.graduationYear}
                onChange={handleTextChange}
                error={!!errors.graduationYear}
                helperText={errors.graduationYear}
                inputProps={{ min: 1950, max: new Date().getFullYear() }}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Derece</InputLabel>
                <Select
                  name="degree"
                  value={formData.degree}
                  onChange={handleSelectChange}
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
                onChange={handleTextChange}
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
                name="mobileNumber"
                value={formData.mobileNumber}
                onChange={handleTextChange}
                error={!!errors.mobileNumber}
                helperText={errors.mobileNumber}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Sabit Telefon"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleTextChange}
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
                onChange={handleTextChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Şehir"
                name="city"
                value={formData.address.city}
                onChange={handleTextChange}
                error={!!errors.city}
                helperText={errors.city}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Posta Kodu"
                name="postalCode"
                value={formData.address.postalCode}
                onChange={handleTextChange}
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
                value={formData.currentJob.title}
                onChange={handleTextChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Şirket"
                name="company"
                value={formData.currentJob.company}
                onChange={handleTextChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Sektör"
                name="industry"
                value={formData.currentJob.industry}
                onChange={handleTextChange}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="LinkedIn URL"
                name="linkedinUrl"
                value={formData.linkedinUrl}
                onChange={handleTextChange}
                placeholder="https://linkedin.com/in/kullanici-adi"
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
                onChange={handleTextChange}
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
                  <Typography variant="body1">{formData.firstName} {formData.lastName}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Doğum Tarihi:</Typography>
                  <Typography variant="body1">
                    {formData.birthDate ? new Date(formData.birthDate).toLocaleDateString('tr-TR') : '-'}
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
                  <Typography variant="body1">{formData.graduationYear}</Typography>
                </Grid>
                
                <Grid item xs={12} sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" color="primary" gutterBottom>
                    İletişim ve Profesyonel
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Telefon:</Typography>
                  <Typography variant="body1">{formData.mobileNumber}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Şehir:</Typography>
                  <Typography variant="body1">{formData.address.city}</Typography>
                </Grid>
                {formData.currentJob.title && (
                  <>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Pozisyon:</Typography>
                      <Typography variant="body1">{formData.currentJob.title}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Şirket:</Typography>
                      <Typography variant="body1">{formData.currentJob.company}</Typography>
                    </Grid>
                  </>
                )}
              </Grid>
            </Paper>
            
            {errors.general && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {errors.general}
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

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';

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

interface FormData {
  firstName: string;
  lastName: string;
  maidenName: string;
  gender: string;
  birthDate: Date | null;
  nationality: string;
  tcNo: string;
  phoneNumber: string;
  mobileNumber: string;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
  };
  studentNumber: string;
  faculty: string;
  department: string;
  program: string;
  enrollmentYear: string;
  graduationYear: string;
  degree: string;
  gpa: string;
  diplomaNumber: string;
  currentJob: {
    title: string;
    company: string;
    industry: string;
    startDate: Date | null;
    location: string;
  };
  linkedinUrl: string;
  website: string;
  bio: string;
  skills: string[];
  interests: string[];
}

const OnboardingForm: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    maidenName: '',
    gender: '',
    birthDate: null,
    nationality: 'TC',
    tcNo: '',
    phoneNumber: '',
    mobileNumber: '',
    address: {
      street: '',
      city: '',
      state: '',
      country: 'Türkiye',
      postalCode: ''
    },
    studentNumber: '',
    faculty: '',
    department: '',
    program: '',
    enrollmentYear: '',
    graduationYear: '',
    degree: 'bachelor',
    gpa: '',
    diplomaNumber: '',
    currentJob: {
      title: '',
      company: '',
      industry: '',
      startDate: null,
      location: ''
    },
    linkedinUrl: '',
    website: '',
    bio: '',
    skills: [],
    interests: []
  });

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
      case 0: // Kişisel Bilgiler
        if (!formData.firstName) newErrors.firstName = 'Ad gereklidir';
        if (!formData.lastName) newErrors.lastName = 'Soyad gereklidir';
        if (!formData.birthDate) newErrors.birthDate = 'Doğum tarihi gereklidir';
        if (!formData.tcNo || formData.tcNo.length !== 11) {
          newErrors.tcNo = 'Geçerli TC Kimlik No giriniz';
        }
        break;
        
      case 1: // Eğitim Bilgileri
        if (!formData.studentNumber) newErrors.studentNumber = 'Öğrenci numarası gereklidir';
        if (!formData.faculty) newErrors.faculty = 'Fakülte seçimi gereklidir';
        if (!formData.department) newErrors.department = 'Bölüm gereklidir';
        if (!formData.graduationYear) newErrors.graduationYear = 'Mezuniyet yılı gereklidir';
        break;
        
      case 2: // İletişim ve Profesyonel
        if (!formData.mobileNumber) newErrors.mobileNumber = 'Telefon numarası gereklidir';
        if (!formData.address.city) newErrors.city = 'Şehir gereklidir';
        break;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const response = await api.post('/auth/onboarding/complete', formData);
      navigate('/dashboard');
    } catch (error: any) {
      setErrors({ general: error.response?.data?.error || 'Bir hata oluştu' });
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field: keyof FormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const updateNestedFormData = (parent: keyof FormData, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent],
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
                name="firstName"
                value={formData.firstName}
                onChange={(e) => updateFormData('firstName', e.target.value)}
                error={!!errors.firstName}
                helperText={errors.firstName}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Soyad"
                name="lastName"
                value={formData.lastName}
                onChange={(e) => updateFormData('lastName', e.target.value)}
                error={!!errors.lastName}
                helperText={errors.lastName}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Kızlık Soyadı (Opsiyonel)"
                name="maidenName"
                value={formData.maidenName}
                onChange={(e) => updateFormData('maidenName', e.target.value)}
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
                  value={formData.birthDate}
                  onChange={(date) => updateFormData('birthDate', date)}
                  renderInput={(params) => (
                    <TextField 
                      {...params} 
                      fullWidth
                      error={!!errors.birthDate}
                      helperText={errors.birthDate}
                    />
                  )}
                />
              </LocalizationProvider>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="TC Kimlik No"
                name="tcNo"
                value={formData.tcNo}
                onChange={(e) => updateFormData('tcNo', e.target.value)}
                error={!!errors.tcNo}
                helperText={errors.tcNo}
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
                name="studentNumber"
                value={formData.studentNumber}
                onChange={(e) => updateFormData('studentNumber', e.target.value)}
                error={!!errors.studentNumber}
                helperText={errors.studentNumber}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required error={!!errors.faculty}>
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
                error={!!errors.department}
                helperText={errors.department}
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
                name="enrollmentYear"
                type="number"
                value={formData.enrollmentYear}
                onChange={(e) => updateFormData('enrollmentYear', e.target.value)}
                inputProps={{ min: 1950, max: new Date().getFullYear() }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Mezuniyet Yılı"
                name="graduationYear"
                type="number"
                value={formData.graduationYear}
                onChange={(e) => updateFormData('graduationYear', e.target.value)}
                error={!!errors.graduationYear}
                helperText={errors.graduationYear}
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
                name="mobileNumber"
                value={formData.mobileNumber}
                onChange={(e) => updateFormData('mobileNumber', e.target.value)}
                error={!!errors.mobileNumber}
                helperText={errors.mobileNumber}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Sabit Telefon"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={(e) => updateFormData('phoneNumber', e.target.value)}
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
                error={!!errors.city}
                helperText={errors.city}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Posta Kodu"
                name="postalCode"
                value={formData.address.postalCode}
                onChange={(e) => updateNestedFormData('address', 'postalCode', e.target.value)}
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
                value={formData.currentJob.title}
                onChange={(e) => updateNestedFormData('currentJob', 'title', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Şirket"
                name="company"
                value={formData.currentJob.company}
                onChange={(e) => updateNestedFormData('currentJob', 'company', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Sektör"
                name="industry"
                value={formData.currentJob.industry}
                onChange={(e) => updateNestedFormData('currentJob', 'industry', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="LinkedIn URL"
                name="linkedinUrl"
                value={formData.linkedinUrl}
                onChange={(e) => updateFormData('linkedinUrl', e.target.value)}
                placeholder="https://linkedin.com/in/kullanici-adi"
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
                  <Typography variant="body1">{formData.firstName} {formData.lastName}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Doğum Tarihi:</Typography>
                  <Typography variant="body1">
                    {formData.birthDate ? new Date(formData.birthDate).toLocaleDateString('tr-TR') : '-'}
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
                  <Typography variant="body1">{formData.graduationYear}</Typography>
                </Grid>
                
                <Grid item xs={12} sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" color="primary" gutterBottom>
                    İletişim ve Profesyonel
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Telefon:</Typography>
                  <Typography variant="body1">{formData.mobileNumber}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Şehir:</Typography>
                  <Typography variant="body1">{formData.address.city}</Typography>
                </Grid>
                {formData.currentJob.title && (
                  <>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Pozisyon:</Typography>
                      <Typography variant="body1">{formData.currentJob.title}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="text.secondary">Şirket:</Typography>
                      <Typography variant="body1">{formData.currentJob.company}</Typography>
                    </Grid>
                  </>
                )}
              </Grid>
            </Paper>
            
            {errors.general && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {errors.general}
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

export default OnboardingForm; 