import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { storageService } from '../../services/storageService';
import { 
  User, 
  Briefcase, 
  Globe, 
  GraduationCap, 
  Settings, 
  Heart,
  Save,
  X,
  Camera,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Building,
  Award,
  Link as LinkIcon,
  Shield,
  Bell,
  Plus,
  Trash2,
  Edit3,
  Users,
  Upload,
  Loader2,
  Lock,
  CreditCard,
  Hash,
  BadgeCheck,
  UserCircle2
} from 'lucide-react';

// Mezun kütüphanesinden çıkış yapan kullanıcının tekrar görünür olabilmesi
// için beklemesi gereken süre. Sık değişiklik yapılmasını önlemek için.
const DIRECTORY_OPT_OUT_LOCK_DAYS = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const getOptOutLockRemainingMs = (optOutAt?: string | null): number => {
  if (!optOutAt) return 0;
  const lockUntil = new Date(optOutAt).getTime() + DIRECTORY_OPT_OUT_LOCK_DAYS * MS_PER_DAY;
  const remaining = lockUntil - Date.now();
  return remaining > 0 ? remaining : 0;
};

const formatRemainingLock = (ms: number): string => {
  if (ms <= 0) return '';
  const totalMinutes = Math.ceil(ms / (60 * 1000));
  if (totalMinutes < 60) return `${totalMinutes} dakika`;
  const totalHours = Math.ceil(ms / (60 * 60 * 1000));
  if (totalHours < 24) return `${totalHours} saat`;
  const days = Math.ceil(ms / MS_PER_DAY);
  return `${days} gün`;
};

// Supabase PostgREST, henuz migrate edilmemis sutunlari "schema cache" hatasi
// ile dondurur. Bu durumda kaydi iptal etmek yerine, hata mesajindaki kolon
// adini yakalayip payload'dan cikarip yeniden deniyoruz.
//
// Hata mesajindan eksik kolon adini cikar.
// Supabase hatasi: "Could not find the 'maiden_name' column of 'alumni' in the schema cache"
const extractMissingColumnName = (error: any): string | null => {
  if (!error) return null;
  const msg: string = error.message || '';
  if (!msg) return null;
  const low = msg.toLowerCase();
  if (
    !(low.includes('schema cache') || low.includes('does not exist') || low.includes('could not find'))
  ) {
    return null;
  }
  // 'column_name' formu
  const quoted = msg.match(/'([^']+)'\s+column/i) || msg.match(/column\s+'([^']+)'/i);
  if (quoted && quoted[1]) return quoted[1];
  // "column column_name" formu
  const bare = msg.match(/column\s+"?([a-zA-Z_][a-zA-Z0-9_]*)"?/i);
  if (bare && bare[1]) return bare[1];
  return null;
};

interface ProfileData {
  // Kişisel Bilgiler
  first_name: string;
  last_name: string;
  maiden_name: string; // Mezuniyet Soyadı (varsa farklı)
  phone_number: string;
  birth_date: string;
  gender: string;
  nationality: string;
  tc_no: string;
  bio: string;
  profile_photo: string;

  // Sistem alanları (salt-okunur gösterilir)
  member_id: string;
  email: string;

  // Eğitim Bilgileri (onboardingde alınır)
  faculty: string;
  department: string;
  degree: string;
  graduation_year: string; // Input'ta daha kolay kullanım için string
  student_number: string;

  // Kariyer
  current_job_company: string;
  current_job_title: string;

  // Referanslar
  reference_member_ids: string[];

  // Sosyal Medya
  linkedin_url: string;
  website: string;
  instagram_url: string;
  twitter_url: string;
  youtube_url: string;

  // Communication Preferences (boolean alanlar)
  alumni_directory_visible: boolean;
  contact_info_visible: boolean;
  profile_photo_visible: boolean;
  phone_number_visible: boolean;
  email_notifications: boolean;
  sms_notifications: boolean;
  newsletter_subscription: boolean;
  event_notifications: boolean;
  job_notifications: boolean;
  profile_public: boolean;
  marketing_communications: boolean;

  // Legal consents
  kvkk_accepted: boolean;
  terms_conditions_accepted: boolean;
  privacy_policy_accepted: boolean;
  data_processing_consent: boolean;
}

// Onboarding gosterimi icin kucuk yardimcilar
const translateGender = (g?: string | null): string => {
  switch (g) {
    case 'male': return 'Erkek';
    case 'female': return 'Kadın';
    case 'prefer_not_to_say': return 'Belirtmek istemiyorum';
    case 'other': return 'Diğer';
    default: return '';
  }
};

const translateDegree = (d?: string | null): string => {
  switch (d) {
    case 'bachelor': return 'Lisans';
    case 'master': return 'Yüksek Lisans';
    case 'phd': return 'Doktora';
    default: return d || '';
  }
};

const formatTRDate = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
};

// TC No gizliligi icin maskele: 12345***890
const maskTcNo = (tc?: string | null): string => {
  if (!tc) return '';
  const digits = tc.replace(/\D/g, '');
  if (digits.length !== 11) return tc;
  return `${digits.slice(0, 5)}***${digits.slice(-3)}`;
};

const parseReferenceIds = (raw: any): string[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter((x: any) => typeof x === 'string' && x.trim());
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((x: any) => typeof x === 'string' && x.trim());
      }
    } catch {
      /* yoksa virgulle ayrilmis olabilir */
    }
    return trimmed.split(',').map(s => s.trim()).filter(Boolean);
  }
  return [];
};

interface EducationItem {
  id?: string;
  university: string;
  faculty: string;
  department: string;
  degree: string;
  start_year: number;
  graduation_year: number;
  location: string;
  description: string;
}

interface JobItem {
  id?: string;
  title: string;
  company: string;
  department: string;
  type: string;
  status: string;
  start_date: string;
  end_date: string;
  location: string;
  description: string;
}

const ProfileEdit: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => {
    // Check for tab query parameter
    const tabParam = searchParams.get('tab');
    if (tabParam === 'profile') return 'preferences'; // Directly go to preferences tab
    return 'overview'; // Default to overview
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData>({
    first_name: '',
    last_name: '',
    maiden_name: '',
    phone_number: '',
    birth_date: '',
    gender: '',
    nationality: '',
    tc_no: '',
    bio: '',
    profile_photo: '',
    member_id: '',
    email: '',
    faculty: '',
    department: '',
    degree: '',
    graduation_year: '',
    student_number: '',
    current_job_company: '',
    current_job_title: '',
    reference_member_ids: [],
    linkedin_url: '',
    website: '',
    instagram_url: '',
    twitter_url: '',
    youtube_url: '',
    alumni_directory_visible: false,
    contact_info_visible: false,
    profile_photo_visible: true,
    phone_number_visible: false,
    email_notifications: true,
    sms_notifications: false,
    newsletter_subscription: true,
    event_notifications: true,
    job_notifications: true,
    profile_public: false,
    marketing_communications: false,
    kvkk_accepted: false,
    terms_conditions_accepted: false,
    privacy_policy_accepted: false,
    data_processing_consent: false
  });
  
  const [educationItems, setEducationItems] = useState<EducationItem[]>([]);
  const [jobItems, setJobItems] = useState<JobItem[]>([]);
  const [completionPercentage, setCompletionPercentage] = useState(0);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Kütüphane çıkış kilidi için takip
  const [directoryOptOutAt, setDirectoryOptOutAt] = useState<string | null>(null);
  const [initialDirectoryVisible, setInitialDirectoryVisible] = useState<boolean>(false);
  const [directoryLockMessage, setDirectoryLockMessage] = useState<string | null>(null);

  const directoryLockRemainingMs = getOptOutLockRemainingMs(directoryOptOutAt);
  const isDirectoryLocked = directoryLockRemainingMs > 0 && !initialDirectoryVisible;

  const tabs = [
    { id: 'overview', label: 'Genel Bakış', icon: User, color: 'blue' },
    { id: 'personal', label: 'Profil Düzenle', icon: Edit3, color: 'green' },
    { id: 'education', label: 'Eğitim Geçmişi', icon: GraduationCap, color: 'purple' },
    { id: 'career', label: 'Kariyer', icon: Briefcase, color: 'orange' },
    { id: 'social', label: 'Sosyal Medya', icon: Globe, color: 'blue' },
    { id: 'preferences', label: 'Tercihler', icon: Settings, color: 'gray' }
  ];

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Debug: Önce communication_preferences tablosunu direkt kontrol edelim
      const { data: allPrefs, error: prefsError } = await supabase
        .from('communication_preferences')
        .select('*');
      if (prefsError) console.error('Communication_preferences query error:', prefsError);

      // Ana profil verilerini yükle
      const { data: alumni, error: alumniError } = await supabase
        .from('alumni')
        .select(`
          *
        `)
        .eq('user_id', user.id)
        .single();

      if (alumniError) throw alumniError;

      // Communication preferences'ı ayrıca user_id ile çek
      const { data: commPrefs, error: commPrefsError } = await supabase
        .from('communication_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (alumniError) throw alumniError;

      if (alumni) {

        setProfileData({
          first_name: alumni.first_name || '',
          last_name: alumni.last_name || '',
          maiden_name: alumni.maiden_name || '',
          phone_number: alumni.phone_number || '',
          birth_date: alumni.birth_date || '',
          gender: alumni.gender || '',
          nationality: alumni.nationality || '',
          tc_no: alumni.tc_no || '',
          bio: alumni.bio || '',
          profile_photo: alumni.profile_photo || '',
          member_id: alumni.member_id || '',
          email: user.email || '',
          faculty: alumni.faculty || '',
          department: alumni.department || '',
          degree: alumni.degree || '',
          graduation_year: alumni.graduation_year ? String(alumni.graduation_year) : '',
          student_number: alumni.student_number || '',
          current_job_company: alumni.current_job?.company || '',
          current_job_title: alumni.current_job?.title || '',
          reference_member_ids: parseReferenceIds(alumni.reference_member_ids),
          linkedin_url: alumni.linkedin_url || '',
          website: alumni.website || '',
          instagram_url: alumni.instagram_url || '',
          twitter_url: alumni.twitter_url || '',
          youtube_url: alumni.youtube_url || '',
          alumni_directory_visible: commPrefs?.alumni_directory_visible || false,
          contact_info_visible: commPrefs?.contact_info_visible || false,
          // (state for opt-out lock tracking is set below)
          profile_photo_visible: commPrefs?.profile_photo_visible ?? true,
          phone_number_visible: commPrefs?.phone_number_visible || false,
          email_notifications: commPrefs?.email_notifications ?? true,
          sms_notifications: commPrefs?.sms_notifications || false,
          newsletter_subscription: commPrefs?.newsletter_subscription ?? true,
          event_notifications: commPrefs?.event_notifications ?? true,
          job_notifications: commPrefs?.job_notifications ?? true,
          profile_public: commPrefs?.profile_public || false,
          marketing_communications: commPrefs?.marketing_communications || false,
          kvkk_accepted: alumni.kvkk_accepted || false,
          terms_conditions_accepted: commPrefs?.terms_conditions_accepted || false,
          privacy_policy_accepted: commPrefs?.privacy_policy_accepted || false,
          data_processing_consent: commPrefs?.data_processing_consent || false
        });

        setDirectoryOptOutAt(commPrefs?.directory_opt_out_at ?? null);
        setInitialDirectoryVisible(commPrefs?.alumni_directory_visible === true);

        setCompletionPercentage(alumni.profile_completion_percentage || 30);
      }

      // Eğitim geçmişini yükle
      const { data: education, error: educationError } = await supabase
        .from('alumni_education')
        .select('*')
        .eq('alumni_id', alumni.id)
        .order('graduation_year', { ascending: false });

      if (!educationError && education) {
        setEducationItems(education.map(item => ({
          id: item.id,
          university: item.university || '',
          faculty: item.faculty || '',
          department: item.department || '',
          degree: item.degree || '',
          start_year: item.start_year || 2020,
          graduation_year: item.graduation_year || 2024,
          location: item.location || '',
          description: item.description || ''
        })));
      }

      // İş geçmişini yükle
      const { data: jobs, error: jobsError } = await supabase
        .from('alumni_jobs')
        .select('*')
        .eq('alumni_id', alumni.id)
        .order('start_date', { ascending: false });

      if (!jobsError && jobs) {
        setJobItems(jobs.map(item => ({
          id: item.id,
          title: item.title || '',
          company: item.company || '',
          department: item.department || '',
          type: item.type || '',
          status: item.status || '',
          start_date: item.start_date || '',
          end_date: item.end_date || '',
          location: item.location || '',
          description: item.description || ''
        })));
      }

    } catch (error) {
      console.error('Error loading profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingPhoto(true);

      // Optimize and upload the image
      const optimizedFile = await storageService.optimizeImage(file, 400, 0.9);
      const result = await storageService.uploadFile(optimizedFile, { folder: 'profiles' });

      if (result.success && result.url) {
        // Update local state
        setProfileData(prev => ({ ...prev, profile_photo: result.url! }));

        // Save to database immediately
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { error } = await supabase
            .from('alumni')
            .update({ profile_photo: result.url })
            .eq('user_id', user.id);

          if (error) {
            console.error('Error saving profile photo:', error);
            alert('Fotoğraf kaydedilirken hata oluştu.');
          } else {
            alert('Profil fotoğrafı başarıyla güncellendi!');
          }
        }
      } else {
        alert(result.error || 'Fotoğraf yüklenirken hata oluştu.');
      }
    } catch (error: any) {
      console.error('Photo upload error:', error);
      alert('Fotoğraf yüklenirken hata oluştu: ' + (error.message || 'Bilinmeyen hata'));
    } finally {
      setUploadingPhoto(false);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemovePhoto = async () => {
    if (!confirm('Profil fotoğrafını kaldırmak istediğinizden emin misiniz?')) return;

    try {
      setUploadingPhoto(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { error } = await supabase
          .from('alumni')
          .update({ profile_photo: null })
          .eq('user_id', user.id);

        if (error) {
          alert('Fotoğraf kaldırılırken hata oluştu.');
        } else {
          setProfileData(prev => ({ ...prev, profile_photo: '' }));
          alert('Profil fotoğrafı kaldırıldı.');
        }
      }
    } catch (error) {
      console.error('Error removing photo:', error);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const calculateCompletionPercentage = () => {
    let totalFields = 0;
    let completedFields = 0;

    // Kişisel bilgiler
    const personalFields = [
      profileData.first_name, profileData.last_name, profileData.phone_number,
      profileData.birth_date, profileData.gender, profileData.nationality, profileData.bio
    ];
    totalFields += personalFields.length;
    completedFields += personalFields.filter(field => field && field.trim() !== '').length;

    // Eğitim alanları (onboardingde alınır)
    const eduOnboardingFields = [
      profileData.faculty, profileData.department, profileData.degree, profileData.graduation_year
    ];
    totalFields += eduOnboardingFields.length;
    completedFields += eduOnboardingFields.filter(field => field && field.trim() !== '').length;

    // Eğitim geçmişi (ek)
    if (educationItems.length > 0) {
      completedFields += 1;
    }
    totalFields += 1;

    // Kariyer (onboardingde alınan company/title ve eklenen iş kayıtları)
    if (profileData.current_job_company || profileData.current_job_title) {
      completedFields += 1;
    }
    totalFields += 1;
    if (jobItems.length > 0) {
      completedFields += 1;
    }
    totalFields += 1;

    // Sosyal medya
    const socialFields = [
      profileData.linkedin_url, profileData.website, profileData.instagram_url
    ];
    totalFields += socialFields.length;
    completedFields += socialFields.filter(field => field && field.trim() !== '').length;

    return Math.min(100, Math.round((completedFields / totalFields) * 100));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setDirectoryLockMessage(null);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Kütüphane çıkış kilidi kontrolü:
      // Kullanıcı görünür değilken görünür yapmaya çalışıyor + kilit aktifse engelle.
      const tryingToTurnOn = !initialDirectoryVisible && profileData.alumni_directory_visible;
      const lockRemaining = getOptOutLockRemainingMs(directoryOptOutAt);
      if (tryingToTurnOn && lockRemaining > 0) {
        const msg =
          `Kütüphaneden çıkış yaptıktan sonra ${DIRECTORY_OPT_OUT_LOCK_DAYS} gün boyunca tekrar görünür olunamaz. ` +
          `Kalan süre: ${formatRemainingLock(lockRemaining)}.`;
        setDirectoryLockMessage(msg);
        // Form değerini geri al ki tutarsız bir state kalmasın
        setProfileData(prev => ({ ...prev, alumni_directory_visible: false }));
        alert(msg);
        setSaving(false);
        return;
      }

      // Önce alumni kaydını al
      const { data: alumniData } = await supabase
        .from('alumni')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!alumniData) throw new Error('Alumni kaydı bulunamadı');

      // Görünürlük geçişine göre opt-out zamanını güncelle
      let nextDirectoryOptOutAt: string | null = directoryOptOutAt;
      if (initialDirectoryVisible && !profileData.alumni_directory_visible) {
        // Görünür -> Görünmez: kilidi başlat
        nextDirectoryOptOutAt = new Date().toISOString();
      } else if (!initialDirectoryVisible && profileData.alumni_directory_visible) {
        // Görünmez -> Görünür (kilit süresi dolmuş): kilidi temizle
        nextDirectoryOptOutAt = null;
      }

      // Ana profil verilerini güncelle (communication preferences alanları, readonly ve derived alanlar hariç).
      // alumni tablosunda olmayan/readonly olan alanlari (email, member_id, current_job_*, graduation_year, reference_member_ids)
      // burada ayirip duzgun formatta gonderiyoruz.
      const {
        alumni_directory_visible, contact_info_visible, profile_photo_visible, phone_number_visible,
        email_notifications, sms_notifications,
        newsletter_subscription, event_notifications, job_notifications, profile_public,
        marketing_communications, data_processing_consent, terms_conditions_accepted,
        privacy_policy_accepted,
        email: _email, // auth'tan geliyor, alumni tablosunda kolon yok
        member_id: _memberId, // sistem atar, kullanici degistiremez
        current_job_company, current_job_title,
        graduation_year: graduationYearStr,
        reference_member_ids,
        ...profileDataWithoutPrefs
      } = profileData;

      const graduationYearNum = graduationYearStr ? parseInt(graduationYearStr, 10) : null;

      const alumniUpdatePayload: Record<string, any> = {
        ...profileDataWithoutPrefs,
        current_job: (current_job_company || current_job_title)
          ? { company: current_job_company, title: current_job_title }
          : null,
        graduation_year: graduationYearNum && !Number.isNaN(graduationYearNum) ? graduationYearNum : null,
        reference_member_ids: JSON.stringify((reference_member_ids || []).filter(Boolean)),
        profile_completion_percentage: calculateCompletionPercentage(),
        updated_at: new Date().toISOString()
      };

      // Migration'lari tam uygulanmamis veritabanlarinda eksik kolonlar olabilir.
      // Her "Could not find the 'X' column" hatasinda o kolonu payload'dan atip
      // tekrar deneriz; en fazla payload kolonu kadar iterasyon.
      let updateError: any = null;
      const skippedColumns: string[] = [];
      const maxIter = Object.keys(alumniUpdatePayload).length;
      for (let i = 0; i <= maxIter; i++) {
        const { error } = await supabase
          .from('alumni')
          .update(alumniUpdatePayload)
          .eq('user_id', user.id);
        if (!error) { updateError = null; break; }
        const missingCol = extractMissingColumnName(error);
        if (missingCol && missingCol in alumniUpdatePayload) {
          delete alumniUpdatePayload[missingCol];
          skippedColumns.push(missingCol);
          continue;
        }
        updateError = error;
        break;
      }

      if (updateError) throw updateError;

      if (skippedColumns.length > 0) {
        console.warn(
          `Alumni kaydinda eksik kolonlar nedeniyle su alanlar kaydedilmedi: ${skippedColumns.join(', ')}. ` +
          `Supabase tarafinda ilgili kolonlar eklenince otomatik kaydedilecektir.`
        );
      }

      // Communication preferences'ı ayrı tabloya kaydet
      // Önce mevcut kaydı kontrol et (user_id ile)
      const { data: existingPrefs } = await supabase
        .from('communication_preferences')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      const prefsData: Record<string, any> = {
        user_id: user.id,
        alumni_id: alumniData.id,
        alumni_directory_visible: profileData.alumni_directory_visible,
        directory_opt_out_at: nextDirectoryOptOutAt,
        contact_info_visible: profileData.contact_info_visible,
        profile_photo_visible: profileData.profile_photo_visible,
        phone_number_visible: profileData.phone_number_visible,
        email_notifications: profileData.email_notifications,
        sms_notifications: profileData.sms_notifications,
        newsletter_subscription: profileData.newsletter_subscription,
        event_notifications: profileData.event_notifications,
        job_notifications: profileData.job_notifications,
        profile_public: profileData.profile_public,
        marketing_communications: profileData.marketing_communications,
        data_processing_consent: profileData.data_processing_consent,
        terms_conditions_accepted: profileData.terms_conditions_accepted,
        privacy_policy_accepted: profileData.privacy_policy_accepted,
        consent_date: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const savePrefs = async (payload: Record<string, any>) => {
        if (existingPrefs) {
          return supabase
            .from('communication_preferences')
            .update(payload)
            .eq('id', existingPrefs.id);
        }
        return supabase.from('communication_preferences').insert(payload);
      };

      // communication_preferences icin de ayni esnek retry mantigini uygula.
      let prefsError: any = null;
      const skippedPrefsCols: string[] = [];
      const maxPrefsIter = Object.keys(prefsData).length;
      for (let i = 0; i <= maxPrefsIter; i++) {
        const { error } = await savePrefs(prefsData);
        if (!error) { prefsError = null; break; }
        const missingCol = extractMissingColumnName(error);
        if (missingCol && missingCol in prefsData) {
          delete prefsData[missingCol];
          skippedPrefsCols.push(missingCol);
          continue;
        }
        prefsError = error;
        break;
      }

      if (prefsError) {
        console.error('Error saving preferences:', prefsError);
        throw prefsError;
      }

      const lockFeatureMissing = skippedPrefsCols.includes('directory_opt_out_at');
      if (skippedPrefsCols.length > 0) {
        console.warn(
          `communication_preferences tablosunda eksik kolonlar nedeniyle su alanlar kaydedilmedi: ` +
          `${skippedPrefsCols.join(', ')}. Supabase tarafinda ilgili kolonlar eklenince otomatik kaydedilecektir.`
        );
      }

      if (!lockFeatureMissing) {
        setDirectoryOptOutAt(nextDirectoryOptOutAt);
      }
      setInitialDirectoryVisible(profileData.alumni_directory_visible);

      // Completion percentage'ı güncelle
      const newPercentage = calculateCompletionPercentage();
      setCompletionPercentage(newPercentage);
      
      // Event dispatch et
      window.dispatchEvent(new CustomEvent('profileCompletionUpdated', { 
        detail: { completionPercentage: newPercentage } 
      }));

      alert('Profil başarıyla güncellendi!');
      
    } catch (error) {
      console.error('Error saving profile:', error);
      alert('Profil güncellenirken bir hata oluştu: ' + (error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEducationAdd = () => {
    setEducationItems([...educationItems, {
      university: '',
      faculty: '',
      department: '',
      degree: 'bachelor',
      start_year: 2020,
      graduation_year: 2024,
      location: '',
      description: ''
    }]);
  };

  const handleEducationUpdate = (index: number, field: string, value: any) => {
    const updated = [...educationItems];
    updated[index] = { ...updated[index], [field]: value };
    setEducationItems(updated);
  };

  const handleEducationDelete = (index: number) => {
    setEducationItems(educationItems.filter((_, i) => i !== index));
  };

  const handleJobAdd = () => {
    setJobItems([...jobItems, {
      title: '',
      company: '',
      department: '',
      type: 'full-time',
      status: 'active',
      start_date: '',
      end_date: '',
      location: '',
      description: ''
    }]);
  };

  const handleJobUpdate = (index: number, field: string, value: any) => {
    const updated = [...jobItems];
    updated[index] = { ...updated[index], [field]: value };
    setJobItems(updated);
  };

  const handleJobDelete = (index: number) => {
    setJobItems(jobItems.filter((_, i) => i !== index));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Profil bilgileri yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Profil Yönetimi</h2>
            <p className="text-gray-600 mt-1 text-sm sm:text-base">
              Profilinizi güncelleyin ve bilgilerinizi yönetin
            </p>
          </div>
          <div className="flex flex-col gap-3 w-full lg:w-auto lg:max-w-md xl:max-w-none lg:items-end shrink-0">
            <div className="w-full lg:w-auto">
              <p className="text-sm text-gray-500">Profil Tamamlama</p>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex-1 min-w-0 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300 max-w-full"
                    style={{ width: `${completionPercentage}%` }}
                  />
                </div>
                <span className="text-sm font-semibold text-blue-600 tabular-nums shrink-0">{completionPercentage}%</span>
              </div>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full sm:w-auto sm:self-end lg:self-end bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 touch-manipulation"
            >
              <Save className="w-4 h-4 shrink-0" />
              {saving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="border-b border-gray-200">
          <nav
            className="flex overflow-x-auto gap-2 sm:gap-6 px-3 sm:px-6 pb-px snap-x snap-mandatory sm:snap-none [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Tabs"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  type="button"
                  className={`py-4 px-2 sm:px-1 inline-flex items-center gap-2 shrink-0 snap-start whitespace-nowrap border-b-2 font-medium text-sm transition-colors touch-manipulation ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-4 sm:p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="text-center pb-6 border-b border-gray-200">
                {/* Profile Photo with Upload */}
                <div className="relative w-32 h-32 mx-auto mb-4 group">
                  <div className="w-32 h-32 bg-gray-200 rounded-full overflow-hidden border-4 border-white shadow-lg">
                    {profileData.profile_photo ? (
                      <img 
                        src={profileData.profile_photo} 
                        alt="Profile" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                        <User className="w-12 h-12 text-gray-400" />
                      </div>
                    )}
                  </div>
                  
                  {/* Upload Overlay */}
                  <div 
                    className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    onClick={() => !uploadingPhoto && fileInputRef.current?.click()}
                  >
                    {uploadingPhoto ? (
                      <Loader2 className="w-8 h-8 text-white animate-spin" />
                    ) : (
                      <Camera className="w-8 h-8 text-white" />
                    )}
                  </div>
                  
                  {/* Hidden File Input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </div>
                
                {/* Photo Action Buttons */}
                <div className="flex items-center justify-center gap-2 mb-4">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 rounded-full hover:bg-blue-100 transition-colors disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4 mr-1" />
                    {uploadingPhoto ? 'Yükleniyor...' : 'Fotoğraf Yükle'}
                  </button>
                  {profileData.profile_photo && (
                    <button
                      onClick={handleRemovePhoto}
                      disabled={uploadingPhoto}
                      className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 rounded-full hover:bg-red-100 transition-colors disabled:opacity-50"
                    >
                      <X className="w-4 h-4 mr-1" />
                      Kaldır
                    </button>
                  )}
                </div>
                <p className="text-xs text-gray-500 mb-4">JPG, PNG veya WebP (max 5MB)</p>
                
                <h3 className="text-xl font-semibold text-gray-900">
                  {profileData.first_name} {profileData.last_name}
                </h3>
                {profileData.member_id && (
                  <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-full">
                    <BadgeCheck className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-semibold text-blue-700">
                      Üye No: {profileData.member_id}
                    </span>
                  </div>
                )}
                <p className="text-gray-600 mt-3">{profileData.bio || 'Henüz biyografi eklenmemiş'}</p>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-600 text-sm font-medium">Eğitim Geçmişi</p>
                      <p className="text-2xl font-bold text-blue-900">{educationItems.length}</p>
                    </div>
                    <GraduationCap className="w-6 h-6 text-blue-500" />
                  </div>
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-600 text-sm font-medium">İş Deneyimi</p>
                      <p className="text-2xl font-bold text-green-900">{jobItems.length}</p>
                    </div>
                    <Briefcase className="w-6 h-6 text-green-500" />
                  </div>
                </div>

                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-purple-600 text-sm font-medium">Profil Tamamlama</p>
                      <p className="text-2xl font-bold text-purple-900">{completionPercentage}%</p>
                    </div>
                    <Award className="w-6 h-6 text-purple-500" />
                  </div>
                </div>
              </div>

              {/* Kişisel Bilgiler (onboarding verisi) */}
              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
                  <UserCircle2 className="w-5 h-5 text-blue-600" />
                  <h4 className="font-semibold text-gray-900">Kişisel Bilgiler</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3 text-sm">
                    <Mail className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">E-posta</p>
                      <p className="text-gray-900 break-all">{profileData.email || 'E-posta bulunamadı'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-sm">
                    <Phone className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Telefon</p>
                      <p className="text-gray-900">{profileData.phone_number || 'Telefon eklenmemiş'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-sm">
                    <Calendar className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Doğum Tarihi</p>
                      <p className="text-gray-900">{formatTRDate(profileData.birth_date) || 'Doğum tarihi eklenmemiş'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-sm">
                    <User className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Cinsiyet</p>
                      <p className="text-gray-900">{translateGender(profileData.gender) || 'Belirtilmemiş'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-sm">
                    <MapPin className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Uyruk</p>
                      <p className="text-gray-900">{profileData.nationality || 'Uyruk eklenmemiş'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-sm">
                    <CreditCard className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">TC Kimlik No</p>
                      <p className="text-gray-900 font-mono">
                        {maskTcNo(profileData.tc_no) || 'TC No eklenmemiş'}
                      </p>
                    </div>
                  </div>
                  {profileData.maiden_name && (
                    <div className="flex items-start gap-3 text-sm md:col-span-2">
                      <User className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-gray-500">Mezuniyet Soyadı</p>
                        <p className="text-gray-900">{profileData.maiden_name}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Eğitim Bilgileri (onboarding verisi) */}
              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
                  <GraduationCap className="w-5 h-5 text-purple-600" />
                  <h4 className="font-semibold text-gray-900">Eğitim Bilgileri</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3 text-sm">
                    <Building className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Fakülte / Enstitü</p>
                      <p className="text-gray-900">{profileData.faculty || 'Belirtilmemiş'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-sm">
                    <GraduationCap className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Bölüm</p>
                      <p className="text-gray-900">{profileData.department || 'Belirtilmemiş'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-sm">
                    <Award className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Derece</p>
                      <p className="text-gray-900">{translateDegree(profileData.degree) || 'Belirtilmemiş'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 text-sm">
                    <Calendar className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Mezuniyet Yılı</p>
                      <p className="text-gray-900">{profileData.graduation_year || 'Belirtilmemiş'}</p>
                    </div>
                  </div>
                  {profileData.student_number && (
                    <div className="flex items-start gap-3 text-sm md:col-span-2">
                      <Hash className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-gray-500">Öğrenci Numarası</p>
                        <p className="text-gray-900">{profileData.student_number}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* İş Bilgileri (onboarding + profil düzenleme) */}
              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
                  <Briefcase className="w-5 h-5 text-green-600" />
                  <h4 className="font-semibold text-gray-900">Güncel İş Bilgileri</h4>
                </div>
                {(profileData.current_job_company || profileData.current_job_title) ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3 text-sm">
                      <Briefcase className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-gray-500">Pozisyon</p>
                        <p className="text-gray-900">{profileData.current_job_title || 'Belirtilmemiş'}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 text-sm">
                      <Building className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-gray-500">Şirket</p>
                        <p className="text-gray-900">{profileData.current_job_company || 'Belirtilmemiş'}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 italic">Güncel iş bilgisi eklenmemiş.</p>
                )}
              </div>

              {/* Referanslar (onboarding verisi) */}
              {profileData.reference_member_ids.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-lg p-5">
                  <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
                    <Users className="w-5 h-5 text-indigo-600" />
                    <h4 className="font-semibold text-gray-900">Referans Üyeler</h4>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {profileData.reference_member_ids.map((refId, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-mono rounded-full"
                      >
                        <Hash className="w-3 h-3" />
                        {refId}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Sosyal Medya */}
              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-200">
                  <Globe className="w-5 h-5 text-sky-600" />
                  <h4 className="font-semibold text-gray-900">Sosyal Medya</h4>
                </div>
                <div className="space-y-3">
                    {profileData.linkedin_url && (
                      <div className="flex items-center gap-3 text-sm">
                        <LinkIcon className="w-4 h-4 text-gray-400" />
                        <a href={profileData.linkedin_url} target="_blank" rel="noopener noreferrer" 
                           className="text-blue-600 hover:underline">LinkedIn</a>
                      </div>
                    )}
                    {profileData.website && (
                      <div className="flex items-center gap-3 text-sm">
                        <Globe className="w-4 h-4 text-gray-400" />
                        <a href={profileData.website} target="_blank" rel="noopener noreferrer" 
                           className="text-blue-600 hover:underline">Website</a>
                      </div>
                    )}
                    {!profileData.linkedin_url && !profileData.website && (
                      <p className="text-sm text-gray-500">Sosyal medya linkleri eklenmemiş</p>
                    )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'personal' && (
            <div className="space-y-8">
              {/* Readonly sistem alanları */}
              {(profileData.member_id || profileData.email) && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">Sistem Bilgileri</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    {profileData.member_id && (
                      <div>
                        <p className="text-xs text-gray-500">Üye Numarası</p>
                        <p className="font-mono font-semibold text-gray-900">{profileData.member_id}</p>
                      </div>
                    )}
                    {profileData.email && (
                      <div>
                        <p className="text-xs text-gray-500">E-posta (değiştirilemez)</p>
                        <p className="text-gray-900 break-all">{profileData.email}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Kişisel Bilgiler</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Ad</label>
                    <input
                      type="text"
                      value={profileData.first_name}
                      onChange={(e) => setProfileData({...profileData, first_name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Soyad</label>
                    <input
                      type="text"
                      value={profileData.last_name}
                      onChange={(e) => setProfileData({...profileData, last_name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Mezuniyet Soyadı <span className="text-xs font-normal text-gray-500">(varsa farklı)</span>
                    </label>
                    <input
                      type="text"
                      value={profileData.maiden_name}
                      onChange={(e) => setProfileData({...profileData, maiden_name: e.target.value})}
                      placeholder="Mezuniyet sırasındaki soyadınız"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Telefon</label>
                    <input
                      type="tel"
                      value={profileData.phone_number}
                      onChange={(e) => setProfileData({...profileData, phone_number: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Doğum Tarihi</label>
                    <input
                      type="date"
                      value={profileData.birth_date}
                      onChange={(e) => setProfileData({...profileData, birth_date: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Cinsiyet</label>
                    <select
                      value={profileData.gender}
                      onChange={(e) => setProfileData({...profileData, gender: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Seçiniz</option>
                      <option value="male">Erkek</option>
                      <option value="female">Kadın</option>
                      <option value="prefer_not_to_say">Belirtmek istemiyorum</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Uyruk</label>
                    <input
                      type="text"
                      value={profileData.nationality}
                      onChange={(e) => setProfileData({...profileData, nationality: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      TC Kimlik No <span className="text-xs font-normal text-gray-500">(yalnızca yönetim görür)</span>
                    </label>
                    <input
                      type="text"
                      value={profileData.tc_no}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '').slice(0, 11);
                        setProfileData({...profileData, tc_no: value});
                      }}
                      maxLength={11}
                      placeholder="11 haneli TC Kimlik No"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Biyografi</label>
                  <textarea
                    value={profileData.bio}
                    onChange={(e) => setProfileData({...profileData, bio: e.target.value})}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Kendinizi tanıtın..."
                  />
                </div>
              </div>

              {/* Eğitim Bilgileri (onboarding ile alındı, düzenlenebilir) */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Eğitim Bilgileri</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Fakülte / Enstitü</label>
                    <input
                      type="text"
                      value={profileData.faculty}
                      onChange={(e) => setProfileData({...profileData, faculty: e.target.value})}
                      placeholder="Örn: Mühendislik ve Doğa Bilimleri Fakültesi"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Bölüm</label>
                    <input
                      type="text"
                      value={profileData.department}
                      onChange={(e) => setProfileData({...profileData, department: e.target.value})}
                      placeholder="Örn: Bilgisayar Mühendisliği"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Derece</label>
                    <select
                      value={profileData.degree}
                      onChange={(e) => setProfileData({...profileData, degree: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Seçiniz</option>
                      <option value="bachelor">Lisans</option>
                      <option value="master">Yüksek Lisans</option>
                      <option value="phd">Doktora</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Mezuniyet Yılı</label>
                    <input
                      type="number"
                      value={profileData.graduation_year}
                      onChange={(e) => setProfileData({...profileData, graduation_year: e.target.value})}
                      min={1950}
                      max={new Date().getFullYear()}
                      placeholder="Örn: 2020"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Öğrenci Numarası <span className="text-xs font-normal text-gray-500">(opsiyonel)</span>
                    </label>
                    <input
                      type="text"
                      value={profileData.student_number}
                      onChange={(e) => setProfileData({...profileData, student_number: e.target.value})}
                      placeholder="Varsa okul öğrenci numaranız"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Güncel İş Bilgileri */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Güncel İş Bilgileri <span className="text-sm font-normal text-gray-500">(opsiyonel)</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Şirket</label>
                    <input
                      type="text"
                      value={profileData.current_job_company}
                      onChange={(e) => setProfileData({...profileData, current_job_company: e.target.value})}
                      placeholder="Çalıştığınız şirket"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Pozisyon</label>
                    <input
                      type="text"
                      value={profileData.current_job_title}
                      onChange={(e) => setProfileData({...profileData, current_job_title: e.target.value})}
                      placeholder="İş ünvanınız"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'education' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Eğitim Geçmişi</h3>
                <button
                  onClick={handleEducationAdd}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Eğitim Ekle
                </button>
              </div>

              {educationItems.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <GraduationCap className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Henüz eğitim geçmişi eklenmemiş</p>
                  <p className="text-sm">Eğitim bilgilerinizi ekleyerek profilinizi güçlendirin</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {educationItems.map((item, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-medium text-gray-900">Eğitim #{index + 1}</h4>
                        <button
                          onClick={() => handleEducationDelete(index)}
                          className="text-red-600 hover:text-red-800 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Üniversite</label>
                          <input
                            type="text"
                            value={item.university}
                            onChange={(e) => handleEducationUpdate(index, 'university', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Fakülte</label>
                          <input
                            type="text"
                            value={item.faculty}
                            onChange={(e) => handleEducationUpdate(index, 'faculty', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Bölüm</label>
                          <input
                            type="text"
                            value={item.department}
                            onChange={(e) => handleEducationUpdate(index, 'department', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Derece</label>
                          <select
                            value={item.degree}
                            onChange={(e) => handleEducationUpdate(index, 'degree', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          >
                            <option value="bachelor">Lisans</option>
                            <option value="master">Yüksek Lisans</option>
                            <option value="phd">Doktora</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Başlangıç Yılı</label>
                          <input
                            type="number"
                            value={item.start_year}
                            onChange={(e) => handleEducationUpdate(index, 'start_year', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Mezuniyet Yılı</label>
                          <input
                            type="number"
                            value={item.graduation_year}
                            onChange={(e) => handleEducationUpdate(index, 'graduation_year', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Konum</label>
                          <input
                            type="text"
                            value={item.location}
                            onChange={(e) => handleEducationUpdate(index, 'location', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama</label>
                        <textarea
                          value={item.description}
                          onChange={(e) => handleEducationUpdate(index, 'description', e.target.value)}
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Eğitim deneyiminiz hakkında detay..."
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'career' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Kariyer Geçmişi</h3>
                <button
                  onClick={handleJobAdd}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  İş Ekle
                </button>
              </div>

              {jobItems.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Briefcase className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>Henüz iş deneyimi eklenmemiş</p>
                  <p className="text-sm">İş deneyimlerinizi ekleyerek profilinizi güçlendirin</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {jobItems.map((item, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-medium text-gray-900">İş Deneyimi #{index + 1}</h4>
                        <button
                          onClick={() => handleJobDelete(index)}
                          className="text-red-600 hover:text-red-800 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Pozisyon</label>
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => handleJobUpdate(index, 'title', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Şirket</label>
                          <input
                            type="text"
                            value={item.company}
                            onChange={(e) => handleJobUpdate(index, 'company', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Departman</label>
                          <input
                            type="text"
                            value={item.department}
                            onChange={(e) => handleJobUpdate(index, 'department', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Çalışma Tipi</label>
                          <select
                            value={item.type}
                            onChange={(e) => handleJobUpdate(index, 'type', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          >
                            <option value="full-time">Tam Zamanlı</option>
                            <option value="part-time">Yarı Zamanlı</option>
                            <option value="internship">Staj</option>
                            <option value="freelance">Serbest Çalışma</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Durum</label>
                          <select
                            value={item.status}
                            onChange={(e) => handleJobUpdate(index, 'status', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          >
                            <option value="active">Aktif</option>
                            <option value="completed">Tamamlandı</option>
                            <option value="on-hold">Beklemede</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Konum</label>
                          <input
                            type="text"
                            value={item.location}
                            onChange={(e) => handleJobUpdate(index, 'location', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Başlangıç Tarihi</label>
                          <input
                            type="date"
                            value={item.start_date}
                            onChange={(e) => handleJobUpdate(index, 'start_date', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Bitiş Tarihi</label>
                          <input
                            type="date"
                            value={item.end_date}
                            onChange={(e) => handleJobUpdate(index, 'end_date', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>
                      </div>

                      <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama</label>
                        <textarea
                          value={item.description}
                          onChange={(e) => handleJobUpdate(index, 'description', e.target.value)}
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="İş sorumluluklarınız ve başarılarınız..."
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'social' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">Sosyal Medya & Linkler</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">LinkedIn URL</label>
                  <input
                    type="url"
                    value={profileData.linkedin_url}
                    onChange={(e) => setProfileData({...profileData, linkedin_url: e.target.value})}
                    placeholder="https://linkedin.com/in/kullaniciadi"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Website</label>
                  <input
                    type="url"
                    value={profileData.website}
                    onChange={(e) => setProfileData({...profileData, website: e.target.value})}
                    placeholder="https://websitenim.com"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Instagram URL</label>
                  <input
                    type="url"
                    value={profileData.instagram_url}
                    onChange={(e) => setProfileData({...profileData, instagram_url: e.target.value})}
                    placeholder="https://instagram.com/kullaniciadi"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Twitter URL</label>
                  <input
                    type="url"
                    value={profileData.twitter_url}
                    onChange={(e) => setProfileData({...profileData, twitter_url: e.target.value})}
                    placeholder="https://twitter.com/kullaniciadi"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">YouTube URL</label>
                  <input
                    type="url"
                    value={profileData.youtube_url}
                    onChange={(e) => setProfileData({...profileData, youtube_url: e.target.value})}
                    placeholder="https://youtube.com/c/kanaladi"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">İletişim ve Gizlilik Tercihleri</h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Bell className="w-5 h-5 text-gray-400" />
                    <div>
                      <h4 className="font-medium text-gray-900">E-posta Bildirimleri</h4>
                      <p className="text-sm text-gray-500">Önemli güncellemeler için e-posta al</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={profileData.email_notifications}
                    onChange={(e) => setProfileData({...profileData, email_notifications: e.target.checked})}
                    className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-gray-400" />
                    <div>
                      <h4 className="font-medium text-gray-900">KVKK Onayı</h4>
                      <p className="text-sm text-gray-500">Kişisel verilerin işlenmesi için onay</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={profileData.kvkk_accepted}
                    onChange={(e) => setProfileData({...profileData, kvkk_accepted: e.target.checked})}
                    className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-gray-400" />
                    <div>
                      <h4 className="font-medium text-gray-900">Kullanım Şartları</h4>
                      <p className="text-sm text-gray-500">Platform kullanım şartlarını kabul et</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={profileData.terms_conditions_accepted}
                    onChange={(e) => setProfileData({...profileData, terms_conditions_accepted: e.target.checked})}
                    className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                </div>

                <div
                  className={`flex items-center justify-between p-4 border rounded-lg ${
                    isDirectoryLocked
                      ? 'border-red-200 bg-red-50'
                      : 'border-indigo-200 bg-indigo-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {isDirectoryLocked ? (
                      <Lock className="w-5 h-5 text-red-500" />
                    ) : (
                      <Users className="w-5 h-5 text-indigo-500" />
                    )}
                    <div>
                      <h4 className="font-medium text-gray-900">Alumni Kütüphanesinde Görünür Ol</h4>
                      <p className="text-sm text-gray-500">Profilini alumni kütüphanesinde diğer mezunlara göster</p>
                      {isDirectoryLocked ? (
                        <p className="text-xs text-red-600 mt-1">
                          Kütüphaneden çıkış yaptıktan sonra {DIRECTORY_OPT_OUT_LOCK_DAYS} gün boyunca tekrar görünür olamazsınız.
                          Kalan süre: <strong>{formatRemainingLock(directoryLockRemainingMs)}</strong>
                        </p>
                      ) : (
                        <p className="text-xs text-indigo-600 mt-1">
                          "Yayınlanmayı kabul et ki yayınlananları göresin" prensibi ile çalışır.
                          Çıkış yaptıktan sonra {DIRECTORY_OPT_OUT_LOCK_DAYS} gün boyunca tekrar görünür olamazsınız.
                        </p>
                      )}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={profileData.alumni_directory_visible}
                    disabled={isDirectoryLocked}
                    onChange={(e) => {
                      const next = e.target.checked;
                      // Görünür -> Görünmez geçişinde kullanıcıyı uyar
                      if (initialDirectoryVisible && !next) {
                        const ok = window.confirm(
                          `Mezun kütüphanesinden çıkmak istediğinize emin misiniz?\n\n` +
                          `⚠️ Önemli: Çıkış yaptıktan sonra tekrar görünür olabilmek için ` +
                          `1 hafta (${DIRECTORY_OPT_OUT_LOCK_DAYS} gün) beklemeniz gerekir. ` +
                          `Bu süre içinde kütüphaneye geri dönemezsiniz.\n\n` +
                          `Değişiklik, "Kaydet" butonuna bastığınızda uygulanacaktır.`
                        );
                        if (!ok) return;
                      }
                      // Görünmez -> Görünür (kilit yokken) geçişinde de bilgilendir
                      if (!initialDirectoryVisible && next && !isDirectoryLocked) {
                        const ok = window.confirm(
                          `Mezun kütüphanesinde görünür olmak üzeresiniz.\n\n` +
                          `Not: Eğer daha sonra kütüphaneden çıkış yaparsanız, ` +
                          `tekrar görünür olabilmek için 1 hafta (${DIRECTORY_OPT_OUT_LOCK_DAYS} gün) ` +
                          `beklemeniz gerekecektir.\n\n` +
                          `Devam etmek istiyor musunuz?`
                        );
                        if (!ok) return;
                      }
                      setProfileData({ ...profileData, alumni_directory_visible: next });
                    }}
                    title={isDirectoryLocked ? `Kilit kalkana kadar: ${formatRemainingLock(directoryLockRemainingMs)}` : undefined}
                    className={`h-4 w-4 rounded border-gray-300 focus:ring-indigo-500 ${
                      isDirectoryLocked
                        ? 'text-gray-400 cursor-not-allowed'
                        : 'text-indigo-600'
                    }`}
                  />
                </div>
                {directoryLockMessage && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
                    {directoryLockMessage}
                  </div>
                )}

                {/* Profil Fotoğrafı Görünürlüğü */}
                <div className="flex items-center justify-between p-4 border border-blue-200 rounded-lg bg-blue-50">
                  <div className="flex items-center gap-3">
                    <Camera className="w-5 h-5 text-blue-500" />
                    <div>
                      <h4 className="font-medium text-gray-900">Profil Fotoğrafımı Göster</h4>
                      <p className="text-sm text-gray-500">Profil fotoğrafını mezun kütüphanesinde diğer mezunlara göster</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={profileData.profile_photo_visible}
                    onChange={(e) => setProfileData({...profileData, profile_photo_visible: e.target.checked})}
                    className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                </div>

                {/* Cep Telefonu Görünürlüğü */}
                <div className="flex items-center justify-between p-4 border border-purple-200 rounded-lg bg-purple-50">
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-purple-500" />
                    <div>
                      <h4 className="font-medium text-gray-900">Cep Telefonu Numaramı Göster</h4>
                      <p className="text-sm text-gray-500">Cep telefonu numaranı mezun kütüphanesinde diğer mezunlara göster</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={profileData.phone_number_visible}
                    onChange={(e) => setProfileData({...profileData, phone_number_visible: e.target.checked})}
                    className="h-4 w-4 text-purple-600 rounded border-gray-300 focus:ring-purple-500"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileEdit; 

