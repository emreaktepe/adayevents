import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import {
  batchFetchAlumniByUserIds,
  batchFetchJobsByIds,
  batchFetchUsersByIds,
} from '../../utils/adminEnrichment';
import { 
  Briefcase, 
  Eye, 
  Check, 
  X, 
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
  Building,
  AlertCircle,
  TrendingUp,
  FileText,
  Shield,
  Star,
  Edit3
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
  posted_by?: string;
  users?: {
    email: string;
  };
  alumni?: {
    first_name: string;
    last_name: string;
    member_id: string;
  };
}

interface JobApplication {
  id: string;
  job_id: string;
  user_id: string;
  cover_letter?: string;
  contact_email: string;
  contact_phone?: string;
  status: string;
  applied_at: string;
  job_postings?: {
    title: string;
    company: string;
  };
  users?: {
    email: string;
  };
  alumni?: {
    first_name: string;
    last_name: string;
    member_id: string;
  };
}

const JobManagement: React.FC = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'pending' | 'active' | 'applications' | 'stats'>('pending');
  const [jobPostings, setJobPostings] = useState<JobPosting[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [stats, setStats] = useState({
    total_jobs: 0,
    pending_jobs: 0,
    active_jobs: 0,
    rejected_jobs: 0,
    total_applications: 0,
    pending_applications: 0
  });
  const [loading, setLoading] = useState(true);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [jobsPage, setJobsPage] = useState(0);
  const [jobsTotalCount, setJobsTotalCount] = useState(0);
  const [applicationsPage, setApplicationsPage] = useState(0);
  const [applicationsTotalCount, setApplicationsTotalCount] = useState(0);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const JOB_PAGE_SIZE = 25;
  const APP_PAGE_SIZE = 25;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 350);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    setJobsPage(0);
  }, [debouncedSearch, statusFilter, activeTab]);

  useEffect(() => {
    if (user) {
      fetchStats();
    }
  }, [user]);

  useEffect(() => {
    if (user && (activeTab === 'pending' || activeTab === 'active')) {
      fetchJobPostings();
    }
  }, [user, activeTab, jobsPage, debouncedSearch, statusFilter]);

  useEffect(() => {
    if (user && activeTab === 'applications') {
      fetchApplications(applicationsPage);
    }
  }, [user, activeTab, applicationsPage]);

  const JOB_COLUMNS =
    'id, title, company, description, location, work_type, experience_level, salary_min, salary_max, currency, status, featured, application_count, view_count, created_at, application_deadline, application_email, posted_by';

  const resolveJobStatus = (): string | undefined => {
    if (statusFilter !== 'all') return statusFilter;
    if (activeTab === 'pending') return 'pending_approval';
    if (activeTab === 'active') return 'active';
    return undefined;
  };

  const fetchJobPostings = async () => {
    try {
      setError(null);
      setLoading(true);

      const status = resolveJobStatus();
      let query = supabase
        .from('job_postings')
        .select(JOB_COLUMNS, { count: 'exact' })
        .order('created_at', { ascending: false });

      if (status) {
        query = query.eq('status', status);
      }

      const term = debouncedSearch.trim();
      if (term) {
        query = query.or(`title.ilike.%${term.replace(/[,()]/g, '')}%,company.ilike.%${term.replace(/[,()]/g, '')}%`);
      }

      const from = jobsPage * JOB_PAGE_SIZE;
      const { data, error, count } = await query.range(from, from + JOB_PAGE_SIZE - 1);

      if (error) {
        setError(`Job postings error: ${error.message}`);
        throw error;
      }

      setJobsTotalCount(count || 0);

      const postedByIds = (data || []).map((job) => job.posted_by).filter(Boolean) as string[];
      const [usersMap, alumniMap] = await Promise.all([
        batchFetchUsersByIds(postedByIds),
        batchFetchAlumniByUserIds(postedByIds),
      ]);

      const enrichedData = (data || []).map((job) => ({
        ...job,
        users: job.posted_by ? usersMap.get(job.posted_by) || null : null,
        alumni: job.posted_by ? alumniMap.get(job.posted_by) || null : null,
      }));

      setJobPostings(enrichedData);
    } catch (error) {
      console.error('Error fetching job postings:', error);
      setError(`Fetch error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchApplications = async (page = 0) => {
    try {
      setApplicationsLoading(true);
      const from = page * APP_PAGE_SIZE;
      const { data, error, count } = await supabase
        .from('job_applications')
        .select('id, job_id, user_id, cover_letter, contact_email, contact_phone, status, applied_at', { count: 'exact' })
        .order('applied_at', { ascending: false })
        .range(from, from + APP_PAGE_SIZE - 1);

      if (error) throw error;

      setApplicationsTotalCount(count || 0);

      const jobIds = (data || []).map((app) => app.job_id).filter(Boolean) as string[];
      const userIds = (data || []).map((app) => app.user_id).filter(Boolean) as string[];

      const [jobsMap, usersMap, alumniMap] = await Promise.all([
        batchFetchJobsByIds(jobIds),
        batchFetchUsersByIds(userIds),
        batchFetchAlumniByUserIds(userIds),
      ]);

      const enrichedData = (data || []).map((app) => ({
        ...app,
        job_postings: app.job_id ? jobsMap.get(app.job_id) || null : null,
        users: app.user_id ? usersMap.get(app.user_id) || null : null,
        alumni: app.user_id ? alumniMap.get(app.user_id) || null : null,
      }));

      setApplications(enrichedData);
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setApplicationsLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const [
        { count: totalJobs },
        { count: pendingJobs },
        { count: activeJobs },
        { count: rejectedJobs },
        { count: totalApplications },
        { count: pendingApplications },
      ] = await Promise.all([
        supabase.from('job_postings').select('id', { count: 'exact', head: true }),
        supabase.from('job_postings').select('id', { count: 'exact', head: true }).eq('status', 'pending_approval'),
        supabase.from('job_postings').select('id', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('job_postings').select('id', { count: 'exact', head: true }).eq('status', 'rejected'),
        supabase.from('job_applications').select('id', { count: 'exact', head: true }),
        supabase.from('job_applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);

      setStats({
        total_jobs: totalJobs || 0,
        pending_jobs: pendingJobs || 0,
        active_jobs: activeJobs || 0,
        rejected_jobs: rejectedJobs || 0,
        total_applications: totalApplications || 0,
        pending_applications: pendingApplications || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleJobApproval = async (jobId: string, action: 'approve' | 'reject') => {
    setActionLoading(jobId);
    try {
      const newStatus = action === 'approve' ? 'active' : 'rejected';

      const { error } = await supabase
        .from('job_postings')
        .update({
          status: newStatus,
          admin_approved_by: user?.id,
          admin_approved_at: new Date().toISOString(),
        })
        .eq('id', jobId);

      if (error) throw error;

      await Promise.all([fetchJobPostings(), fetchStats()]);

      alert(`İş ilanı ${action === 'approve' ? 'onaylandı' : 'reddedildi'}!`);
    } catch (error) {
      console.error('Error updating job status:', error);
      alert('İşlem sırasında hata oluştu.');
    } finally {
      setActionLoading(null);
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

  const filteredJobs = jobPostings.filter((job) => {
    if (!debouncedSearch.trim()) return true;
    const term = debouncedSearch.toLowerCase();
    return (
      job.alumni?.first_name?.toLowerCase().includes(term) ||
      job.alumni?.last_name?.toLowerCase().includes(term)
    );
  });

  const tabJobs = filteredJobs;

  if (loading && (activeTab === 'pending' || activeTab === 'active')) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <div className="ml-3 text-gray-600">İş ilanları yükleniyor...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="text-red-500 text-center">
          <AlertCircle className="w-8 h-8 mx-auto mb-2" />
          <p className="font-medium">İş İlanları Yüklenirken Hata Oluştu</p>
          <p className="text-sm mt-1">{error}</p>
        </div>
        <button
          onClick={() => {
            setLoading(true);
            setError(null);
            fetchJobPostings();
            fetchStats();
            if (activeTab === 'applications') fetchApplications(applicationsPage);
          }}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
        >
          Tekrar Dene
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Toplam İlan</p>
              <p className="text-2xl font-bold">{stats.total_jobs}</p>
            </div>
            <div className="bg-blue-400 bg-opacity-30 rounded-lg p-3">
              <Briefcase className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm font-medium">Onay Bekliyor</p>
              <p className="text-2xl font-bold">{stats.pending_jobs}</p>
            </div>
            <div className="bg-yellow-400 bg-opacity-30 rounded-lg p-3">
              <Clock className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Aktif İlan</p>
              <p className="text-2xl font-bold">{stats.active_jobs}</p>
            </div>
            <div className="bg-green-400 bg-opacity-30 rounded-lg p-3">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Toplam Başvuru</p>
              <p className="text-2xl font-bold">{stats.total_applications}</p>
            </div>
            <div className="bg-purple-400 bg-opacity-30 rounded-lg p-3">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'pending', name: 'Onay Bekleyenler', icon: Clock, count: stats.pending_jobs },
              { id: 'active', name: 'Aktif İlanlar', icon: CheckCircle, count: stats.active_jobs },
              { id: 'applications', name: 'Başvurular', icon: Users, count: stats.total_applications },
              { id: 'stats', name: 'İstatistikler', icon: TrendingUp }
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
                {tab.count !== undefined && (
                  <span className="ml-2 bg-gray-100 text-gray-900 text-xs rounded-full px-2 py-1">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {(activeTab === 'pending' || activeTab === 'active') && (
            <div className="space-y-6">
              {/* Search and Filter */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                      type="text"
                      placeholder="İlan ara (başlık, şirket, ilan sahibi)..."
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
                  <option value="pending_approval">Onay Bekliyor</option>
                  <option value="active">Aktif</option>
                  <option value="rejected">Reddedildi</option>
                  <option value="inactive">Pasif</option>
                </select>
              </div>

              {/* Job Listings */}
              <div className="space-y-4">
                {tabJobs.map((job) => (
                  <div key={job.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
                            {getStatusText(job.status)}
                          </span>
                          {job.featured && (
                            <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded-full font-medium">
                              <Star className="w-3 h-3 inline mr-1" />
                              Öne Çıkan
                            </span>
                          )}
                        </div>
                        <p className="text-gray-600 mb-2">{job.company}</p>
                        <div className="flex flex-wrap gap-4 text-sm text-gray-500 mb-2">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {job.location}
                          </div>
                          <div className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {job.application_count} başvuru
                          </div>
                          <div className="flex items-center gap-1">
                            <Eye className="w-4 h-4" />
                            {job.view_count} görüntüleme
                          </div>
                          {job.salary_min && (
                            <div className="flex items-center gap-1">
                              <DollarSign className="w-4 h-4" />
                              {job.salary_min.toLocaleString()} - {job.salary_max?.toLocaleString()} {job.currency}
                            </div>
                          )}
                        </div>
                        <div className="text-sm text-gray-600">
                          <span className="font-medium">İlan Sahibi: </span>
                          {job.alumni ? 
                            `${job.alumni.first_name} ${job.alumni.last_name} (${job.alumni.member_id})` :
                            job.users?.email || 'Bilinmiyor'
                          }
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 ml-4">
                        {activeTab === 'pending' && (
                          <>
                            <button
                              onClick={() => handleJobApproval(job.id, 'approve')}
                              disabled={actionLoading === job.id}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors disabled:opacity-50"
                              title="Onayla"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleJobApproval(job.id, 'reject')}
                              disabled={actionLoading === job.id}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                              title="Reddet"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => window.open(`/jobs`, '_blank')}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="İlanı Görüntüle"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {tabJobs.length === 0 && (
                  <div className="text-center py-12">
                    <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {activeTab === 'pending' ? 'Onay Bekleyen İlan Yok' : 'Aktif İlan Yok'}
                    </h3>
                    <p className="text-gray-600">
                      {activeTab === 'pending' 
                        ? 'Şu anda onay bekleyen iş ilanı bulunmuyor.'
                        : 'Şu anda aktif iş ilanı bulunmuyor.'
                      }
                    </p>
                  </div>
                )}
              </div>

              {jobsTotalCount > JOB_PAGE_SIZE && (
                <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                  <span className="text-sm text-gray-600">
                    {jobsPage * JOB_PAGE_SIZE + 1}–{Math.min((jobsPage + 1) * JOB_PAGE_SIZE, jobsTotalCount)} / {jobsTotalCount}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={jobsPage === 0}
                      onClick={() => setJobsPage((p) => Math.max(0, p - 1))}
                      className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50"
                    >
                      Önceki
                    </button>
                    <button
                      type="button"
                      disabled={(jobsPage + 1) * JOB_PAGE_SIZE >= jobsTotalCount}
                      onClick={() => setJobsPage((p) => p + 1)}
                      className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50"
                    >
                      Sonraki
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'applications' && (
            <div className="space-y-6">
              {applicationsLoading ? (
                <div className="flex justify-center items-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : (
              <div className="space-y-4">
                {applications.map((application) => (
                  <div key={application.id} className="border border-gray-200 rounded-lg p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {application.job_postings?.title || 'İş ilanı bilgisi bulunamadı'}
                        </h3>
                        <p className="text-gray-600 mb-3">{application.job_postings?.company || 'Şirket bilgisi yok'}</p>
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
                          {application.alumni && (
                            <div className="flex items-center gap-2 text-sm text-gray-600">
                              <Users className="w-4 h-4" />
                              {application.alumni.first_name} {application.alumni.last_name} ({application.alumni.member_id})
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="ml-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(application.status)}`}>
                          {getStatusText(application.status)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                {applications.length === 0 && (
                  <div className="text-center py-12">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Henüz Başvuru Yok</h3>
                    <p className="text-gray-600">Sistemde henüz iş başvurusu bulunmuyor.</p>
                  </div>
                )}
              </div>
              )}

              {applicationsTotalCount > APP_PAGE_SIZE && (
                <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                  <span className="text-sm text-gray-600">
                    {applicationsPage * APP_PAGE_SIZE + 1}–{Math.min((applicationsPage + 1) * APP_PAGE_SIZE, applicationsTotalCount)} / {applicationsTotalCount}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={applicationsPage === 0}
                      onClick={() => setApplicationsPage((p) => Math.max(0, p - 1))}
                      className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50"
                    >
                      Önceki
                    </button>
                    <button
                      type="button"
                      disabled={(applicationsPage + 1) * APP_PAGE_SIZE >= applicationsTotalCount}
                      onClick={() => setApplicationsPage((p) => p + 1)}
                      className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50"
                    >
                      Sonraki
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">İş İlanları Dağılımı</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Aktif İlanlar</span>
                    <span className="font-semibold text-green-600">{stats.active_jobs}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Onay Bekleyenler</span>
                    <span className="font-semibold text-yellow-600">{stats.pending_jobs}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Reddedilenler</span>
                    <span className="font-semibold text-red-600">{stats.rejected_jobs}</span>
                  </div>
                  <div className="flex justify-between border-t pt-3">
                    <span className="font-medium text-gray-900">Toplam</span>
                    <span className="font-bold text-gray-900">{stats.total_jobs}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Başvuru İstatistikleri</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Toplam Başvuru</span>
                    <span className="font-semibold text-blue-600">{stats.total_applications}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Bekleyen Başvurular</span>
                    <span className="font-semibold text-yellow-600">{stats.pending_applications}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Ortalama Başvuru/İlan</span>
                    <span className="font-semibold text-purple-600">
                      {stats.total_jobs > 0 ? (stats.total_applications / stats.total_jobs).toFixed(1) : '0'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default JobManagement; 

