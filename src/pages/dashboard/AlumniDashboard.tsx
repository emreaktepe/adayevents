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
import CVManagement from '../../components/alumni/CVManagement';
import DuesStatus from '../../components/alumni/DuesStatus';
import PaymentWarning from '../../components/dues/PaymentWarning';
import DuesTariffInfo from '../../components/dues/DuesTariffInfo';
import { useDuesStatus } from '../../hooks/useDuesStatus.tsx';
import { Alumni, OnboardingStep, ApplicationDocument, Achievement, ProfileFormData } from '../../types/alumni';

import { 
  User, 
  Mail, 
  Phone, 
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
  Edit3,
  Save,
  X,
  Shield,
  Settings,
  BarChart3,
  MessageSquare,
  Briefcase,
  CreditCard,
  Download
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
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header removed for cleaner UI; navigation tabs provide context */}

      {/* Role-based Tab Navigation */}
      {availableTabs.length > 1 && (
        <div className="bg-white border-b border-gray-200">
          <div className="px-6">
            <nav className="flex flex-wrap gap-2 py-3">
              {availableTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'text-gray-600 hover:bg-gray-50 border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Tab Content */}
      <div className="px-6">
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
  const [activeTab, setActiveTab] = useState(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'profile') return 1; // Profil (Genel Bakış'tan sonra)
    return 0; // Genel Bakış
  });
  const [isEditing, setIsEditing] = useState(false);
  // "Ödeme Yap" / "Aidat Bilgilerine Git" butonlarından PaymentWarning popup'ını
  // dashboard'un herhangi bir yerinden tetiklemek için kullanılan sayaç (nonce).
  // Boolean yerine sayaç kullanıyoruz ki aynı butona tekrar tekrar basılırsa
  // PaymentWarning içindeki useEffect her seferinde tetiklensin.
  const [paymentPopupNonce, setPaymentPopupNonce] = useState(0);
  const triggerPaymentPopup = () => setPaymentPopupNonce((n) => n + 1);
  const [dashboardData, setDashboardData] = useState<DashboardData>(data);
  const [formData, setFormData] = useState<ProfileFormData>({
    first_name: '',
    last_name: '',
    phone_number: '',
    email: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDashboardData(data);
    if (data.alumni) {
      setFormData({
        first_name: data.alumni.first_name,
        last_name: data.alumni.last_name,
        phone_number: data.alumni.phone_number || '',
        email: user?.email || '',
        onboarding_status: data.alumni.onboarding_status,
        admin_approval_status: data.alumni.admin_approval_status
      });
    }
    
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !dashboardData.alumni) return;

    try {
      const { error } = await supabase
        .from('alumni')
        .update({
          first_name: formData.first_name,
          last_name: formData.last_name,
          phone_number: formData.phone_number
        })
        .eq('user_id', user.id);

      if (!error) {
        setIsEditing(false);
        // Refresh data
        window.location.reload();
      }
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  };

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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  const renderOverviewTab = () => (
    <div className="space-y-6">
      
      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Üyelik Durumu</p>
              <p className="text-2xl font-bold">{getStatusText(dashboardData.alumni?.admin_approval_status || '')}</p>
            </div>
            <div className="bg-blue-400 bg-opacity-30 rounded-lg p-3">
              {getStatusIcon(dashboardData.alumni?.admin_approval_status || '')}
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Profil Tamamlama</p>
              <p className="text-2xl font-bold">{dashboardData.alumni?.profile_completion_percentage || 0}%</p>
            </div>
            <div className="bg-green-400 bg-opacity-30 rounded-lg p-3">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4">
            <div className="bg-green-400 bg-opacity-30 rounded-full h-2">
              <div
                className="bg-white rounded-full h-2 transition-all duration-300"
                style={{ width: `${dashboardData.alumni?.profile_completion_percentage || 0}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Üye ID</p>
              <p className="text-2xl font-bold">{dashboardData.alumni?.member_id || 'N/A'}</p>
            </div>
            <div className="bg-purple-400 bg-opacity-30 rounded-lg p-3">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className={`bg-gradient-to-r ${
          duesInfo?.hasAccessRestriction ? 'from-red-500 to-red-600' :
          'from-green-500 to-green-600'
        } rounded-xl p-6 text-white`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white text-opacity-90 text-sm font-medium">Aidat Durumu</p>
              <p className="text-xl font-bold">
                {duesInfo?.hasAccessRestriction ? 'Ödeme Gerekli' : 'Güncel'}
              </p>
              {duesInfo?.overdueYears && duesInfo.overdueYears.length > 0 && (
                <p className="text-sm text-white text-opacity-90 mt-1">
                  {duesInfo.overdueYears.length} yıl gecikme: {duesInfo.overdueYears.join(', ')}
                </p>
              )}
              {duesInfo?.currentYearStatus === 'pending' && (
                <p className="text-sm text-white text-opacity-90 mt-1">
                  Ödemeniz onay bekliyor
                </p>
              )}
            </div>
            <div className={`${
              duesInfo?.hasAccessRestriction ? 'bg-red-400' : 'bg-green-400'
            } bg-opacity-30 rounded-lg p-3`}>
              <CreditCard className="w-6 h-6" />
            </div>
          </div>
          <button
            onClick={() => {
              if (duesInfo?.hasAccessRestriction) {
                triggerPaymentPopup();
              } else {
                setActiveTab(4);
              }
            }}
            className="mt-3 w-full bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg py-2 px-4 text-sm font-medium transition-colors"
          >
            {duesInfo?.hasAccessRestriction ? 'Ödeme Yap' : 'Aidat Bilgilerine Git'}
          </button>
        </div>
      </div>

      {/* Profile Information Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              Profil Bilgileri
            </h3>
            <button
              onClick={() => setIsEditing(!isEditing)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                isEditing
                  ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {isEditing ? (
                <>
                  <X className="w-4 h-4" />
                  İptal
                </>
              ) : (
                <>
                  <Edit3 className="w-4 h-4" />
                  Düzenle
                </>
              )}
            </button>
          </div>
        </div>

        <div className="p-6">
          {isEditing ? (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Ad</label>
                  <input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Soyad</label>
                  <input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Telefon</label>
                  <input
                    type="tel"
                    name="phone_number"
                    value={formData.phone_number}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                  <Save className="w-4 h-4" />
                  Kaydet
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Ad Soyad</p>
                    <p className="font-medium text-gray-900">{dashboardData.alumni?.first_name} {dashboardData.alumni?.last_name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Email</p>
                    <p className="font-medium text-gray-900">{formData.email || 'Belirtilmemiş'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Telefon</p>
                    <p className="font-medium text-gray-900">{dashboardData.alumni?.phone_number || 'Belirtilmemiş'}</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <GraduationCap className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Bölüm</p>
                    <p className="font-medium text-gray-900">{dashboardData.alumni?.department || 'Belirtilmemiş'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Mezuniyet Yılı</p>
                    <p className="font-medium text-gray-900">{dashboardData.alumni?.graduation_year || 'Belirtilmemiş'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Building className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Üyelik Türü</p>
                    <p className="font-medium text-gray-900">{dashboardData.alumni?.membership_type || 'Belirtilmemiş'}</p>
                  </div>
                </div>
                {(userRole === 'admin' || userRole === 'moderator') && (dashboardData.alumni as any)?.reference_member_ids && (
                  <div className="flex items-start gap-3">
                    <Users className="w-5 h-5 text-gray-400 mt-1" />
                    <div>
                      <p className="text-sm text-gray-500">Referanslar</p>
                      <div className="flex flex-wrap gap-2">
                        {(() => {
                          let refs: string[] = [];
                          const raw: any = (dashboardData.alumni as any).reference_member_ids;
                          try { if (Array.isArray(raw)) refs = raw; else refs = JSON.parse(raw); } catch (e) { if (typeof raw === 'string') refs = raw.split(',').map((s: string) => s.trim()).filter(Boolean); }
                          return refs.map((ref: string, idx: number) => (
                            <a key={idx} href={`/alumni/view/${ref}`} target="_blank" rel="noreferrer" className="px-2 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">#{ref}</a>
                          ));
                        })()}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderDocumentsTab = () => (
    <div className="space-y-6">
      {/* CV Management Section */}
      <CVManagement />
      
      {/* Onboarding Documents Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            Onboarding Belgeleri
          </h3>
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
                        <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                          <FileText className="w-5 h-5" />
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

  const renderProfileCompletionTab = () => {
    // Only show if user is approved
    if (dashboardData.alumni?.admin_approval_status !== 'approved') {
      return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6">
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Profil Düzenleme Kilitli</h3>
              <p className="text-gray-600 max-w-md mx-auto">
                Profil düzenleme özellikleri, üyeliğiniz yöneticiler tarafından onaylandıktan sonra kullanılabilir olacaktır.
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

    return <ProfileEdit />;
  };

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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Aidat Uyarı Banner - En üstte sabit */}
      {hasDuesRestriction && (
        <div className="bg-gradient-to-r from-red-600 to-red-700 text-white sticky top-16 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 space-y-3">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold">Aidat Ödemeniz Bekleniyor</p>
                  <p className="text-sm text-red-100">
                    {duesInfo.overdueYears?.length > 0 
                      ? `${duesInfo.overdueYears.join(', ')} yıllarına ait aidat borcunuz bulunmaktadır.`
                      : `${new Date().getFullYear()} yılı aidat ödemeniz bekleniyor.`
                    }
                  </p>
                </div>
              </div>
              <button
                onClick={triggerPaymentPopup}
                className="bg-white text-red-600 hover:bg-red-50 px-6 py-2 rounded-lg font-bold text-sm transition-colors whitespace-nowrap"
              >
                Ödeme Yap →
              </button>
            </div>
            <DuesTariffInfo variant="onDark" />
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-3 flex items-center justify-end gap-3">
            {hasDuesRestriction && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-100 text-red-700 border border-red-200">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm font-medium">Erişim Kısıtlı</span>
              </div>
            )}
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full border ${getStatusColor(dashboardData.alumni?.admin_approval_status || '')}`}>
              {getStatusIcon(dashboardData.alumni?.admin_approval_status || '')}
              <span className="font-medium">{getStatusText(dashboardData.alumni?.admin_approval_status || '')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-2 py-3 overflow-x-auto flex-nowrap sm:flex-wrap pb-2 sm:pb-3 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[
              { id: 0, name: 'Genel Bakış', icon: Eye },
              { id: 1, name: 'Profil', icon: Edit3 },
              { id: 2, name: 'Belgeler', icon: FileText },
              { id: 3, name: 'İş İlanları', icon: Briefcase },
              { id: 4, name: 'Aidat', icon: CreditCard }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                type="button"
                className={`flex shrink-0 items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap touch-manipulation ${
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'text-gray-600 hover:bg-gray-50 border border-transparent'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
        {activeTab === 1 && renderProfileCompletionTab()}
        {activeTab === 2 && renderDocumentsTab()}
        {activeTab === 3 && renderJobPostingsTab()}
        {activeTab === 4 && (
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
                  className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-3 rounded-lg font-semibold text-sm whitespace-nowrap flex items-center gap-2 shadow-md"
                >
                  <CreditCard className="w-4 h-4" />
                  Ödeme Yap
                </button>
              </div>
            )}
            <DuesStatus />
          </div>
        )}
      </div>
    </div>
  );
};

export default UniversalDashboard;