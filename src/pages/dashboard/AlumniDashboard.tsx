import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';

// Import different dashboard components
import AdminDashboard from './AdminDashboard';
import ModerationDashboard from './ModerationDashboard';
import StudentDashboard from './StudentDashboard';
import ProfileEdit from '../../components/alumni/ProfileEdit';
import JobPostingsManagement from '../../components/jobs/JobPostingsManagement';
import MyBrandsManagement from '../../components/alumni/MyBrandsManagement';
import DashboardTabNav from '../../components/dashboard/DashboardTabNav';
import CVManagement from '../../components/alumni/CVManagement';
import DuesStatus from '../../components/alumni/DuesStatus';
import PaymentWarning from '../../components/dues/PaymentWarning';
import DuesTariffInfo from '../../components/dues/DuesTariffInfo';
import { useDuesStatus } from '../../hooks/useDuesStatus.tsx';
import { loadEducationHistory, formatEducationSummary } from '../../services/educationService';
import { Alumni, OnboardingStep, ApplicationDocument, Achievement } from '../../types/alumni';

import { 
  User, 
  Calendar, 
  Building, 
  GraduationCap, 
  Award, 
  FileText, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  TrendingUp,
  Users,
  Star,
  Eye,
  Shield,
  Settings,
  BarChart3,
  MessageSquare,
  Briefcase,
  CreditCard,
  Download,
  Store
} from 'lucide-react';

interface DashboardData {
  alumni: Alumni | null;
  onboardingSteps: OnboardingStep[];
  documents: ApplicationDocument[];
  achievements: Achievement[];
}

interface TabConfig {
  id: string;
  label: string;
  icon: React.ElementType;
  component: React.ReactNode;
  roles: string[];
}

const UniversalDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { userRole, profile } = useAuthStore();
  const [activeTab, setActiveTab] = useState('alumni');
  const [roleTabInitialized, setRoleTabInitialized] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    alumni: null,
    onboardingSteps: [],
    documents: [],
    achievements: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlumniDashboardData();
  }, [user, userRole]);

  useEffect(() => {
    if (roleTabInitialized || !userRole) return;

    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam === 'admin' || tabParam === 'moderation' || tabParam === 'alumni') {
      setActiveTab(tabParam);
    } else if (userRole === 'admin') {
      setActiveTab('admin');
    } else if (userRole === 'moderator') {
      setActiveTab('moderation');
    }

    setRoleTabInitialized(true);
  }, [userRole, roleTabInitialized]);

  const fetchAlumniDashboardData = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Fetch alumni profile
      const { data: alumniData } = await supabase
        .from('alumni')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (alumniData) {
        // Check localStorage for updated completion percentage
        const savedCompletionPercentage = localStorage.getItem('profileCompletionPercentage');
        const savedCompletedSteps = localStorage.getItem('completedStepData');
        
        let updatedCompletionPercentage = alumniData.profile_completion_percentage || 30;
        
        if (savedCompletionPercentage) {
          updatedCompletionPercentage = parseInt(savedCompletionPercentage);
        } else if (savedCompletedSteps) {
          try {
            const parsedStepData = JSON.parse(savedCompletedSteps);
            const completedCount = Object.keys(parsedStepData).length;
            updatedCompletionPercentage = Math.min(100, 30 + Math.round((completedCount / 5) * 70));
          } catch (error) {
            console.error('Error parsing completed steps:', error);
          }
        }

        // Update alumni data with correct completion percentage
        const updatedAlumniData = {
          ...alumniData,
          profile_completion_percentage: updatedCompletionPercentage
        };

        // Fetch related data
        const [onboardingSteps, documents, achievements] = await Promise.all([
          fetchOnboardingSteps(alumniData.id),
          fetchDocuments(alumniData.id),
          fetchAchievements(alumniData.id)
        ]);

        setDashboardData({
          alumni: updatedAlumniData,
          onboardingSteps,
          documents,
          achievements
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOnboardingSteps = async (alumniId: string) => {
    const { data } = await supabase
      .from('onboarding_steps')
      .select('*')
      .eq('alumni_id', alumniId);
    return data || [];
  };

  const fetchDocuments = async (alumniId: string) => {
    const { data } = await supabase
      .from('application_documents')
      .select('*')
      .eq('alumni_id', alumniId);
    return data || [];
  };

  const fetchAchievements = async (alumniId: string) => {
    // Temporarily return empty array until achievements table is created
    return [];
  };

  // Define available tabs based on user role
  const getAvailableTabs = (): TabConfig[] => {
    const tabs: TabConfig[] = [
      {
        id: 'alumni',
        label: 'Mezun Dashboard',
        icon: GraduationCap,
        component: <AlumniDashboardContent data={dashboardData} />,
        roles: ['admin', 'moderator', 'alumni']
      },
      {
        id: 'moderation',
        label: 'Moderasyon',
        icon: Shield,
        component: <ModerationDashboard />,
        roles: ['admin', 'moderator']
      },
      {
        id: 'admin',
        label: 'Yönetim',
        icon: Settings,
        component: <AdminDashboard />,
        roles: ['admin']
      }
    ];

    // Filter tabs based on user role
    return tabs.filter(tab => tab.roles.includes(userRole || ''));
  };

  const availableTabs = getAvailableTabs();
  const currentTabConfig = availableTabs.find(tab => tab.id === activeTab);

  if (loading && activeTab === 'alumni') {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  const roleTabItems = availableTabs.map((tab) => ({
    id: tab.id,
    label: tab.label,
    icon: tab.icon,
  }));

  const isWideLayout = activeTab === 'admin' || activeTab === 'moderation';

  return (
    <div
      className={`min-h-screen bg-gray-50 ${
        isWideLayout ? '-mx-4 -my-4 sm:-mx-6 sm:-my-6 lg:-mx-8 lg:-my-8' : ''
      }`}
    >
      {availableTabs.length > 1 && (
        <div className="sticky top-16 z-20 border-b border-gray-200 bg-white shadow-sm">
          <div
            className={
              isWideLayout
                ? 'px-4 sm:px-6 lg:px-8'
                : 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'
            }
          >
            <DashboardTabNav
              tabs={roleTabItems}
              activeId={activeTab}
              onChange={(id) => setActiveTab(String(id))}
              variant="role"
              showIcons
            />
          </div>
        </div>
      )}

      <div
        className={
          isWideLayout
            ? 'w-full'
            : 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8'
        }
      >
        {currentTabConfig ? currentTabConfig.component : <AlumniDashboardContent data={dashboardData} />}
      </div>
    </div>
  );
};

// Alumni Dashboard Component
const AlumniDashboardContent: React.FC<{ data: DashboardData }> = ({ data }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile, userRole } = useAuthStore();
  const { duesInfo, loading: duesLoading, refreshDuesStatus } = useDuesStatus();
  const [searchParams] = useSearchParams();
  const profileInitialSection = (() => {
    const section = searchParams.get('section');
    if (section === 'education' || section === 'career' || section === 'social' || section === 'preferences' || section === 'archive') {
      return section;
    }
    return 'personal' as const;
  })();
  const [activeTab, setActiveTab] = useState(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'brands') return 4;
    if (tabParam === 'documents') return 1;
    if (tabParam === 'jobs') return 2;
    if (tabParam === 'dues') return 3;
    return 0;
  });
  const [educationSummary, setEducationSummary] = useState('');
  // "Ödeme Yap" / "Aidat Bilgilerine Git" butonlarından PaymentWarning popup'ını
  // dashboard'un herhangi bir yerinden tetiklemek için kullanılan sayaç (nonce).
  // Boolean yerine sayaç kullanıyoruz ki aynı butona tekrar tekrar basılırsa
  // PaymentWarning içindeki useEffect her seferinde tetiklensin.
  const [paymentPopupNonce, setPaymentPopupNonce] = useState(0);
  const triggerPaymentPopup = () => setPaymentPopupNonce((n) => n + 1);
  const [dashboardData, setDashboardData] = useState<DashboardData>(data);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDashboardData(data);
    
    // Listen for profile completion updates
    const handleProfileCompletionUpdate = (event: any) => {
      const { completionPercentage } = event.detail;
      console.log('Dashboard received completion update:', completionPercentage);
      setDashboardData(prev => ({
        ...prev,
        alumni: prev.alumni ? {
          ...prev.alumni,
          profile_completion_percentage: completionPercentage
        } : null
      }));
    };

    window.addEventListener('profileCompletionUpdated', handleProfileCompletionUpdate);

    return () => {
      window.removeEventListener('profileCompletionUpdated', handleProfileCompletionUpdate);
    };
  }, [data, user]);

  useEffect(() => {
    if (searchParams.get('tab') !== 'profile') return;
    setActiveTab(0);
    const timer = window.setTimeout(() => {
      document.getElementById('profile-edit-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchParams]);

  useEffect(() => {
    const loadEducationSummary = async () => {
      if (!dashboardData.alumni?.id) return;
      try {
        const items = await loadEducationHistory(dashboardData.alumni.id);
        setEducationSummary(
          formatEducationSummary(items, {
            id: dashboardData.alumni.id,
            department: dashboardData.alumni.department,
            graduation_year: dashboardData.alumni.graduation_year,
            degree: dashboardData.alumni.degree,
            faculty: dashboardData.alumni.faculty,
          })
        );
      } catch (error) {
        console.error('Error loading education summary:', error);
        setEducationSummary(
          formatEducationSummary([], {
            department: dashboardData.alumni.department,
            graduation_year: dashboardData.alumni.graduation_year,
            degree: dashboardData.alumni.degree,
          })
        );
      }
    };

    loadEducationSummary();
  }, [dashboardData.alumni?.id, dashboardData.alumni?.department, dashboardData.alumni?.graduation_year, dashboardData.alumni?.degree]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
      case 'approved':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'pending':
      case 'in_progress':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'rejected':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'approved':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'pending':
      case 'in_progress':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'rejected':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getDocumentStatusColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'requires_update':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Tamamlandı';
      case 'approved':
      case 'verified':
        return 'Onaylandı';
      case 'pending':
        return 'Beklemede';
      case 'in_progress':
        return 'Devam Ediyor';
      case 'rejected':
        return 'Reddedildi';
      case 'under_review':
        return 'İnceleniyor';
      case 'requires_update':
        return 'Güncelleme Gerekli';
      default:
        return 'Bilinmiyor';
    }
  };

  const handleDocumentView = async (document: ApplicationDocument) => {
    try {
      console.log('👀 Viewing document:', document.document_name);
      const { data, error } = await supabase.storage
        .from('graduation-documents')
        .createSignedUrl(document.file_path, 3600);

      if (error) {
        console.error('❌ Storage error:', error);
        alert(`Belge görüntülenirken hata: ${error.message}`);
        return;
      }

      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank');
      } else {
        alert('Belge URL oluşturulamadı.');
      }
    } catch (error) {
      console.error('Error viewing document:', error);
      alert('Belge görüntülenirken hata oluştu.');
    }
  };

  const handleDocumentDownload = async (doc: ApplicationDocument) => {
    try {
      console.log('💾 Downloading document:', doc.document_name);
      const { data, error } = await supabase.storage
        .from('graduation-documents')
        .download(doc.file_path);

      if (error) {
        console.error('❌ Download error:', error);
        alert(`Belge indirilemedi: ${error.message}`);
        return;
      }

      if (data) {
        const url = URL.createObjectURL(data);
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.document_name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        alert('Belge verisi alınamadı.');
      }
    } catch (error) {
      console.error('Error downloading document:', error);
      alert('Belge indirilirken hata oluştu.');
    }
  };


  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600" />
          <p className="text-sm text-gray-500">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  const renderOverviewTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Üyelik Durumu</p>
              <p className="mt-1 text-xl font-bold text-secondary-500">
                {getStatusText(dashboardData.alumni?.admin_approval_status || '')}
              </p>
            </div>
            <div className="rounded-lg bg-primary-50 p-2.5">
              {getStatusIcon(dashboardData.alumni?.admin_approval_status || '')}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Profil Tamamlama</p>
              <p className="mt-1 text-xl font-bold text-secondary-500">
                {dashboardData.alumni?.profile_completion_percentage || 0}%
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-primary-600 transition-all duration-300"
                  style={{ width: `${dashboardData.alumni?.profile_completion_percentage || 0}%` }}
                />
              </div>
            </div>
            <div className="rounded-lg bg-secondary-50 p-2.5">
              <TrendingUp className="h-5 w-5 text-secondary-500" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Üye ID</p>
              <p className="mt-1 text-xl font-bold text-secondary-500">
                {dashboardData.alumni?.member_id || 'N/A'}
              </p>
            </div>
            <div className="rounded-lg bg-accent-50 p-2.5">
              <Users className="h-5 w-5 text-accent-600" />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Aidat Durumu</p>
              <p className="mt-1 text-lg font-bold text-secondary-500">
                {duesInfo?.hasAccessRestriction ? 'Ödeme Gerekli' : 'Güncel'}
              </p>
              {duesInfo?.overdueYears && duesInfo.overdueYears.length > 0 && (
                <p className="mt-1 text-xs text-gray-500">
                  {duesInfo.overdueYears.length} yıl gecikme: {duesInfo.overdueYears.join(', ')}
                </p>
              )}
              {duesInfo?.currentYearStatus === 'pending' && (
                <p className="mt-1 text-xs text-gray-500">Ödemeniz onay bekliyor</p>
              )}
            </div>
            <div className={`rounded-lg p-2.5 ${duesInfo?.hasAccessRestriction ? 'bg-red-50' : 'bg-green-50'}`}>
              <CreditCard className={`h-5 w-5 ${duesInfo?.hasAccessRestriction ? 'text-red-600' : 'text-green-600'}`} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (duesInfo?.hasAccessRestriction) {
                triggerPaymentPopup();
              } else {
                setActiveTab(3);
              }
            }}
            className="mt-4 w-full rounded-full border border-primary-600 px-4 py-2 text-sm font-semibold text-primary-600 transition-colors hover:bg-primary-600 hover:text-white"
          >
            {duesInfo?.hasAccessRestriction ? 'Ödeme Yap' : 'Aidat Bilgilerine Git'}
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-6 py-4">
          <h3 className="text-base font-semibold text-secondary-500">Eğitim Özeti</h3>
        </div>
        <div className="flex items-start gap-3 p-6">
          <div className="rounded-lg bg-primary-50 p-2.5">
            <GraduationCap className="h-5 w-5 text-primary-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">{educationSummary}</p>
            <p className="mt-1 text-sm text-gray-500">
              Detaylı düzenleme için aşağıdaki profil bölümünü kullanın.
            </p>
          </div>
        </div>
      </div>

      {dashboardData.alumni?.admin_approval_status === 'approved' ? (
        <ProfileEdit embedded initialSection={profileInitialSection} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="p-6">
            <div className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100 text-yellow-600">
                <Clock className="h-8 w-8" />
              </div>
              <h3 className="mb-2 text-lg font-medium text-gray-900">Profil Düzenleme Kilitli</h3>
              <p className="mx-auto max-w-md text-gray-600">
                Profil düzenleme özellikleri, üyeliğiniz yöneticiler tarafından onaylandıktan sonra kullanılabilir olacaktır.
              </p>
              <div className={`mt-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 ${getStatusColor(dashboardData.alumni?.admin_approval_status || '')}`}>
                {getStatusIcon(dashboardData.alumni?.admin_approval_status || '')}
                <span className="font-medium">Durum: {getStatusText(dashboardData.alumni?.admin_approval_status || '')}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderDocumentsTab = () => (
    <div className="space-y-6">
      {/* CV Management Section */}
      <CVManagement />
      
      {/* Onboarding Documents Section */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-6 py-4">
          <h3 className="text-base font-semibold text-secondary-500">Onboarding Belgeleri</h3>
        </div>
        <div className="p-6">
          {dashboardData.documents.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {dashboardData.documents
                  .filter((doc, index, arr) => arr.findIndex(d => d.id === doc.id) === index)
                  .map((doc) => (
                    <div
                      key={doc.id}
                      className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                          <FileText className="h-5 w-5" />
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDocumentStatusColor(doc.verification_status)}`}>
                          {getStatusText(doc.verification_status)}
                        </span>
                      </div>
                      
                      <h4 className="font-medium text-gray-900 mb-2 line-clamp-2">
                        {doc.document_name}
                      </h4>
                      
                      <div className="space-y-1 text-sm text-gray-500 mb-4">
                        <p>Tür: {doc.document_type === 'membershipForm' ? 'Üyelik Formu' : 
                                doc.document_type === 'diplomaDocument' ? 'Mezuniyet Belgesi' : 
                                doc.document_type}</p>
                        <p>Boyut: {doc.file_size ? Math.round(doc.file_size / 1024) + ' KB' : 'Bilinmiyor'}</p>
                        <p>Yüklenme: {new Date(doc.upload_date).toLocaleDateString('tr-TR')}</p>
                        {doc.verified_at && (
                          <p>Onaylanma: {new Date(doc.verified_at).toLocaleDateString('tr-TR')}</p>
                        )}
                      </div>

                      {doc.rejection_reason && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                          <p className="text-sm text-red-700">
                            <strong>Ret Nedeni:</strong> {doc.rejection_reason}
                          </p>
                        </div>
                      )}

                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleDocumentView(doc)}
                          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                          Görüntüle
                        </button>
                        <button
                          onClick={() => handleDocumentDownload(doc)}
                          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          İndir
                        </button>
                      </div>
                    </div>
                  ))}
              </div>

              {/* Document Statistics */}
              <div className="mt-6 pt-6 border-t border-gray-200">
                <h4 className="text-sm font-semibold text-gray-900 mb-4">İstatistikler</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{dashboardData.documents.length}</p>
                    <p className="text-sm text-gray-600">Toplam Belge</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">
                      {dashboardData.documents.filter(doc => doc.verification_status === 'verified').length}
                    </p>
                    <p className="text-sm text-gray-600">Onaylandı</p>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-lg">
                    <p className="text-2xl font-bold text-yellow-600">
                      {dashboardData.documents.filter(doc => doc.verification_status === 'pending').length}
                    </p>
                    <p className="text-sm text-gray-600">Beklemede</p>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <p className="text-2xl font-bold text-red-600">
                      {dashboardData.documents.filter(doc => doc.verification_status === 'rejected').length}
                    </p>
                    <p className="text-sm text-gray-600">Reddedildi</p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-gray-900 mb-2">Onboarding Belgesi Bulunamadı</h4>
              <p className="text-gray-600">Henüz onboarding sürecinden belge bulunmamaktadır.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderJobPostingsTab = () => {
    // Check if user has overdue payments first
    if (!duesInfo.isActive || duesInfo.hasOverduePayment) {
      return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6">
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <CreditCard className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Aidat Ödemeniz Gerekli</h3>
              <p className="text-gray-600 max-w-md mx-auto mb-4">
                İş ilanlarına erişmek için aidat borcunuzu ödemeniz gerekmektedir.
              </p>
              <div className="max-w-lg mx-auto mb-4 text-left">
                <DuesTariffInfo variant="banner" bannerTone="neutral" />
              </div>
              <button
                onClick={triggerPaymentPopup}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium"
              >
                Aidat Ödemesi Yap
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Only show if user is approved
    if (dashboardData.alumni?.admin_approval_status !== 'approved') {
      return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6">
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">İş İlanları Kilitli</h3>
              <p className="text-gray-600 max-w-md mx-auto">
                İş ilanı oluşturma ve yönetme özellikleri, üyeliğiniz yöneticiler tarafından onaylandıktan sonra kullanılabilir olacaktır.
              </p>
              <div className={`inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-full border ${getStatusColor(dashboardData.alumni?.admin_approval_status || '')}`}>
                {getStatusIcon(dashboardData.alumni?.admin_approval_status || '')}
                <span className="font-medium">Durum: {getStatusText(dashboardData.alumni?.admin_approval_status || '')}</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return <JobPostingsManagement userId={user?.id} />;
  };

  const renderDuesStatusTab = () => {
    return (
      <div className="space-y-6">
        <DuesStatus />
      </div>
    );
  };

  // Aidat durumu kontrolü
  const hasDuesRestriction = duesInfo.hasOverduePayment || !duesInfo.currentYearPaid || !duesInfo.isActive;

  const sectionTabs = [
    { id: 0, name: 'Genel Bakış' },
    { id: 1, name: 'Belgeler' },
    { id: 2, name: 'İş İlanları' },
    { id: 3, name: 'Aidat' },
    { id: 4, name: 'Markalarım' },
  ];

  const statusBadge = (
    <>
      {hasDuesRestriction && (
        <div className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-red-700">
          <AlertCircle className="h-3.5 w-3.5" />
          <span className="text-xs font-medium">Erişim Kısıtlı</span>
        </div>
      )}
      <div className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 ${getStatusColor(dashboardData.alumni?.admin_approval_status || '')}`}>
        {getStatusIcon(dashboardData.alumni?.admin_approval_status || '')}
        <span className="text-xs font-medium">{getStatusText(dashboardData.alumni?.admin_approval_status || '')}</span>
      </div>
    </>
  );

  return (
    <div>
      {hasDuesRestriction && (
        <div className="mb-6 -mx-4 border-b border-primary-700 bg-gradient-to-r from-primary-600 to-primary-700 text-white sm:-mx-6 lg:-mx-8">
          <div className="px-4 py-3 sm:px-6 lg:px-8 space-y-3">
            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-semibold">Aidat Ödemeniz Bekleniyor</p>
                  <p className="text-sm text-red-100">
                    {duesInfo.overdueYears?.length > 0
                      ? `${duesInfo.overdueYears.join(', ')} yıllarına ait aidat borcunuz bulunmaktadır.`
                      : `${new Date().getFullYear()} yılı aidat ödemeniz bekleniyor.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={triggerPaymentPopup}
                className="whitespace-nowrap rounded-full bg-white px-6 py-2 text-sm font-semibold text-primary-600 transition-colors hover:bg-red-50"
              >
                Ödeme Yap →
              </button>
            </div>
            <DuesTariffInfo variant="onDark" />
          </div>
        </div>
      )}

      <div className="-mx-4 mb-8 border-b border-gray-200 bg-white sm:-mx-6 lg:-mx-8">
        <div className="px-4 sm:px-6 lg:px-8">
          <DashboardTabNav
            tabs={sectionTabs.map((tab) => ({ id: tab.id, label: tab.name }))}
            activeId={activeTab}
            onChange={(id) => setActiveTab(Number(id))}
            variant="section"
            trailing={statusBadge}
          />
        </div>
      </div>

      <div>
        {/* PaymentWarning her zaman render edilir; banner sadece Overview'da gösterilir.
            Diğer tab'larda ise sadece popup açma yetkisi sağlar (üst banner ve kart butonları için). */}
        {hasDuesRestriction && (
          <PaymentWarning
            duesInfo={duesInfo}
            onPaymentConfirmed={refreshDuesStatus}
            externalOpenNonce={paymentPopupNonce}
            hideBanner={activeTab !== 0}
          />
        )}

        {activeTab === 0 && renderOverviewTab()}
        {activeTab === 1 && renderDocumentsTab()}
        {activeTab === 2 && renderJobPostingsTab()}
        {activeTab === 3 && (
          <div className="space-y-6">
            {hasDuesRestriction && (
              <div className="bg-gradient-to-r from-orange-50 to-red-50 border-2 border-orange-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <CreditCard className="w-6 h-6 text-orange-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Aidat Ödemeniz Bekleniyor</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      Aidat borcunuzu ödemek için "Ödeme Yap" butonuna tıklayın. Ödeme bilgileri ve dekont yükleme alanı popup'ta açılacaktır.
                    </p>
                    <div className="mt-3 max-w-xl">
                      <DuesTariffInfo variant="banner" bannerTone="neutral" />
                    </div>
                  </div>
                </div>
                <button
                  onClick={triggerPaymentPopup}
                  className="inline-flex items-center gap-2 rounded-full bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
                >
                  <CreditCard className="w-4 h-4" />
                  Ödeme Yap
                </button>
              </div>
            )}
            <DuesStatus />
          </div>
        )}
        {activeTab === 4 && <MyBrandsManagement />}
      </div>
    </div>
  );
};

export default UniversalDashboard;