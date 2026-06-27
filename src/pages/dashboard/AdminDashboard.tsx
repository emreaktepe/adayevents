import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore.ts';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import AdminNotesHistory from '../../components/admin/AdminNotesHistory';
import JobManagement from '../../components/admin/JobManagement';
import DuesManagement from '../../components/admin/DuesManagement';
import DuesPeriodsManagement from '../../components/admin/DuesPeriodsManagement';
import Loading from '../../components/ui/Loading';
import BrandManagement from '../../components/admin/BrandManagement';
import EnhancedUserManagement from '../../components/admin/EnhancedUserManagement';
import SystemUsersManagement from '../../components/admin/SystemUsersManagement';
import UserDeletionManagement from '../../components/admin/UserDeletionManagement';
import NavigationVisibilityManagement from '../../components/admin/NavigationVisibilityManagement';
import { emailService } from '../../services/emailService';
import { DuesService } from '../../services/duesService';
import { adminService, PendingAlumniFilters } from '../../services/adminService';
import {
  getDerbisDeadlineInfo,
  getDerbisStatusLabel,
  getDerbisStatusTone,
} from '../../utils/derbis';
import AdminFilterBar, { AdminFilterField } from '../../components/admin/AdminFilterBar';
import { brandService } from '../../services/brandService';
import { userDeletionService } from '../../services/userDeletionService';
import { 
  Users, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Eye, 
  X, 
  Mail,
  Phone,
  Calendar,
  GraduationCap,
  Building,
  UserCheck,
  UserX,
  Filter,
  Download,
  RefreshCw,
  Settings,
  Activity,
  Star,
  TrendingUp,
  Search,
  Briefcase,
  CreditCard,
  Calendar as CalendarIcon,
  Receipt,
  ExternalLink,
  Store,
  Shield,
  ClipboardCheck,
  MessageSquare,
  XCircle
} from 'lucide-react';

interface PendingAlumni {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  email: string;
  faculty: string;
  department: string;
  graduation_year: number;
  phone_number: string;
  created_at: string;
  profile_completion_percentage: number;
  tc_no?: string;
  birth_date?: string;
  current_job?: any;
  bio?: string;
  user_id: string;
  reference_member_ids?: string[] | string;
  nationality?: string;
  degree?: string;
  is_legacy_member?: boolean;
  derbis_registered?: boolean;
  derbis_registered_at?: string | null;
  derbis_notes?: string | null;
  admin_approval_status?: string;
  admin_approval_date?: string | null;
  documents?: ApplicationDocument[];
  reference_alumni?: ReferenceAlumni;
  duesStatus?: {
    currentYearStatus: 'paid' | 'pending' | 'not_paid' | 'approved' | 'unpaid';
    totalOwed: number;
    overdueYears: number[];
    lastPaymentDate?: string;
  };
  receiptInfo?: {
    paymentId: string;
    receiptFilePath: string;
    paymentDate: string;
    amount: number;
    status: string;
  };
}

interface ApplicationDocument {
  id: string;
  document_type: 'membershipForm' | 'diplomaDocument';
  document_name: string;
  file_path?: string;
  file_size?: number;
  upload_date: string;
  verification_status: 'pending' | 'verified' | 'rejected';
}

interface ReferenceAlumni {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  department: string;
  graduation_year: number;
  current_job?: any;
  profile_photo?: string;
  membership_status: string;
}

interface Stats {
  total_alumni: number;
  pending_approval: number;
  approved_today: number;
  rejected_today: number;
  derbis_registered: number;
  derbis_pending: number;
  derbis_urgent: number;
  derbis_overdue: number;
}

interface ApprovalModalData {
  alumni: PendingAlumni | null;
  type: 'approve' | 'reject' | 'view' | null;
}

const PENDING_PAGE_SIZE = 50;

const DEFAULT_PENDING_FILTERS: PendingAlumniFilters = {
  searchTerm: '',
  profileCompletion: 'all',
  applicationPeriod: 'all',
  duesStatus: 'all',
  hasReceipt: 'all',
};

const PENDING_FILTER_FIELDS: AdminFilterField[] = [
  {
    key: 'profileCompletion',
    label: 'Profil',
    primary: true,
    options: [
      { value: 'all', label: 'Tüm profiller' },
      { value: 'high', label: '%80+ tamamlanmış' },
      { value: 'low', label: '%50 altı' },
    ],
  },
  {
    key: 'applicationPeriod',
    label: 'Başvuru tarihi',
    primary: true,
    options: [
      { value: 'all', label: 'Tüm tarihler' },
      { value: 'week', label: 'Son 7 gün' },
      { value: 'month', label: 'Son 30 gün' },
    ],
  },
  {
    key: 'duesStatus',
    label: 'Aidat',
    primary: true,
    options: [
      { value: 'all', label: 'Tüm aidat' },
      { value: 'paid', label: 'Ödendi' },
      { value: 'pending', label: 'Onay bekliyor' },
      { value: 'not_paid', label: 'Ödenmedi' },
    ],
  },
  {
    key: 'hasReceipt',
    label: 'Dekont',
    options: [
      { value: 'all', label: 'Tümü' },
      { value: 'yes', label: 'Dekont yüklü' },
      { value: 'no', label: 'Dekont yok' },
    ],
  },
];


const AdminDashboard: React.FC = () => {
  const { supabaseUser, isLoading: isAuthLoading } = useAuthStore();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingAlumni, setPendingAlumni] = useState<PendingAlumni[]>([]);
  const [stats, setStats] = useState<Stats>({
    total_alumni: 0,
    pending_approval: 0,
    approved_today: 0,
    rejected_today: 0,
    derbis_registered: 0,
    derbis_pending: 0,
    derbis_urgent: 0,
    derbis_overdue: 0,
  });
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedAlumni, setSelectedAlumni] = useState<string[]>([]);
  const [modalData, setModalData] = useState<ApprovalModalData>({ alumni: null, type: null });
  const [referenceModalData, setReferenceModalData] = useState<ReferenceAlumni | null>(null);
  const [referenceListModalData, setReferenceListModalData] = useState<ReferenceAlumni[] | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [adminNotesRefreshKey, setAdminNotesRefreshKey] = useState(0);
  /** Detay modal'ında "Referans Bilgileri" bölümünün açık/kapalı durumu (varsayılan kapalı). */
  const [showReferencesPanel, setShowReferencesPanel] = useState(false);
  const [derbisNotesDraft, setDerbisNotesDraft] = useState('');

  // Modal kapanırken veya başka bir başvuru açılırken referans panelini sıfırla
  useEffect(() => {
    if (!modalData.alumni || modalData.type !== 'view') {
      setShowReferencesPanel(false);
    }
  }, [modalData.alumni, modalData.type]);
  const [pendingFilters, setPendingFilters] = useState<PendingAlumniFilters>(DEFAULT_PENDING_FILTERS);
  const [debouncedPendingFilters, setDebouncedPendingFilters] = useState<PendingAlumniFilters>(DEFAULT_PENDING_FILTERS);
  const [pendingPage, setPendingPage] = useState(0);
  const [pendingTotalCount, setPendingTotalCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isBatchRejectModalOpen, setIsBatchRejectModalOpen] = useState(false);
  const [pendingPopupCount, setPendingPopupCount] = useState(0);
  const [pendingDeletionCount, setPendingDeletionCount] = useState(0);
  const [brandQueueFilter, setBrandQueueFilter] = useState<string | undefined>(undefined);
  
  // Dekont görüntüleme state'leri
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  

  // Combined loading state
  const [isDataLoading, setIsDataLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'brands') {
      setActiveTab('brands');
      const queue = params.get('queue');
      if (queue) setBrandQueueFilter(queue);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedPendingFilters(pendingFilters), 350);
    return () => clearTimeout(timer);
  }, [pendingFilters]);

  useEffect(() => {
    setPendingPage(0);
  }, [debouncedPendingFilters]);

  useEffect(() => {
    if (!isAuthLoading && supabaseUser && activeTab === 'dashboard') {
      fetchPendingAlumni(pendingPage);
    }
  }, [debouncedPendingFilters, pendingPage, activeTab, isAuthLoading, supabaseUser]);

  const fetchPendingPopupCount = async () => {
    try {
      const count = await brandService.getPendingPopupCount();
      setPendingPopupCount(count);
    } catch {
      /* ignore */
    }
  };

  const fetchPendingDeletionCount = async () => {
    try {
      const count = await userDeletionService.countPendingDeletionRequests();
      setPendingDeletionCount(count);
    } catch {
      /* tablo henüz migrate edilmemiş olabilir */
    }
  };

  // Initial data fetch effect
  useEffect(() => {
    if (!isAuthLoading && supabaseUser) {
      const loadAllData = async () => {
        setIsDataLoading(true);
        try {
          await Promise.all([
            fetchStats(),
            activeTab === 'dashboard' ? fetchPendingAlumni(pendingPage) : Promise.resolve(),
            fetchPendingPopupCount(),
            fetchPendingDeletionCount(),
          ]);
        } catch (e) {
          setError('Failed to load initial admin data.');
          console.error(e);
        } finally {
          setIsDataLoading(false);
        }
      };
      loadAllData();
    }
  }, [supabaseUser, isAuthLoading]);

  const fetchPendingAlumni = async (page = pendingPage) => {
    try {
      setError(null);
      const { items, totalCount } = await adminService.fetchPendingAlumniForAdmin(
        page,
        PENDING_PAGE_SIZE,
        debouncedPendingFilters
      );
      setPendingAlumni(items as PendingAlumni[]);
      setPendingTotalCount(totalCount);
    } catch (error: any) {
      console.error('Error fetching pending alumni:', error);
      setError(`Onay bekleyen mezunlar yüklenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  };

  const fetchStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const [totalResult, pendingResult, approvedResult, rejectedResult, derbisSummary] = await Promise.all([
        supabase.from('alumni').select('id', { count: 'exact', head: true }),
        supabase.from('alumni').select('id', { count: 'exact', head: true }).in('admin_approval_status', ['pending', 'under_review']),
        supabase.from('alumni').select('id', { count: 'exact', head: true })
          .eq('admin_approval_status', 'approved')
          .gte('admin_approval_date', today),
        supabase.from('alumni').select('id', { count: 'exact', head: true })
          .eq('admin_approval_status', 'rejected')
          .gte('admin_approval_date', today),
        adminService.getDerbisSummary(),
      ]);

      setStats({
        total_alumni: totalResult.count || 0,
        pending_approval: pendingResult.count || 0,
        approved_today: approvedResult.count || 0,
        rejected_today: rejectedResult.count || 0,
        derbis_registered: derbisSummary.registered,
        derbis_pending: derbisSummary.pending,
        derbis_urgent: derbisSummary.urgent,
        derbis_overdue: derbisSummary.overdue,
      });
    } catch (error: any) {
      console.error('Error fetching stats:', error);
      setError(`İstatistikler yüklenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  };

  const refreshModalAlumni = async (alumniId: string) => {
    try {
      const detail = await adminService.fetchPendingAlumniDetail(alumniId);
      if (detail) {
        setModalData((prev) =>
          prev.alumni?.id === alumniId ? { ...prev, alumni: detail as PendingAlumni } : prev
        );
        setPendingAlumni((prev) =>
          prev.map((a) => (a.id === alumniId ? (detail as PendingAlumni) : a))
        );
        setDerbisNotesDraft(detail.derbis_notes || '');
      }
    } catch (refreshError) {
      console.error('Modal alumni refresh failed:', refreshError);
    }
    await Promise.all([fetchPendingAlumni(pendingPage), fetchStats()]);
  };

  useEffect(() => {
    if (modalData.alumni?.id) {
      setDerbisNotesDraft(modalData.alumni.derbis_notes || '');
    }
  }, [modalData.alumni?.id, modalData.alumni?.derbis_notes]);

  // Dekont görüntüleme fonksiyonu
  const handleViewReceipt = async (receiptFilePath: string) => {
    try {
      setReceiptLoading(true);

      // Signed URL oluştur
      const { data: urlData, error: urlError } = await supabase.storage
        .from('graduation-documents')
        .createSignedUrl(receiptFilePath, 3600); // 1 saat geçerli

      if (urlError || !urlData?.signedUrl) {
        alert('Dekont dosyası açılırken hata oluştu.');
        return;
      }

      setReceiptUrl(urlData.signedUrl);
      setShowReceiptModal(true);
    } catch (error) {
      console.error('Dekont görüntüleme hatası:', error);
      alert('Dekont görüntülenirken hata oluştu.');
    } finally {
      setReceiptLoading(false);
    }
  };


  const createNotification = async (alumniId: string, type: string, title: string, message: string) => {
    try {
      const { data: alumni } = await supabase
        .from('alumni')
        .select('user_id')
        .eq('id', alumniId)
        .maybeSingle();

      if (!alumni?.user_id) {
        console.warn('⚠️ Alumni user_id not found for notification');
        return;
      }

      const notificationData = {
        user_id: alumni.user_id,
        alumni_id: alumniId,
        type: type,
        title: title,
        content: message,
        is_read: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { error: notificationError } = await supabase
        .from('notifications')
        .insert(notificationData);

      if (notificationError) {
        console.error('❌ Error creating notification:', notificationError);
        throw notificationError;
      }

      console.log('📢 Notification created successfully');
    } catch (error: any) {
      console.error('❌ Error creating notification:', error);
      // Don't throw the error, just log it
      // This way, even if notification fails, the approval/rejection process continues
    }
  };

  const getAlumniEmail = async (alumni: any) => {
    if (alumni?.email && !alumni.email.endsWith('@alumni.edu')) {
      return alumni.email;
    }

    const alumniFromState = pendingAlumni.find((item) => item.id === alumni?.id);
    if (alumniFromState?.email && !alumniFromState.email.endsWith('@alumni.edu')) {
      return alumniFromState.email;
    }

    if (!alumni?.user_id) return null;

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('email')
      .eq('id', alumni.user_id)
      .maybeSingle();

    if (userError) {
      console.error('Alumni email fetch error:', userError);
      return null;
    }

    return userData?.email || null;
  };

  const sendAlumniOnboardingEmail = async (
    alumni: any,
    type: 'application_approved' | 'application_rejected' | 'document_approved' | 'document_rejected',
    reason?: string,
    documentName?: string
  ) => {
    try {
      const email = await getAlumniEmail(alumni);
      if (!email) {
        console.warn('Onboarding email skipped: alumni email not found', alumni?.id);
        return;
      }

      const result = await emailService.sendOnboardingEmail({
        type,
        email,
        name: `${alumni.first_name || ''} ${alumni.last_name || ''}`.trim(),
        reason,
        documentName
      });

      if (!result.success) {
        console.error('Onboarding email failed:', result.error);
      }
    } catch (mailError) {
      console.error('Alumni onboarding email error:', mailError);
    }
  };

  const sendDocumentStatusEmail = async (
    doc: ApplicationDocument,
    type: 'document_approved' | 'document_rejected',
    reason?: string
  ) => {
    try {
      const { data: documentData, error: documentError } = await supabase
        .from('application_documents')
        .select('alumni_id, document_name')
        .eq('id', doc.id)
        .maybeSingle();

      if (documentError) {
        console.error('Document owner fetch error:', documentError);
        return;
      }

      if (!documentData?.alumni_id) {
        console.warn('Document status email skipped: alumni_id not found', doc.id);
        return;
      }

      const { data: alumni, error: alumniError } = await supabase
        .from('alumni')
        .select('id, user_id, first_name, last_name, email')
        .eq('id', documentData.alumni_id)
        .maybeSingle();

      if (alumniError || !alumni) {
        console.error('Document alumni fetch error:', alumniError);
        return;
      }

      await sendAlumniOnboardingEmail(
        alumni,
        type,
        reason,
        documentData.document_name || doc.document_name
      );
    } catch (mailError) {
      console.error('Document status email error:', mailError);
    }
  };

  const approveAlumni = async (
    alumniId: string,
    membershipType: string = 'regular',
    adminNotes?: string,
    options?: { skipRefetch?: boolean; silent?: boolean; keepModalOpen?: boolean }
  ) => {
    try {
      setActionLoading(alumniId);

      // First update the alumni status
      const { data: updatedAlumni, error: updateError } = await supabase
        .from('alumni')
        .update({
          admin_approval_status: 'approved',
          membership_status: 'active',
          membership_type: membershipType,
          admin_approval_date: new Date().toISOString(),
          approved_by: supabaseUser?.id,
        })
        .eq('id', alumniId)
        .select();

      if (updateError) {
        console.error('Alumni güncelleme hatası:', updateError);
        setError(`Alumni güncellenirken hata: ${updateError.message || 'Bilinmeyen hata'}`);
        throw updateError;
      }

      if (!updatedAlumni || updatedAlumni.length === 0) {
        console.error(`❌ Alumni with ID ${alumniId} not found for approval.`);
        setError(`Onaylanacak mezun bulunamadı (ID: ${alumniId}). Lütfen sayfayı yenileyip tekrar deneyin.`);
        setActionLoading(null);
        return;
      }

      const alumni = updatedAlumni[0];

      // Then add admin notes if provided
      if (adminNotes?.trim()) {
        const { error: noteError } = await supabase
          .from('admin_notes')
          .insert({
            user_id: alumni.user_id,
            alumni_id: alumniId,
            admin_id: supabaseUser?.id,
            note_type: 'approval',
            note: adminNotes.trim(),
            is_internal: false,
          });

        if (noteError) {
          console.error('Admin note insert failed:', noteError);
        } else {
          setAdminNotesRefreshKey((k) => k + 1);
        }
      }

      // Finally create the notification
      try {
        if (alumni?.user_id) {
          await supabase
            .from('notifications')
            .insert({
              user_id: alumni.user_id,
              alumni_id: alumniId,
              type: 'approval',
              title: 'Üyelik Başvurunuz Onaylandı! 🎉',
              content: `Onboarding süreciniz onaylanmıştır. Aidat ödeme işlemleri ve ödeme onayı sonrası üyeliğiniz aktif olacaktır.`,
              is_read: false,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
        }
      } catch (notificationError) {
        console.error('❌ Error creating notification:', notificationError);
        // Don't throw the error, just log it
      }

      await sendAlumniOnboardingEmail(alumni, 'application_approved');

      if (!options?.silent) {
        setSuccess(`${alumni.first_name} ${alumni.last_name} başarıyla onaylandı!`);
      }
      if (options?.keepModalOpen) {
        await refreshModalAlumni(alumniId);
        setModalData((prev) =>
          prev.alumni?.id === alumniId ? { ...prev, type: 'view' } : prev
        );
      } else {
        if (!options?.skipRefetch) {
          await Promise.all([fetchPendingAlumni(), fetchStats()]);
        }
        if (!options?.silent) {
          setModalData({ alumni: null, type: null });
        }
      }
    } catch (error: any) {
      console.error('❌ Error approving alumni:', error);
      setError(`Onaylama sırasında hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };


  const handleBatchApprove = async () => {
    if (selectedAlumni.length === 0) {
      setError('Lütfen en az bir mezun seçin.');
      return;
    }
    
    try {
      setActionLoading('batch');
      
      for (const alumniId of selectedAlumni) {
        await approveAlumni(alumniId, 'regular', 'Toplu onaylama', { skipRefetch: true, silent: true });
      }
      
      const count = selectedAlumni.length;
      setSelectedAlumni([]);
      setSuccess(`${count} mezun toplu olarak onaylandı!`);
      
      await Promise.all([fetchPendingAlumni(), fetchStats()]);
    } catch (error: any) {
      console.error('❌ Error in batch approval:', error);
      setError(`Toplu onaylama sırasında hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleBatchReject = async () => {
    if (!rejectReason) {
      setError('Lütfen bir reddetme sebebi seçin.');
      return;
    }
    
    if (selectedAlumni.length === 0) {
      setError('Lütfen en az bir mezun seçin.');
      return;
    }

    try {
      setActionLoading('batch-reject');
      
      for (const alumniId of selectedAlumni) {
        await rejectAlumni(alumniId, rejectReason, adminNotes || 'Toplu reddetme', {
          skipRefetch: true,
          silent: true,
        });
      }
      
      const count = selectedAlumni.length;
      setSuccess(`${count} mezun toplu olarak reddedildi!`);
      setSelectedAlumni([]);
      setIsBatchRejectModalOpen(false);
      setRejectReason('');
      setAdminNotes('');
      
      await Promise.all([fetchPendingAlumni(), fetchStats()]);
    } catch (error: any) {
      console.error('❌ Error in batch rejection:', error);
      setError(`Toplu reddetme sırasında hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const rejectAlumni = async (
    alumniId: string,
    reason: string,
    adminNotes?: string,
    options?: { skipRefetch?: boolean; silent?: boolean }
  ) => {
    try {
      setActionLoading(alumniId);
      console.log('❌ Rejecting alumni:', alumniId, 'Reason:', reason);

      const { data: updatedAlumni, error: updateError } = await supabase
        .from('alumni')
        .update({
          admin_approval_status: 'rejected',
          rejection_reason: reason,
          admin_approval_date: new Date().toISOString(),
          approved_by: supabaseUser?.id
        })
        .eq('id', alumniId)
        .select();

      if (updateError) throw updateError;
      
      if (!updatedAlumni || updatedAlumni.length === 0) {
        setError(`Reddedilecek mezun bulunamadı (ID: ${alumniId}). Lütfen sayfayı yenileyip tekrar deneyin.`);
        console.error(`Alumni with ID ${alumniId} not found for rejection.`);
        setActionLoading(null);
        return;
      }
      const alumni = updatedAlumni[0];

      const noteText = adminNotes?.trim() || `Başvuru reddedildi. Sebep: ${reason}`;
      const { error: noteError } = await supabase
        .from('admin_notes')
        .insert({
          user_id: alumni.user_id,
          alumni_id: alumniId,
          admin_id: supabaseUser?.id,
          note_type: 'rejection',
          note: noteText,
          is_internal: false,
        });

      if (noteError) {
        console.error('Admin note insert failed:', noteError);
      } else {
        setAdminNotesRefreshKey((k) => k + 1);
      }

      await createNotification(
        alumniId,
        'rejection',
        'Üyelik Başvurunuz Hakkında',
        `Üyelik başvurunuz incelenmiş ve ${reason} nedeniyle onaylanamamıştır. Düzeltmeler yaparak tekrar başvurabilirsiniz.`
      );

      await sendAlumniOnboardingEmail(alumni, 'application_rejected', reason);

      if (!options?.silent) {
        setSuccess(`${alumni.first_name} ${alumni.last_name} reddedildi.`);
      }
      if (!options?.skipRefetch) {
        await Promise.all([fetchPendingAlumni(), fetchStats()]);
      }
      if (!options?.silent) {
        setModalData({ alumni: null, type: null });
        setRejectReason('');
      }
    } catch (error: any) {
      console.error('❌ Error rejecting alumni:', error);
      setError(`Reddetme sırasında hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckboxChange = (id: string, type: 'alumni') => {
    if (type === 'alumni') {
      setSelectedAlumni(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    }
  };

  const handlePendingFilterFieldChange = (key: string, value: string) => {
    setPendingFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearPendingFilters = () => {
    setPendingFilters(DEFAULT_PENDING_FILTERS);
  };

  const pendingFilterValues: Record<string, string> = {
    profileCompletion: pendingFilters.profileCompletion ?? 'all',
    applicationPeriod: pendingFilters.applicationPeriod ?? 'all',
    duesStatus: pendingFilters.duesStatus ?? 'all',
    hasReceipt: pendingFilters.hasReceipt ?? 'all',
  };



  const handleViewReferences = async (alumni: PendingAlumni) => {
    try {
      let referenceMemberIds: string[] = [];
      
      if (alumni.reference_member_ids) {
        if (typeof alumni.reference_member_ids === 'string') {
          try {
            referenceMemberIds = JSON.parse(alumni.reference_member_ids);
                      } catch (e) {
              // If JSON parse fails, try comma-separated string
              console.log('JSON parse failed, trying comma-separated format:', alumni.reference_member_ids);
              if (typeof alumni.reference_member_ids === 'string') {
                referenceMemberIds = alumni.reference_member_ids.split(',').map((id: string) => id.trim()).filter((id: string) => id.length > 0);
              }
            }
        } else if (Array.isArray(alumni.reference_member_ids)) {
          referenceMemberIds = alumni.reference_member_ids;
        }
      }

      if (referenceMemberIds.length === 0) {
        setError('Bu mezunun referansı bulunmamaktadır.');
        return;
      }

      console.log('🔍 Referans member ID\'leri aranıyor:', referenceMemberIds);
      
      // Referans alumni bilgilerini çek
      const referenceAlumniData: ReferenceAlumni[] = [];
      for (const refMemberId of referenceMemberIds) {
        if (refMemberId.trim()) {
          const { data: refAlumni, error } = await supabase
            .from('alumni')
            .select(`
              id,
              member_id,
              first_name,
              last_name,
              department,
              graduation_year,
              current_job,
              profile_photo,
              membership_status,
              faculty,
              phone_number,
              created_at
            `)
            .eq('member_id', refMemberId.trim())
            .maybeSingle();

          if (refAlumni) {
            referenceAlumniData.push({
              id: refAlumni.id,
              member_id: refAlumni.member_id,
              first_name: refAlumni.first_name,
              last_name: refAlumni.last_name,
              department: refAlumni.department,
              graduation_year: refAlumni.graduation_year,
              current_job: refAlumni.current_job,
              profile_photo: refAlumni.profile_photo,
              membership_status: refAlumni.membership_status
            });
            console.log('✅ Referans bulundu:', refAlumni.first_name, refAlumni.last_name);
          } else {
            console.warn(`❌ Referans ${refMemberId} bulunamadı:`, error);
          }
        }
      }

      if (referenceAlumniData.length === 0) {
        setError('Referans üyeler veritabanında bulunamadı. Girilen member ID\'leri kontrol edin.');
        return;
      }

      console.log('📋 Toplam referans bulundu:', referenceAlumniData.length);
      // Referans listesi modal'ını aç
      setReferenceListModalData(referenceAlumniData);

    } catch (error) {
      console.error('Referans bilgileri alınırken hata:', error);
      setError('Referans bilgileri yüklenirken hata oluştu.');
    }
  };

  const handleDocumentView = async (doc: ApplicationDocument) => {
    try {
      if (!doc.file_path) {
        if (doc.document_name === 'Bilgi Mezun Üyelik Formu.pdf') {
          window.open('/Bilgi Mezun Üyelik Formu.pdf', '_blank');
          return;
        }
        
        setError('Belge dosyası bulunamadı');
        return;
      }

      const { data: urlData, error: urlError } = await supabase.storage
        .from('graduation-documents')
        .createSignedUrl(doc.file_path, 3600);

      if (urlError) {
        console.error('Belge URL hatası:', urlError);
        setError('Belge görüntülenirken hata oluştu');
        return;
      }

      if (!urlData?.signedUrl) {
        setError('Belge URL oluşturulamadı');
        return;
      }

      window.open(urlData.signedUrl, '_blank');
      console.log('📄 Belge görüntülendi:', doc.document_name);
    } catch (error) {
      console.error('Belge görüntüleme hatası:', error);
      setError('Belge görüntülenirken beklenmeyen hata oluştu');
    }
  };

  const handleDocumentDownload = async (doc: ApplicationDocument) => {
    try {
      if (!doc.file_path) {
        if (doc.document_name === 'Bilgi Mezun Üyelik Formu.pdf') {
          const link = document.createElement('a');
          link.href = '/Bilgi Mezun Üyelik Formu.pdf';
          link.download = doc.document_name;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          return;
        }
        
        setError('Belge dosyası bulunamadı');
        return;
      }

      const { data: urlData, error: urlError } = await supabase.storage
        .from('graduation-documents')
        .createSignedUrl(doc.file_path, 3600);

      if (urlError) {
        console.error('Belge URL hatası:', urlError);
        setError('Belge indirilirken hata oluştu');
        return;
      }

      if (!urlData?.signedUrl) {
        setError('Belge URL oluşturulamadı');
        return;
      }

      const link = document.createElement('a');
      link.href = urlData.signedUrl;
      link.download = doc.document_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      console.log('💾 Belge indirildi:', doc.document_name);
    } catch (error) {
      console.error('Belge indirme hatası:', error);
      setError('Belge indirilirken beklenmeyen hata oluştu');
    }
  };

  const handleDocumentApprove = async (doc: ApplicationDocument) => {
    if (!modalData.alumni) return;
    const alumniId = modalData.alumni.id;
    try {
      setActionLoading(doc.id);
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from('application_documents')
        .update({
          verification_status: 'verified',
          verified_by: user?.id,
          verified_at: new Date().toISOString()
        })
        .eq('id', doc.id);

      if (error) throw error;

      await sendDocumentStatusEmail(doc, 'document_approved');
      setSuccess('Belge başarıyla onaylandı!');
      await refreshModalAlumni(alumniId);
    } catch (error: any) {
      console.error('Error approving document:', error);
      setError(`Belge onaylanırken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDocumentReject = async (doc: ApplicationDocument) => {
    if (!modalData.alumni) return;
    const alumniId = modalData.alumni.id;
    const reason = prompt('Belgeyi reddetme sebebini girin:');
    if (!reason) return;

    try {
      setActionLoading(doc.id);
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from('application_documents')
        .update({
          verification_status: 'rejected',
          verified_by: user?.id,
          verified_at: new Date().toISOString(),
          rejection_reason: reason
        })
        .eq('id', doc.id);

      if (error) throw error;

      await sendDocumentStatusEmail(doc, 'document_rejected', reason);
      setSuccess('Belge reddedildi.');
      await refreshModalAlumni(alumniId);
    } catch (error: any) {
      console.error('Error rejecting document:', error);
      setError(`Belge reddedilirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReceiptApprove = async (paymentId: string) => {
    if (!modalData.alumni) return;
    const alumni = modalData.alumni;
    const loadingKey = `receipt-${paymentId}`;
    try {
      setActionLoading(loadingKey);
      await DuesService.updatePaymentStatus({ payment_id: paymentId, status: 'approved' });

      const emailResult = await emailService.sendOnboardingEmail({
        type: 'dues_approved',
        email: alumni.email,
        name: `${alumni.first_name} ${alumni.last_name}`.trim(),
      });
      if (!emailResult.success) {
        console.error('Dues approved email failed:', emailResult.error);
      }

      setSuccess('Ödeme dekontu onaylandı.');
      await refreshModalAlumni(alumni.id);
    } catch (error: any) {
      console.error('Error approving receipt:', error);
      setError('Dekont onaylanırken hata oluştu.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReceiptReject = async (paymentId: string) => {
    if (!modalData.alumni) return;
    const alumni = modalData.alumni;
    const reason = prompt('Dekont reddetme sebebini girin:');
    if (!reason?.trim()) return;

    const loadingKey = `receipt-${paymentId}`;
    try {
      setActionLoading(loadingKey);
      await DuesService.updatePaymentStatus({
        payment_id: paymentId,
        status: 'rejected',
        rejection_reason: reason.trim(),
      });

      const emailResult = await emailService.sendOnboardingEmail({
        type: 'dues_rejected',
        email: alumni.email,
        name: `${alumni.first_name} ${alumni.last_name}`.trim(),
        reason: reason.trim(),
      });
      if (!emailResult.success) {
        console.error('Dues rejected email failed:', emailResult.error);
      }

      setSuccess('Ödeme dekontu reddedildi.');
      await refreshModalAlumni(alumni.id);
    } catch (error: any) {
      console.error('Error rejecting receipt:', error);
      setError('Dekont reddedilirken hata oluştu.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDerbisStatusChange = async (registered: boolean) => {
    if (!modalData.alumni) return;
    const alumniId = modalData.alumni.id;
    const loadingKey = `derbis-${alumniId}`;
    try {
      setActionLoading(loadingKey);
      await adminService.updateDerbisStatus(alumniId, registered, derbisNotesDraft || undefined);
      setSuccess(
        registered ? 'DERBİS kaydı yapıldı olarak işaretlendi.' : 'DERBİS kaydı bekliyor olarak güncellendi.'
      );
      await refreshModalAlumni(alumniId);
    } catch (error: any) {
      console.error('Error updating DERBİS status:', error);
      setError(`DERBİS durumu güncellenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const handleSaveDerbisNotes = async () => {
    if (!modalData.alumni) return;
    const alumniId = modalData.alumni.id;
    const loadingKey = `derbis-notes-${alumniId}`;
    try {
      setActionLoading(loadingKey);
      await adminService.updateDerbisStatus(
        alumniId,
        modalData.alumni.derbis_registered ?? false,
        derbisNotesDraft
      );
      setSuccess('DERBİS notu kaydedildi.');
      await refreshModalAlumni(alumniId);
    } catch (error: any) {
      console.error('Error saving DERBİS notes:', error);
      setError('DERBİS notu kaydedilirken hata oluştu.');
    } finally {
      setActionLoading(null);
    }
  };

  const exportToCSV = () => {
    const csvData = pendingAlumni.map(alumni => ({
      'Ad': alumni.first_name,
      'Soyad': alumni.last_name,
      'Email': alumni.email,
      'Telefon': alumni.phone_number,
      'Fakülte': alumni.faculty,
      'Bölüm': alumni.department,
      'Mezuniyet Yılı': alumni.graduation_year,
      'Üye ID': alumni.member_id,
      'Profil Tamamlanma': `${alumni.profile_completion_percentage}%`,
      'Başvuru Tarihi': new Date(alumni.created_at).toLocaleDateString('tr-TR')
    }));

    const csvContent = [
      Object.keys(csvData[0]).join(','),
      ...csvData.map(row => Object.values(row).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `onay-bekleyen-mezunlar-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

    const loadData = async () => {
    setIsDataLoading(true);
    try {
    await Promise.all([
      fetchPendingAlumni(),
      fetchStats()
      ]);
    } catch (e) {
      console.error("Error reloading data", e);
      setError("Veri yenilenirken bir hata oluştu.");
    } finally {
      setIsDataLoading(false);
    }
    };

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const renderContent = () => {
    if (isDataLoading && activeTab === 'dashboard') {
      return <Loading />;
  }

    switch (activeTab) {
      case 'dashboard':
  return (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-4 sm:p-6 rounded-xl text-white shadow-lg transform hover:scale-105 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-xs sm:text-sm font-medium">Toplam Mezun</p>
                    <p className="text-xl sm:text-2xl lg:text-3xl font-bold mt-1">{stats.total_alumni}</p>
                  </div>
                  <div className="bg-white/20 p-2 sm:p-3 rounded-lg">
                    <Users className="h-6 w-6 sm:h-8 sm:w-8" />
                  </div>
                </div>
                <div className="mt-3 sm:mt-4 flex items-center text-blue-100 text-xs sm:text-sm">
                  <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                  Aktif sistemde
                </div>
              </div>

              <div className="bg-gradient-to-br from-amber-500 to-orange-500 p-4 sm:p-6 rounded-xl text-white shadow-lg transform hover:scale-105 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-amber-100 text-xs sm:text-sm font-medium">Onay Bekleyen</p>
                    <p className="text-xl sm:text-2xl lg:text-3xl font-bold mt-1">{stats.pending_approval}</p>
                  </div>
                  <div className="bg-white/20 p-2 sm:p-3 rounded-lg">
                    <Clock className="h-6 w-6 sm:h-8 sm:w-8" />
                  </div>
                </div>
                <div className="mt-3 sm:mt-4 flex items-center text-amber-100 text-xs sm:text-sm">
                  <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                  İşlem gerekli
                </div>
              </div>

              <div className="bg-gradient-to-br from-green-500 to-emerald-500 p-4 sm:p-6 rounded-xl text-white shadow-lg transform hover:scale-105 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-xs sm:text-sm font-medium">Bugün Onaylanan</p>
                    <p className="text-xl sm:text-2xl lg:text-3xl font-bold mt-1">{stats.approved_today}</p>
                  </div>
                  <div className="bg-white/20 p-2 sm:p-3 rounded-lg">
                    <CheckCircle className="h-6 w-6 sm:h-8 sm:w-8" />
                  </div>
                </div>
                <div className="mt-3 sm:mt-4 flex items-center text-green-100 text-xs sm:text-sm">
                  <Star className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                  Başarıyla tamamlandı
                </div>
              </div>

              <div className="bg-gradient-to-br from-red-500 to-rose-500 p-4 sm:p-6 rounded-xl text-white shadow-lg transform hover:scale-105 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-100 text-xs sm:text-sm font-medium">Bugün Reddedilen</p>
                    <p className="text-xl sm:text-2xl lg:text-3xl font-bold mt-1">{stats.rejected_today}</p>
                  </div>
                  <div className="bg-white/20 p-2 sm:p-3 rounded-lg">
                    <X className="h-6 w-6 sm:h-8 sm:w-8" />
                  </div>
                </div>
                <div className="mt-3 sm:mt-4 flex items-center text-red-100 text-xs sm:text-sm">
                  <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                  Değerlendirme tamamlandı
                </div>
              </div>
            </div>

            {pendingPopupCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setBrandQueueFilter('popup_pending');
                  setActiveTab('brands');
                }}
                className="mb-6 sm:mb-8 w-full text-left rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 hover:bg-purple-100 transition-colors"
              >
                <p className="text-sm font-semibold text-purple-900">
                  {pendingPopupCount} pop-up marka başvurusu inceleme bekliyor
                </p>
                <p className="text-xs text-purple-700 mt-0.5">Bilgili Markalar kuyruğunu aç →</p>
              </button>
            )}

            {/* DERBİS Özet Bandı */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-4 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-emerald-100 font-medium">DERBİS Kayıtlı</p>
                    <p className="text-2xl font-bold mt-1">{stats.derbis_registered}</p>
                  </div>
                  <CheckCircle className="h-7 w-7 text-emerald-200" />
                </div>
              </div>

              <div className="bg-gradient-to-br from-yellow-500 to-amber-500 rounded-xl p-4 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-yellow-100 font-medium">DERBİS Bekleyen</p>
                    <p className="text-2xl font-bold mt-1">{stats.derbis_pending}</p>
                    <p className="text-xs text-yellow-100 mt-1">Süre içinde</p>
                  </div>
                  <Clock className="h-7 w-7 text-yellow-200" />
                </div>
              </div>

              <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-4 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-orange-100 font-medium">DERBİS Kritik</p>
                    <p className="text-2xl font-bold mt-1">{stats.derbis_urgent}</p>
                    <p className="text-xs text-orange-100 mt-1">≤ 14 gün kaldı</p>
                  </div>
                  <AlertCircle className="h-7 w-7 text-orange-200" />
                </div>
              </div>

              <div
                className={`bg-gradient-to-br ${
                  stats.derbis_overdue > 0
                    ? 'from-red-600 to-rose-700 ring-2 ring-red-300 animate-pulse'
                    : 'from-gray-400 to-gray-500'
                } rounded-xl p-4 text-white shadow-lg`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-red-100 font-medium">DERBİS Gecikti</p>
                    <p className="text-2xl font-bold mt-1">{stats.derbis_overdue}</p>
                    <p className="text-xs text-red-100 mt-1">Yasal süre aşılmış</p>
                  </div>
                  <X className="h-7 w-7 text-red-200" />
                </div>
              </div>
            </div>

            <AdminFilterBar
              searchPlaceholder="Mezun ara (ad, soyad, email, fakülte, bölüm, üye no)..."
              searchValue={pendingFilters.searchTerm ?? ''}
              onSearchChange={(v) => setPendingFilters((prev) => ({ ...prev, searchTerm: v }))}
              fields={PENDING_FILTER_FIELDS}
              values={pendingFilterValues}
              onFieldChange={handlePendingFilterFieldChange}
              onClearAll={clearPendingFilters}
            />

            <div className="mb-4 mt-4 rounded-xl border border-gray-200 bg-white p-4 sm:mb-6 sm:p-6">
              <div className="flex flex-col gap-4">
                {/* Action Buttons Row */}
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  {selectedAlumni.length > 0 && (
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                      <Button
                        variant="primary"
                        onClick={handleBatchApprove}
                        disabled={actionLoading === 'batch'}
                        leftIcon={actionLoading === 'batch' ? <RefreshCw className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" /> : <UserCheck className="h-3 w-3 sm:h-4 sm:w-4" />}
                        className="bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-xs sm:text-sm py-2 sm:py-3"
                      >
                        {selectedAlumni.length} kişiyi onayla
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setIsBatchRejectModalOpen(true)}
                        disabled={actionLoading === 'batch-reject'}
                        leftIcon={actionLoading === 'batch-reject' ? <RefreshCw className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" /> : <UserX className="h-3 w-3 sm:h-4 sm:w-4" />}
                        className="border-red-300 text-red-600 hover:bg-red-50 text-xs sm:text-sm py-2 sm:py-3"
                      >
                        {selectedAlumni.length} kişiyi reddet
                      </Button>
                    </div>
                  )}
                  
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                    <Button
                      variant="outline"
                      onClick={exportToCSV}
                      leftIcon={<Download className="h-3 w-3 sm:h-4 sm:w-4" />}
                      className="border-gray-200 hover:bg-gray-50 text-xs sm:text-sm py-2 sm:py-3"
                    >
                      CSV İndir
                    </Button>
                    
                    <Button
                      variant="outline"
                      onClick={() => {
                        fetchPendingAlumni();
                        fetchStats();
                      }}
                      leftIcon={<RefreshCw className="h-3 w-3 sm:h-4 sm:w-4" />}
                      className="border-gray-200 hover:bg-gray-50 text-xs sm:text-sm py-2 sm:py-3"
                    >
                      Yenile
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              <div className="p-4 sm:p-6 border-b">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900">
                  Onay Bekleyen Mezunlar ({pendingTotalCount})
                </h2>
              </div>

              {pendingAlumni.length === 0 ? (
                <div className="p-8 sm:p-12 text-center text-gray-500">
                  <Users className="h-8 w-8 sm:h-12 sm:w-12 mx-auto mb-4 text-gray-300" />
                  <p className="text-base sm:text-lg">Onay bekleyen mezun bulunmuyor</p>
                  <p className="text-xs sm:text-sm">Tüm başvurular değerlendirilmiş görünüyor.</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {pendingAlumni.map((alumni) => (
                    <div key={alumni.id} className="p-4 sm:p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex items-start space-x-3 sm:space-x-4">
                          <input
                            type="checkbox"
                            checked={selectedAlumni.includes(alumni.id)}
                            onChange={(e) => handleCheckboxChange(alumni.id, 'alumni')}
                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mt-1"
                          />
                          
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-3">
                              <h3 className="text-base sm:text-lg font-medium text-gray-900 truncate">
                                {alumni.first_name} {alumni.last_name}
                              </h3>
                              <div className="flex flex-wrap gap-2">
                                <Badge variant="outline" className="text-xs">{alumni.member_id}</Badge>
                                <Badge 
                                  variant={alumni.profile_completion_percentage >= 80 ? 'success' : 
                                         alumni.profile_completion_percentage >= 50 ? 'warning' : 'secondary'}
                                  className="text-xs"
                                >
                                  %{alumni.profile_completion_percentage} tamamlanmış
                                </Badge>
                                {alumni.documents && alumni.documents.length > 0 && (
                                  <Badge variant="outline" className="text-xs">
                                    📄 {alumni.documents.length} belge
                                  </Badge>
                                )}
                                {/* Aidat Durumu Badge */}
                                {alumni.duesStatus && (
                                  <>
                                    {(alumni.duesStatus.currentYearStatus === 'paid' || alumni.duesStatus.currentYearStatus === 'approved') && (
                                      <Badge variant="success" className="text-xs">
                                        ✅ Aidat Ödendi
                                      </Badge>
                                    )}
                                    {alumni.duesStatus.currentYearStatus === 'pending' && (
                                      <Badge variant="warning" className="text-xs">
                                        ⏳ Aidat Onay Bekliyor
                                      </Badge>
                                    )}
                                    {(alumni.duesStatus.currentYearStatus === 'not_paid' || alumni.duesStatus.currentYearStatus === 'unpaid') && (
                                      <Badge variant="error" className="text-xs">
                                        ❌ Aidat Ödenmedi
                                      </Badge>
                                    )}
                                  </>
                                )}
                                
                                {/* Belge Durumu Badge'leri */}
                                {alumni.documents && alumni.documents.length > 0 && (
                                  <>
                                    {(() => {
                                      const verified = alumni.documents.filter(d => d.verification_status === 'verified').length;
                                      const pending = alumni.documents.filter(d => d.verification_status === 'pending').length;
                                      const rejected = alumni.documents.filter(d => d.verification_status === 'rejected').length;
                                      
                                      return (
                                        <>
                                          {verified > 0 && (
                                            <Badge variant="success" className="text-xs">
                                              📄 {verified} Belge Onaylandı
                                            </Badge>
                                          )}
                                          {pending > 0 && (
                                            <Badge variant="warning" className="text-xs">
                                              📋 {pending} Belge Bekliyor
                                            </Badge>
                                          )}
                                          {rejected > 0 && (
                                            <Badge variant="error" className="text-xs">
                                              📑 {rejected} Belge Reddedildi
                                            </Badge>
                                          )}
                                        </>
                                      );
                                    })()}
                                  </>
                                )}
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 text-xs sm:text-sm text-gray-600">
                              <div className="flex items-center min-w-0">
                                <Mail className="h-3 w-3 sm:h-4 sm:w-4 mr-2 flex-shrink-0" />
                                <span className="truncate">{alumni.email}</span>
                              </div>
                          <div className="flex items-center">
                            <Phone className="h-4 w-4 mr-2" />
                            {alumni.phone_number}
                          </div>
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 mr-2" />
                            {new Date(alumni.created_at).toLocaleDateString('tr-TR')}
                          </div>
                          <div className="flex items-center">
                            <GraduationCap className="h-4 w-4 mr-2" />
                            {alumni.department}
                          </div>
                          <div className="flex items-center">
                            <Building className="h-4 w-4 mr-2" />
                            {alumni.graduation_year}
                          </div>
                          {alumni.reference_member_ids && (
                            <div className="flex items-center">
                              <Users className="h-4 w-4 mr-2" />
                                                              <button
                                  onClick={() => handleViewReferences(alumni)}
                                  className="text-blue-600 hover:text-blue-800 hover:underline text-sm font-medium transition-colors duration-200 cursor-pointer bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded-md border border-blue-200"
                                >
                                {(() => {
                                  if (Array.isArray(alumni.reference_member_ids)) {
                                    return `${alumni.reference_member_ids.length} Referans`;
                                  } else if (typeof alumni.reference_member_ids === 'string') {
                                    try {
                                      const parsed = JSON.parse(alumni.reference_member_ids);
                                      return `${parsed.length} Referans`;
                                    } catch (e) {
                                      const count = alumni.reference_member_ids.split(',').map(id => id.trim()).filter(id => id.length > 0).length;
                                      return `${count} Referans`;
                                    }
                                  }
                                  return '0 Referans';
                                })()}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setModalData({ alumni, type: 'view' })}
                        leftIcon={<Eye className="h-4 w-4" />}
                      >
                        Görüntüle
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setAdminNotes('');
                          setModalData({ alumni, type: 'approve' });
                        }}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        ✓ Onayla
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setRejectReason('');
                          setAdminNotes('');
                          setModalData({ alumni, type: 'reject' });
                        }}
                        className="border-red-300 text-red-600 hover:bg-red-50"
                      >
                        ✗ Reddet
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

              {pendingTotalCount > PENDING_PAGE_SIZE && (
                <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-t border-gray-200 bg-gray-50/50">
                  <span className="text-sm text-gray-600">
                    {pendingPage * PENDING_PAGE_SIZE + 1}–{Math.min((pendingPage + 1) * PENDING_PAGE_SIZE, pendingTotalCount)} / {pendingTotalCount}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pendingPage === 0}
                      onClick={() => setPendingPage((p) => Math.max(0, p - 1))}
                    >
                      Önceki
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={(pendingPage + 1) * PENDING_PAGE_SIZE >= pendingTotalCount}
                      onClick={() => setPendingPage((p) => p + 1)}
                    >
                      Sonraki
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {modalData.alumni && modalData.type === 'view' && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-6 sm:p-8 max-w-6xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-semibold text-gray-900">Mezun Başvuru Detayları</h3>
                    <Button
                      variant="ghost"
                      onClick={() => setModalData({ alumni: null, type: null })}
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>

                  {modalData.alumni.admin_approval_status === 'approved' && (
                    <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                      <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-green-800">Başvuru onaylandı</p>
                        <p className="text-xs text-green-700 mt-1">
                          {modalData.alumni.admin_approval_date
                            ? `${new Date(modalData.alumni.admin_approval_date).toLocaleDateString('tr-TR')} tarihinde onaylandı. Dekont ve DERBİS işlemlerine devam edebilirsiniz.`
                            : 'Dekont ve DERBİS işlemlerine devam edebilirsiniz.'}
                        </p>
                      </div>
                    </div>
                  )}
                  
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
                    <div className="lg:col-span-2 space-y-6">
                      <div className="bg-blue-50 rounded-lg p-4">
                        <h4 className="text-lg font-medium text-blue-900 mb-3">👤 Kişisel Bilgiler</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Ad Soyad</label>
                            <p className="text-sm text-gray-900 font-medium">{modalData.alumni.first_name} {modalData.alumni.last_name}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Email</label>
                            <p className="text-sm text-gray-900">{modalData.alumni.email}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Telefon</label>
                            <p className="text-sm text-gray-900">{modalData.alumni.phone_number}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Üye ID</label>
                            <p className="text-sm text-gray-900 font-mono">{modalData.alumni.member_id}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Doğum Tarihi</label>
                            <p className="text-sm text-gray-900">{modalData.alumni.birth_date ? new Date(modalData.alumni.birth_date).toLocaleDateString('tr-TR') : '-'}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Uyruk</label>
                            <p className="text-sm text-gray-900">{modalData.alumni.nationality || '-'}</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-green-50 rounded-lg p-4">
                        <h4 className="text-lg font-medium text-green-900 mb-3">🎓 Eğitim Bilgileri</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Bölüm</label>
                            <p className="text-sm text-gray-900">{modalData.alumni.department}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Mezuniyet Yılı</label>
                            <p className="text-sm text-gray-900">{modalData.alumni.graduation_year}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Fakülte</label>
                            <p className="text-sm text-gray-900">{modalData.alumni.faculty || '-'}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Derece</label>
                            <p className="text-sm text-gray-900">
                              {modalData.alumni.degree === 'bachelor' ? 'Lisans' : 
                               modalData.alumni.degree === 'master' ? 'Yüksek Lisans' : 
                               modalData.alumni.degree === 'phd' ? 'Doktora' : modalData.alumni.degree || '-'}
                            </p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Profil Tamamlanma</label>
                            <p className="text-sm text-gray-900">%{modalData.alumni.profile_completion_percentage}</p>
                          </div>
                        </div>
                      </div>

                      {modalData.alumni.current_job && (
                        <div className="bg-purple-50 rounded-lg p-4">
                          <h4 className="text-lg font-medium text-purple-900 mb-3">💼 İş Bilgileri</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700">Şirket</label>
                              <p className="text-sm text-gray-900">{modalData.alumni.current_job?.company || '-'}</p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700">Pozisyon</label>
                              <p className="text-sm text-gray-900">{modalData.alumni.current_job?.title || '-'}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {modalData.alumni.reference_member_ids && modalData.alumni.reference_member_ids.length > 0 && (() => {
                        // Referans sayısını header'da hızlıca göstermek için bir kez hesapla
                        const refCount = Array.isArray(modalData.alumni.reference_member_ids)
                          ? modalData.alumni.reference_member_ids.length
                          : (typeof modalData.alumni.reference_member_ids === 'string'
                              ? (() => {
                                  try {
                                    const parsed = JSON.parse(modalData.alumni.reference_member_ids as string);
                                    return Array.isArray(parsed) ? parsed.length : 0;
                                  } catch {
                                    return (modalData.alumni!.reference_member_ids as string)
                                      .split(',').map(s => s.trim()).filter(Boolean).length;
                                  }
                                })()
                              : 0);

                        return (
                          <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl border border-amber-200 overflow-hidden">
                            {/* Tıklanabilir başlık (toggle) */}
                            <button
                              type="button"
                              onClick={() => setShowReferencesPanel(prev => !prev)}
                              aria-expanded={showReferencesPanel}
                              aria-controls="admin-references-panel"
                              className="w-full flex items-center justify-between p-5 hover:bg-amber-100/40 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm">
                                  <span className="text-white font-bold">{refCount}</span>
                                </div>
                                <div className="text-left">
                                  <h4 className="text-lg font-semibold text-amber-900 flex items-center">
                                    👥 Referans Bilgileri
                                  </h4>
                                  <p className="text-xs text-amber-700">
                                    {refCount} referans üye • detayları görmek için tıklayın
                                  </p>
                                </div>
                              </div>
                              <span className="text-amber-700 text-2xl leading-none select-none transition-transform duration-200"
                                style={{ transform: showReferencesPanel ? 'rotate(180deg)' : 'rotate(0deg)' }}
                              >
                                ⌃
                              </span>
                            </button>

                            {/* Açılır içerik */}
                            {showReferencesPanel && (
                              <div id="admin-references-panel" className="px-5 pb-5">
                                <div className="bg-white rounded-lg p-4 border border-amber-100">
                                  <div className="flex items-center justify-between mb-3">
                                    <div>
                                      <p className="text-sm font-semibold text-gray-900">Referans Listesi</p>
                                      <p className="text-xs text-gray-500">Aktif referans üyeleri</p>
                                    </div>
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      onClick={() => modalData.alumni && handleViewReferences(modalData.alumni)}
                                      className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white flex items-center"
                                    >
                                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                      </svg>
                                      Detayları Gör
                                    </Button>
                                  </div>
                                  <div className="border-t border-gray-100 pt-3">
                                    <p className="text-xs text-gray-600 mb-2 font-medium">Referans Member ID'leri:</p>
                                    <div className="space-y-1">
                                      {(() => {
                                        let refs: string[] = [];
                                        if (Array.isArray(modalData.alumni!.reference_member_ids)) {
                                          refs = modalData.alumni!.reference_member_ids as string[];
                                        } else if (typeof modalData.alumni!.reference_member_ids === 'string') {
                                          try {
                                            refs = JSON.parse(modalData.alumni!.reference_member_ids as string);
                                          } catch (e) {
                                            refs = (modalData.alumni!.reference_member_ids as string)
                                              .split(',').map((id: string) => id.trim());
                                          }
                                        }
                                        return refs.map((refId: string, index: number) => (
                                          <div key={index} className="flex items-center space-x-2 text-xs bg-gray-50 rounded px-3 py-2">
                                            <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-semibold text-[10px]">
                                              {index + 1}
                                            </span>
                                            <code className="text-gray-700 font-mono">{refId}</code>
                                          </div>
                                        ));
                                      })()}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    <div className="space-y-4">
                      {/* DERBİS Takibi */}
                      {(() => {
                        const derbisInfo = getDerbisDeadlineInfo(modalData.alumni);
                        const tone = getDerbisStatusTone(derbisInfo);
                        const toneClasses = {
                          success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
                          warning: 'bg-amber-50 border-amber-200 text-amber-900',
                          danger: 'bg-red-50 border-red-200 text-red-900',
                          critical: 'bg-orange-50 border-orange-200 text-orange-900',
                          neutral: 'bg-slate-50 border-slate-200 text-slate-800',
                        }[tone];
                        const isApproved = modalData.alumni.admin_approval_status === 'approved';
                        const derbisLoading = actionLoading === `derbis-${modalData.alumni.id}`;
                        const notesLoading = actionLoading === `derbis-notes-${modalData.alumni.id}`;

                        return (
                          <div className={`rounded-xl p-5 border ${toneClasses}`}>
                            <h4 className="text-lg font-semibold mb-3 flex items-center gap-2">
                              <Shield className="h-5 w-5" />
                              DERBİS Kayıt Takibi
                            </h4>

                            {modalData.alumni.is_legacy_member && (
                              <p className="text-xs mb-3 opacity-90">
                                Eski üye — DERBİS kaydı mevcut kabul edilir, yasal süre sayacı uygulanmaz.
                              </p>
                            )}

                            {!isApproved && !modalData.alumni.is_legacy_member && (
                              <p className="text-xs mb-3 opacity-90">
                                Başvuru onaylandıktan sonra 2 aylık DERBİS kayıt süresi başlar. Durumu şimdiden işaretleyebilirsiniz.
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-2 mb-3">
                              <Badge
                                variant={
                                  tone === 'success' ? 'success' :
                                  tone === 'danger' ? 'error' :
                                  tone === 'critical' || tone === 'warning' ? 'warning' : 'default'
                                }
                                className="text-xs"
                              >
                                {getDerbisStatusLabel(derbisInfo)}
                              </Badge>
                              {modalData.alumni.derbis_registered_at && (
                                <span className="text-xs flex items-center gap-1">
                                  <ClipboardCheck className="h-3 w-3" />
                                  {new Date(modalData.alumni.derbis_registered_at).toLocaleDateString('tr-TR')}
                                </span>
                              )}
                            </div>

                            {derbisInfo.applicable && derbisInfo.deadline && (
                              <p className="text-xs mb-3 flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                Yasal son tarih: {derbisInfo.deadline.toLocaleDateString('tr-TR')}
                                {derbisInfo.daysRemaining !== null && (
                                  <span className="ml-1">
                                    ({derbisInfo.daysRemaining >= 0
                                      ? `${derbisInfo.daysRemaining} gün kaldı`
                                      : `${Math.abs(derbisInfo.daysRemaining)} gün gecikme`})
                                  </span>
                                )}
                              </p>
                            )}

                            {!modalData.alumni.is_legacy_member && (
                              <div className="space-y-3">
                                <div>
                                  <label className="block text-xs font-medium mb-1">Kayıt durumu</label>
                                  <select
                                    value={modalData.alumni.derbis_registered ? 'registered' : 'pending'}
                                    onChange={(e) => handleDerbisStatusChange(e.target.value === 'registered')}
                                    disabled={derbisLoading}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                                  >
                                    <option value="registered">DERBİS: Yapıldı</option>
                                    <option value="pending">DERBİS: Yapılmadı / Bekliyor</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-xs font-medium mb-1 flex items-center gap-1">
                                    <MessageSquare className="h-3 w-3" />
                                    Admin notu
                                  </label>
                                  <textarea
                                    value={derbisNotesDraft}
                                    onChange={(e) => setDerbisNotesDraft(e.target.value.slice(0, 500))}
                                    placeholder="DERBİS işlemi ile ilgili not..."
                                    className="w-full p-2 border border-gray-300 rounded-md text-sm min-h-[72px] resize-y bg-white"
                                    maxLength={500}
                                  />
                                  <div className="flex justify-end mt-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={handleSaveDerbisNotes}
                                      disabled={notesLoading || derbisNotesDraft === (modalData.alumni.derbis_notes || '')}
                                      className="text-xs"
                                    >
                                      {notesLoading ? 'Kaydediliyor...' : 'Notu Kaydet'}
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-5 border border-indigo-100">
                        <h4 className="text-lg font-semibold text-indigo-900 mb-3 flex items-center">
                          📄 Yüklenen Belgeler
                        </h4>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                          <p className="text-xs text-blue-800 flex items-start">
                            <svg className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                            Belgeleri inceleyip onay/red işlemlerini yapabilirsiniz
                          </p>
                        </div>
                        <div className="space-y-3">
                          {modalData.alumni.documents?.map((doc) => (
                            <div key={doc.id} className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center space-x-2">
                                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
                                    <span className="text-white text-lg">
                                      {doc.document_type === 'membershipForm' ? '📋' : '🎓'}
                                    </span>
                                  </div>
                                  <div>
                                    <h5 className="text-sm font-semibold text-gray-900">
                                      {doc.document_type === 'membershipForm' ? 'Üyelik Formu' : 'Mezuniyet Belgesi'}
                                    </h5>
                                    <p className="text-xs text-gray-500 truncate max-w-[180px]">{doc.document_name}</p>
                                  </div>
                                </div>
                                <Badge 
                                  variant={doc.verification_status === 'verified' ? 'success' : 
                                          doc.verification_status === 'rejected' ? 'error' : 'warning'}
                                  className="text-xs"
                                >
                                  {doc.verification_status === 'verified' ? '✓ Onaylandı' : 
                                   doc.verification_status === 'rejected' ? '✗ Reddedildi' : '⏳ Beklemede'}
                                </Badge>
                              </div>
                              
                              <div className="flex items-center text-xs text-gray-500 mb-3 space-x-3">
                                <span className="flex items-center">
                                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                  {(doc.file_size! / 1024).toFixed(1)} KB
                                </span>
                                <span className="flex items-center">
                                  <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                  </svg>
                                  {new Date(doc.upload_date).toLocaleDateString('tr-TR')}
                                </span>
                              </div>
                              
                              <div className="flex flex-col gap-2">
                                <div className="grid grid-cols-2 gap-2">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleDocumentView(doc)}
                                    className="text-xs border-blue-300 text-blue-600 hover:bg-blue-50 flex items-center justify-center w-full"
                                  >
                                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                    Görüntüle
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleDocumentDownload(doc)}
                                    className="text-xs border-indigo-300 text-indigo-600 hover:bg-indigo-50 flex items-center justify-center w-full"
                                  >
                                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                    </svg>
                                    İndir
                                  </Button>
                                </div>
                                {doc.verification_status === 'pending' && (
                                  <div className="grid grid-cols-2 gap-2">
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      onClick={() => handleDocumentApprove(doc)}
                                      disabled={actionLoading === doc.id}
                                      className="text-xs bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white flex items-center justify-center w-full"
                                    >
                                      {actionLoading === doc.id ? (
                                        <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                                      ) : (
                                        <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                      )}
                                      Onayla
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleDocumentReject(doc)}
                                      disabled={actionLoading === doc.id}
                                      className="text-xs border-red-300 text-red-600 hover:bg-red-50 flex items-center justify-center w-full"
                                    >
                                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                      </svg>
                                      Reddet
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}

                          {/* Ödeme Dekontu Bölümü */}
                          {modalData.alumni.receiptInfo && (
                            <div className="bg-white rounded-lg p-4 shadow-sm border border-purple-200 hover:shadow-md transition-shadow mt-4">
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center space-x-2">
                                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center flex-shrink-0">
                                    <Receipt className="w-5 h-5 text-white" />
                                  </div>
                                  <div>
                                    <h5 className="text-sm font-semibold text-gray-900">
                                      Ödeme Dekontu
                                    </h5>
                                    <p className="text-xs text-gray-500">
                                      {new Date(modalData.alumni.receiptInfo.paymentDate).toLocaleDateString('tr-TR')} tarihli ödeme
                                    </p>
                                  </div>
                                </div>
                                <Badge 
                                  variant={modalData.alumni.receiptInfo.status === 'approved' ? 'success' : 
                                          modalData.alumni.receiptInfo.status === 'rejected' ? 'error' : 'warning'}
                                  className="text-xs"
                                >
                                  {modalData.alumni.receiptInfo.status === 'approved' ? '✓ Onaylandı' : 
                                   modalData.alumni.receiptInfo.status === 'rejected' ? '✗ Reddedildi' : '⏳ Beklemede'}
                                </Badge>
                              </div>
                              
                              <div className="flex items-center text-xs text-gray-500 mb-3 space-x-3">
                                <span className="flex items-center">
                                  <CreditCard className="w-3 h-3 mr-1" />
                                  {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(modalData.alumni.receiptInfo.amount)}
                                </span>
                                <span className="flex items-center">
                                  <Calendar className="w-3 h-3 mr-1" />
                                  {new Date(modalData.alumni.receiptInfo.paymentDate).toLocaleDateString('tr-TR')}
                                </span>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleViewReceipt(modalData.alumni!.receiptInfo!.receiptFilePath)}
                                  disabled={receiptLoading}
                                  className="text-xs border-purple-300 text-purple-600 hover:bg-purple-50 flex items-center justify-center w-full"
                                >
                                  {receiptLoading ? (
                                    <>
                                      <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                                      Yükleniyor...
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="w-4 h-4 mr-1" />
                                      Görüntüle
                                    </>
                                  )}
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={async () => {
                                    try {
                                      const { data } = await supabase.storage
                                        .from('graduation-documents')
                                        .createSignedUrl(modalData.alumni!.receiptInfo!.receiptFilePath, 3600);
                                      if (data?.signedUrl) {
                                        window.open(data.signedUrl, '_blank');
                                      }
                                    } catch (e) {
                                      alert('Dekont indirilemedi');
                                    }
                                  }}
                                  className="text-xs border-indigo-300 text-indigo-600 hover:bg-indigo-50 flex items-center justify-center w-full"
                                >
                                  <Download className="w-4 h-4 mr-1" />
                                  İndir
                                </Button>
                              </div>

                              {modalData.alumni.receiptInfo.status === 'pending' && (
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                  <Button
                                    variant="primary"
                                    size="sm"
                                    onClick={() => handleReceiptApprove(modalData.alumni!.receiptInfo!.paymentId)}
                                    disabled={actionLoading === `receipt-${modalData.alumni!.receiptInfo!.paymentId}`}
                                    className="text-xs bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white flex items-center justify-center w-full"
                                  >
                                    {actionLoading === `receipt-${modalData.alumni!.receiptInfo!.paymentId}` ? (
                                      <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                                    ) : (
                                      <CheckCircle className="w-4 h-4 mr-1" />
                                    )}
                                    Onayla
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleReceiptReject(modalData.alumni!.receiptInfo!.paymentId)}
                                    disabled={actionLoading === `receipt-${modalData.alumni!.receiptInfo!.paymentId}`}
                                    className="text-xs border-red-300 text-red-600 hover:bg-red-50 flex items-center justify-center w-full"
                                  >
                                    <XCircle className="w-4 h-4 mr-1" />
                                    Reddet
                                  </Button>
                                </div>
                              )}
                            </div>
                          )}

                          {!modalData.alumni.receiptInfo && (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
                              <div className="flex items-center text-yellow-800">
                                <AlertCircle className="w-5 h-5 mr-2" />
                                <span className="text-sm font-medium">Ödeme dekontu henüz yüklenmemiş</span>
                              </div>
                              <p className="text-xs text-yellow-600 mt-1">
                                Üye henüz ödeme bildirimi yapmamış veya dekont yüklememiş olabilir.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {modalData.alumni.bio && (
                    <div className="mt-6 bg-gray-50 rounded-lg p-4">
                      <h4 className="text-lg font-medium text-gray-900 mb-2">📝 Biyografi</h4>
                      <p className="text-sm text-gray-700">{modalData.alumni.bio}</p>
                    </div>
                  )}
                  
                  <div className="mt-6">
                    <AdminNotesHistory 
                      userId={modalData.alumni.user_id} 
                      alumniId={modalData.alumni.id}
                      alumniName={`${modalData.alumni.first_name} ${modalData.alumni.last_name}`}
                      refreshKey={adminNotesRefreshKey}
                    />
                  </div>

                  {/* Action Footer — onay / reddet */}
                  <div className="mt-6 pt-6 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <Button
                      variant="ghost"
                      onClick={() => setModalData({ alumni: null, type: null })}
                    >
                      Kapat
                    </Button>
                    {modalData.alumni.admin_approval_status !== 'approved' && (
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setRejectReason('');
                            setAdminNotes('');
                            setModalData({ alumni: modalData.alumni, type: 'reject' });
                          }}
                          className="border-red-300 text-red-600 hover:bg-red-50 flex-1 sm:flex-none"
                        >
                          ✗ Reddet
                        </Button>
                        <Button
                          variant="primary"
                          onClick={() => {
                            setAdminNotes('');
                            setModalData({ alumni: modalData.alumni, type: 'approve' });
                          }}
                          className="bg-green-600 hover:bg-green-700 text-white flex-1 sm:flex-none"
                        >
                          ✓ Onayla
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {modalData.alumni && modalData.type === 'approve' && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-8 max-w-lg w-full">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-semibold text-green-700">✅ Mezunu Onayla</h3>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setModalData({ alumni: modalData.alumni, type: 'view' });
                        setAdminNotes('');
                      }}
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <p className="text-gray-800 font-medium">
                        <strong>{modalData.alumni.first_name} {modalData.alumni.last_name}</strong>
                        {' '}adlı mezunun başvurusunu onaylıyorsunuz.
                      </p>
                      <p className="text-sm text-green-700 mt-1">
                        Üyelik aktif hale gelecek ve mezuna bildirim e-postası gönderilecektir.
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        📝 Admin Notu <span className="text-gray-400 font-normal">(isteğe bağlı)</span>
                      </label>
                      <textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value.slice(0, 500))}
                        placeholder="Onayla ilgili açıklama, mezuna iletilecek bir mesaj veya iç dokümantasyon notu..."
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 min-h-[100px] resize-y"
                        maxLength={500}
                      />
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-xs text-gray-500">
                          Bu not admin geçmişinde saklanır ve diğer adminler tarafından görülebilir.
                        </p>
                        <span className="text-xs text-gray-400">{adminNotes.length}/500</span>
                      </div>
                    </div>

                    {/* Hızlı not şablonları */}
                    <div>
                      <p className="text-xs font-medium text-gray-600 mb-2">Hızlı şablonlar:</p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          'Tüm belgeler eksiksiz, başvuru onaylandı.',
                          'Referans doğrulandı, onaylandı.',
                          'Standart üyelik başvurusu, onaylandı.',
                          'Eksik bilgiler tamamlandı, onaylandı.'
                        ].map((tpl) => (
                          <button
                            key={tpl}
                            type="button"
                            onClick={() => setAdminNotes(tpl)}
                            className="text-xs px-2 py-1 bg-gray-100 hover:bg-green-100 hover:text-green-800 text-gray-700 rounded-md border border-gray-200 transition-colors"
                          >
                            {tpl}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2 mt-6 pt-4 border-t border-gray-200">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setModalData({ alumni: modalData.alumni, type: 'view' });
                        setAdminNotes('');
                      }}
                    >
                      İptal
                    </Button>
                    <Button
                      variant="primary"
                      onClick={() => {
                        approveAlumni(modalData.alumni!.id, 'regular', adminNotes || undefined, {
                          keepModalOpen: true,
                        });
                        setAdminNotes('');
                      }}
                      disabled={actionLoading === modalData.alumni.id}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      {actionLoading === modalData.alumni.id ? '⏳ Onaylanıyor...' : '✅ Onayla'}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {modalData.alumni && modalData.type === 'reject' && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-8 max-w-lg w-full">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-semibold text-red-700">❌ Mezunu Reddet</h3>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setModalData({ alumni: modalData.alumni, type: 'view' });
                        setRejectReason('');
                        setAdminNotes('');
                      }}
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <p className="text-gray-800 font-medium">
                        <strong>{modalData.alumni.first_name} {modalData.alumni.last_name}</strong> adlı mezunun başvurusunu reddetmek istiyorsunuz.
                      </p>
                      <p className="text-sm text-red-700 mt-1">Bu işlem geri alınamaz ve mezuna bildirim gönderilecektir.</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        🚫 Reddetme Sebebi *
                      </label>
                      <select
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                        required
                      >
                        <option value="">Reddetme sebebi seçin</option>
                        <option value="Eksik belgeler">📄 Eksik belgeler</option>
                        <option value="Geçersiz referans">👥 Geçersiz referans</option>
                        <option value="Bilgi uyuşmazlığı">⚠️ Bilgi uyuşmazlığı</option>
                        <option value="Mezuniyet doğrulanamadı">🎓 Mezuniyet doğrulanamadı</option>
                        <option value="Belge doğrulama sorunu">📋 Belge doğrulama sorunu</option>
                        <option value="Eksik referans bilgisi">🔍 Eksik referans bilgisi</option>
                        <option value="Diğer">🔹 Diğer</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        📝 Admin Notu (İsteğe bağlı)
                      </label>
                      <textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        placeholder="Reddetme ile ilgili detaylı açıklama, eksik bilgiler veya mezuna öneriler yazabilirsiniz..."
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
                        rows={4}
                        maxLength={500}
                      />
                      <div className="text-xs text-gray-500 mt-1 text-right">
                        {adminNotes.length}/500 karakter
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setModalData({ alumni: null, type: null });
                        setRejectReason('');
                        setAdminNotes('');
                      }}
                      className="border-gray-300"
                    >
                      ↩️ İptal
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => rejectAlumni(modalData.alumni!.id, rejectReason, adminNotes || undefined)}
                      disabled={!rejectReason || actionLoading === modalData.alumni.id}
                      className="border-red-300 text-red-600 hover:bg-red-50"
                    >
                      {actionLoading === modalData.alumni.id ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Reddediliyor...
                        </>
                      ) : (
                        <>
                          ❌ Reddet
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {isBatchRejectModalOpen && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-8 max-w-lg w-full">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-semibold text-red-700">❌ Toplu Reddetme</h3>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setIsBatchRejectModalOpen(false);
                        setRejectReason('');
                        setAdminNotes('');
                      }}
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <p className="text-gray-800 font-medium">
                        <strong>{selectedAlumni.length} mezunun</strong> başvurusunu reddetmek istiyorsunuz.
                      </p>
                      <p className="text-sm text-red-700 mt-1">Bu işlem geri alınamaz ve seçilen tüm mezunlara bildirim gönderilecektir.</p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        🚫 Reddetme Sebebi *
                      </label>
                      <select
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                        required
                      >
                        <option value="">Reddetme sebebi seçin</option>
                        <option value="Eksik belgeler">📄 Eksik belgeler</option>
                        <option value="Geçersiz referans">👥 Geçersiz referans</option>
                        <option value="Bilgi uyuşmazlığı">⚠️ Bilgi uyuşmazlığı</option>
                        <option value="Mezuniyet doğrulanamadı">🎓 Mezuniyet doğrulanamadı</option>
                        <option value="Belge doğrulama sorunu">📋 Belge doğrulama sorunu</option>
                        <option value="Eksik referans bilgisi">🔍 Eksik referans bilgisi</option>
                        <option value="Diğer">🔹 Diğer</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        📝 Admin Notu (İsteğe bağlı)
                      </label>
                      <textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        placeholder="Reddetme ile ilgili detaylı açıklama, eksik bilgiler veya mezuna öneriler yazabilirsiniz..."
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 resize-none"
                        rows={4}
                        maxLength={500}
                      />
                      <div className="text-xs text-gray-500 mt-1 text-right">
                        {adminNotes.length}/500 karakter
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsBatchRejectModalOpen(false);
                        setRejectReason('');
                        setAdminNotes('');
                      }}
                      className="border-gray-300"
                    >
                      ↩️ İptal
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleBatchReject}
                      disabled={!rejectReason || actionLoading === 'batch-reject'}
                      className="border-red-300 text-red-600 hover:bg-red-50"
                    >
                      {actionLoading === 'batch-reject' ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Reddediliyor...
                        </>
                      ) : (
                        <>
                          ❌ Reddet
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Referans Listesi Modal */}
            {referenceListModalData && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
                <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-semibold text-gray-900">👥 Referans Üyeler ({referenceListModalData.length})</h3>
                    <Button
                      variant="ghost"
                      onClick={() => setReferenceListModalData(null)}
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {referenceListModalData.map((ref, index) => (
                      <div key={ref.id} className="bg-white rounded-lg p-4 shadow-sm border">
                        <div className="flex items-start space-x-3">
                          <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-white font-bold text-sm">
                              {ref.first_name[0]}{ref.last_name[0]}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-medium text-gray-900 truncate">
                              {ref.first_name} {ref.last_name}
                            </h4>
                            <p className="text-xs text-gray-600 font-mono">{ref.member_id}</p>
                            <Badge 
                              variant={ref.membership_status === 'active' ? 'success' : 'secondary'}
                              className="mt-1 text-xs"
                            >
                              {ref.membership_status === 'active' ? 'Aktif' : 'Pasif'}
                            </Badge>
                            <div className="mt-2 space-y-1">
                              <div className="flex items-center text-xs text-gray-600">
                                <GraduationCap className="h-3 w-3 mr-1" />
                                <span className="truncate">{ref.department}</span>
                              </div>
                              <div className="flex items-center text-xs text-gray-600">
                                <Calendar className="h-3 w-3 mr-1" />
                                <span>Mezuniyet: {ref.graduation_year}</span>
                              </div>
                              {ref.current_job && (
                                <div className="flex items-center text-xs text-gray-600">
                                  <Building className="h-3 w-3 mr-1" />
                                  <span className="truncate">{ref.current_job?.company || ref.current_job?.title}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {referenceModalData && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
                <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-6 max-w-md w-full">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">👥 Referans Üye Profili</h3>
                    <Button
                      variant="ghost"
                      onClick={() => setReferenceModalData(null)}
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="text-center">
                      <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-2">
                        <span className="text-white font-bold text-lg">
                          {referenceModalData.first_name[0]}{referenceModalData.last_name[0]}
                        </span>
                      </div>
                      <h4 className="text-lg font-medium text-gray-900">
                        {referenceModalData.first_name} {referenceModalData.last_name}
                      </h4>
                      <p className="text-sm text-gray-600 font-mono">{referenceModalData.member_id}</p>
                      <Badge 
                        variant={referenceModalData.membership_status === 'active' ? 'success' : 'secondary'}
                        className="mt-1"
                      >
                        {referenceModalData.membership_status === 'active' ? 'Aktif Üye' : 'Pasif Üye'}
                      </Badge>
                    </div>

                    <div className="space-y-3">
                      <div className="bg-gray-50 rounded-lg p-3">
                        <div className="flex items-center text-sm text-gray-600 mb-1">
                          <GraduationCap className="h-4 w-4 mr-2" />
                          <span className="font-medium">Eğitim</span>
                        </div>
                        <p className="text-sm text-gray-900">{referenceModalData.department}</p>
                        <p className="text-xs text-gray-600">Mezuniyet: {referenceModalData.graduation_year}</p>
                      </div>

                      {referenceModalData.current_job && (
                        <div className="bg-gray-50 rounded-lg p-3">
                          <div className="flex items-center text-sm text-gray-600 mb-1">
                            <Building className="h-4 w-4 mr-2" />
                            <span className="font-medium">Çalışma</span>
                          </div>
                          <p className="text-sm text-gray-900">{referenceModalData.current_job?.title || 'Pozisyon belirtilmemiş'}</p>
                          <p className="text-xs text-gray-600">{referenceModalData.current_job?.company || 'Şirket belirtilmemiş'}</p>
                        </div>
                      )}
                    </div>

                    <div className="border-t pt-4">
                      <p className="text-xs text-gray-500 text-center">
                        Bu profil bilgileri referans doğrulama amacıyla gösterilmektedir.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        );
      case 'users':
        return (
          <>
            <UserDeletionManagement onPendingCountChange={setPendingDeletionCount} />
            <EnhancedUserManagement onUserUpdate={fetchPendingDeletionCount} />
          </>
        );
      case 'jobs':
        return <JobManagement />;
      case 'brands':
        return (
          <BrandManagement
            initialStatusFilter={brandQueueFilter}
            onPendingPopupChange={setPendingPopupCount}
          />
        );
      case 'dues':
        return <DuesManagement />;
      case 'dues-periods':
        return <DuesPeriodsManagement />;
      case 'system-users':
        return renderSystemUsersTab();
      case 'settings':
        return <NavigationVisibilityManagement />;
      default:
        return <div>Lütfen bir sekme seçin.</div>;
    }
  };

  if (isAuthLoading) {
    return <Loading />;
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] w-full bg-gray-50 font-sans">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile Menu Button */}
      <button 
        className="lg:hidden fixed top-20 left-4 z-40 p-3 bg-white rounded-xl shadow-lg border border-gray-200 hover:bg-gray-50 transition-colors"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Sidebar */}
      <aside className={`fixed lg:static top-16 bottom-0 left-0 z-40 w-80 lg:w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        {/* Sidebar Header */}
        <div className="p-4 sm:p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">Admin Paneli</h2>
              <p className="text-xs sm:text-sm text-gray-600 mt-1">Yönetim Paneli</p>
            </div>
            <button 
              className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-5 w-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-4 sm:p-6 space-y-2">
          <button 
            onClick={() => {
              setActiveTab('dashboard');
              setSidebarOpen(false);
            }} 
            className={`w-full flex items-center px-4 py-3 text-sm sm:text-base rounded-xl transition-all duration-200 ${
              activeTab === 'dashboard' 
                ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <Activity className="h-4 w-4 sm:h-5 sm:w-5 mr-3 flex-shrink-0" />
            <span className="font-medium">Gösterge Paneli</span>
          </button>

          <button 
            onClick={() => {
              setActiveTab('users');
              setSidebarOpen(false);
            }} 
            className={`w-full flex items-center px-4 py-3 text-sm sm:text-base rounded-xl transition-all duration-200 ${
              activeTab === 'users' 
                ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <Users className="h-4 w-4 sm:h-5 sm:w-5 mr-3 flex-shrink-0" />
            <span className="font-medium flex-1 text-left">Kullanıcı Yönetimi</span>
            {pendingDeletionCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-red-600 text-white text-xs font-bold">
                {pendingDeletionCount}
              </span>
            )}
          </button>

          <button 
            onClick={() => {
              setActiveTab('jobs');
              setSidebarOpen(false);
            }} 
            className={`w-full flex items-center px-4 py-3 text-sm sm:text-base rounded-xl transition-all duration-200 ${
              activeTab === 'jobs' 
                ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <Briefcase className="h-4 w-4 sm:h-5 sm:w-5 mr-3 flex-shrink-0" />
            <span className="font-medium">İş İlanları</span>
          </button>

          <button 
            onClick={() => {
              setBrandQueueFilter(undefined);
              setActiveTab('brands');
              setSidebarOpen(false);
            }} 
            className={`w-full flex items-center px-4 py-3 text-sm sm:text-base rounded-xl transition-all duration-200 ${
              activeTab === 'brands' 
                ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <Store className="h-4 w-4 sm:h-5 sm:w-5 mr-3 flex-shrink-0" />
            <span className="font-medium flex-1 text-left">Bilgili Markalar</span>
            {pendingPopupCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-[#E30613] text-white text-xs font-bold">
                {pendingPopupCount}
              </span>
            )}
          </button>

          {pendingPopupCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setBrandQueueFilter('popup_pending');
                setActiveTab('brands');
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center px-4 py-2.5 ml-4 text-xs sm:text-sm rounded-lg transition-all duration-200 ${
                activeTab === 'brands' && brandQueueFilter === 'popup_pending'
                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                  : 'text-purple-700 hover:bg-purple-50'
              }`}
            >
              <Clock className="h-3.5 w-3.5 mr-2 flex-shrink-0" />
              Pop-up Bekleyen ({pendingPopupCount})
            </button>
          )}

          <button 
            onClick={() => {
              setActiveTab('dues');
              setSidebarOpen(false);
            }} 
            className={`w-full flex items-center px-4 py-3 text-sm sm:text-base rounded-xl transition-all duration-200 ${
              activeTab === 'dues' 
                ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <CreditCard className="h-4 w-4 sm:h-5 sm:w-5 mr-3 flex-shrink-0" />
            <span className="font-medium">Aidat Yönetimi</span>
          </button>

          <button 
            onClick={() => {
              setActiveTab('dues-periods');
              setSidebarOpen(false);
            }} 
            className={`w-full flex items-center px-4 py-3 text-sm sm:text-base rounded-xl transition-all duration-200 ${
              activeTab === 'dues-periods' 
                ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <CalendarIcon className="h-4 w-4 sm:h-5 sm:w-5 mr-3 flex-shrink-0" />
            <span className="font-medium">Aidat Dönemleri</span>
          </button>

          <button 
            onClick={() => {
              setActiveTab('system-users');
              setSidebarOpen(false);
            }} 
            className={`w-full flex items-center px-4 py-3 text-sm sm:text-base rounded-xl transition-all duration-200 ${
              activeTab === 'system-users' 
                ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <Users className="h-4 w-4 sm:h-5 sm:w-5 mr-3 flex-shrink-0" />
            <span className="font-medium">Sistem Kullanıcıları</span>
          </button>

          <button 
            onClick={() => {
              setActiveTab('settings');
              setSidebarOpen(false);
            }} 
            className={`w-full flex items-center px-4 py-3 text-sm sm:text-base rounded-xl transition-all duration-200 ${
              activeTab === 'settings' 
                ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            <Settings className="h-4 w-4 sm:h-5 sm:w-5 mr-3 flex-shrink-0" />
            <span className="font-medium">Ayarlar</span>
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 overflow-auto p-4 sm:p-5 lg:p-6">
        <div className="w-full max-w-none">
          {renderContent()}
        </div>
      </main>

      {/* Dekont Görüntüleme Modal */}
      {showReceiptModal && receiptUrl && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-auto mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Receipt className="w-5 h-5 mr-2 text-purple-600" />
                Ödeme Dekontu
              </h3>
              <div className="flex items-center gap-2">
                <a
                  href={receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm"
                >
                  <ExternalLink className="w-4 h-4" />
                  Yeni Sekmede Aç
                </a>
                <button
                  onClick={() => {
                    setShowReceiptModal(false);
                    setReceiptUrl(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            
            <div className="border rounded-lg overflow-hidden bg-gray-100">
              {receiptUrl.toLowerCase().includes('.pdf') ? (
                <iframe
                  src={receiptUrl}
                  className="w-full h-[70vh]"
                  title="Ödeme Dekontu"
                />
              ) : (
                <img
                  src={receiptUrl}
                  alt="Ödeme Dekontu"
                  className="max-w-full h-auto mx-auto"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const renderSystemUsersTab = () => {
  return <SystemUsersManagement />;
};

export default AdminDashboard;