import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
// @ts-ignore
import JobApplicationForm from '../../components/jobs/JobApplicationForm.jsx';

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  work_type: string;
  experience_level: string;
  description: string;
  requirements: string;
  salary_min?: number;
  salary_max?: number;
  currency: string;
  application_url?: string;
  application_email?: string;
  application_deadline?: string;
  status: string;
  featured: boolean;
  company_logo?: string;
  created_at: string;
  posted_by?: any;
}

const Jobs: React.FC = () => {
  const { user } = useAuthStore();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [userApplications, setUserApplications] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [filters, setFilters] = useState({
    experience_level: 'all',
    location: '',
    featured_only: false
  });

  useEffect(() => {
    fetchJobs();
    if (user) {
      fetchUserApplications();
    }
  }, [user]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      console.log('Starting to fetch jobs...');
      
      let query = supabase
        .from('job_postings')
        .select(`
          id,
          title,
          company,
          description,
          requirements,
          location,
          work_type,
          experience_level,
          salary_min,
          salary_max,
          currency,
          application_email,
          application_url,
          application_deadline,
          status,
          featured,
          company_logo,
          created_at,
          posted_by
        `)
        .eq('status', 'active')
        .order('featured', { ascending: false })
        .order('created_at', { ascending: false });

      const { data, error } = await query;
      
      if (error) {
        console.error('Query error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        console.error('Full error object:', error);
        throw error;
      }
      
      console.log('Jobs fetched successfully:', data?.length || 0, 'jobs found');
      setJobs(data || []);
    } catch (error: any) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserApplications = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('job_applications')
        .select('job_id')
        .eq('user_id', user.id);

      if (error) {
        console.error('Error fetching user applications:', error);
        return;
      }

      const appliedJobIds = data?.map(app => app.job_id) || [];
      setUserApplications(appliedJobIds);
    } catch (error) {
      console.error('Error fetching user applications:', error);
    }
  };

  const getFilteredJobs = () => {
    return jobs.filter((job) => {
      const matchesSearch = searchTerm === '' || 
        job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.description?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesLocation = selectedLocation === 'all' || job.location === selectedLocation;
      const matchesType = selectedType === 'all' || job.work_type === selectedType;

      return matchesSearch && matchesLocation && matchesType;
    });
  };

  const handleJobApplication = async (jobId: string) => {
    if (!user) {
      alert('İş başvurusu yapmak için giriş yapmanız gerekiyor.');
      return;
    }

    const job = jobs.find(j => j.id === jobId);
    if (job) {
      setSelectedJob(job);
      setShowApplicationForm(true);
    }
  };

  const submitJobApplication = async (applicationData: any) => {
    if (!user || !selectedJob) return;

    try {
      const { data: existingApplication, error: checkError } = await supabase
        .from('job_applications')
        .select('id')
        .eq('job_id', selectedJob.id)
        .eq('user_id', user.id)
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        console.error('Error checking existing application:', checkError);
        throw new Error('Başvuru kontrolü yapılırken hata oluştu');
      }

      if (existingApplication) {
        alert('Bu iş ilanına daha önce başvuru yapmışsınız. Bir iş ilanına sadece bir kez başvuru yapabilirsiniz.');
        setShowApplicationForm(false);
        setSelectedJob(null);
        return;
      }

      const { data, error } = await supabase
        .from('job_applications')
        .insert([{
          job_id: selectedJob.id,
          user_id: user.id,
          cover_letter: applicationData.cover_letter || null,
          contact_email: applicationData.email || user.email,
          contact_phone: applicationData.phone || null,
          cv_file_path: applicationData.cv_file_path || null,
          status: 'pending',
          applied_at: new Date().toISOString()
        }]);

      if (error) {
        console.error('Supabase error details:', error);
        
        if (error.code === '23505' && error.message.includes('job_applications_job_id_user_id_key')) {
          throw new Error('Bu iş ilanına daha önce başvuru yapmışsınız. Bir iş ilanına sadece bir kez başvuru yapabilirsiniz.');
        } else if (error.code === '23503') {
          throw new Error('Başvuru yapmak için geçerli bir kullanıcı hesabınız olmalıdır.');
        } else {
          throw new Error(`Başvuru gönderilirken hata oluştu: ${error.message}`);
        }
      }

      alert('Başvurunuz başarıyla gönderildi! İş veren sizinle iletişime geçecektir.');
      setShowApplicationForm(false);
      setSelectedJob(null);
    } catch (error: any) {
      console.error('Application error:', error);
      alert(error.message || 'Başvuru gönderilirken beklenmeyen bir hata oluştu.');
    }
  };

  const jobTypes = [
    { value: 'all', label: 'Tüm Türler' },
    { value: 'full-time', label: 'Tam Zamanlı' },
    { value: 'part-time', label: 'Yarı Zamanlı' },
    { value: 'internship', label: 'Staj' },
    { value: 'remote', label: 'Uzaktan' },
    { value: 'contract', label: 'Sözleşmeli' }
  ];

  const experienceLevels = [
    { value: 'all', label: 'Tüm Seviyeler' },
    { value: 'entry', label: 'Giriş Seviyesi' },
    { value: 'mid', label: 'Orta Seviye' },
    { value: 'senior', label: 'Kıdemli' },
    { value: 'executive', label: 'Yönetici' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">İş ilanları yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl">
          İş İlanları
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          BILGI mezunları ve şirketlerinden kariyer fırsatları keşfedin.
        </p>
      </div>

      {/* Search and filters */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Arama
            </label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="İş başlığı, şirket..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Konum
            </label>
            <select
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
            >
              <option value="all">Tüm Konumlar</option>
              <option value="İstanbul">İstanbul</option>
              <option value="Ankara">Ankara</option>
              <option value="İzmir">İzmir</option>
              <option value="Uzaktan">Uzaktan</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              İş Türü
            </label>
            <select
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              {jobTypes.map(type => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-1 flex items-end">
            <label className="flex items-center">
              <input
                type="checkbox"
                className="mr-2"
                checked={filters.featured_only}
                onChange={(e) => setFilters({ ...filters, featured_only: e.target.checked })}
              />
              <span className="text-sm text-gray-700">Sadece öne çıkanlar</span>
            </label>
          </div>
        </div>
      </div>

      {/* Jobs list */}
      <div className="space-y-6">
        {getFilteredJobs().map((job) => (
          <div key={job.id} className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
                <p className="text-sm text-gray-600 mt-1">{job.company}</p>
                <p className="text-sm text-gray-500 mt-1">{job.location}</p>
                <p className="text-gray-700 mt-3">{job.description}</p>
                
                <div className="flex flex-wrap gap-2 mt-4">
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">{job.work_type}</span>
                  <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">{job.experience_level}</span>
                  {job.featured && (
                    <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded">Öne Çıkan</span>
                  )}
                  {/* Temporarily disabled - database relationship issue */}
                  {/* {job.users?.[0]?.user_profiles?.[0]?.member_id && (
                    <Link 
                      to={`/alumni/view/${job.users[0].user_profiles[0].member_id}`}
                      className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded hover:bg-purple-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                      title={`${job.users[0].user_profiles[0].first_name} ${job.users[0].user_profiles[0].last_name} profilini görüntüle`}
                    >
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                      </svg>
                      {job.users[0].user_profiles[0].member_id}
                    </Link>
                  )} */}
                </div>
                
                {(job.salary_min || job.salary_max) && (
                  <p className="text-sm text-gray-600 mt-2">
                    Maaş: {job.salary_min && `${job.salary_min.toLocaleString()}`}
                    {job.salary_min && job.salary_max && ' - '}
                    {job.salary_max && `${job.salary_max.toLocaleString()}`} {job.currency}
                  </p>
                )}
              </div>
              
              <div className="flex flex-col gap-2 ml-4">
                <button
                  onClick={() => handleJobApplication(job.id)}
                  className="px-4 py-2 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700 transition-colors"
                >
                  Başvur
                </button>
                <button
                  onClick={() => setSelectedJob(job)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded hover:bg-gray-50 transition-colors"
                >
                  Detaylar
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {getFilteredJobs().length === 0 && (
        <div className="text-center py-12">
          <div className="mx-auto h-24 w-24 text-gray-400">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="mt-2 text-sm font-medium text-gray-900">İş ilanı bulunamadı</h3>
          <p className="mt-1 text-sm text-gray-500">
            Aradığınız kriterlere uygun iş ilanı bulunmuyor. Filtreleri değiştirmeyi deneyin.
          </p>
        </div>
      )}

      {/* Job Details Modal */}
      {selectedJob && !showApplicationForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedJob.title}</h2>
                  <p className="text-lg text-gray-700 mb-1">{selectedJob.company}</p>
                  <p className="text-gray-600">{selectedJob.location}</p>
                </div>
                <button
                  onClick={() => setSelectedJob(null)}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                <span className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full">{selectedJob.work_type}</span>
                <span className="px-3 py-1 bg-green-100 text-green-800 text-sm rounded-full">{selectedJob.experience_level}</span>
                {selectedJob.featured && (
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-sm rounded-full">Öne Çıkan</span>
                )}
                {/* Temporarily disabled - database relationship issue */}
                {/* {selectedJob.users?.[0]?.user_profiles?.[0]?.member_id && (
                  <Link 
                    to={`/alumni/view/${selectedJob.users[0].user_profiles[0].member_id}`}
                    className="px-3 py-1 bg-purple-100 text-purple-800 text-sm rounded-full hover:bg-purple-200 transition-colors cursor-pointer inline-flex items-center gap-1"
                    title={`${selectedJob.users[0].user_profiles[0].first_name} ${selectedJob.users[0].user_profiles[0].last_name} profilini görüntüle`}
                  >
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                    {selectedJob.users[0].user_profiles[0].member_id}
                  </Link>
                )} */}
              </div>

              {(selectedJob.salary_min || selectedJob.salary_max) && (
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">Maaş Bilgisi</h3>
                  <p className="text-gray-700">
                    {selectedJob.salary_min && `${selectedJob.salary_min.toLocaleString()}`}
                    {selectedJob.salary_min && selectedJob.salary_max && ' - '}
                    {selectedJob.salary_max && `${selectedJob.salary_max.toLocaleString()}`} {selectedJob.currency}
                  </p>
                </div>
              )}

              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">İş Tanımı</h3>
                <p className="text-gray-700 whitespace-pre-line">{selectedJob.description}</p>
              </div>

              {selectedJob.requirements && (
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3">Gereksinimler</h3>
                  <p className="text-gray-700 whitespace-pre-line">{selectedJob.requirements}</p>
                </div>
              )}

              {selectedJob.application_deadline && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <h3 className="font-semibold text-red-900 mb-2">Son Başvuru Tarihi</h3>
                  <p className="text-red-700">
                    {new Date(selectedJob.application_deadline).toLocaleDateString('tr-TR')}
                  </p>
                </div>
              )}

              <div className="flex gap-3 pt-6 border-t border-gray-200">
                <button
                  onClick={() => handleJobApplication(selectedJob.id)}
                  className="flex-1 px-6 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Bu İlana Başvur
                </button>
                <button
                  onClick={() => setSelectedJob(null)}
                  className="px-6 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Job Application Modal */}
      {showApplicationForm && selectedJob && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <JobApplicationForm 
              job={selectedJob}
              onSubmit={submitJobApplication}
              onCancel={() => {
                setShowApplicationForm(false);
                setSelectedJob(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Jobs; 