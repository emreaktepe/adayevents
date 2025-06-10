import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import JobCreateFormSimple from './JobCreateFormSimple';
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
      fetchJobPostings();
      fetchApplications();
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

      if (error) throw error;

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
    } finally {
      setLoading(false);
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
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Briefcase className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Toplam İlan</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total_jobs}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Onay Bekliyor</p>
              <p className="text-2xl font-bold text-gray-900">{stats.pending_jobs}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Aktif İlan</p>
              <p className="text-2xl font-bold text-gray-900">{stats.active_jobs}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Users className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Toplam Başvuru</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total_applications}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'jobs', name: 'İş İlanlarım', icon: Briefcase },
              { id: 'applications', name: 'Başvurular', icon: Users },
              { id: 'create', name: 'Yeni İlan', icon: Plus }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'jobs' && (
            <div className="space-y-6">
              {/* Search and Filter */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="İlan ara..."
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Tüm Durumlar</option>
                  <option value="active">Aktif</option>
                  <option value="pending_approval">Onay Bekliyor</option>
                  <option value="rejected">Reddedildi</option>
                  <option value="inactive">Pasif</option>
                </select>
              </div>

              {/* Job Listings */}
              <div className="space-y-4">
                {filteredJobs.map((job) => (
                  <div key={job.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
                            {getStatusText(job.status)}
                          </span>
                        </div>
                        <p className="text-gray-600 mb-2">{job.company}</p>
                        <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {job.location}
                          </div>
                          <div className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {job.application_count} başvuru
                          </div>
                          {job.salary_min && (
                            <div className="flex items-center gap-1">
                              <DollarSign className="w-4 h-4" />
                              {job.salary_min.toLocaleString()} - {job.salary_max?.toLocaleString()} {job.currency}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 ml-4">
                        <button
                          onClick={() => {
                            setSelectedJob(job);
                            setShowApplications(true);
                          }}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Başvuruları Görüntüle"
                        >
                          <Users className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => window.open(`/jobs/${job.id}`, '_blank')}
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                          title="İlanı Görüntüle"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                        <div className="relative">
                          <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors">
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {filteredJobs.length === 0 && (
                  <div className="text-center py-12">
                    <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Henüz İş İlanı Yok</h3>
                    <p className="text-gray-600 mb-4">İlk iş ilanınızı oluşturun ve aday arayışına başlayın.</p>
                    <button
                      onClick={() => setActiveTab('create')}
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Yeni İlan Oluştur
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'applications' && (
            <div className="space-y-6">
              <div className="space-y-4">
                {applications.map((application) => (
                  <div key={application.id} className="border border-gray-200 rounded-lg p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {application.job_postings?.title}
                        </h3>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Mail className="w-4 h-4" />
                            {application.contact_email}
                          </div>
                          {application.contact_phone && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Phone className="w-4 h-4" />
                              {application.contact_phone}
                            </div>
                          )}
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Calendar className="w-4 h-4" />
                            Başvuru: {new Date(application.applied_at).toLocaleDateString('tr-TR')}
                          </div>
                          {application.cv_file_path && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <FileText className="w-4 h-4" />
                              <span>CV: </span>
                              <button
                                onClick={() => previewCV(application.cv_file_path!)}
                                className="text-blue-600 hover:text-blue-800 underline"
                                title="CV'yi Görüntüle"
                              >
                                {getFileIcon(application.cv_file_path!)} Görüntüle
                              </button>
                              <button
                                onClick={() => downloadCV(application.cv_file_path!, application.contact_email.split('@')[0])}
                                className="ml-2 text-green-600 hover:text-green-800"
                                title="CV'yi İndir"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                        {application.cover_letter && (
                          <div className="mt-4">
                            <h4 className="font-medium text-gray-900 mb-2">Kapak Mektubu:</h4>
                            <p className="text-gray-700 text-sm bg-gray-50 p-3 rounded-lg">
                              {application.cover_letter}
                            </p>
                          </div>
                        )}
                      </div>
                      
                      <div className="ml-4 space-y-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(application.status)}`}>
                          {getStatusText(application.status)}
                        </span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleApplicationStatusChange(application.id, 'reviewed')}
                            className="p-1 text-green-600 hover:bg-green-50 rounded"
                            title="İncele"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleApplicationStatusChange(application.id, 'accepted')}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                            title="Kabul Et"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleApplicationStatusChange(application.id, 'rejected')}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            title="Reddet"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {applications.length === 0 && (
                  <div className="text-center py-12">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Henüz Başvuru Yok</h3>
                    <p className="text-gray-600">İş ilanlarınıza henüz başvuru yapılmamış.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'create' && (
            <JobCreateFormSimple
              onSuccess={() => {
                setActiveTab('jobs');
                fetchJobPostings();
                fetchApplications();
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