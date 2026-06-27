import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabaseClient';
import LegalTextModal from './LegalTextModal';
import { KVKKText, TermsAndConditionsText, PrivacyPolicyText } from './LegalTexts';
import { emailService } from '../../services/emailService';
import SignaturePad from './SignaturePad';
import {
  downloadFilledMembershipForm,
  fillMembershipFormFile,
  MEMBERSHIP_CONSENT_TEXT,
  type MembershipFormData
} from '../../services/pdfFormService';
import { DuesService } from '../../services/duesService';
import { ensureOnboardingEducation } from '../../services/educationService';
import { isTcNoAvailable, TC_DUPLICATE_MESSAGE, TC_DUPLICATE_HINT } from '../../services/tcNoService';
import { useAuthStore } from '../../store/authStore';

interface FormData {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  birthDate: string;
  birthPlace: string;
  graduationSurname: string;
  homeAddress: string;
  homeCityDistrict: string;
  gender: string;
  nationality: string;
  tcNo: string;
  company: string;
  jobTitle: string;
  faculty: string;
  degree: string;
  department: string;
  graduationYear: string;
  referenceMemberIDs: string[];
  kvkkAccepted: boolean;
  termsConditionsAccepted: boolean;
  privacyPolicyAccepted: boolean;
  /** Üyelik & aidat taahhüt onayı (zorunlu; tutarlar DuesService ile uyumlu). */
  membershipDuesAccepted: boolean;
  // Document uploads
  membershipForm: File | null;
  diplomaDocument: File | null;
}

type AlumniRow = Record<string, unknown>;

const parseReferenceMemberIds = (raw: unknown): string[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
      } catch {
        const matches = trimmed.match(/['"]([^'"]+)['"]/g);
        if (matches) return matches.map((m) => m.replace(/['"]/g, ''));
      }
    }
    return trimmed.split(',').map((id) => id.trim()).filter(Boolean);
  }
  return [];
};

const mapAlumniToFormData = (alumni: AlumniRow): FormData => {
  const currentJob = (alumni.current_job as { company?: string; title?: string } | null) ?? {};
  const refs = parseReferenceMemberIds(alumni.reference_member_ids);

  return {
    firstName: String(alumni.first_name || ''),
    lastName: String(alumni.last_name || ''),
    phoneNumber: String(alumni.phone_number || ''),
    birthDate: alumni.birth_date ? String(alumni.birth_date).slice(0, 10) : '',
    birthPlace: String(alumni.birth_place || ''),
    graduationSurname: String(alumni.graduation_surname || alumni.last_name || ''),
    homeAddress: String(alumni.home_address || ''),
    homeCityDistrict: String(alumni.home_city_district || ''),
    gender: String(alumni.gender || ''),
    nationality: String(alumni.nationality || 'Türkiye'),
    tcNo: String(alumni.tc_no || ''),
    company: String(currentJob.company || ''),
    jobTitle: String(currentJob.title || ''),
    faculty: String(alumni.faculty || ''),
    degree: String(alumni.degree || ''),
    department: String(alumni.department || ''),
    graduationYear: alumni.graduation_year ? String(alumni.graduation_year) : '',
    referenceMemberIDs: refs.length > 0 ? refs : [''],
    kvkkAccepted: false,
    termsConditionsAccepted: false,
    privacyPolicyAccepted: false,
    membershipDuesAccepted: false,
    membershipForm: null,
    diplomaDocument: null,
  };
};

async function fetchExistingAlumni(userId: string) {
  const { data, error } = await supabase
    .from('alumni')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

const buildAlumniUpdatePayload = (
  formData: FormData,
  existingProfile: AlumniRow,
  isResubmittingRejected: boolean
) => {
  const payload: Record<string, unknown> = {
    first_name: formData.firstName,
    last_name: formData.lastName,
    phone_number: formData.phoneNumber,
    birth_date: formData.birthDate,
    gender: formData.gender,
    nationality: formData.nationality,
    tc_no: formData.tcNo,
    current_job: {
      company: formData.company,
      title: formData.jobTitle,
    },
    faculty: formData.faculty,
    degree: formData.degree,
    department: formData.department,
    graduation_year: parseInt(formData.graduationYear, 10),
    reference_member_ids: JSON.stringify(formData.referenceMemberIDs.filter((ref) => ref.trim())),
    onboarding_status: 'completed',
    onboarding_completed_at: new Date().toISOString(),
    kvkk_accepted: formData.kvkkAccepted,
    terms_conditions_accepted: formData.termsConditionsAccepted,
    privacy_policy_accepted: formData.privacyPolicyAccepted,
    updated_at: new Date().toISOString(),
  };

  if (isResubmittingRejected) {
    payload.admin_approval_status = 'pending';
    payload.membership_status = 'pending';
    payload.rejection_reason = null;
    payload.admin_approval_date = null;
    payload.approved_by = null;
  } else {
    payload.admin_approval_status = existingProfile.admin_approval_status;
  }

  return payload;
};

// Helper function to generate unique member ID
const generateUniqueMemberId = async (): Promise<string> => {
  const memberIdPrefix = 'BM';
  const year = new Date().getFullYear().toString().slice(-2);
  
  try {
    // Get the highest existing member ID for this year
    const { data: existingMembers, error } = await supabase
      .from('alumni')
      .select('member_id')
      .like('member_id', `${memberIdPrefix}${year}%`)
      .order('member_id', { ascending: false })
      .limit(1);

    if (error) {
      console.error('Error fetching existing member IDs:', error);
      // Fallback to timestamp-based unique ID
      const timestamp = Date.now().toString().slice(-4);
      return `${memberIdPrefix}${year}${timestamp}`;
    }

    let nextSequence = 1;
    if (existingMembers && existingMembers.length > 0) {
      const lastMemberId = existingMembers[0].member_id;
      // Extract sequence from member ID (last 4 digits)
      const sequenceMatch = lastMemberId.match(/\d{4}$/);
      if (sequenceMatch) {
        const lastSequence = parseInt(sequenceMatch[0]) || 0;
        nextSequence = lastSequence + 1;
      }
    }

    const sequence = String(nextSequence).padStart(4, '0');
    const newMemberId = `${memberIdPrefix}${year}${sequence}`;
    
    // Double-check uniqueness
    const { data: duplicate, error: duplicateError } = await supabase
      .from('alumni')
      .select('member_id')
      .eq('member_id', newMemberId)
      .maybeSingle(); // Use maybeSingle instead of single to avoid error if not found

    if (duplicateError) {
      console.error('Error checking duplicate member ID:', duplicateError);
      // Add random suffix to ensure uniqueness
      const randomSuffix = Math.floor(Math.random() * 999).toString().padStart(3, '0');
      return `${memberIdPrefix}${year}${randomSuffix}`;
    }

    if (duplicate) {
      // If still duplicate, add timestamp suffix
      const timestamp = Date.now().toString().slice(-3);
      return `${memberIdPrefix}${year}${sequence.slice(0, 1)}${timestamp}`;
    }

    return newMemberId;

  } catch (error) {
    console.error('Unexpected error in generateUniqueMemberId:', error);
    // Ultimate fallback: timestamp-based ID
    const timestamp = Date.now().toString().slice(-4);
    return `${memberIdPrefix}${year}${timestamp}`;
  }
};

const QuickOnboardingForm: React.FC = () => {
  const navigate = useNavigate();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const [tcNoError, setTcNoError] = useState<string>('');
  const [tcDuplicate, setTcDuplicate] = useState(false);
  const [checkingTcNo, setCheckingTcNo] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [isReapplication, setIsReapplication] = useState(false);
  const [existingAlumniId, setExistingAlumniId] = useState<string | null>(null);
  const [previousRejectionReason, setPreviousRejectionReason] = useState<string | null>(null);
  
  // Modal states for legal texts
  const [showKVKKModal, setShowKVKKModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  // Referanslar bölümü artık isteğe bağlı; varsayılan olarak kapalı.
  const [showReferences, setShowReferences] = useState(false);
  
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    birthDate: '',
    birthPlace: '',
    graduationSurname: '',
    homeAddress: '',
    homeCityDistrict: '',
    gender: '',
    nationality: 'Türkiye',
    tcNo: '',
    company: '',
    jobTitle: '',
    faculty: '',
    degree: '',
    department: '',
    graduationYear: '',
    referenceMemberIDs: [],
    kvkkAccepted: false,
    termsConditionsAccepted: false,
    privacyPolicyAccepted: false,
    membershipDuesAccepted: false,
    membershipForm: null,
    diplomaDocument: null,
  });

  // Otomatik form doldurma için state'ler
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [autoFillLoading, setAutoFillLoading] = useState(false);
  const [autoFillError, setAutoFillError] = useState<string>('');
  const [autoFillSuccess, setAutoFillSuccess] = useState<string>('');

  const sendOnboardingTransactionalEmail = async (
    payload: Parameters<typeof emailService.sendOnboardingEmail>[0],
    logLabel: string
  ) => {
    try {
      const result = await emailService.sendOnboardingEmail(payload);
      if (!result.success) {
        console.error(`${logLabel} email failed:`, result.error);
      }
    } catch (mailError) {
      console.error(`${logLabel} email error:`, mailError);
    }
  };

  const sendApplicationSubmissionEmails = (email: string, name: string) => {
    void Promise.all([
      sendOnboardingTransactionalEmail({
        type: 'application_received',
        email,
        name
      }, 'Application received'),
      sendOnboardingTransactionalEmail({
        type: 'payment_instructions',
        email,
        name
      }, 'Payment instructions')
    ]);
  };

  // Reddedilmiş başvuruda mevcut alumni kaydını forma yükle (UPDATE akışı)
  useEffect(() => {
    const loadExistingProfile = async () => {
      try {
        setProfileLoading(true);
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const existingAlumni = await fetchExistingAlumni(user.id);
        if (!existingAlumni) {
          setFormData((prev) => ({
            ...prev,
            referenceMemberIDs: prev.referenceMemberIDs.length > 0 ? prev.referenceMemberIDs : [''],
          }));
          return;
        }

        setExistingAlumniId(existingAlumni.id);

        if (existingAlumni.admin_approval_status === 'rejected') {
          setIsReapplication(true);
          setPreviousRejectionReason(
            typeof existingAlumni.rejection_reason === 'string'
              ? existingAlumni.rejection_reason
              : null
          );
          setFormData(mapAlumniToFormData(existingAlumni));
          if (parseReferenceMemberIds(existingAlumni.reference_member_ids).length > 0) {
            setShowReferences(true);
          }
        }
      } catch (loadError) {
        console.error('Error loading existing profile:', loadError);
        setError('Mevcut başvuru bilgileri yüklenemedi. Sayfayı yenileyip tekrar deneyin.');
      } finally {
        setProfileLoading(false);
      }
    };

    loadExistingProfile();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({ ...prev, [name]: checked }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: 'membershipForm' | 'diplomaDocument') => {
    const file = e.target.files?.[0] || null;
    if (file) {
      // Validate file type (PDF only)
      if (file.type !== 'application/pdf') {
        alert('Lütfen sadece PDF dosyası yükleyiniz.');
        e.target.value = '';
        return;
      }
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert('Dosya boyutu 10MB\'dan küçük olmalıdır.');
        e.target.value = '';
        return;
      }
    }
    setFormData(prev => ({ ...prev, [fieldName]: file }));
  };

  /**
   * QuickOnboardingForm verilerini PDF servisi için MembershipFormData formatına çevirir.
   * İmza ve tarih opsiyoneldir.
   */
  const buildMembershipFormPayload = async (): Promise<MembershipFormData> => {
    const { data: { user } } = await supabase.auth.getUser();
    return {
      firstName: formData.firstName,
      lastName: formData.lastName,
      birthPlace: formData.birthPlace,
      birthDate: formData.birthDate,
      graduationSurname: formData.graduationSurname || formData.lastName,
      email: user?.email || '',
      tcNo: formData.tcNo,
      phoneNumber: formData.phoneNumber,
      gender: formData.gender,
      nationality: formData.nationality,
      faculty: formData.faculty,
      department: formData.department,
      graduationYear: formData.graduationYear,
      degree: formData.degree,
      company: formData.company,
      jobTitle: formData.jobTitle,
      homeAddress: formData.homeAddress,
      homeCityDistrict: formData.homeCityDistrict,
      referenceMemberIds: formData.referenceMemberIDs.filter(r => r && r.trim()),
      consentAccepted: formData.membershipDuesAccepted,
      signatureDataUrl: signatureDataUrl,
      formDate: new Date().toISOString()
    };
  };

  /** Auto-fill için zorunlu temel alanlar dolu mu? */
  const canAutoFillForm = (): { ok: boolean; missing: string[] } => {
    const missing: string[] = [];
    if (!formData.firstName) missing.push('Ad');
    if (!formData.lastName) missing.push('Soyad');
    if (!formData.tcNo) missing.push('TC Kimlik No');
    if (!formData.phoneNumber) missing.push('Telefon');
    if (!formData.birthDate) missing.push('Doğum Tarihi');
    if (!formData.faculty) missing.push('Fakülte');
    if (!formData.department) missing.push('Bölüm');
    if (!formData.graduationYear) missing.push('Mezuniyet Yılı');
    if (!formData.degree) missing.push('Derece');
    return { ok: missing.length === 0, missing };
  };

  const validateTcNoAvailability = async (tcNo: string): Promise<boolean> => {
    if (tcNo.length !== 11) {
      setTcNoError(tcNo.length > 0 ? 'TC Kimlik No 11 haneli olmalıdır' : '');
      return false;
    }

    try {
      setCheckingTcNo(true);
      const { data: { user } } = await supabase.auth.getUser();
      const available = await isTcNoAvailable(tcNo, user?.id);
      if (!available) {
        setTcNoError(TC_DUPLICATE_MESSAGE);
        setTcDuplicate(true);
        return false;
      }
      setTcNoError('');
      setTcDuplicate(false);
      return true;
    } catch (err) {
      console.error('TC availability check failed:', err);
      setTcNoError('TC Kimlik No doğrulanamadı. Lütfen tekrar deneyin.');
      return false;
    } finally {
      setCheckingTcNo(false);
    }
  };

  const handleDownloadAutoFilledForm = async () => {
    setAutoFillError('');
    setAutoFillSuccess('');
    const check = canAutoFillForm();
    if (!check.ok) {
      setAutoFillError(`Önce şu alanları doldurun: ${check.missing.join(', ')}`);
      return;
    }
    if (!formData.membershipDuesAccepted) {
      setAutoFillError('Üyelik şartları ve aidat taahhüdünü kabul etmeden form üretemezsiniz.');
      return;
    }
    try {
      setAutoFillLoading(true);
      const payload = await buildMembershipFormPayload();
      await downloadFilledMembershipForm(payload);
      setAutoFillSuccess('Form indirildi. Yazdırıp ıslak imzanızı atıp yükleyebilir veya aşağıdaki butonla doğrudan sisteme ekleyebilirsiniz.');
    } catch (err: any) {
      console.error('PDF doldurma hatası:', err);
      setAutoFillError(err?.message || 'PDF oluşturulurken hata oluştu.');
    } finally {
      setAutoFillLoading(false);
    }
  };

  const handleAttachAutoFilledForm = async () => {
    setAutoFillError('');
    setAutoFillSuccess('');
    const check = canAutoFillForm();
    if (!check.ok) {
      setAutoFillError(`Önce şu alanları doldurun: ${check.missing.join(', ')}`);
      return;
    }
    if (!formData.membershipDuesAccepted) {
      setAutoFillError('Üyelik şartları ve aidat taahhüdünü kabul etmeden imzalı form üretemezsiniz.');
      return;
    }
    if (!signatureDataUrl) {
      setAutoFillError('Doğrudan sisteme eklemek için önce imzanızı atın.');
      return;
    }
    try {
      setAutoFillLoading(true);
      const payload = await buildMembershipFormPayload();
      const file = await fillMembershipFormFile(payload);
      setFormData(prev => ({ ...prev, membershipForm: file }));
      setAutoFillSuccess('İmzalı form otomatik olarak yüklendi. Aşağıda "✓ Uye_Basvuru_Formu_Dolu.pdf" göreceksiniz.');
    } catch (err: any) {
      console.error('PDF doldurma hatası:', err);
      setAutoFillError(err?.message || 'PDF oluşturulurken hata oluştu.');
    } finally {
      setAutoFillLoading(false);
    }
  };

  const downloadMembershipForm = async () => {
    try {
      // Önce dosyanın var olup olmadığını kontrol et
      const response = await fetch('/uye_basvuru_formu.pdf', { method: 'HEAD' });
      
      if (!response.ok) {
        throw new Error('Dosya bulunamadı');
      }

      // Dosya varsa indirme linkini oluştur
      const link = document.createElement('a');
      link.href = '/uye_basvuru_formu.pdf';
      link.download = 'Uye_Basvuru_Formu.pdf';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      
      // Force download attribute
      link.setAttribute('download', 'Uye_Basvuru_Formu.pdf');
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      console.log('✅ PDF başarıyla indirildi');
      
    } catch (error) {
      console.error('❌ Form indirme hatası:', error);
      
      // Fallback: Yeni sekmede aç
      try {
        window.open('/uye_basvuru_formu.pdf', '_blank');
        console.log('📄 PDF yeni sekmede açıldı');
      } catch (fallbackError) {
        console.error('❌ Fallback hatası:', fallbackError);
        alert('Üyelik formu indirilemedi. Lütfen sayfayı yenileyin ve tekrar deneyin.');
      }
    }
  };

  // Belgeleri Supabase Storage'a yükle
  const uploadDocuments = async (alumniId: string, userId: string, memberId: string) => {
    const uploadedDocuments = [];

    try {

      // Mezuniyet belgesi yükleme
      if (formData.diplomaDocument) {
        const diplomaFileName = `${memberId}_diploma_${Date.now()}.${formData.diplomaDocument.name.split('.').pop()}`;
        const diplomaPath = `${memberId}/mezuniyetbelgeleri/${diplomaFileName}`;

        const { data: diplomaUpload, error: diplomaError } = await supabase.storage
          .from('graduation-documents')
          .upload(diplomaPath, formData.diplomaDocument, {
            upsert: true // Aynı dosya adında dosya varsa üzerine yaz
          });

        if (diplomaError) {
          console.error('❌ Mezuniyet belgesi yükleme hatası:', diplomaError);
          throw new Error(`Mezuniyet belgesi yükleme hatası: ${diplomaError.message}`);
        }

        // application_documents tablosuna kaydet
        const { data: diplomaDoc, error: diplomaDocError } = await supabase
          .from('application_documents')
          .insert({
            alumni_id: alumniId,
            document_type: 'diplomaDocument',
            document_name: formData.diplomaDocument.name,
            file_path: diplomaUpload.path,
            file_size: formData.diplomaDocument.size,
            mime_type: formData.diplomaDocument.type,
            verification_status: 'pending',
            is_required: true,
            upload_date: new Date().toISOString(),
            metadata: {
              original_name: formData.diplomaDocument.name,
              uploaded_by: userId,
              member_id: memberId,
              upload_timestamp: new Date().toISOString()
            }
          })
          .select()
          .single();

        if (diplomaDocError) {
          console.error('❌ Mezuniyet belgesi kaydı hatası:', diplomaDocError);
          throw new Error(`Mezuniyet belgesi kaydı hatası: ${diplomaDocError.message}`);
        }
        
        uploadedDocuments.push(diplomaDoc);
      }

      // Üyelik formu yükleme
      if (formData.membershipForm) {
        const formFileName = `${memberId}_membership_form_${Date.now()}.${formData.membershipForm.name.split('.').pop()}`;
        const formPath = `${memberId}/form/${formFileName}`;

        const { data: formUpload, error: formError } = await supabase.storage
          .from('graduation-documents')
          .upload(formPath, formData.membershipForm, {
            upsert: true // Aynı dosya adında dosya varsa üzerine yaz
          });

        if (formError) {
          console.error('❌ Üyelik formu yükleme hatası:', formError);
          throw new Error(`Üyelik formu yükleme hatası: ${formError.message}`);
        }

        // application_documents tablosuna kaydet
        const { data: formDoc, error: formDocError } = await supabase
          .from('application_documents')
          .insert({
            alumni_id: alumniId,
            document_type: 'membershipForm',
            document_name: formData.membershipForm.name,
            file_path: formUpload.path,
            file_size: formData.membershipForm.size,
            mime_type: formData.membershipForm.type,
            verification_status: 'pending',
            is_required: true,
            upload_date: new Date().toISOString(),
            metadata: {
              original_name: formData.membershipForm.name,
              uploaded_by: userId,
              member_id: memberId,
              upload_timestamp: new Date().toISOString()
            }
          })
          .select()
          .single();

        if (formDocError) {
          console.error('❌ Üyelik formu kaydı hatası:', formDocError);
          throw new Error(`Üyelik formu kaydı hatası: ${formDocError.message}`);
        }
        
        uploadedDocuments.push(formDoc);
      }

      return uploadedDocuments;
      
    } catch (error) {
      console.error('❌ Belge yükleme hatası:', error);
      
      // Hata durumunda yüklenen dosyaları temizle
      for (const doc of uploadedDocuments) {
        try {
          if (doc.file_path) {
            await supabase.storage
              .from('graduation-documents')
              .remove([doc.file_path]);
          }
        } catch (cleanupError) {
          console.error('🚨 Belge temizleme hatası:', cleanupError);
        }
      }
      throw error;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Validation - Zorunlu alanlar: ad-soyad-telefon-doğum tarihi-cinsiyet-tc kimlik no-uyruk-fakülte-derece-bölüm-mezuniyet yılı
      // NOT: Referanslar artık isteğe bağlıdır, zorunlu alanlar listesinden çıkarılmıştır.
      const requiredFields = [
        'firstName', 'lastName', 'phoneNumber', 'birthDate', 'gender', 'nationality', 'tcNo',
        'faculty', 'degree', 'department', 'graduationYear'
      ];

      const missingFields = requiredFields.filter(field => !formData[field as keyof FormData]);
      if (missingFields.length > 0) {
        throw new Error(`Eksik alanlar: ${missingFields.join(', ')}`);
      }

      // Referanslar isteğe bağlı: Sadece girilenlerin formatı doğrulanır.
      const validRefs = formData.referenceMemberIDs.filter(ref => ref.trim() !== '');
      if (validRefs.length > 0) {
        const referencePattern = /^BM\d{2}\d{4}$/;
        const invalidRefs = validRefs.filter(ref => !referencePattern.test(ref.trim()));
        if (invalidRefs.length > 0) {
          throw new Error(`Geçersiz referans formatı: ${invalidRefs.join(', ')}. Format: BM + yıl + numara (örn: BM250001)`);
        }
      }

      if (!formData.kvkkAccepted || !formData.termsConditionsAccepted) {
        throw new Error('KVKK ve kullanım şartlarını kabul etmelisiniz');
      }

      if (!formData.membershipDuesAccepted) {
        throw new Error('Üyelik şartları ve aidat taahhüdünü kabul etmelisiniz');
      }

      if (!formData.membershipForm) {
        throw new Error('Üyelik formu yüklemeniz gereklidir');
      }

      if (!formData.diplomaDocument) {
        throw new Error('Mezuniyet belgesi yüklemeniz gereklidir');
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Kullanıcı oturumu bulunamadı');

      if (formData.tcNo.length !== 11) {
        throw new Error('TC Kimlik No 11 haneli olmalıdır');
      }

      const tcAvailable = await isTcNoAvailable(formData.tcNo, user.id);
      if (!tcAvailable) {
        setTcNoError(TC_DUPLICATE_MESSAGE);
        setTcDuplicate(true);
        throw new Error(TC_DUPLICATE_MESSAGE);
      }

      // Mevcut alumni kaydı varsa her zaman UPDATE; yeni kayıt oluşturma
      let existingProfile: AlumniRow | null = null;

      if (existingAlumniId) {
        const { data, error: byIdError } = await supabase
          .from('alumni')
          .select('*')
          .eq('id', existingAlumniId)
          .maybeSingle();
        if (byIdError) throw byIdError;
        existingProfile = data;
      }

      if (!existingProfile) {
        existingProfile = await fetchExistingAlumni(user.id);
        if (existingProfile?.id) {
          setExistingAlumniId(String(existingProfile.id));
        }
      }

      if (existingProfile) {
        const isResubmittingRejected = existingProfile.admin_approval_status === 'rejected';

        const { data: updatedProfile, error: updateError } = await supabase
          .from('alumni')
          .update(buildAlumniUpdatePayload(formData, existingProfile, isResubmittingRejected))
          .eq('id', existingProfile.id)
          .select()
          .single();

        if (updateError) {
          console.error('Alumni profile update error:', updateError);
          if (
            updateError.code === '23505' ||
            updateError.message?.includes('DUPLICATE_TC') ||
            updateError.message?.includes('alumni_tc_no_unique')
          ) {
            setTcNoError(TC_DUPLICATE_MESSAGE);
            setTcDuplicate(true);
            throw new Error(TC_DUPLICATE_MESSAGE);
          }
          throw new Error(`Profil güncellenemedi: ${updateError.message}`);
        }

        try {
          await ensureOnboardingEducation(updatedProfile);
        } catch (seedError) {
          console.error('Education seed error:', seedError);
        }

        // Mevcut profil güncellendikten sonra belgeleri yükle
        try {
          const uploadedDocs = await uploadDocuments(updatedProfile.id, user.id, updatedProfile.member_id);
          if (user.email) {
            sendApplicationSubmissionEmails(
              user.email,
              `${updatedProfile.first_name} ${updatedProfile.last_name}`.trim()
            );
          }
          alert(
            isResubmittingRejected
              ? `Yeniden başvurunuz alındı! ${uploadedDocs.length} belge yüklendi. Başvurunuz tekrar onay bekliyor durumuna alındı.`
              : `Başvurunuz güncellendi! ${uploadedDocs.length} belge yüklendi.`
          );
        } catch (uploadError) {
          console.error('Belge yükleme hatası:', uploadError);
          alert('Profil güncellendi ancak belgeler yüklenirken hata oluştu. Lütfen belgelerinizi yeniden yükleyin.');
        }

        await refreshProfile();
        navigate('/pending-approval');

      } else if (existingAlumniId) {
        throw new Error('Mevcut başvuru kaydı bulunamadı. Lütfen sayfayı yenileyip tekrar deneyin.');
      } else {
        
        // İlk kez başvuru — yalnızca alumni kaydı yoksa yeni profil oluştur
        const profileData = {
          first_name: formData.firstName,
          last_name: formData.lastName,
          phone_number: formData.phoneNumber,
          birth_date: formData.birthDate,
          gender: formData.gender,
          nationality: formData.nationality,
          tc_no: formData.tcNo,
          current_job: {
            company: formData.company,
            title: formData.jobTitle
          },
          faculty: formData.faculty,
          degree: formData.degree,
          department: formData.department,
          graduation_year: parseInt(formData.graduationYear),
          reference_member_ids: JSON.stringify(formData.referenceMemberIDs),
          kvkk_accepted: formData.kvkkAccepted,
          terms_conditions_accepted: formData.termsConditionsAccepted,
          privacy_policy_accepted: formData.privacyPolicyAccepted
        };

        const { data: functionResult, error: functionError } = await supabase
          .rpc('safe_create_alumni_profile', {
            p_user_id: user.id,
            p_profile_data: profileData
          });

        console.log('Function result:', functionResult);

        if (functionError) {
          console.error('Safe profile creation error:', functionError);
          throw new Error(`Profil oluşturulamadı: ${functionError.message}`);
        }

        if (!functionResult || !functionResult.success) {
          console.error('Function failed:', functionResult);
          throw new Error(functionResult?.message || functionResult?.error || 'Profil oluşturulamadı');
        }

        // Extract alumni_id from the result
        const alumniId = functionResult.alumni_id;
        const memberId = functionResult.member_id;

        if (!alumniId) {
          console.error('No alumni_id returned:', functionResult);
          throw new Error('Alumni ID alınamadı');
        }

        console.log('Alumni ID:', alumniId, 'Member ID:', memberId);

        // Get the created profile
        const { data: newProfile, error: profileError } = await supabase
          .from('alumni')
          .select('*')
          .eq('id', alumniId)
          .single();

        if (profileError || !newProfile) {
          console.error('Error fetching created profile:', profileError);
          throw new Error('Profil oluşturuldu ancak bilgiler alınamadı');
        }

        try {
          await ensureOnboardingEducation(newProfile);
        } catch (seedError) {
          console.error('Education seed error:', seedError);
        }

        // Yeni profil oluşturulduktan sonra belgeleri yükle
        try {
          const uploadedDocs = await uploadDocuments(newProfile.id, user.id, newProfile.member_id);
          if (user.email) {
            sendApplicationSubmissionEmails(
              user.email,
              `${newProfile.first_name} ${newProfile.last_name}`.trim()
            );
          }
          alert(`Üyelik başvurunuz başarıyla tamamlandı! ${uploadedDocs.length} belge yüklendi. Başvurunuz yöneticiler tarafından değerlendirilecektir.`);
        } catch (uploadError) {
          console.error('Belge yükleme hatası:', uploadError);
          alert('Profil oluşturuldu ancak belgeler yüklenirken hata oluştu. Lütfen belgelerinizi yeniden yükleyin.');
        }

        await refreshProfile();
        navigate('/pending-approval');
      }

    } catch (error: any) {
      console.error('Onboarding submission error:', error);
      setError(error.message || 'Bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="bg-white shadow-lg rounded-lg p-8">
        <h2 className="text-2xl font-bold text-center mb-6">
          {isReapplication ? 'Yeniden Başvuru Formu' : 'Üyelik Başvuru Formu'}
        </h2>

        {profileLoading && (
          <div className="bg-gray-50 border border-gray-200 rounded-md p-4 mb-4 text-sm text-gray-600">
            Mevcut başvuru bilgileriniz yükleniyor...
          </div>
        )}

        {isReapplication && !profileLoading && (
          <div className="bg-amber-50 border border-amber-200 rounded-md p-4 mb-4">
            <p className="text-sm font-medium text-amber-900 mb-1">Yeniden başvuru</p>
            <p className="text-sm text-amber-800">
              Mevcut başvuru kaydınız güncellenecek; yeni üyelik kaydı oluşturulmayacaktır.
              Formu gönderdiğinizde durumunuz tekrar <strong>onay bekliyor</strong> olacaktır.
            </p>
            {previousRejectionReason && (
              <p className="text-sm text-amber-700 mt-2">
                Önceki red sebebi: {previousRejectionReason}
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}
        
        {success && (
          <div className="bg-green-50 border border-green-200 rounded-md p-4 mb-4">
            <p className="text-green-800">{success}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Kişisel Bilgiler */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Kişisel Bilgiler</h3>
            <div className="form-responsive">
              <div>
                <label className="block text-sm font-medium mb-1">Ad *</label>
                <input
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Soyad *</label>
                <input
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Telefon *</label>
                <input
                  type="tel"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Doğum Tarihi *</label>
                <input
                  type="date"
                  name="birthDate"
                  value={formData.birthDate}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Cinsiyet *</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Seçiniz</option>
                  <option value="male">Erkek</option>
                  <option value="female">Kadın</option>
                  <option value="prefer_not_to_say">Belirtmek istemiyorum</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">TC Kimlik No *</label>
                <input
                  type="text"
                  name="tcNo"
                  value={formData.tcNo}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    if (value.length <= 11) {
                      setFormData(prev => ({ ...prev, tcNo: value }));
                      if (tcNoError) setTcNoError('');
                      if (tcDuplicate) setTcDuplicate(false);
                    }
                  }}
                  onBlur={() => {
                    if (formData.tcNo.length === 11) {
                      void validateTcNoAvailability(formData.tcNo);
                    }
                  }}
                  required
                  maxLength={11}
                  placeholder="11 haneli TC Kimlik No"
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                    tcNoError || (formData.tcNo && formData.tcNo.length !== 11)
                      ? 'border-red-300 focus:ring-red-500'
                      : 'border-gray-300 focus:ring-blue-500'
                  }`}
                />
                {checkingTcNo && (
                  <p className="text-xs text-gray-500 mt-1">TC Kimlik No kontrol ediliyor...</p>
                )}
                {tcNoError && (
                  <div className="mt-1">
                    <p className="text-xs text-red-600">{tcNoError}</p>
                    {tcDuplicate && (
                      <>
                        <p className="text-xs text-red-600 mt-1">{TC_DUPLICATE_HINT}</p>
                        <Link
                          to="/forgot-password"
                          className="text-xs text-blue-600 hover:text-blue-800 font-medium mt-1 inline-block"
                        >
                          Şifrenizi sıfırlamak için tıklayın →
                        </Link>
                      </>
                    )}
                  </div>
                )}
                {!tcNoError && formData.tcNo && formData.tcNo.length > 0 && formData.tcNo.length !== 11 && (
                  <p className="text-xs text-red-600 mt-1">
                    TC Kimlik No 11 haneli olmalıdır
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Uyruk *</label>
                <input
                  type="text"
                  name="nationality"
                  value={formData.nationality}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Eğitim Bilgileri */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Eğitim Bilgileri</h3>
            <div className="form-responsive">
              <div>
                <label className="block text-sm font-medium mb-1">Fakülte / Enstitü *</label>
                <select
                  name="faculty"
                  value={formData.faculty}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Seçiniz</option>
                  <optgroup label="Fakülteler">
                    <option value="Hukuk Fakültesi">Hukuk Fakültesi</option>
                    <option value="İletişim Fakültesi">İletişim Fakültesi</option>
                    <option value="İşletme Fakültesi">İşletme Fakültesi</option>
                    <option value="Mimarlık Fakültesi">Mimarlık Fakültesi</option>
                    <option value="Mühendislik ve Doğa Bilimleri Fakültesi">Mühendislik ve Doğa Bilimleri Fakültesi</option>
                    <option value="Sağlık Bilimleri Fakültesi">Sağlık Bilimleri Fakültesi</option>
                    <option value="Sosyal ve Beşeri Bilimler Fakültesi">Sosyal ve Beşeri Bilimler Fakültesi</option>
                    <option value="Uygulamalı Bilimler Fakültesi">Uygulamalı Bilimler Fakültesi</option>
                  </optgroup>
                  <optgroup label="Yüksekokullar">
                    <option value="Adalet Meslek Yüksekokulu">Adalet Meslek Yüksekokulu</option>
                    <option value="Meslek Yüksekokulu">Meslek Yüksekokulu</option>
                    <option value="Sağlık Hizmetleri Meslek Yüksekokulu">Sağlık Hizmetleri Meslek Yüksekokulu</option>
                  </optgroup>
                  <optgroup label="Enstitüler">
                    <option value="Lisansüstü Programlar Enstitüsü">Lisansüstü Programlar Enstitüsü</option>
                    <option value="Avrupa Birliği Enstitüsü">Avrupa Birliği Enstitüsü</option>
                    <option value="Bilişim ve Teknoloji Hukuku Enstitüsü">Bilişim ve Teknoloji Hukuku Enstitüsü</option>
                  </optgroup>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Derece *</label>
                <select
                  name="degree"
                  value={formData.degree}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Seçiniz</option>
                  <option value="bachelor">Lisans</option>
                  <option value="master">Yüksek Lisans</option>
                  <option value="phd">Doktora</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Bölüm *</label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  required
                  placeholder="Örn: Bilgisayar Mühendisliği"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mezuniyet Yılı *</label>
                <input
                  type="number"
                  name="graduationYear"
                  value={formData.graduationYear}
                  onChange={handleChange}
                  required
                  min="1950"
                  max={new Date().getFullYear()}
                  placeholder="Örn: 2020"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* İş Bilgileri - İsteğe Bağlı */}
          <div>
            <h3 className="text-lg font-semibold mb-4">İş Bilgileri <span className="text-sm font-normal text-gray-500">(İsteğe Bağlı)</span></h3>
            <div className="form-responsive">
              <div>
                <label className="block text-sm font-medium mb-1">Şirket</label>
                <input
                  type="text"
                  name="company"
                  value={formData.company}
                  onChange={handleChange}
                  placeholder="Çalıştığınız şirket (isteğe bağlı)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">İş Ünvanı</label>
                <input
                  type="text"
                  name="jobTitle"
                  value={formData.jobTitle}
                  onChange={handleChange}
                  placeholder="Pozisyonunuz (isteğe bağlı)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Referanslar - İsteğe Bağlı (Açılır/Kapanır) */}
          <div className="border border-gray-200 rounded-lg">
            <button
              type="button"
              onClick={() => setShowReferences(prev => !prev)}
              aria-expanded={showReferences}
              aria-controls="references-panel"
              className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <span className="flex items-center gap-2">
                <h3 className="text-lg font-semibold">Referanslar</h3>
                <span className="text-sm font-normal text-gray-500">(İsteğe bağlı)</span>
              </span>
              <span className="text-gray-500 text-xl leading-none select-none">
                {showReferences ? '−' : '+'}
              </span>
            </button>

            {showReferences && (
              <div id="references-panel" className="px-4 pb-4 space-y-3">
                <label className="block text-sm font-medium mb-1">
                  Referans Üye ID'leri
                  <span className="text-xs font-normal text-gray-500 ml-1">(İsteğe bağlı, en fazla 3)</span>
                </label>

                {formData.referenceMemberIDs.map((refId, index) => (
                  <div key={index} className="flex gap-2">
                    <div className="flex-1">
                      <input
                        type="text"
                        value={refId}
                        onChange={(e) => {
                          const newRefs = [...formData.referenceMemberIDs];
                          newRefs[index] = e.target.value.toUpperCase();
                          setFormData(prev => ({ ...prev, referenceMemberIDs: newRefs }));
                        }}
                        placeholder={`Referans ${index + 1} - Örn: BM250001`}
                        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                          refId && !/^BM\d{2}\d{4}$/.test(refId.trim())
                            ? 'border-red-300 focus:ring-red-500'
                            : 'border-gray-300 focus:ring-blue-500'
                        }`}
                      />
                      {refId && !/^BM\d{2}\d{4}$/.test(refId.trim()) && (
                        <p className="text-xs text-red-600 mt-1">
                          Format: BM + yıl + numara (örn: BM250001)
                        </p>
                      )}
                    </div>
                    {formData.referenceMemberIDs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const newRefs = formData.referenceMemberIDs.filter((_, i) => i !== index);
                          setFormData(prev => ({ ...prev, referenceMemberIDs: newRefs }));
                        }}
                        className="px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}

                {formData.referenceMemberIDs.length < 3 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormData(prev => ({
                        ...prev,
                        referenceMemberIDs: [...prev.referenceMemberIDs, '']
                      }));
                    }}
                    className="w-full px-3 py-2 border-2 border-dashed border-gray-300 rounded-md text-gray-500 hover:border-blue-500 hover:text-blue-500"
                  >
                    + Yeni Referans Ekle
                  </button>
                )}

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-800">
                    <strong>Referans Formatı:</strong> BM + yıl + numara (örn: BM250001)
                  </p>
                  <p className="text-sm text-blue-700 mt-1">
                    Dernek üyesi olan mezunların üye numaralarını giriniz. Bu alan isteğe bağlıdır; en fazla 3 referans girebilirsiniz.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Gerekli Belgeler */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Gerekli Belgeler</h3>
            <div className="space-y-6">
              {/* Üyelik Formu - Otomatik Doldurma + İmza */}
              <div className="border rounded-lg p-4 bg-blue-50">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-md font-medium text-blue-900">1. Bilgi Mezun Üyelik Formu *</h4>
                  <a
                    href="/uye_basvuru_formu.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium underline"
                  >
                    👁️ Boş Formu Görüntüle
                  </a>
                </div>

                {/* ⚡ Hızlı Doldur Paneli */}
                <div className="bg-white border border-blue-200 rounded-lg p-4 mb-3">
                  <div className="flex items-start gap-2 mb-3">
                    <span className="text-2xl">⚡</span>
                    <div>
                      <h5 className="font-semibold text-blue-900">Formu Otomatik Doldur</h5>
                      <p className="text-xs text-gray-600 mt-1">
                        Yukarıda girdiğiniz bilgilerle PDF formu sizin yerinize dolduruyoruz.
                        İmzanızı aşağıya çizin, ister doğrudan sisteme ekleyin ister indirin.
                      </p>
                    </div>
                  </div>

                  {/* Eksik / Opsiyonel ek alanlar (yalnızca PDF için) */}
                  <div className="form-responsive mb-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Doğum Yeri <span className="text-gray-400">(opsiyonel)</span>
                      </label>
                      <input
                        type="text"
                        name="birthPlace"
                        value={formData.birthPlace}
                        onChange={handleChange}
                        placeholder="Örn: İstanbul"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Mezuniyet Soyadı <span className="text-gray-400">(varsa farklı)</span>
                      </label>
                      <input
                        type="text"
                        name="graduationSurname"
                        value={formData.graduationSurname}
                        onChange={handleChange}
                        placeholder="Mezuniyet sırasındaki soyadınız"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Ev Adresi <span className="text-gray-400">(opsiyonel)</span>
                      </label>
                      <input
                        type="text"
                        name="homeAddress"
                        value={formData.homeAddress}
                        onChange={handleChange}
                        placeholder="Açık adres"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Ev İl / İlçe <span className="text-gray-400">(opsiyonel)</span>
                      </label>
                      <input
                        type="text"
                        name="homeCityDistrict"
                        value={formData.homeCityDistrict}
                        onChange={handleChange}
                        placeholder="Örn: İstanbul / Kadıköy"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  {/* Üyelik & Aidat Beyanı (PDF üretiminin parçası, zorunlu) */}
                  <div className="border-2 border-red-200 rounded-lg p-3 bg-red-50 mb-3">
                    <div className="flex items-start gap-2 mb-2">
                      <span className="text-lg leading-none">📝</span>
                      <div>
                        <h6 className="font-semibold text-red-900 text-sm">
                          Üyelik Şartları ve Aidat Taahhüdü <span className="text-red-600">*</span>
                        </h6>
                        <p className="text-[11px] text-red-700">
                          Bu beyan PDF formuna otomatik olarak işlenecektir.
                        </p>
                      </div>
                    </div>

                    <div className="bg-white border border-red-200 rounded-md p-2.5 mb-2 max-h-32 overflow-y-auto">
                      <p className="text-xs text-gray-800 leading-relaxed whitespace-pre-line">
                        {MEMBERSHIP_CONSENT_TEXT}
                      </p>
                    </div>

                    <label className="flex items-start gap-2 cursor-pointer p-2 bg-white border border-red-300 rounded-md hover:bg-red-50/40">
                      <input
                        type="checkbox"
                        name="membershipDuesAccepted"
                        checked={formData.membershipDuesAccepted}
                        onChange={handleChange}
                        required
                        className="w-4 h-4 mt-0.5 text-red-600 border-gray-300 rounded focus:ring-red-500 flex-shrink-0"
                      />
                      <span className="text-xs text-gray-800 font-medium leading-snug">
                        Yukarıdaki üyelik şartlarını okudum, kabul ediyorum.
                        {' '}
                        <strong className="text-gray-900">İlk Üyelik Aidatı :</strong>{' '}
                        <strong className="text-red-700">
                          {DuesService.getInitialMembershipFee().toLocaleString('tr-TR')} TL
                        </strong>
                        {'; '}
                        <strong className="text-gray-900">Yıllık Aidat :</strong>{' '}
                        <strong className="text-red-700">
                          {DuesService.getAnnualMembershipDues().toLocaleString('tr-TR')} TL
                        </strong>
                        . Giriş aidatı tutarını ödemeyi taahhüt ediyorum.
                        <span className="block mt-1.5 text-[11px] text-gray-600 font-normal italic">
                          *{DuesService.getAidatTarifesiFootnote()}
                        </span>
                      </span>
                    </label>
                  </div>

                  {/* İmza Pad */}
                  <div className="mb-3">
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Dijital İmza <span className="text-red-600">*</span>
                    </label>
                    <SignaturePad
                      onChange={setSignatureDataUrl}
                      hint="Aşağıdaki kutucuğa parmağınız (mobil) veya farenizle imzanızı çizin. İmzanız üyelik şartlarını kabul ettiğinizin onayıdır."
                      height={140}
                    />
                  </div>

                  {/* Hata / Başarı mesajları */}
                  {autoFillError && (
                    <div className="bg-red-50 border border-red-200 rounded-md p-2 mb-2 text-xs text-red-800">
                      ⚠️ {autoFillError}
                    </div>
                  )}
                  {autoFillSuccess && (
                    <div className="bg-green-50 border border-green-200 rounded-md p-2 mb-2 text-xs text-green-800">
                      ✓ {autoFillSuccess}
                    </div>
                  )}

                  {/* Aksiyon butonları */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleAttachAutoFilledForm}
                      disabled={autoFillLoading}
                      className="flex-1 min-w-[180px] px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white text-sm font-medium rounded-md transition-colors"
                    >
                      {autoFillLoading ? 'Hazırlanıyor...' : '🚀 İmzala ve Sisteme Ekle'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadAutoFilledForm}
                      disabled={autoFillLoading}
                      className="flex-1 min-w-[180px] px-4 py-2 bg-white border border-blue-600 text-blue-700 hover:bg-blue-50 disabled:opacity-50 text-sm font-medium rounded-md transition-colors"
                    >
                      {autoFillLoading ? 'Hazırlanıyor...' : '📥 Doldurulmuş PDF\'i İndir'}
                    </button>
                  </div>
                </div>

                {/* Klasik manuel yükleme (alternatif) */}
                <details className="bg-white border border-gray-200 rounded-lg p-3">
                  <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
                    📎 Yine de manuel yüklemek istiyorum
                  </summary>
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={downloadMembershipForm}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium underline"
                      >
                        📄 Boş Formu İndir
                      </button>
                      <span className="text-xs text-gray-500">
                        — Yazdırıp doldurup, taradıktan sonra yükleyin
                      </span>
                    </div>
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => handleFileChange(e, 'membershipForm')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>
                </details>

                {formData.membershipForm && (
                  <p className="text-sm text-green-700 mt-2 font-medium">
                    ✓ Yüklenen form: {formData.membershipForm.name}
                  </p>
                )}
              </div>

              {/* Mezuniyet Belgesi */}
              <div className="border rounded-lg p-4 bg-green-50">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-md font-medium text-green-900">2. Mezuniyet Belgesi *</h4>
                  <a
                    href="https://www.turkiye.gov.tr/yuksekogretim-mezun-belgesi-sorgulama"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-green-700 hover:text-green-900 text-sm font-medium underline"
                  >
                    🔗 e-Devlet'ten Al
                  </a>
                </div>
                <p className="text-sm text-green-700 mb-2">
                  İstanbul Bilgi Üniversitesi'nden aldığınız mezuniyet belgenizi yükleyin.
                </p>
                <div className="bg-white border border-green-200 rounded-md p-3 mb-3">
                  <p className="text-sm text-green-900">
                    <strong>Mezuniyet belgenize hızlıca ulaşmak ister misiniz?</strong>
                  </p>
                  <p className="text-sm text-green-800 mt-1">
                    e-Devlet üzerinden “Yükseköğretim Mezun Belgesi Sorgulama” hizmetini kullanarak
                    belgenizi indirebilirsiniz:&nbsp;
                    <a
                      href="https://www.turkiye.gov.tr/yuksekogretim-mezun-belgesi-sorgulama"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 underline font-medium"
                    >
                      turkiye.gov.tr/yuksekogretim-mezun-belgesi-sorgulama
                    </a>
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Mezuniyet Belgesi (PDF) *</label>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => handleFileChange(e, 'diplomaDocument')}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
                  />
                  {formData.diplomaDocument && (
                    <p className="text-sm text-green-600 mt-1">✓ {formData.diplomaDocument.name}</p>
                  )}
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                <p className="text-sm text-yellow-800">
                  <strong>Not:</strong> Yalnızca PDF formatında belgeler kabul edilmektedir. 
                  Maksimum dosya boyutu 10MB'dır.
                </p>
              </div>
            </div>
          </div>

          {/* Yasal Onaylar */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Yasal Onaylar</h3>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-amber-800">
                ⚠️ <strong>Önemli:</strong> Başvurunuzu tamamlamak için aşağıdaki yasal metinleri 
                okumanız ve kabul etmeniz gerekmektedir. Her bir metni okuduktan sonra onay kutusunu işaretleyebilirsiniz.
              </p>
            </div>
            
            <div className="space-y-4">
              {/* KVKK */}
              <div className="border border-gray-200 rounded-lg p-4 bg-white">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">KVKK Aydınlatma Metni *</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      Kişisel verilerinizin nasıl işlendiğini öğrenmek için bu metni okumalısınız
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowKVKKModal(true)}
                    className="ml-4 px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    📄 Metni Oku
                  </button>
                </div>
                <label className="flex items-center mt-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="kvkkAccepted"
                    checked={formData.kvkkAccepted}
                    onChange={handleChange}
                    required
                    disabled={!formData.kvkkAccepted}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <span className="ml-3 text-sm text-gray-700">
                    KVKK Aydınlatma Metnini okudum ve kişisel verilerimin işlenmesini kabul ediyorum
                  </span>
                </label>
              </div>

              {/* Kullanım Şartları */}
              <div className="border border-gray-200 rounded-lg p-4 bg-white">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">Üyelik Kullanım Şartları *</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      Dernek üyeliği ile ilgili hak ve sorumluluklarınızı öğrenin
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTermsModal(true)}
                    className="ml-4 px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    📄 Metni Oku
                  </button>
                </div>
                <label className="flex items-center mt-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="termsConditionsAccepted"
                    checked={formData.termsConditionsAccepted}
                    onChange={handleChange}
                    required
                    disabled={!formData.termsConditionsAccepted}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <span className="ml-3 text-sm text-gray-700">
                    Üyelik Kullanım Şartlarını okudum ve kabul ediyorum
                  </span>
                </label>
              </div>

              {/* Gizlilik Politikası */}
              <div className="border border-gray-200 rounded-lg p-4 bg-white">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">Gizlilik Politikası *</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      Verilerinizin gizliliği ve güvenliği hakkında bilgi edinin
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPrivacyModal(true)}
                    className="ml-4 px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    📄 Metni Oku
                  </button>
                </div>
                <label className="flex items-center mt-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="privacyPolicyAccepted"
                    checked={formData.privacyPolicyAccepted}
                    onChange={handleChange}
                    required
                    disabled={!formData.privacyPolicyAccepted}
                    className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <span className="ml-3 text-sm text-gray-700">
                    Gizlilik Politikasını okudum ve kabul ediyorum
                  </span>
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center pt-6">
            <button
              type="submit"
              disabled={
                loading ||
                checkingTcNo ||
                tcDuplicate ||
                !formData.membershipForm ||
                !formData.diplomaDocument ||
                !formData.kvkkAccepted ||
                !formData.termsConditionsAccepted ||
                !formData.privacyPolicyAccepted ||
                !formData.membershipDuesAccepted
              }
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium py-3 px-8 rounded-md transition-colors shadow-lg"
            >
              {loading ? 'Gönderiliyor...' : 'Başvuruyu Gönder'}
            </button>
            {(!formData.membershipForm || !formData.diplomaDocument ||
              !formData.kvkkAccepted || !formData.termsConditionsAccepted ||
              !formData.privacyPolicyAccepted || !formData.membershipDuesAccepted) && (
              <div className="mt-4 text-center space-y-1">
                {(!formData.membershipForm || !formData.diplomaDocument) && (
                  <p className="text-sm text-red-600">
                    ⚠️ Tüm belgeleri yüklemeniz gerekiyor
                  </p>
                )}
                {(!formData.kvkkAccepted || !formData.termsConditionsAccepted || !formData.privacyPolicyAccepted) && (
                  <p className="text-sm text-red-600">
                    ⚠️ Tüm yasal metinleri okuyup kabul etmeniz gerekiyor
                  </p>
                )}
                {!formData.membershipDuesAccepted && (
                  <p className="text-sm text-red-600">
                    ⚠️ Üyelik şartları ve aidat (ilk üyelik / yıllık) taahhüdünü kabul etmelisiniz
                  </p>
                )}
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Legal Text Modals */}
      <LegalTextModal
        isOpen={showKVKKModal}
        onClose={() => setShowKVKKModal(false)}
        onAccept={() => setFormData(prev => ({ ...prev, kvkkAccepted: true }))}
        title="KVKK Aydınlatma Metni"
        content={<KVKKText />}
      />

      <LegalTextModal
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        onAccept={() => setFormData(prev => ({ ...prev, termsConditionsAccepted: true }))}
        title="Üyelik Kullanım Şartları"
        content={<TermsAndConditionsText />}
      />

      <LegalTextModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
        onAccept={() => setFormData(prev => ({ ...prev, privacyPolicyAccepted: true }))}
        title="Gizlilik Politikası"
        content={<PrivacyPolicyText />}
      />
    </div>
  );
};

export default QuickOnboardingForm; 

