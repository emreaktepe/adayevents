import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore.ts';
import { Card } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ReferenceModal from '../../components/ui/ReferenceModal';
import AdminNotesHistory from '../../components/admin/AdminNotesHistory';
import JobManagement from '../../components/admin/JobManagement';
import Loading from '../../components/ui/Loading';
import { 
  Users, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Eye, 
  Check, 
  X, 
  FileText,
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
  Shield,
  Activity,
  Star,
  TrendingUp,
  UserPlus,
  Search,
  SortAsc,
  MoreVertical,
  Edit,
  Trash2,
  Briefcase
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
  education_level?: string;
  documents?: ApplicationDocument[];
  reference_alumni?: ReferenceAlumni;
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
}

interface ApprovalModalData {
  alumni: PendingAlumni | null;
  type: 'approve' | 'reject' | 'view' | null;
}

interface SystemUser {
  id: string;
  email: string;
  role: 'admin' | 'moderator' | 'alumni' | 'student';
  is_active: boolean;
  is_verified: boolean;
  last_login: string | null;
  created_at: string;
  alumni?: {
    id: string;
    first_name: string;
    last_name: string;
    member_id: string;
  };
}

const AdminDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [pendingAlumni, setPendingAlumni] = useState<PendingAlumni[]>([]);
  const [systemUsers, setSystemUsers] = useState<SystemUser[]>([]);
  const [stats, setStats] = useState<Stats>({
    total_alumni: 0,
    pending_approval: 0,
    approved_today: 0,
    rejected_today: 0,
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedAlumni, setSelectedAlumni] = useState<string[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [showReferenceModal, setShowReferenceModal] = useState(false);
  const [selectedReferences, setSelectedReferences] = useState<ReferenceAlumni[]>([]);
  const [referenceAlumniName, setReferenceAlumniName] = useState('');
  const [modalData, setModalData] = useState<ApprovalModalData>({ alumni: null, type: null });
  const [referenceModalData, setReferenceModalData] = useState<ReferenceAlumni | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [filter, setFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [confirmAction, setConfirmAction] = useState<{
    type: 'approve' | 'reject' | null;
    alumni: PendingAlumni | null;
  }>({ type: null, alumni: null });

  const fetchPendingAlumni = async () => {
    try {
      setError(null);
      console.log('🔍 Fetching pending alumni...');
      
      const { data: alumniData, error: alumniError } = await supabase
        .from('alumni')
        .select(`
          id,
          member_id,
          first_name,
          last_name,
          faculty,
          department,
          graduation_year,
          phone_number,
          created_at,
          profile_completion_percentage,
          tc_no,
          birth_date,
          current_job,
          bio,
          user_id,
          admin_approval_status,
          reference_member_ids,
          nationality,
          education_level
        `)
        .eq('admin_approval_status', 'pending')
        .order('created_at', { ascending: false });

      if (alumniError) {
        console.error('❌ Supabase error fetching alumni:', {
          message: alumniError.message,
          details: alumniError.details,
          hint: alumniError.hint,
          code: alumniError.code
        });
        throw alumniError;
      }
      
      const transformedData: PendingAlumni[] = [];
      
      for (const alumni of alumniData || []) {
        // Get email from users table separately
        let userEmail = `${alumni.first_name.toLowerCase()}.${alumni.last_name.toLowerCase()}@alumni.edu`;
        
        if (alumni.user_id) {
          const { data: userData } = await supabase
            .from('users')
            .select('email')
            .eq('id', alumni.user_id)
            .single();
          
          if (userData?.email) {
            userEmail = userData.email;
          }
        }
        
        // Fetch reference alumni data if reference_member_ids exists
        let referenceAlumni: ReferenceAlumni | undefined;
        
        // Parse reference_member_ids first
        let referenceMemberIds: string[] = [];
        if (alumni.reference_member_ids) {
          try {
            // Try JSON parse first
            referenceMemberIds = JSON.parse(alumni.reference_member_ids);
          } catch (e) {
            // If JSON parse fails, try comma-separated string
            console.log('JSON parse failed, trying comma-separated format:', alumni.reference_member_ids);
            if (typeof alumni.reference_member_ids === 'string') {
              referenceMemberIds = alumni.reference_member_ids.split(',').map(id => id.trim()).filter(id => id.length > 0);
            }
          }
        }
        
        // Get first reference alumni if exists
        if (referenceMemberIds.length > 0) {
          const { data: refData } = await supabase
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
              membership_status
            `)
            .eq('member_id', referenceMemberIds[0])
            .single();
          
          if (refData) {
            referenceAlumni = refData;
          }
        }

        // Fetch real application documents from database
        const { data: documentsData, error: documentsError } = await supabase
          .from('application_documents')
          .select(`
            id,
            document_type,
            document_name,
            file_path,
            file_size,
            upload_date,
            verification_status
          `)
          .eq('alumni_id', alumni.id)
          .order('upload_date', { ascending: false });

        let documents: ApplicationDocument[] = [];
        
        if (documentsData && documentsData.length > 0) {
          // Map database documents to our interface
          documents = documentsData.map(doc => ({
            id: doc.id,
            document_type: doc.document_type as 'membershipForm' | 'diplomaDocument',
            document_name: doc.document_name,
            file_path: doc.file_path,
            file_size: doc.file_size,
            upload_date: doc.upload_date,
            verification_status: doc.verification_status as 'pending' | 'verified' | 'rejected'
          }));
        } else {
          // Fallback to simulated documents if no real documents found
          console.log(`No documents found for alumni ${alumni.id}, using simulation`);
          documents = [
            {
              id: `${alumni.id}_membership`,
              document_type: 'membershipForm',
              document_name: 'Bilgi Mezun Üyelik Formu.pdf',
              file_size: 147000,
              upload_date: alumni.created_at,
              verification_status: 'pending'
            },
            {
              id: `${alumni.id}_diploma`,
              document_type: 'diplomaDocument',
              document_name: 'Mezuniyet_Belgesi.pdf',
              file_size: 250000,
              upload_date: alumni.created_at,
              verification_status: 'pending'
            }
          ];
        }
        
        // Use alumni data directly since we no longer have users property

        transformedData.push({
          ...alumni,
          email: userEmail,
          reference_alumni: referenceAlumni,
          reference_member_ids: referenceMemberIds,
          documents: documents
        });
      }
      
      setPendingAlumni(transformedData);
    } catch (error: any) {
      console.error('💥 Error fetching pending alumni:', {
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
        code: error?.code,
        stack: error?.stack
      });
      setError(`Onay bekleyen mezunlar yüklenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  };

  const fetchStats = async () => {
    try {
      console.log('📈 Fetching admin stats...');
      const today = new Date().toISOString().split('T')[0];
      
      const [totalResult, pendingResult, approvedResult, rejectedResult] = await Promise.all([
        supabase.from('alumni').select('id', { count: 'exact' }),
        supabase.from('alumni').select('id', { count: 'exact' }).eq('admin_approval_status', 'pending'),
        supabase.from('alumni').select('id', { count: 'exact' })
          .eq('admin_approval_status', 'approved')
          .gte('admin_approval_date', today),
        supabase.from('alumni').select('id', { count: 'exact' })
          .eq('admin_approval_status', 'rejected')
          .gte('admin_approval_date', today)
      ]);

      const statsData = {
        total_alumni: totalResult.count || 0,
        pending_approval: pendingResult.count || 0,
        approved_today: approvedResult.count || 0,
        rejected_today: rejectedResult.count || 0,
      };
      
      setStats(statsData);
    } catch (error: any) {
      console.error('💥 Error fetching stats:', {
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
        code: error?.code,
        stack: error?.stack
      });
      setError(`İstatistikler yüklenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  };

  const fetchSystemUsers = async () => {
    try {
      console.log('👥 Fetching system users...');
      
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select(`
          id,
          email,
          role,
          is_active,
          is_verified,
          last_login,
          created_at
        `)
        .order('created_at', { ascending: false });

      if (usersError) throw usersError;

      const usersWithAlumni: SystemUser[] = [];
      
      for (const userData of usersData || []) {
        const { data: alumniData } = await supabase
          .from('alumni')
          .select('id, first_name, last_name, member_id')
          .eq('user_id', userData.id)
          .single();

        usersWithAlumni.push({
          ...userData,
          alumni: alumniData || undefined
        });
      }
      
      setSystemUsers(usersWithAlumni);
    } catch (error: any) {
      console.error('💥 Error fetching users:', {
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
        code: error?.code,
        stack: error?.stack
      });
      setError(`Kullanıcılar yüklenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    try {
      setActionLoading(userId);
      const { error } = await supabase
        .from('users')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) throw error;

      setSuccess(`Kullanıcı rolü ${newRole} olarak güncellendi!`);
      await fetchSystemUsers();
    } catch (error: any) {
      console.error('❌ Error updating user role:', error);
      setError(`Rol güncellenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      setActionLoading(userId);
      const { error } = await supabase
        .from('users')
        .update({ is_active: !currentStatus })
        .eq('id', userId);

      if (error) throw error;

      setSuccess(`Kullanıcı ${!currentStatus ? 'aktif' : 'pasif'} hale getirildi!`);
      await fetchSystemUsers();
    } catch (error: any) {
      console.error('❌ Error updating user status:', error);
      setError(`Kullanıcı durumu güncellenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const approveAlumni = async (alumniId: string, membershipType: string = 'regular', adminNotes?: string) => {
    try {
      setActionLoading(alumniId);
      console.log('✅ Approving alumni:', alumniId);

      const { data: alumni, error: updateError } = await supabase
        .from('alumni')
        .update({
          admin_approval_status: 'approved',
          membership_status: 'active',
          membership_type: membershipType,
          admin_approval_date: new Date().toISOString(),
          approved_by: user?.id
        })
        .eq('id', alumniId)
        .select()
        .single();

      if (updateError) throw updateError;

      if (adminNotes) {
        await supabase
          .from('admin_notes')
          .insert({
            alumni_id: alumniId,
            admin_id: user?.id,
            note_type: 'approval',
            note: adminNotes,
            is_internal: false
          });
      }

      await createNotification(
        alumniId,
        'approval',
        'Üyelik Başvurunuz Onaylandı! 🎉',
        `Tebrikler! Üyelik başvurunuz onaylanmıştır. Artık derneğimizin aktif bir üyesisiniz.`
      );

      setSuccess(`${alumni.first_name} ${alumni.last_name} başarıyla onaylandı!`);
      await fetchPendingAlumni();
      await fetchStats();
      setModalData({ alumni: null, type: null });
    } catch (error: any) {
      console.error('❌ Error approving alumni:', error);
      setError(`Onaylama sırasında hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const rejectAlumni = async (alumniId: string, reason: string, adminNotes?: string) => {
    try {
      setActionLoading(alumniId);
      console.log('❌ Rejecting alumni:', alumniId, 'Reason:', reason);

      const { data: alumni, error: updateError } = await supabase
        .from('alumni')
        .update({
          admin_approval_status: 'rejected',
          rejection_reason: reason,
          admin_approval_date: new Date().toISOString(),
          approved_by: user?.id
        })
        .eq('id', alumniId)
        .select()
        .single();

      if (updateError) throw updateError;

      const noteText = adminNotes || `Başvuru reddedildi. Sebep: ${reason}`;
      await supabase
        .from('admin_notes')
        .insert({
          alumni_id: alumniId,
          admin_id: user?.id,
          note_type: 'rejection',
          note: noteText,
          is_internal: false
        });

      await createNotification(
        alumniId,
        'rejection',
        'Üyelik Başvurunuz Hakkında',
        `Üyelik başvurunuz incelenmiş ve ${reason} nedeniyle onaylanamamıştır. Düzeltmeler yaparak tekrar başvurabilirsiniz.`
      );

      setSuccess(`${alumni.first_name} ${alumni.last_name} reddedildi.`);
      await fetchPendingAlumni();
      await fetchStats();
      setModalData({ alumni: null, type: null });
      setRejectReason('');
    } catch (error: any) {
      console.error('❌ Error rejecting alumni:', error);
      setError(`Reddetme sırasında hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const batchApprove = async () => {
    try {
      setActionLoading('batch');
      console.log('🔄 Batch approving:', selectedAlumni.length, 'alumni');

      for (const alumniId of selectedAlumni) {
        await approveAlumni(alumniId, 'regular', 'Toplu onaylama');
      }

      setSelectedAlumni([]);
      setSuccess(`${selectedAlumni.length} mezun toplu olarak onaylandı!`);
    } catch (error: any) {
      console.error('❌ Error in batch approval:', error);
      setError(`Toplu onaylama sırasında hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    } finally {
      setActionLoading(null);
    }
  };

  const createNotification = async (alumniId: string, type: string, title: string, message: string) => {
    try {
      const { data: alumni } = await supabase
        .from('alumni')
        .select('user_id')
        .eq('id', alumniId)
        .single();

      if (!alumni?.user_id) {
        console.warn('⚠️ Alumni user_id not found for notification');
        return;
      }

      await supabase
        .from('notifications')
        .insert({
          user_id: alumni.user_id,
          alumni_id: alumniId,
          type: type,
          title: title,
          content: message,
          is_read: false
        });

      console.log('📢 Notification created successfully');
    } catch (error: any) {
      console.error('❌ Error creating notification:', error);
    }
  };

  const handleCheckboxChange = (id: string, type: 'alumni' | 'users') => {
    if (type === 'alumni') {
      setSelectedAlumni(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    } else {
      setSelectedUsers(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    }
  };

  const handleHeaderCheckboxChange = (type: 'alumni' | 'users') => {
    if (type === 'alumni') {
      if (selectedAlumni.length === filteredAlumni.length) {
        setSelectedAlumni([]);
      } else {
        setSelectedAlumni(filteredAlumni.map(a => a.id));
      }
    } else {
      if (selectedUsers.length === filteredUsers.length) {
        setSelectedUsers([]);
      } else {
        setSelectedUsers(filteredUsers.map(u => u.id));
      }
    }
  };

  const filteredAlumni = pendingAlumni.filter(alumni => {
    const search = searchTerm.toLowerCase();
            const referenceIdMatch = Array.isArray(alumni.reference_member_ids) 
          ? alumni.reference_member_ids.some((refId: string) => refId.toLowerCase().includes(search))
          : typeof alumni.reference_member_ids === 'string' 
            ? alumni.reference_member_ids.toLowerCase().includes(search)
            : false;
    
    return (
      alumni.first_name.toLowerCase().includes(search) ||
      alumni.last_name.toLowerCase().includes(search) ||
      alumni.email.toLowerCase().includes(search) ||
      alumni.member_id?.toLowerCase().includes(search) ||
      (referenceIdMatch)
    );
  });

  const filteredUsers = systemUsers.filter(user => {
    const search = userSearchTerm.toLowerCase();
    return (
      user.email.toLowerCase().includes(search) ||
      user.role.toLowerCase().includes(search) ||
      user.alumni?.first_name.toLowerCase().includes(search) ||
      user.alumni?.last_name.toLowerCase().includes(search) ||
      user.alumni?.member_id?.toLowerCase().includes(search)
    );
  });

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-red-100 text-red-800';
      case 'moderator': return 'bg-purple-100 text-purple-800';
      case 'alumni': return 'bg-blue-100 text-blue-800';
      case 'student': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <Shield className="h-4 w-4" />;
      case 'moderator': return <Settings className="h-4 w-4" />;
      case 'alumni': return <GraduationCap className="h-4 w-4" />;
      case 'student': return <Users className="h-4 w-4" />;
      default: return <Users className="h-4 w-4" />;
    }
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
            .single();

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
      setSelectedReferences(referenceAlumniData);
      setReferenceAlumniName(`${alumni.first_name} ${alumni.last_name}`);
      setShowReferenceModal(true);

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
    try {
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

      setSuccess('Belge başarıyla onaylandı!');
      await fetchPendingAlumni(); // Refresh data
    } catch (error: any) {
      console.error('Error approving document:', error);
      setError(`Belge onaylanırken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  };

  const handleDocumentReject = async (doc: ApplicationDocument) => {
    const reason = prompt('Belgeyi reddetme sebebini girin:');
    if (!reason) return;

    try {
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

      setSuccess('Belge reddedildi.');
      await fetchPendingAlumni(); // Refresh data
    } catch (error: any) {
      console.error('Error rejecting document:', error);
      setError(`Belge reddedilirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  };

  const handleDocumentDelete = async (doc: ApplicationDocument) => {
    const confirmDelete = window.confirm(
      `"${doc.document_name}" belgesini kalıcı olarak silmek istediğinizden emin misiniz?\n\nBu işlem geri alınamaz!`
    );
    
    if (!confirmDelete) return;

    try {
      // First delete from storage if file exists
      if (doc.file_path) {
        const { error: storageError } = await supabase.storage
          .from('graduation-documents')
          .remove([doc.file_path]);
        
        if (storageError) {
          console.warn('Storage deletion warning:', storageError);
        }
      }
      
      // Delete from database
      const { error: dbError } = await supabase
        .from('application_documents')
        .delete()
        .eq('id', doc.id);

      if (dbError) throw dbError;

      setSuccess('Belge başarıyla silindi.');
      await fetchPendingAlumni(); // Refresh data
    } catch (error: any) {
      console.error('Error deleting document:', error);
      setError(`Belge silinirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  };

  const exportToCSV = () => {
    const csvData = filteredAlumni.map(alumni => ({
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
      setLoading(true);
    await Promise.all([
      fetchPendingAlumni(),
      fetchStats(),
      fetchSystemUsers(),
    ]);
      setLoading(false);
    };

  useEffect(() => {
    loadData();
  }, []);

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
  if (loading) {
    return (
        <div className="flex items-center justify-center h-full">
          <Loading />
      </div>
    );
  }

    switch (activeTab) {
      case 'dashboard':
  return (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl text-white shadow-lg transform hover:scale-105 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm font-medium">Toplam Mezun</p>
                    <p className="text-3xl font-bold mt-1">{stats.total_alumni}</p>
                  </div>
                  <div className="bg-white/20 p-3 rounded-lg">
                    <Users className="h-8 w-8" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-blue-100 text-sm">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  Aktif sistemde
                </div>
              </div>

              <div className="bg-gradient-to-br from-amber-500 to-orange-500 p-6 rounded-xl text-white shadow-lg transform hover:scale-105 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-amber-100 text-sm font-medium">Onay Bekleyen</p>
                    <p className="text-3xl font-bold mt-1">{stats.pending_approval}</p>
                  </div>
                  <div className="bg-white/20 p-3 rounded-lg">
                    <Clock className="h-8 w-8" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-amber-100 text-sm">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  İşlem gerekli
                </div>
              </div>

              <div className="bg-gradient-to-br from-green-500 to-emerald-500 p-6 rounded-xl text-white shadow-lg transform hover:scale-105 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm font-medium">Bugün Onaylanan</p>
                    <p className="text-3xl font-bold mt-1">{stats.approved_today}</p>
                  </div>
                  <div className="bg-white/20 p-3 rounded-lg">
                    <CheckCircle className="h-8 w-8" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-green-100 text-sm">
                  <Star className="h-4 w-4 mr-1" />
                  Başarıyla tamamlandı
                </div>
              </div>

              <div className="bg-gradient-to-br from-red-500 to-rose-500 p-6 rounded-xl text-white shadow-lg transform hover:scale-105 transition-all duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-100 text-sm font-medium">Bugün Reddedilen</p>
                    <p className="text-3xl font-bold mt-1">{stats.rejected_today}</p>
                  </div>
                  <div className="bg-white/20 p-3 rounded-lg">
                    <X className="h-8 w-8" />
                  </div>
                </div>
                <div className="mt-4 flex items-center text-red-100 text-sm">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  Değerlendirme tamamlandı
                </div>
              </div>
            </div>

            <div className="bg-white/60 backdrop-blur-sm p-6 rounded-xl border border-white/50 shadow-lg mb-6">
              <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
                <div className="flex flex-col sm:flex-row gap-4 items-center flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                    <input
                      type="text"
                      placeholder="Mezun ara (ad, soyad, email, bölüm)..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full bg-white/80 backdrop-blur-sm"
                    />
                  </div>
                  
                  <div className="relative">
                    <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                    <select
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                      className="pl-10 pr-8 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white/80 backdrop-blur-sm"
                    >
                      <option value="all">Tüm başvurular</option>
                      <option value="high-completion">Yüksek tamamlanma (%80+)</option>
                      <option value="recent">Son hafta</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3">
                  {selectedAlumni.length > 0 && (
                    <Button
                      variant="primary"
                      onClick={batchApprove}
                      disabled={actionLoading === 'batch'}
                      leftIcon={actionLoading === 'batch' ? <RefreshCw className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
                      className="bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700"
                    >
                      {selectedAlumni.length} kişiyi onayla
                    </Button>
                  )}
                  
                  <Button
                    variant="outline"
                    onClick={exportToCSV}
                    leftIcon={<Download className="h-4 w-4" />}
                    className="border-gray-200 hover:bg-gray-50"
                  >
                    CSV İndir
                  </Button>
                  
                  <Button
                    variant="outline"
                    onClick={() => {
                      fetchPendingAlumni();
                      fetchStats();
                    }}
                    leftIcon={<RefreshCw className="h-4 w-4" />}
                    className="border-gray-200 hover:bg-gray-50"
                  >
                    Yenile
                  </Button>
                </div>
              </div>
            </div>

            <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-white/50 shadow-lg overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-lg font-semibold text-gray-900">
              Onay Bekleyen Mezunlar ({filteredAlumni.length})
            </h2>
          </div>

          {filteredAlumni.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg">Onay bekleyen mezun bulunmuyor</p>
              <p className="text-sm">Tüm başvurular değerlendirilmiş görünüyor.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredAlumni.map((alumni) => (
                <div key={alumni.id} className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <input
                        type="checkbox"
                        checked={selectedAlumni.includes(alumni.id)}
                        onChange={(e) => handleCheckboxChange(alumni.id, 'alumni')}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="text-lg font-medium text-gray-900">
                            {alumni.first_name} {alumni.last_name}
                          </h3>
                          <Badge variant="outline">{alumni.member_id}</Badge>
                          <Badge 
                            variant={alumni.profile_completion_percentage >= 80 ? 'success' : 
                                   alumni.profile_completion_percentage >= 50 ? 'warning' : 'secondary'}
                          >
                            %{alumni.profile_completion_percentage} tamamlanmış
                          </Badge>
                          {alumni.documents && alumni.documents.length > 0 && (
                            <Badge variant="outline" className="text-xs">
                              📄 {alumni.documents.length} belge
                            </Badge>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                          <div className="flex items-center">
                            <Mail className="h-4 w-4 mr-2" />
                            {alumni.email}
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
                        onClick={() => setConfirmAction({ type: 'approve', alumni })}
                        disabled={actionLoading === alumni.id}
                        leftIcon={actionLoading === alumni.id ? 
                          <RefreshCw className="h-4 w-4 animate-spin" /> : 
                          <Check className="h-4 w-4" />
                        }
                      >
                        Onayla
                      </Button>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmAction({ type: 'reject', alumni })}
                        disabled={actionLoading === alumni.id}
                        leftIcon={<X className="h-4 w-4" />}
                      >
                        Reddet
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
            </div>

            {modalData.alumni && modalData.type === 'view' && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-semibold text-gray-900">Mezun Başvuru Detayları</h3>
                    <Button
                      variant="ghost"
                      onClick={() => setModalData({ alumni: null, type: null })}
                    >
                      <X className="h-5 w-5" />
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                      <div className="bg-blue-50 rounded-lg p-4">
                        <h4 className="text-lg font-medium text-blue-900 mb-3">👤 Kişisel Bilgiler</h4>
                        <div className="grid grid-cols-2 gap-4">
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
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Bölüm</label>
                            <p className="text-sm text-gray-900">{modalData.alumni.department}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Mezuniyet Yılı</label>
                            <p className="text-sm text-gray-900">{modalData.alumni.graduation_year}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Eğitim Seviyesi</label>
                            <p className="text-sm text-gray-900">
                              {modalData.alumni.education_level === 'bachelor' ? 'Lisans' : 
                               modalData.alumni.education_level === 'master' ? 'Yüksek Lisans' : 
                               modalData.alumni.education_level === 'phd' ? 'Doktora' : modalData.alumni.education_level || '-'}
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
                          <div className="grid grid-cols-2 gap-4">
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

                      {modalData.alumni.reference_member_ids && modalData.alumni.reference_member_ids.length > 0 && (
                        <div className="bg-yellow-50 rounded-lg p-4">
                          <h4 className="text-lg font-medium text-yellow-900 mb-3">👥 Referans Bilgileri</h4>
                          <div className="flex items-center justify-between">
                            <div>
                              <div>
                                <p className="text-sm text-gray-700 mb-2">
                                  Referans Sayısı: <span className="font-bold">
                                    {Array.isArray(modalData.alumni.reference_member_ids) 
                                      ? modalData.alumni.reference_member_ids.length 
                                      : modalData.alumni.reference_member_ids ? 1 : 0}
                                  </span>
                                </p>
                                <div className="space-y-1">
                                  {(() => {
                                    let refs: string[] = [];
                                    if (Array.isArray(modalData.alumni.reference_member_ids)) {
                                      refs = modalData.alumni.reference_member_ids;
                                    } else if (typeof modalData.alumni.reference_member_ids === 'string') {
                                      try {
                                        refs = JSON.parse(modalData.alumni.reference_member_ids);
                                      } catch (e) {
                                        refs = modalData.alumni.reference_member_ids.split(',').map((id: string) => id.trim());
                                      }
                                    }
                                    return refs.map((refId: string, index: number) => (
                                      <p key={index} className="text-xs text-gray-600 font-mono">
                                        {index + 1}. {refId}
                                      </p>
                                    ));
                                  })()}
                                </div>
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => modalData.alumni && handleViewReferences(modalData.alumni)}
                              className="text-yellow-700 border-yellow-300 hover:bg-yellow-100"
                            >
                              👁️ Referansları Gör
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-4">
                      <div className="bg-red-50 rounded-lg p-4">
                        <h4 className="text-lg font-medium text-red-900 mb-3">📄 Yüklenen Belgeler</h4>
                        <p className="text-xs text-blue-700 mb-3 bg-blue-100 p-2 rounded">
                          ℹ️ Belgeleri incelemek için görüntüle butonuna tıklayın. Onay işlemleri ana sayfadan yapılabilir.
                        </p>
                        <div className="space-y-3">
                          {modalData.alumni.documents?.map((doc) => (
                            <div key={doc.id} className="bg-white rounded-lg p-3 shadow-sm border">
                              <div className="flex items-center justify-between mb-2">
                                <h5 className="text-sm font-medium text-gray-900">
                                  {doc.document_type === 'membershipForm' ? '📋 Üyelik Formu' : '🎓 Mezuniyet Belgesi'}
                                </h5>
                                <Badge variant={doc.verification_status === 'verified' ? 'success' : 
                                              doc.verification_status === 'rejected' ? 'error' : 'warning'}>
                                  {doc.verification_status === 'verified' ? 'Onaylandı' : 
                                   doc.verification_status === 'rejected' ? 'Reddedildi' : 'Beklemede'}
                                </Badge>
                              </div>
                              <p className="text-xs text-gray-600 mb-2">{doc.document_name}</p>
                              <p className="text-xs text-gray-500 mb-3">
                                {(doc.file_size! / 1024).toFixed(1)} KB • {new Date(doc.upload_date).toLocaleDateString('tr-TR')}
                              </p>
                              <div className="flex space-x-2">
                                                                                                 <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDocumentView(doc)}
                                  className="text-xs"
                                >
                                  👁️ Görüntüle
                                </Button>
                                                                                                 <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDocumentDownload(doc)}
                                  className="text-xs"
                                >
                                  📥 İndir
                                </Button>
                                {doc.verification_status === 'pending' && (
                                  <>
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      onClick={() => handleDocumentApprove(doc)}
                                      className="text-xs bg-green-600 hover:bg-green-700"
                                    >
                                      ✅ Onayla
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleDocumentReject(doc)}
                                      className="text-xs border-red-300 text-red-600 hover:bg-red-50"
                                    >
                                      ❌ Reddet
                                    </Button>
                                  </>
                                )}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDocumentDelete(doc)}
                                  className="text-xs border-gray-300 text-gray-600 hover:bg-gray-50 hover:text-red-600"
                                >
                                  🗑️ Sil
                                </Button>
                              </div>
                            </div>
                          ))}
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
                      alumniName={`${modalData.alumni.first_name} ${modalData.alumni.last_name}`}
                    />
                  </div>
                </div>
              </div>
            )}

            {modalData.alumni && modalData.type === 'approve' && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-8 max-w-md w-full">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Mezunu Onayla</h3>
                <Button
                  variant="ghost"
                  onClick={() => setModalData({ alumni: null, type: null })}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
              
              <p className="text-gray-600 mb-4">
                <strong>{modalData.alumni.first_name} {modalData.alumni.last_name}</strong> adlı mezunu onaylamak istediğinizden emin misiniz?
              </p>
              
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setModalData({ alumni: null, type: null })}
                >
                  İptal
                </Button>
                <Button
                  variant="primary"
                  onClick={() => approveAlumni(modalData.alumni!.id)}
                  disabled={actionLoading === modalData.alumni.id}
                >
                  Onayla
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
                        setModalData({ alumni: null, type: null });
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
            <div className="bg-white/60 backdrop-blur-sm p-6 rounded-xl border border-white/50 shadow-lg mb-6">
              <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
                <div className="flex flex-col sm:flex-row gap-4 items-center flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                    <input
                      type="text"
                      placeholder="Kullanıcı ara (email, ad, üye ID)..."
                      value={userSearchTerm}
                      onChange={(e) => setUserSearchTerm(e.target.value)}
                      className="pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 w-full bg-white/80 backdrop-blur-sm"
                    />
                  </div>
                  
                  <div className="relative">
                    <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                    <select
                      value={userFilter}
                      onChange={(e) => setUserFilter(e.target.value)}
                      className="pl-10 pr-8 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white/80 backdrop-blur-sm"
                    >
                      <option value="all">Tüm kullanıcılar</option>
                      <option value="admins">Adminler</option>
                      <option value="moderators">Moderatörler</option>
                      <option value="alumni">Mezunlar</option>
                      <option value="students">Öğrenciler</option>
                      <option value="active">Aktif</option>
                      <option value="inactive">Pasif</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={fetchSystemUsers}
                    leftIcon={<RefreshCw className="h-4 w-4" />}
                    className="border-gray-200 hover:bg-gray-50"
                  >
                    Yenile
                  </Button>
                </div>
              </div>
            </div>

            <div className="bg-white/60 backdrop-blur-sm rounded-xl border border-white/50 shadow-lg overflow-hidden">
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-bold text-gray-900 flex items-center">
                  <Users className="h-6 w-6 mr-2 text-purple-600" />
                  Sistem Kullanıcıları ({filteredUsers.length})
                </h2>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="p-12 text-center text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg">Kullanıcı bulunmuyor</p>
                  <p className="text-sm">Filtreleme kriterlerinizi değiştirmeyi deneyin.</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {filteredUsers.map((user) => (
                    <div key={user.id} className="p-6 hover:bg-gray-50/50 transition-colors duration-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="text-lg font-medium text-gray-900">
                                {user.alumni ? `${user.alumni.first_name} ${user.alumni.last_name}` : user.email}
                              </h3>
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(user.role)}`}>
                                {getRoleIcon(user.role)}
                                <span className="ml-1">{user.role.toUpperCase()}</span>
                              </span>
                              <Badge variant={user.is_active ? 'success' : 'secondary'}>
                                {user.is_active ? 'Aktif' : 'Pasif'}
                              </Badge>
                              {user.is_verified && (
                                <Badge variant="outline">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Doğrulanmış
                                </Badge>
                              )}
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                              <div className="flex items-center">
                                <Mail className="h-4 w-4 mr-2" />
                                {user.email}
                              </div>
                              {user.alumni && (
                                <div className="flex items-center">
                                  <GraduationCap className="h-4 w-4 mr-2" />
                                  {user.alumni.member_id}
                                </div>
                              )}
                              <div className="flex items-center">
                                <Calendar className="h-4 w-4 mr-2" />
                                Kayıt: {new Date(user.created_at).toLocaleDateString('tr-TR')}
                              </div>
                              {user.last_login && (
                                <div className="flex items-center">
                                  <Activity className="h-4 w-4 mr-2" />
                                  Son giriş: {new Date(user.last_login).toLocaleDateString('tr-TR')}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2">
                          {user.alumni && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.open(`/alumni/view/${user.alumni?.member_id}`, '_blank')}
                              leftIcon={<Eye className="h-4 w-4" />}
                              className="border-blue-200 text-blue-600 hover:bg-blue-50"
                            >
                              Alumni Profili
                            </Button>
                          )}
                          
                          <select
                            value={user.role}
                            onChange={(e) => updateUserRole(user.id, e.target.value)}
                            disabled={actionLoading === user.id}
                            className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                          >
                            <option value="admin">Admin</option>
                            <option value="moderator">Moderatör</option>
                            <option value="alumni">Mezun</option>
                            <option value="student">Öğrenci</option>
                          </select>
                          
                          <Button
                            variant={user.is_active ? "outline" : "primary"}
                            size="sm"
                            onClick={() => toggleUserStatus(user.id, user.is_active)}
                            disabled={actionLoading === user.id}
                            leftIcon={actionLoading === user.id ? 
                              <RefreshCw className="h-4 w-4 animate-spin" /> : 
                              user.is_active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />
                            }
                          >
                            {user.is_active ? 'Pasif Yap' : 'Aktif Yap'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        );
      case 'jobs':
        return <JobManagement />;
      default:
        return <div>Lütfen bir sekme seçin.</div>;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-100 font-sans">
      <aside className="w-64 bg-white shadow-md flex-shrink-0">
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-800">Admin Paneli</h2>
        </div>
        <nav className="mt-6">
          <a onClick={() => setActiveTab('dashboard')} className={`flex items-center px-6 py-3 text-gray-700 hover:bg-gray-200 cursor-pointer ${activeTab === 'dashboard' ? 'bg-gray-200' : ''}`}>
            <Activity className="h-5 w-5 mr-3" />
            <span>Gösterge Paneli</span>
          </a>
          <a onClick={() => setActiveTab('users')} className={`flex items-center px-6 py-3 text-gray-700 hover:bg-gray-200 cursor-pointer ${activeTab === 'users' ? 'bg-gray-200' : ''}`}>
            <Users className="h-5 w-5 mr-3" />
            <span>Kullanıcı Yönetimi</span>
          </a>
          <a onClick={() => setActiveTab('jobs')} className={`flex items-center px-6 py-3 text-gray-700 hover:bg-gray-200 cursor-pointer ${activeTab === 'jobs' ? 'bg-gray-200' : ''}`}>
            <Briefcase className="h-5 w-5 mr-3" />
            <span>İş İlanları</span>
          </a>
        </nav>
      </aside>

      <main className="flex-1 p-10 overflow-auto">
        {renderContent()}

        {/* Confirm Action Modal */}
        {confirmAction.type && confirmAction.alumni && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-8 max-w-md w-full">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">
                  {confirmAction.type === 'approve' ? 'Mezunu Onayla' : 'Mezunu Reddet'}
                </h3>
                <Button
                  variant="ghost"
                  onClick={() => setConfirmAction({ type: null, alumni: null })}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
              
              <p className="text-gray-600 mb-4">
                <strong>{confirmAction.alumni.first_name} {confirmAction.alumni.last_name}</strong> adlı mezunu {confirmAction.type === 'approve' ? 'onaylamak' : 'reddetmek'} istediğinizden emin misiniz?
              </p>
              
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setConfirmAction({ type: null, alumni: null })}
                >
                  İptal
                </Button>
                <Button
                  variant={confirmAction.type === 'approve' ? 'primary' : 'outline'}
                  onClick={() => {
                    if (confirmAction.type === 'approve') {
                      approveAlumni(confirmAction.alumni!.id);
                    } else if (confirmAction.type === 'reject') {
                      // For reject, we need to open the reject modal instead
                      setModalData({ alumni: confirmAction.alumni, type: 'reject' });
                    }
                    setConfirmAction({ type: null, alumni: null });
                  }}
                  disabled={actionLoading === confirmAction.alumni.id}
                  className={confirmAction.type === 'reject' ? 'border-red-300 text-red-600 hover:bg-red-50' : ''}
                >
                  {confirmAction.type === 'approve' ? 'Onayla' : 'Red Sebebi Gir'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Reference Modal */}
        {showReferenceModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-blue-900">
                  👥 {referenceAlumniName} - Referans Bilgileri
                </h3>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowReferenceModal(false);
                    setSelectedReferences([]);
                    setReferenceAlumniName('');
                  }}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              {selectedReferences.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-gray-400 mb-4">
                    <Users className="h-12 w-12 mx-auto" />
                  </div>
                  <p className="text-gray-600">Referans bilgileri yükleniyor...</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                    <h4 className="text-lg font-medium text-blue-900 mb-2">
                      📋 Toplam {selectedReferences.length} Referans Bulundu
                    </h4>
                    <p className="text-sm text-blue-700">
                      Bu mezunun referans verdiği üyeler aşağıda listelenmektedir. Her referansın profilini inceleyebilirsiniz.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {selectedReferences.map((reference, index) => (
                      <div key={reference.id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
                        <div className="p-6">
                          <div className="flex items-start space-x-4">
                            <div className="flex-shrink-0">
                              {reference.profile_photo ? (
                                <img
                                  src={reference.profile_photo}
                                  alt={`${reference.first_name} ${reference.last_name}`}
                                  className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
                                />
                              ) : (
                                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                                  {reference.first_name.charAt(0)}{reference.last_name.charAt(0)}
                                </div>
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-2">
                                <h5 className="text-lg font-semibold text-gray-900 truncate">
                                  {reference.first_name} {reference.last_name}
                                </h5>
                                <Badge 
                                  variant={reference.membership_status === 'active' ? 'success' : 'secondary'}
                                  className="ml-2"
                                >
                                  {reference.membership_status === 'active' ? 'Aktif' : 'Pasif'}
                                </Badge>
                              </div>

                              <div className="space-y-2 text-sm text-gray-600">
                                <div className="flex items-center">
                                  <span className="font-medium w-20">Üye ID:</span>
                                  <span className="font-mono bg-gray-100 px-2 py-1 rounded text-xs">
                                    {reference.member_id}
                                  </span>
                                </div>
                                
                                <div className="flex items-center">
                                  <GraduationCap className="h-4 w-4 mr-2 text-blue-500" />
                                  <span>{reference.department}</span>
                                </div>
                                
                                <div className="flex items-center">
                                  <Calendar className="h-4 w-4 mr-2 text-green-500" />
                                  <span>Mezuniyet: {reference.graduation_year}</span>
                                </div>

                                {reference.current_job && (
                                  <div className="flex items-center">
                                    <Briefcase className="h-4 w-4 mr-2 text-purple-500" />
                                    <span className="truncate">
                                      {typeof reference.current_job === 'string' 
                                        ? reference.current_job 
                                        : reference.current_job.position || reference.current_job.company || 'Meslek bilgisi'
                                      }
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="mt-4 flex space-x-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => window.open(`/alumni/view/${reference.member_id}`, '_blank')}
                                  leftIcon={<Eye className="h-4 w-4" />}
                                  className="border-blue-200 text-blue-600 hover:bg-blue-50"
                                >
                                  Profili Görüntüle
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;