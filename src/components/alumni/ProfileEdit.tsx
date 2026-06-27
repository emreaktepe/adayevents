import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ensureOnboardingEducation,
  saveEducationHistory,
  saveJobHistory,
  syncPrimaryToAlumni,
  loadEducationHistory,
  getPrimaryEducationRow,
  isOnboardingEducationRecord,
  BILGI_UNIVERSITY,
  translateDegreeLabel,
  type EducationHistoryItem,
  type JobHistoryItem,
  type AlumniEducationSource,
} from '../../services/educationService';
import { isTcNoAvailable, normalizeTcNo, TC_DUPLICATE_MESSAGE } from '../../services/tcNoService';
import { userDeletionService } from '../../services/userDeletionService';
import { useAuthStore } from '../../store/authStore';
import type { UserDeletionRequest } from '../../types/userDeletion';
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
  UserCircle2,
  AlertTriangle,
  Images
} from 'lucide-react';
import ArchiveUploadPanel from '../archive/ArchiveUploadPanel';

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
  archive_visible_on_profile: boolean;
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

interface EducationItem extends EducationHistoryItem {}

interface JobItem extends JobHistoryItem {}

const buildFormSnapshot = (
  profile: ProfileData,
  education: EducationItem[],
  jobs: JobItem[]
): string => {
  const {
    email: _email,
    member_id: _memberId,
    faculty: _faculty,
    department: _department,
    degree: _degree,
    graduation_year: _graduationYear,
    profile_photo: _profilePhoto,
    ...editableProfile
  } = profile;

  const normalizeEducation = (items: EducationItem[]) =>
    items.map(({ id: _id, ...item }) => item);

  const normalizeJobs = (items: JobItem[]) =>
    items.map(({ id: _id, ...item }) => item);

  return JSON.stringify({
    profile: editableProfile,
    education: normalizeEducation(education),
    jobs: normalizeJobs(jobs),
  });
};

interface ProfileEditProps {
  embedded?: boolean;
  initialSection?: 'personal' | 'education' | 'career' | 'social' | 'preferences' | 'archive';
}

const ProfileEdit: React.FC<ProfileEditProps> = ({
  embedded = false,
  initialSection = 'personal',
}) => {
  const [searchParams] = useSearchParams();
  const { userRole } = useAuthStore();
  const [deletionRequest, setDeletionRequest] = useState<UserDeletionRequest | null>(null);
  const [deletionReason, setDeletionReason] = useState('');
  const [deletionLoading, setDeletionLoading] = useState(false);
  const [deletionError, setDeletionError] = useState<string | null>(null);
  const [deletionSuccess, setDeletionSuccess] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'profile') return initialSection;
    if (tabParam === 'education') return 'education';
    if (tabParam === 'archive' || searchParams.get('section') === 'archive') return 'archive';
    return initialSection;
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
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
    archive_visible_on_profile: false,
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
  const [initialEducationIds, setInitialEducationIds] = useState<string[]>([]);
  const [initialJobIds, setInitialJobIds] = useState<string[]>([]);
  const [onboardingEducationRef, setOnboardingEducationRef] = useState<AlumniEducationSource | null>(null);
  const [completionPercentage, setCompletionPercentage] = useState(0);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Kütüphane çıkış kilidi için takip
  const [directoryOptOutAt, setDirectoryOptOutAt] = useState<string | null>(null);
  const [initialDirectoryVisible, setInitialDirectoryVisible] = useState<boolean>(false);
  const [directoryLockMessage, setDirectoryLockMessage] = useState<string | null>(null);

  const directoryLockRemainingMs = getOptOutLockRemainingMs(directoryOptOutAt);
  const isDirectoryLocked = directoryLockRemainingMs > 0 && !initialDirectoryVisible;

  const currentSnapshot = useMemo(
    () => buildFormSnapshot(profileData, educationItems, jobItems),
    [profileData, educationItems, jobItems]
  );
  const hasUnsavedChanges = savedSnapshot !== null && currentSnapshot !== savedSnapshot;

  const tabs = [
    { id: 'personal', label: 'Kişisel Bilgiler', icon: User },
    { id: 'education', label: 'Eğitim Geçmişi', icon: GraduationCap },
    { id: 'career', label: 'Kariyer', icon: Briefcase },
    { id: 'social', label: 'Sosyal Medya', icon: Globe },
    { id: 'archive', label: 'Bilgi Arşiv', icon: Images },
    { id: 'preferences', label: 'Tercihler', icon: Settings },
  ] as const;

  useEffect(() => {
    loadProfileData();
    loadDeletionRequest();
  }, []);

  const loadDeletionRequest = async () => {
    try {
      const request = await userDeletionService.getMyDeletionRequest();
      setDeletionRequest(request);
    } catch {
      /* tablo henüz migrate edilmemiş olabilir */
    }
  };

  const handleCreateDeletionRequest = async () => {
    const ok = window.confirm(
      'Hesap silme talebi oluşturmak üzeresiniz.\n\n' +
      'Talebiniz admin onayına gönderilecektir. Onay sonrası tüm kişisel verileriniz ' +
      've sistem kayıtlarınız kalıcı olarak silinecektir.\n\n' +
      'Bu işlem geri alınamaz. Devam etmek istiyor musunuz?'
    );
    if (!ok) return;

    setDeletionLoading(true);
    setDeletionError(null);
    setDeletionSuccess(null);
    try {
      await userDeletionService.createDeletionRequest(deletionReason);
      setDeletionSuccess('Silme talebiniz oluşturuldu. Admin onayı bekleniyor.');
      setDeletionReason('');
      await loadDeletionRequest();
    } catch (err) {
      setDeletionError(err instanceof Error ? err.message : 'Talep oluşturulamadı');
    } finally {
      setDeletionLoading(false);
    }
  };

  const handleCancelDeletionRequest = async () => {
    if (!deletionRequest) return;
    const ok = window.confirm('Silme talebinizi iptal etmek istediğinize emin misiniz?');
    if (!ok) return;

    setDeletionLoading(true);
    setDeletionError(null);
    setDeletionSuccess(null);
    try {
      await userDeletionService.cancelDeletionRequest(deletionRequest.id);
      setDeletionSuccess('Silme talebiniz iptal edildi.');
      setDeletionRequest(null);
    } catch (err) {
      setDeletionError(err instanceof Error ? err.message : 'Talep iptal edilemedi');
    } finally {
      setDeletionLoading(false);
    }
  };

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

      let loadedProfile: ProfileData | null = null;
      let loadedEducation: EducationItem[] = [];
      let loadedJobs: JobItem[] = [];

      if (alumni) {
        setOnboardingEducationRef({
          id: alumni.id,
          faculty: alumni.faculty,
          department: alumni.department,
          degree: alumni.degree,
          graduation_year: alumni.graduation_year,
        });

        loadedProfile = {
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
          profile_photo_visible: commPrefs?.profile_photo_visible ?? true,
          phone_number_visible: commPrefs?.phone_number_visible || false,
          archive_visible_on_profile: commPrefs?.archive_visible_on_profile || false,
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
        };

        setDirectoryOptOutAt(commPrefs?.directory_opt_out_at ?? null);
        setInitialDirectoryVisible(commPrefs?.alumni_directory_visible === true);

        setCompletionPercentage(alumni.profile_completion_percentage || 30);
      }

      let education = await loadEducationHistory(alumni.id, {
        id: alumni.id,
        faculty: alumni.faculty,
        department: alumni.department,
        degree: alumni.degree,
        graduation_year: alumni.graduation_year,
      });
      if (alumni.faculty || alumni.department || alumni.graduation_year) {
        education = await ensureOnboardingEducation(alumni);
      }

      loadedEducation = education;
      setEducationItems(education);
      setInitialEducationIds(education.map((item) => item.id).filter(Boolean) as string[]);

      const primaryEducation = getPrimaryEducationRow(education, {
        id: alumni.id,
        faculty: alumni.faculty,
        department: alumni.department,
        degree: alumni.degree,
        graduation_year: alumni.graduation_year,
      });
      if (primaryEducation && loadedProfile) {
        loadedProfile = {
          ...loadedProfile,
          faculty: primaryEducation.faculty || loadedProfile.faculty,
          department: primaryEducation.department || loadedProfile.department,
          degree: primaryEducation.degree || loadedProfile.degree,
          graduation_year: primaryEducation.graduation_year
            ? String(primaryEducation.graduation_year)
            : loadedProfile.graduation_year,
        };
      }

      // İş geçmişini yükle
      const { data: jobs, error: jobsError } = await supabase
        .from('alumni_jobs')
        .select('*')
        .eq('alumni_id', alumni.id)
        .order('start_date', { ascending: false });

      if (!jobsError && jobs) {
        loadedJobs = jobs.map(item => ({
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
        }));
        setJobItems(loadedJobs);
        setInitialJobIds(loadedJobs.map((item) => item.id).filter(Boolean) as string[]);
      }

      if (loadedProfile) {
        setProfileData(loadedProfile);
        setSavedSnapshot(buildFormSnapshot(loadedProfile, loadedEducation, loadedJobs));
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
    totalFields += 1;
    if (educationItems.length > 0) {
      completedFields += 1;
    }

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

      const normalizedTcNo = normalizeTcNo(profileData.tc_no);
      if (normalizedTcNo.length !== 11) {
        alert('TC Kimlik No 11 haneli olmalıdır.');
        setSaving(false);
        return;
      }

      const tcAvailable = await isTcNoAvailable(normalizedTcNo, user.id);
      if (!tcAvailable) {
        alert(TC_DUPLICATE_MESSAGE);
        setSaving(false);
        return;
      }

      const savedEducation = await saveEducationHistory(
        alumniData.id,
        educationItems,
        initialEducationIds,
        onboardingEducationRef
      );
      setEducationItems(savedEducation);
      setInitialEducationIds(savedEducation.map((item) => item.id!).filter(Boolean));
      await syncPrimaryToAlumni(user.id, savedEducation, onboardingEducationRef);

      const savedJobs = await saveJobHistory(alumniData.id, jobItems, initialJobIds);
      setJobItems(savedJobs);
      setInitialJobIds(savedJobs.map((item) => item.id!).filter(Boolean));

      const primaryEducation = getPrimaryEducationRow(savedEducation, onboardingEducationRef);
      if (primaryEducation) {
        setProfileData((prev) => ({
          ...prev,
          faculty: primaryEducation.faculty || '',
          department: primaryEducation.department || '',
          degree: primaryEducation.degree || '',
          graduation_year: primaryEducation.graduation_year
            ? String(primaryEducation.graduation_year)
            : '',
        }));
      }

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
        archive_visible_on_profile,
        email_notifications, sms_notifications,
        newsletter_subscription, event_notifications, job_notifications, profile_public,
        marketing_communications, data_processing_consent, terms_conditions_accepted,
        privacy_policy_accepted,
        email: _email, // auth'tan geliyor, alumni tablosunda kolon yok
        member_id: _memberId, // sistem atar, kullanici degistiremez
        current_job_company, current_job_title,
        faculty: _faculty,
        department: _department,
        degree: _degree,
        graduation_year: _graduationYear,
        reference_member_ids,
        ...profileDataWithoutPrefs
      } = profileData;

      const alumniUpdatePayload: Record<string, any> = {
        ...profileDataWithoutPrefs,
        tc_no: normalizedTcNo,
        current_job: (current_job_company || current_job_title)
          ? { company: current_job_company, title: current_job_title }
          : null,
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
        archive_visible_on_profile: profileData.archive_visible_on_profile,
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

      const updatedProfile = primaryEducation
        ? {
            ...profileData,
            faculty: primaryEducation.faculty || profileData.faculty,
            department: primaryEducation.department || profileData.department,
            degree: primaryEducation.degree || profileData.degree,
            graduation_year: primaryEducation.graduation_year
              ? String(primaryEducation.graduation_year)
              : profileData.graduation_year,
          }
        : profileData;
      setSavedSnapshot(buildFormSnapshot(updatedProfile, savedEducation, savedJobs));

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
      start_year: new Date().getFullYear() - 4,
      graduation_year: new Date().getFullYear(),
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
    <div className={`${embedded ? '' : 'w-full'} space-y-4 sm:space-y-6 pb-24`} id="profile-edit-section">
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-secondary-500 sm:text-xl">
              {embedded ? 'Profilim' : 'Profil Yönetimi'}
            </h2>
            {!embedded && (
              <p className="mt-1 text-sm text-gray-500">
                Kişisel bilgilerinizi ve eğitim geçmişinizi buradan yönetin
              </p>
            )}
          </div>
          <div className="w-full sm:w-48">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Profil Tamamlama</p>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-primary-600 transition-all duration-300"
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>
              <span className="text-sm font-semibold tabular-nums text-primary-600">{completionPercentage}%</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row">
          <aside className="border-b border-gray-100 bg-gray-50/80 lg:w-56 lg:shrink-0 lg:border-b-0 lg:border-r">
            <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:overflow-visible">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors lg:w-full ${
                      isActive
                        ? 'bg-white text-primary-600 shadow-sm ring-1 ring-primary-100'
                        : 'text-gray-600 hover:bg-white/70 hover:text-gray-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          <div className="min-w-0 flex-1 p-4 sm:p-6">

          {activeTab === 'personal' && (
            <div className="space-y-8">
              <div className="flex flex-col items-center gap-4 border-b border-gray-100 pb-6 sm:flex-row sm:items-start">
                <div className="relative h-28 w-28 shrink-0 group">
                  <div className="h-28 w-28 overflow-hidden rounded-full border-4 border-white bg-gray-200 shadow-lg">
                    {profileData.profile_photo ? (
                      <img
                        src={profileData.profile_photo}
                        alt="Profil"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                        <User className="h-10 w-10 text-gray-400" />
                      </div>
                    )}
                  </div>
                  <div
                    className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={() => !uploadingPhoto && fileInputRef.current?.click()}
                  >
                    {uploadingPhoto ? (
                      <Loader2 className="h-7 w-7 animate-spin text-white" />
                    ) : (
                      <Camera className="h-7 w-7 text-white" />
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </div>
                <div className="flex-1 text-center sm:text-left">
                  <h3 className="text-xl font-semibold text-secondary-500">
                    {profileData.first_name} {profileData.last_name}
                  </h3>
                  {profileData.member_id && (
                    <p className="mt-1 text-sm text-gray-500">Üye No: {profileData.member_id}</p>
                  )}
                  <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingPhoto}
                      className="inline-flex items-center rounded-full border border-primary-200 bg-primary-50 px-3 py-1.5 text-xs font-medium text-primary-700 hover:bg-primary-100"
                    >
                      <Upload className="mr-1 h-3.5 w-3.5" />
                      Fotoğraf Yükle
                    </button>
                    {profileData.profile_photo && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        disabled={uploadingPhoto}
                        className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                      >
                        Kaldır
                      </button>
                    )}
                  </div>
                </div>
              </div>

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

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Öğrenci Numarası <span className="text-xs font-normal text-gray-500">(opsiyonel)</span>
                </label>
                <input
                  type="text"
                  value={profileData.student_number}
                  onChange={(e) => setProfileData({ ...profileData, student_number: e.target.value })}
                  placeholder="Varsa okul öğrenci numaranız"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-primary-500"
                />
                <p className="mt-2 text-xs text-gray-500">
                  Mezuniyet bilgilerinizi Eğitim Geçmişi bölümünden düzenleyin.
                </p>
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
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-secondary-500">Eğitim Geçmişi</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Bilgi Üniversitesi mezuniyetiniz otomatik eklenir; ek derecelerinizi buradan ekleyin.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleEducationAdd}
                  className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
                >
                  <Plus className="h-4 w-4" />
                  Eğitim Ekle
                </button>
              </div>

              {educationItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 py-10 text-center text-gray-500">
                  <GraduationCap className="mx-auto mb-4 h-12 w-12 text-gray-300" />
                  <p className="font-medium text-gray-700">Henüz eğitim kaydı yok</p>
                  <p className="mx-auto mt-2 max-w-md text-sm">
                    Bilgi Üniversitesi mezuniyetiniz otomatik eklenir; ek derecelerinizi buradan ekleyin.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {educationItems.map((item, index) => {
                    const isOnboardingRecord = onboardingEducationRef
                      ? isOnboardingEducationRecord(item, onboardingEducationRef)
                      : item.description === 'Başvuru kaydı';

                    return (
                    <div key={item.id || index} className="rounded-lg border border-gray-200 p-4">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-medium text-gray-900">Eğitim #{index + 1}</h4>
                          {isOnboardingRecord && (
                            <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-medium text-primary-700 ring-1 ring-primary-100">
                              Başvuru kaydı
                            </span>
                          )}
                        </div>
                        {!isOnboardingRecord && (
                        <button
                          type="button"
                          onClick={() => handleEducationDelete(index)}
                          className="text-red-600 transition-colors hover:text-red-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Üniversite</label>
                          <input
                            type="text"
                            value={isOnboardingRecord ? (item.university || BILGI_UNIVERSITY) : item.university}
                            readOnly={isOnboardingRecord}
                            placeholder={isOnboardingRecord ? undefined : 'Üniversite adı'}
                            onChange={(e) => handleEducationUpdate(index, 'university', e.target.value)}
                            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                              isOnboardingRecord
                                ? 'border-gray-200 bg-gray-50 text-gray-700'
                                : 'border-gray-300 focus:ring-blue-500'
                            }`}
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
                    );
                  })}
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

          {activeTab === 'archive' && <ArchiveUploadPanel />}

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

                {/* İletişim Bilgileri Görünürlüğü */}
                <div className="flex items-center justify-between p-4 border border-teal-200 rounded-lg bg-teal-50">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-teal-500" />
                    <div>
                      <h4 className="font-medium text-gray-900">İletişim Bilgilerimi Göster</h4>
                      <p className="text-sm text-gray-500">E-posta iletişimini mezun kütüphanesinde diğer mezunlara göster</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={profileData.contact_info_visible}
                    onChange={(e) => setProfileData({...profileData, contact_info_visible: e.target.checked})}
                    className="h-4 w-4 text-teal-600 rounded border-gray-300 focus:ring-teal-500"
                  />
                </div>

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

                {/* Bilgi Arşiv profil görünürlüğü */}
                <div className="flex items-center justify-between p-4 border border-rose-200 rounded-lg bg-rose-50">
                  <div className="flex items-center gap-3">
                    <Images className="w-5 h-5 text-rose-500" />
                    <div>
                      <h4 className="font-medium text-gray-900">Bilgi Arşivimi Profilimde Göster</h4>
                      <p className="text-sm text-gray-500">Onaylanan arşiv fotoğraflarını profil sayfanızda sergileyin</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={profileData.archive_visible_on_profile}
                    onChange={(e) => setProfileData({...profileData, archive_visible_on_profile: e.target.checked})}
                    className="h-4 w-4 text-rose-600 rounded border-gray-300 focus:ring-rose-500"
                  />
                </div>
              </div>

              {/* Hesap Silme */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <h4 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                  <Trash2 className="w-5 h-5 text-red-500" />
                  Hesap Silme
                </h4>

                {userRole === 'admin' || userRole === 'moderator' ? (
                  <p className="text-sm text-gray-600">
                    Yönetici hesapları için self-servis hesap silme talebi kullanılamaz.
                    Destek için dernek yönetimi ile iletişime geçin.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                      <div className="flex gap-2">
                        <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                        <p>
                          KVKK kapsamında hesabınızın silinmesini talep edebilirsiniz. Admin onayı
                          sonrası profiliniz, başvuru belgeleriniz, aidat kayıtlarınız ve diğer
                          tüm sistem verileriniz kalıcı olarak silinir. Bu işlem geri alınamaz.
                        </p>
                      </div>
                    </div>

                    {deletionError && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
                        {deletionError}
                      </div>
                    )}
                    {deletionSuccess && (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-md text-sm text-green-700">
                        {deletionSuccess}
                      </div>
                    )}

                    {deletionRequest?.status === 'pending' ? (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg space-y-3">
                        <p className="text-sm text-amber-900 font-medium">
                          Silme talebiniz inceleniyor. Hesabınız şu an aktif durumdadır.
                        </p>
                        <p className="text-xs text-amber-800">
                          Talep tarihi: {new Date(deletionRequest.requested_at).toLocaleString('tr-TR')}
                        </p>
                        {deletionRequest.reason && (
                          <p className="text-sm text-amber-800">
                            Sebep: {deletionRequest.reason}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={handleCancelDeletionRequest}
                          disabled={deletionLoading}
                          className="text-sm text-amber-900 underline hover:text-amber-700 disabled:opacity-50"
                        >
                          {deletionLoading ? 'İşleniyor...' : 'Talebi İptal Et'}
                        </button>
                      </div>
                    ) : deletionRequest?.status === 'rejected' ? (
                      <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-3">
                        <p className="text-sm text-gray-800 font-medium">
                          Son silme talebiniz reddedildi.
                        </p>
                        {deletionRequest.admin_notes && (
                          <p className="text-sm text-gray-600">
                            Gerekçe: {deletionRequest.admin_notes}
                          </p>
                        )}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Sebep (opsiyonel)
                          </label>
                          <textarea
                            value={deletionReason}
                            onChange={(e) => setDeletionReason(e.target.value)}
                            rows={2}
                            placeholder="Silme talebinizin sebebini yazabilirsiniz..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleCreateDeletionRequest}
                          disabled={deletionLoading}
                          className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:opacity-50"
                        >
                          {deletionLoading ? 'Gönderiliyor...' : 'Yeni Silme Talebi Oluştur'}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Sebep (opsiyonel)
                          </label>
                          <textarea
                            value={deletionReason}
                            onChange={(e) => setDeletionReason(e.target.value)}
                            rows={2}
                            placeholder="Silme talebinizin sebebini yazabilirsiniz..."
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-red-500"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleCreateDeletionRequest}
                          disabled={deletionLoading}
                          className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:opacity-50"
                        >
                          {deletionLoading ? 'Gönderiliyor...' : 'Silme Talebi Oluştur'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        </div>
      </div>

      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 shadow-[0_-8px_24px_-8px_rgba(0,0,0,0.08)] backdrop-blur-sm transition-all duration-300 ${
          hasUnsavedChanges ? 'border-amber-200/80 bg-amber-50/95' : 'border-gray-200/80'
        }`}
      >
        <div className={`mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 ${hasUnsavedChanges ? 'justify-between' : 'justify-end'}`}>
          <div className="min-w-0 flex-1">
            {hasUnsavedChanges && (
              <p className="flex items-center gap-2 text-sm text-amber-800/90">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
                </span>
                <span className="truncate">
                  Kaydedilmemiş değişiklikler var — lütfen kaydetmeyi unutmayın
                </span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-50 ${
              hasUnsavedChanges
                ? 'bg-primary-600 shadow-md ring-2 ring-primary-200 hover:bg-primary-700'
                : 'bg-primary-600 hover:bg-primary-700'
            }`}
          >
            <Save className="h-4 w-4 shrink-0" />
            {saving ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileEdit; 

