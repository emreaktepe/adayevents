import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import JobCreateFormSimple from '../jobs/JobCreateFormSimple';
import { downloadCV, previewCV, getFileIcon } from '../../utils/cvUtils';
import { 
  Briefcase, 
  Plus, 
  Eye, 
  Edit3, 
  Trash2, 
  Clock, 
  CheckCircle, 
  XCircle,
  Users,
  MapPin,
  Calendar,
  DollarSign,
  Filter,
  Search,
  MoreVertical,
  ExternalLink,
  Mail,
  Phone,
  FileText,
  TrendingUp,
  AlertCircle,
  Building,
  Download
} from 'lucide-react';

interface JobPosting {
  id: string;
  title: string;
  company: string;
  description: string;
  location: string;
  work_type: string;
  experience_level: string;
  salary_min?: number;
  salary_max?: number;
  currency: string;
  status: string;
  featured: boolean;
  application_count: number;
  view_count: number;
  created_at: string;
  application_deadline?: string;
  application_email?: string;
}

interface JobApplication {
  id: string;
  job_id: string;
  user_id: string;
  cover_letter?: string;
  contact_email: string;
  contact_phone?: string;
  cv_file_path?: string;
  status: string;
  applied_at: string;
  job_postings?: {
    title: string;
  };
  users?: {
    email: string;
  };
}

interface JobPostingsManagementProps {
  userId?: string;
}

const JobPostingsManagement: React.FC<JobPostingsManagementProps> = ({ userId }) => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'jobs' | 'applications' | 'create'>('jobs');
  const [jobPostings, setJobPostings] = useState<JobPosting[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [stats, setStats] = useState({
    total_jobs: 0,
    pending_jobs: 0,
    active_jobs: 0,
    total_applications: 0
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedJob, setSelectedJob] = useState<JobPosting | null>(null);
  const [showApplications, setShowApplications] = useState(false);

  useEffect(() => {
    if (user) {
      setLoading(true);
      Promise.all([
        fetchJobPostings(),
        fetchApplications()
      ]).finally(() => {
        setLoading(false);
      });
    }
  }, [user]);

  const fetchJobPostings = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('job_postings')
        .select('*')
        .eq('posted_by', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching job postings:', error);
        throw error;
      }

      setJobPostings(data || []);
      
      // Calculate stats
      const total = data?.length || 0;
      const pending = data?.filter(job => job.status === 'pending_approval').length || 0;
      const active = data?.filter(job => job.status === 'active').length || 0;
      
      setStats(prev => ({
        ...prev,
        total_jobs: total,
        pending_jobs: pending,
        active_jobs: active
      }));
    } catch (error) {
      console.error('Error fetching job postings:', error);
    }
  };

  const fetchApplications = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('job_applications')
        .select(`
          *,
          job_postings!inner(title, posted_by),
          users(email)
        `)
        .eq('job_postings.posted_by', user.id)
        .order('applied_at', { ascending: false });

      if (error) throw error;

      setApplications(data || []);
      setStats(prev => ({
        ...prev,
        total_applications: data?.length || 0
      }));
    } catch (error) {
      console.error('Error fetching applications:', error);
    }
  };

  const handleStatusChange = async (jobId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('job_postings')
        .update({ status: newStatus })
        .eq('id', jobId);

      if (error) throw error;
      
      fetchJobPostings();
      alert('İlan durumu güncellendi!');
    } catch (error) {
      console.error('Error updating job status:', error);
      alert('Durum güncellenirken hata oluştu.');
    }
  };

  const handleApplicationStatusChange = async (applicationId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('job_applications')
        .update({ status: newStatus })
        .eq('id', applicationId);

      if (error) throw error;
      
      fetchApplications();
      alert('Başvuru durumu güncellendi!');
    } catch (error) {
      console.error('Error updating application status:', error);
      alert('Başvuru durumu güncellenirken hata oluştu.');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'pending_approval':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'rejected':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'inactive':
        return <AlertCircle className="w-4 h-4 text-gray-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Aktif';
      case 'pending_approval': return 'Onay Bekliyor';
      case 'rejected': return 'Reddedildi';
      case 'inactive': return 'Pasif';
      case 'draft': return 'Taslak';
      case 'pending': return 'Bekliyor';
      case 'reviewed': return 'İncelendi';
      case 'accepted': return 'Kabul Edildi';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'accepted':
        return 'bg-green-100 text-green-800';
      case 'pending_approval':
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'reviewed':
        return 'bg-blue-100 text-blue-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredJobs = jobPostings.filter(job => {
    const matchesSearch = searchTerm === '' || 
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || job.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Toplam İlanlar</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total_jobs}</p>
            </div>
            <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Briefcase className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Onay Bekleyen</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.pending_jobs}</p>
            </div>
            <div className="h-12 w-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <Clock className="h-6 w-6 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Aktif İlanlar</p>
              <p className="text-2xl font-bold text-green-600">{stats.active_jobs}</p>
            </div>
            <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Toplam Başvuru</p>
              <p className="text-2xl font-bold text-purple-600">{stats.total_applications}</p>
            </div>
            <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <Users className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveTab('jobs')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'jobs'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              İş İlanlarım
            </button>
            <button
              onClick={() => setActiveTab('applications')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'applications'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Başvurular
            </button>
            <button
              onClick={() => setActiveTab('create')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'create'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Plus className="w-4 h-4 inline mr-1" />
              Yeni İlan
            </button>
          </nav>
        </div>

        <div className="p-6">
          {/* Job Listings Tab */}
          {activeTab === 'jobs' && (
            <div className="space-y-6">


              {/* Search and Filter */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="İş ilanı ara..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
                <div className="sm:w-48">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">Tüm Durumlar</option>
                    <option value="active">Aktif</option>
                    <option value="pending_approval">Onay Bekleyen</option>
                    <option value="rejected">Reddedilen</option>
                    <option value="inactive">Pasif</option>
                  </select>
                </div>
              </div>

              {/* Job Listings */}
              <div className="space-y-4">
                {jobPostings.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <Briefcase className="mx-auto h-16 w-16 text-gray-400" />
                    <h3 className="mt-4 text-lg font-medium text-gray-900">
                      Henüz iş ilanınız bulunmuyor
                    </h3>
                    <p className="mt-2 text-sm text-gray-500 max-w-md mx-auto">
                      İş dünyasından fırsatları paylaşmaya başlayın. İlk iş ilanınızı oluşturun ve 
                      BILGI mezun topluluğuyla buluşturun.
                    </p>
                    <div className="mt-6">
                      <button
                        onClick={() => setActiveTab('create')}
                        className="inline-flex items-center px-6 py-3 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        <Plus className="w-5 h-5 mr-2" />
                        İlk İlanımı Oluştur
                      </button>
                    </div>
                    <div className="mt-4 text-xs text-gray-400">
                      💡 İpucu: İlanlarınız admin onayından sonra yayına alınır
                    </div>
                  </div>
                ) : filteredJobs.length === 0 ? (
                  <div className="text-center py-12">
                    <Search className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">
                      Arama kriterlerinize uygun ilan bulunamadı
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Arama terimini değiştirin veya filtreleri kaldırarak tekrar deneyin.
                    </p>
                    <div className="mt-4">
                      <button
                        onClick={() => {
                          setSearchTerm('');
                          setStatusFilter('all');
                        }}
                        className="text-blue-600 hover:text-blue-500 text-sm font-medium"
                      >
                        Filtreleri Temizle
                      </button>
                    </div>
                  </div>
                ) : (
                  filteredJobs.map((job) => (
                    <div key={job.id} className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-3">
                            <h3 className="text-lg font-semibold text-gray-900 truncate">
                              {job.title}
                            </h3>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
                              {getStatusIcon(job.status)}
                              <span className="ml-1">{getStatusText(job.status)}</span>
                            </span>
                            {job.featured && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                ⭐ Öne Çıkan
                              </span>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                            <div className="flex items-center">
                              <Building className="w-4 h-4 mr-2" />
                              {job.company}
                            </div>
                            <div className="flex items-center">
                              <MapPin className="w-4 h-4 mr-2" />
                              {job.location}
                            </div>
                            <div className="flex items-center">
                              <Calendar className="w-4 h-4 mr-2" />
                              {new Date(job.created_at).toLocaleDateString('tr-TR')}
                            </div>
                          </div>

                          {(job.salary_min || job.salary_max) && (
                            <div className="flex items-center mt-2 text-sm text-gray-600">
                              <DollarSign className="w-4 h-4 mr-2" />
                              {job.salary_min && job.salary_max 
                                ? `${job.salary_min.toLocaleString()} - ${job.salary_max.toLocaleString()} ${job.currency}`
                                : job.salary_min 
                                  ? `${job.salary_min.toLocaleString()}+ ${job.currency}`
                                  : job.salary_max
                                    ? `${job.salary_max.toLocaleString()} ${job.currency}'ye kadar`
                                    : ''
                              }
                            </div>
                          )}

                          <div className="flex items-center gap-6 mt-3 text-sm text-gray-500">
                            <div className="flex items-center">
                              <Eye className="w-4 h-4 mr-1" />
                              {job.view_count} görüntüleme
                            </div>
                            <div className="flex items-center">
                              <Users className="w-4 h-4 mr-1" />
                              {job.application_count} başvuru
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 ml-4">
                          <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <div className="relative">
                            <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Applications Tab */}
          {activeTab === 'applications' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">İlanlarıma Gelen Başvurular</h3>
                <p className="text-sm text-gray-500">
                  Toplam {applications.length} başvuru
                </p>
              </div>

              <div className="space-y-4">
                {applications.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                    <Users className="mx-auto h-16 w-16 text-gray-400" />
                    <h3 className="mt-4 text-lg font-medium text-gray-900">
                      Henüz başvuru almadınız
                    </h3>
                    <p className="mt-2 text-sm text-gray-500 max-w-md mx-auto">
                      {stats.total_jobs === 0 
                        ? "İş ilanı oluşturduktan sonra gelen başvurular burada görüntülenecek."
                        : "İlanlarınız yayında olduğunda başvuru gelmeye başlayacak. Sabırlı olun!"
                      }
                    </p>
                    {stats.total_jobs === 0 && (
                      <div className="mt-6">
                        <button
                          onClick={() => setActiveTab('create')}
                          className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          İlk İlanımı Oluştur
                        </button>
                      </div>
                    )}
                    <div className="mt-4 text-xs text-gray-400">
                      💡 İpucu: Aktif ilanlarınız ({stats.active_jobs}) başvuru alabilir
                    </div>
                  </div>
                ) : (
                  applications.map((application) => (
                    <div key={application.id} className="bg-gray-50 rounded-lg p-6 border border-gray-200">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h4 className="font-semibold text-gray-900">
                              {application.job_postings?.title}
                            </h4>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(application.status)}`}>
                              {getStatusText(application.status)}
                            </span>
                          </div>
                          
                          <div className="space-y-2 text-sm text-gray-600">
                            <div className="flex items-center">
                              <Mail className="w-4 h-4 mr-2" />
                              {application.contact_email}
                            </div>
                            {application.contact_phone && (
                              <div className="flex items-center">
                                <Phone className="w-4 h-4 mr-2" />
                                {application.contact_phone}
                              </div>
                            )}
                            <div className="flex items-center">
                              <Calendar className="w-4 h-4 mr-2" />
                              {new Date(application.applied_at).toLocaleDateString('tr-TR')}
                            </div>
                            {application.cv_file_path && (
                              <div className="flex items-center gap-2">
                                <FileText className="w-4 h-4" />
                                <span>CV: </span>
                                <span className="text-xs text-gray-500 font-mono">({application.cv_file_path})</span>
                                <button
                                  onClick={() => {
                                    console.log('Trying to preview CV:', application.cv_file_path);
                                    previewCV(application.cv_file_path!);
                                  }}
                                  className="text-blue-600 hover:text-blue-800 underline"
                                  title="CV'yi Görüntüle"
                                >
                                  {getFileIcon(application.cv_file_path!)} Görüntüle
                                </button>
                                <button
                                  onClick={() => {
                                    console.log('Trying to download CV:', application.cv_file_path);
                                    downloadCV(application.cv_file_path!, application.contact_email.split('@')[0]);
                                  }}
                                  className="ml-2 text-green-600 hover:text-green-800"
                                  title="CV'yi İndir"
                                >
                                  <Download className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>

                          {application.cover_letter && (
                            <div className="mt-3 p-3 bg-white rounded border border-gray-200">
                              <p className="text-sm text-gray-600 font-medium mb-1">Ön Yazı:</p>
                              <p className="text-sm text-gray-700">{application.cover_letter}</p>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 ml-4">
                          <select
                            value={application.status}
                            onChange={(e) => handleApplicationStatusChange(application.id, e.target.value)}
                            className="text-sm border border-gray-300 rounded px-3 py-1"
                          >
                            <option value="pending">Bekliyor</option>
                            <option value="reviewed">İncelendi</option>
                            <option value="accepted">Kabul Edildi</option>
                            <option value="rejected">Reddedildi</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Create Job Tab */}
          {activeTab === 'create' && (
            <JobCreateFormSimple
              onSuccess={() => {
                setActiveTab('jobs');
                fetchJobPostings();
              }}
              onCancel={() => setActiveTab('jobs')}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default JobPostingsManagement; 