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
  Briefcase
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
    if (userRole === 'alumni') {
      fetchAlumniDashboardData();
    } else if (userRole === 'admin') {
      setActiveTab('admin');
      fetchAlumniDashboardData(); // Admin users should also have access to alumni data
    } else if (userRole === 'moderator') {
      setActiveTab('moderation');
      fetchAlumniDashboardData(); // Moderator users should also have access to alumni data
    }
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
      {/* Dashboard Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900">
            Dashboard
          </h1>
          <p className="text-gray-600">
            {userRole === 'admin' && 'Tam yönetici erişimi - Tüm sistem bileşenlerine erişim'}
            {userRole === 'moderator' && 'Moderasyon ve mezun yönetimi erişimi'}
            {userRole === 'alumni' && 'Kişisel mezun profili ve topluluk erişimi'}
            {userRole === 'student' && 'Öğrenci erişimi'}
          </p>
        </div>
      </div>

      {/* Role-based Tab Navigation */}
      {availableTabs.length > 1 && (
        <div className="bg-white shadow-sm">
          <div className="px-6">
            <nav className="flex space-x-8">
              {availableTabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                      activeTab === tab.id
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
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
  const { profile } = useAuthStore();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => {
    // Check for tab query parameter
    const tabParam = searchParams.get('tab');
    if (tabParam === 'profile') return 3; // Profile Edit tab
    return 0; // Default to Overview
  });
  const [isEditing, setIsEditing] = useState(false);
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

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Tamamlandı';
      case 'approved':
        return 'Onaylandı';
      case 'pending':
        return 'Beklemede';
      case 'in_progress':
        return 'Devam Ediyor';
      case 'rejected':
        return 'Reddedildi';
      case 'under_review':
        return 'İnceleniyor';
      default:
        return 'Bilinmiyor';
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderOnboardingTab = () => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-blue-600" />
          Onboarding Adımları
        </h3>
      </div>
      <div className="p-6">
        <div className="space-y-4">
          {dashboardData.onboardingSteps.length > 0 ? (
            dashboardData.onboardingSteps.map((step) => (
              <div
                key={step.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    step.is_completed ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
                  }`}>
                    {step.is_completed ? <CheckCircle className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">{step.step_name}</h4>
                    <p className="text-sm text-gray-500">Adım {step.step_order}</p>
                  </div>
                </div>
                <div className="flex items-center">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    step.is_completed 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {step.is_completed ? 'Tamamlandı' : 'Beklemede'}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-gray-900 mb-2">Onboarding Tamamlandı</h4>
              <p className="text-gray-600">Tüm onboarding adımlarınız başarıyla tamamlanmıştır.</p>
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
            <FileText className="w-5 h-5 text-blue-600" />
            Onboarding Belgeleri
          </h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {dashboardData.documents.length > 0 ? (
              dashboardData.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">{doc.document_name}</h4>
                      <p className="text-sm text-gray-500">
                        {doc.document_type === 'membershipForm' ? 'Üyelik Formu' : 
                         doc.document_type === 'diplomaDocument' ? 'Mezuniyet Belgesi' : 
                         doc.document_type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      doc.verification_status === 'verified' ? 'bg-green-100 text-green-800' :
                      doc.verification_status === 'rejected' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {getStatusText(doc.verification_status)}
                    </span>
                  </div>
                </div>
              ))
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Alumni Dashboard</h1>
                <p className="text-gray-600 mt-1">Hoş geldiniz, {dashboardData.alumni?.first_name}!</p>
              </div>
              <div className="flex items-center gap-4">
                <div className={`flex items-center gap-2 px-4 py-2 rounded-full border ${getStatusColor(dashboardData.alumni?.admin_approval_status || '')}`}>
                  {getStatusIcon(dashboardData.alumni?.admin_approval_status || '')}
                  <span className="font-medium">{getStatusText(dashboardData.alumni?.admin_approval_status || '')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {[
              { id: 0, name: 'Genel Bakış', icon: Eye },
              { id: 1, name: 'Onboarding', icon: CheckCircle },
              { id: 2, name: 'Belgeler', icon: FileText },
              { id: 3, name: 'Profil Düzenle', icon: Edit3 },
              { id: 4, name: 'İş İlanları', icon: Briefcase }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors`}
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
        {activeTab === 0 && renderOverviewTab()}
        {activeTab === 1 && renderOnboardingTab()}
        {activeTab === 2 && renderDocumentsTab()}
        {activeTab === 3 && renderProfileCompletionTab()}
        {activeTab === 4 && renderJobPostingsTab()}
      </div>
    </div>
  );
};

export default UniversalDashboard;