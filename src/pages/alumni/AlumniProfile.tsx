import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Alumni, CommunicationPreference } from '../../types/alumni';
import { useAuthStore } from '../../store/authStore';
import { 
  ArrowLeft, 
  MapPin, 
  Briefcase, 
  GraduationCap, 
  Mail, 
  Phone, 
  Globe, 
  Linkedin, 
  Twitter, 
  Instagram, 
  Youtube, 
  Calendar,
  Building2,
  Award,
  BookOpen,
  Heart,
  Users,
  FileText,
  Eye,
  Download,
  Shield,
  Check,
  X,
  Trash2
} from 'lucide-react';

interface AlumniWithPreferences extends Omit<Alumni, 'communication_preferences'> {
  communication_preferences?: CommunicationPreference;
  alumni_education?: any[];
  alumni_jobs?: any[];
}

interface ApplicationDocument {
  id: string;
  alumni_id: string;
  document_type: string;
  document_name: string;
  file_path: string;
  file_size?: number;
  mime_type?: string;
  upload_date: string;
  verification_status: 'pending' | 'verified' | 'rejected' | 'requires_update';
  verified_by?: string;
  verified_at?: string;
  rejection_reason?: string;
  is_required: boolean;
  metadata?: any;
  verified_by_user?: {
    email: string;
  };
}

const AlumniProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { userRole } = useAuthStore();
  const [alumni, setAlumni] = useState<AlumniWithPreferences | null>(null);
  const [documents, setDocuments] = useState<ApplicationDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('profile');

  // Check if user is admin or moderator
  const isAdminOrModerator = userRole === 'admin' || userRole === 'moderator';

  useEffect(() => {
    if (id) {
      loadAlumniProfile();
    }
  }, [id]);

  // Real-time subscription for document changes
  useEffect(() => {
    if (!alumni?.id || !isAdminOrModerator) return;

    console.log('🔄 Setting up real-time subscription for documents...');
    
    const subscription = supabase
      .channel('application_documents_changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'application_documents',
          filter: `alumni_id=eq.${alumni.id}`
        }, 
        (payload) => {
          console.log('📡 Real-time document change detected:', payload);
          // Reload documents when any change occurs
          loadDocuments(alumni.id);
        }
      )
      .subscribe();

    return () => {
      console.log('🔄 Cleaning up real-time subscription...');
      subscription.unsubscribe();
    };
  }, [alumni?.id, isAdminOrModerator]);

  const loadAlumniProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      setDocuments([]); // Clear documents when reloading profile
      
      console.log('🔍 Loading profile for ID:', id);

      // Try to find alumni by reference_member_id first, then by UUID
      let alumniData = null;
      let alumniError = null;

      // Check if ID looks like a UUID (contains hyphens and is 36 chars)
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id || '');
      console.log('📋 ID type:', isUUID ? 'UUID' : 'Member ID');

      if (isUUID) {
        // Try UUID first if it looks like one
        const { data: uuidData, error: uuidError } = await supabase
          .from('alumni')
          .select(`
            *,
            alumni_education (*),
            alumni_jobs (*)
          `)
          .eq('id', id)
          .eq('membership_status', 'active')
          .eq('admin_approval_status', 'approved')
          .single();
        
        alumniData = uuidData;
        alumniError = uuidError;
      } else {
        // Try member_id for readable IDs like BM250001
        const { data: refData, error: refError } = await supabase
          .from('alumni')
          .select(`
            *,
            alumni_education (*),
            alumni_jobs (*)
          `)
          .eq('member_id', id)
          .eq('membership_status', 'active')
          .eq('admin_approval_status', 'approved')
          .maybeSingle();
        
        alumniData = refData;
        alumniError = refError;
      }

      if (alumniError && alumniError.code !== 'PGRST116') throw alumniError;
      
      if (!alumniData) {
        console.log('❌ No alumni found for ID:', id);
        setError('Profil bulunamadı veya erişim izni yok.');
        return;
      }
      
      console.log('👤 Alumni data found:', !!alumniData);
      console.log('📊 Alumni details:', alumniData?.first_name, alumniData?.last_name, alumniData?.member_id);

      // Get communication preferences separately
      const { data: commPrefs } = await supabase
        .from('communication_preferences')
        .select('*')
        .eq('user_id', alumniData.user_id)
        .single();
        
      console.log('🔒 Communication preferences found:', !!commPrefs);
      console.log('👁️ Directory visible:', commPrefs?.alumni_directory_visible);

      // Check if this alumni is visible in directory
      // Default to visible if no preferences set (backward compatibility)
      const isVisible = commPrefs === null || commPrefs === undefined 
        ? true  // Default to visible for approved alumni
        : commPrefs.alumni_directory_visible === true;
        
      if (!isVisible) {
        setError('Bu profil görüntülenemiyor.');
        return;
      }

      // Combine data
      const combinedData = {
        ...alumniData,
        communication_preferences: commPrefs
      };

      setAlumni(combinedData);

      // Load documents if user is admin/moderator
      if (isAdminOrModerator) {
        await loadDocuments(alumniData.id);
      }

    } catch (err) {
      console.error('Error loading alumni profile:', err);
      console.error('Error details:', JSON.stringify(err, null, 2));
      console.error('ID parameter:', id);
      setError('Profil yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const loadDocuments = async (alumniId: string) => {
    if (!isAdminOrModerator) return;
    
    try {
      setDocumentsLoading(true);
      setDocuments([]); // Clear existing documents first
      console.log('📄 Loading documents for alumni ID:', alumniId);
      console.log('👤 Alumni object:', alumni);
      
      // Alternative approach: fetch documents without JOIN first
      const { data: documentsOnly, error: docsError } = await supabase
        .from('application_documents')
        .select('*')
        .eq('alumni_id', alumniId)
        .order('upload_date', { ascending: false });

      if (docsError) {
        console.error('❌ Documents query error:', docsError);
        throw docsError;
      }

      console.log('📄 Clean documents (no JOIN):', documentsOnly?.length || 0);

      // If there are documents with verified_by, get user emails separately
      let finalDocuments = documentsOnly || [];
      
      if (documentsOnly && documentsOnly.length > 0) {
        const verifiedByIds = documentsOnly
          .filter(doc => doc.verified_by)
          .map(doc => doc.verified_by)
          .filter((id, index, arr) => arr.indexOf(id) === index); // unique IDs

        if (verifiedByIds.length > 0) {
          const { data: users } = await supabase
            .from('users')
            .select('id, email')
            .in('id', verifiedByIds);

          // Merge user data into documents
          finalDocuments = documentsOnly.map(doc => ({
            ...doc,
            verified_by_user: doc.verified_by ? users?.find(u => u.id === doc.verified_by) : null
          }));
        }
      }

      console.log('📄 Final documents with user data:', finalDocuments?.length || 0);
      console.log('📄 Final documents:', finalDocuments);
      
      // Always set documents, even if empty array
      setDocuments(finalDocuments || []);
    } catch (error) {
      console.error('Error loading documents:', error);
      setDocuments([]); // Clear documents on error
    } finally {
      setDocumentsLoading(false);
    }
  };

  const handleDocumentView = async (document: ApplicationDocument) => {
    try {
      console.log('👀 Viewing document:', document.document_name);
      console.log('📁 File path:', document.file_path);
      
      const { data, error } = await supabase.storage
        .from('graduation-documents')
        .createSignedUrl(document.file_path, 3600); // 1 hour expiry

      if (error) {
        console.error('❌ Storage error:', error);
        alert(`Belge görüntülenirken hata: ${error.message}`);
        return;
      }

      if (data?.signedUrl) {
        console.log('✅ Opening signed URL:', data.signedUrl);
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
      console.log('📁 File path:', doc.file_path);
      
      const { data, error } = await supabase.storage
        .from('graduation-documents')
        .download(doc.file_path);

      if (error) {
        console.error('❌ Download error:', error);
        alert(`Belge indirilemedi: ${error.message}`);
        return;
      }

      if (data) {
        console.log('✅ Downloaded successfully, size:', data.size);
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

  const handleDocumentApprove = async (doc: ApplicationDocument) => {
    if (!isAdminOrModerator) return;
    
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

      // Force reload documents
      if (alumni) {
        console.log('🔄 Reloading documents after approval...');
        await loadDocuments(alumni.id);
      }
      
      alert('Belge başarıyla onaylandı!');
    } catch (error) {
      console.error('Error approving document:', error);
      alert('Belge onaylanırken hata oluştu.');
    }
  };

  const handleDocumentReject = async (doc: ApplicationDocument) => {
    if (!isAdminOrModerator) return;
    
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

      // Force reload documents
      if (alumni) {
        console.log('🔄 Reloading documents after rejection...');
        await loadDocuments(alumni.id);
      }
      
      alert('Belge reddedildi.');
    } catch (error) {
      console.error('Error rejecting document:', error);
      alert('Belge reddedilirken hata oluştu.');
    }
  };

  const handleDocumentDelete = async (doc: ApplicationDocument) => {
    if (!isAdminOrModerator) return;
    
    const confirmDelete = window.confirm(
      `"${doc.document_name}" belgesini kalıcı olarak silmek istediğinizden emin misiniz?\n\nBu işlem geri alınamaz!`
    );
    
    if (!confirmDelete) return;

    try {
      console.log('🗑️ Deleting document:', doc.document_name);
      
      // First delete from storage if file exists
      if (doc.file_path) {
        console.log('🗑️ Deleting from storage:', doc.file_path);
        const { error: storageError } = await supabase.storage
          .from('graduation-documents')
          .remove([doc.file_path]);
        
        if (storageError) {
          console.warn('⚠️ Storage deletion warning:', storageError);
          // Don't throw error for storage deletion - continue with database deletion
        } else {
          console.log('✅ File deleted from storage successfully');
        }
      }
      
      // Delete from database
      const { error: dbError } = await supabase
        .from('application_documents')
        .delete()
        .eq('id', doc.id);

      if (dbError) throw dbError;

      console.log('✅ Document deleted from database successfully');

      // Force reload documents
      if (alumni) {
        console.log('🔄 Reloading documents after deletion...');
        await loadDocuments(alumni.id);
      }
      
      alert('Belge başarıyla silindi.');
    } catch (error) {
      console.error('Error deleting document:', error);
      alert('Belge silinirken hata oluştu.');
    }
  };

  const refreshDocuments = async () => {
    if (!alumni || !isAdminOrModerator) return;
    console.log('🔄 Manual refresh triggered...');
    await loadDocuments(alumni.id);
  };

  const getStatusColor = (status: string) => {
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
      case 'verified':
        return 'Onaylandı';
      case 'rejected':
        return 'Reddedildi';
      case 'requires_update':
        return 'Güncelleme Gerekli';
      default:
        return 'Beklemede';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-500">Profil yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (error || !alumni) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Users className="mx-auto h-16 w-16 text-gray-400" />
          <h2 className="mt-4 text-2xl font-bold text-gray-900">
            {error || 'Profil bulunamadı'}
          </h2>
          <p className="mt-2 text-gray-500">
            Bu profil mevcut değil veya görüntülenemiyor.
          </p>
          <button
            onClick={() => navigate('/alumni')}
            className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kütüphaneye Dön
          </button>
        </div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long'
    });
  };

  const currentJob = alumni.current_job || {};
  const sortedEducation = alumni.alumni_education?.sort((a, b) => 
    (b.graduation_year || 0) - (a.graduation_year || 0)
  ) || [];
  const sortedJobs = alumni.alumni_jobs?.sort((a, b) => 
    new Date(b.start_date || '').getTime() - new Date(a.start_date || '').getTime()
  ) || [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4">
            <button
              onClick={() => navigate('/alumni')}
              className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-500"
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              Alumni Kütüphanesine Dön
            </button>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('profile')}
              className={`${
                activeTab === 'profile'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors`}
            >
              <Users className="w-4 h-4" />
              Profil
            </button>
            
            {isAdminOrModerator && (
              <button
                onClick={() => setActiveTab('documents')}
                className={`${
                  activeTab === 'documents'
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors`}
              >
                <FileText className="w-4 h-4" />
                Belgeler ({documents.length})
                <span title="Admin görünümü">
                  <Shield className="w-3 h-3 text-orange-500" />
                </span>
              </button>
            )}
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Profile Info */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow p-6">
                {/* Profile Photo & Basic Info */}
                <div className="text-center">
                  <img
                    className="mx-auto h-32 w-32 rounded-full object-cover"
                    src={alumni.profile_photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(alumni.first_name + ' ' + alumni.last_name)}&background=6366f1&color=ffffff&size=256`}
                    alt={`${alumni.first_name} ${alumni.last_name}`}
                  />
                  <h1 className="mt-4 text-2xl font-bold text-gray-900">
                    {alumni.first_name} {alumni.last_name}
                  </h1>
                  {currentJob.title && (
                    <p className="text-lg text-gray-600">{currentJob.title}</p>
                  )}
                  {currentJob.company && (
                    <p className="text-gray-500">{currentJob.company}</p>
                  )}
                </div>

                {/* Contact Info */}
                {alumni.communication_preferences?.contact_info_visible && (
                  <div className="mt-6 border-t pt-6">
                    <h3 className="text-sm font-medium text-gray-900 mb-3">İletişim</h3>
                    <div className="space-y-3">
                      {alumni.phone_number && (
                        <div className="flex items-center">
                          <Phone className="h-4 w-4 text-gray-400 mr-3" />
                          <span className="text-sm text-gray-600">{alumni.phone_number}</span>
                        </div>
                      )}
                      <div className="flex items-center">
                        <Mail className="h-4 w-4 text-gray-400 mr-3" />
                        <span className="text-sm text-gray-600">İletişim için alumni kütüphanesi</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Education Summary */}
                <div className="mt-6 border-t pt-6">
                  <h3 className="text-sm font-medium text-gray-900 mb-3">Eğitim</h3>
                  <div className="flex items-center text-sm text-gray-600">
                    <GraduationCap className="h-4 w-4 text-gray-400 mr-3" />
                    <div>
                      <p>{alumni.department || 'Bölüm belirtilmemiş'}</p>
                      <p className="text-xs text-gray-500">
                        {alumni.graduation_year} mezunu
                      </p>
                    </div>
                  </div>
                </div>

                {/* Location */}
                {currentJob.location && (
                  <div className="mt-6 border-t pt-6">
                    <h3 className="text-sm font-medium text-gray-900 mb-3">Konum</h3>
                    <div className="flex items-center text-sm text-gray-600">
                      <MapPin className="h-4 w-4 text-gray-400 mr-3" />
                      <span>{currentJob.location}</span>
                    </div>
                  </div>
                )}

                {/* Social Links */}
                {(alumni.linkedin_url || alumni.website || alumni.twitter_url || alumni.instagram_url || alumni.youtube_url) && (
                  <div className="mt-6 border-t pt-6">
                    <h3 className="text-sm font-medium text-gray-900 mb-3">Sosyal Medya</h3>
                    <div className="flex space-x-3">
                      {alumni.linkedin_url && (
                        <a
                          href={alumni.linkedin_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gray-400 hover:text-blue-600 transition-colors"
                        >
                          <Linkedin className="h-5 w-5" />
                        </a>
                      )}
                      {alumni.website && (
                        <a
                          href={alumni.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          <Globe className="h-5 w-5" />
                        </a>
                      )}
                      {alumni.twitter_url && (
                        <a
                          href={alumni.twitter_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gray-400 hover:text-blue-400 transition-colors"
                        >
                          <Twitter className="h-5 w-5" />
                        </a>
                      )}
                      {alumni.instagram_url && (
                        <a
                          href={alumni.instagram_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gray-400 hover:text-pink-600 transition-colors"
                        >
                          <Instagram className="h-5 w-5" />
                        </a>
                      )}
                      {alumni.youtube_url && (
                        <a
                          href={alumni.youtube_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <Youtube className="h-5 w-5" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column - Detailed Info */}
            <div className="lg:col-span-2 space-y-6">
              {/* Bio */}
              {alumni.bio && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Hakkında</h2>
                  <p className="text-gray-700 whitespace-pre-wrap">{alumni.bio}</p>
                </div>
              )}

              {/* Skills */}
              {alumni.skills && alumni.skills.length > 0 && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Yetenekler</h2>
                  <div className="flex flex-wrap gap-2">
                    {alumni.skills.map((skill, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Work Experience */}
              {sortedJobs.length > 0 && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                    <Briefcase className="mr-2 h-5 w-5" />
                    İş Deneyimi
                  </h2>
                  <div className="space-y-6">
                    {sortedJobs.map((job, index) => (
                      <div key={index} className="flex space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                            <Building2 className="h-5 w-5 text-gray-500" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-medium text-gray-900">
                            {job.title || 'Pozisyon belirtilmemiş'}
                          </h3>
                          {job.company && (
                            <p className="text-gray-600">{job.company}</p>
                          )}
                          <div className="mt-1 flex items-center text-sm text-gray-500">
                            <Calendar className="mr-1 h-4 w-4" />
                            {formatDate(job.start_date)} - {job.end_date ? formatDate(job.end_date) : 'Devam ediyor'}
                          </div>
                          {job.location && (
                            <div className="mt-1 flex items-center text-sm text-gray-500">
                              <MapPin className="mr-1 h-4 w-4" />
                              {job.location}
                            </div>
                          )}
                          {job.description && (
                            <p className="mt-2 text-gray-700">{job.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Education */}
              {sortedEducation.length > 0 && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                    <BookOpen className="mr-2 h-5 w-5" />
                    Eğitim Geçmişi
                  </h2>
                  <div className="space-y-6">
                    {sortedEducation.map((education, index) => (
                      <div key={index} className="flex space-x-4">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                            <GraduationCap className="h-5 w-5 text-gray-500" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-medium text-gray-900">
                            {education.degree || 'Derece belirtilmemiş'} - {education.department || 'Bölüm belirtilmemiş'}
                          </h3>
                          <p className="text-gray-600">
                            {education.university || 'Üniversite belirtilmemiş'}
                          </p>
                          <div className="mt-1 flex items-center text-sm text-gray-500">
                            <Calendar className="mr-1 h-4 w-4" />
                            {education.start_year} - {education.graduation_year}
                          </div>
                          {education.location && (
                            <div className="mt-1 flex items-center text-sm text-gray-500">
                              <MapPin className="mr-1 h-4 w-4" />
                              {education.location}
                            </div>
                          )}
                          {education.description && (
                            <p className="mt-2 text-gray-700">{education.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Interests */}
              {alumni.interests && alumni.interests.length > 0 && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                    <Heart className="mr-2 h-5 w-5" />
                    İlgi Alanları
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {alumni.interests.map((interest, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800"
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="space-y-6">
            {/* Documents Overview */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  Kullanıcı Belgeleri
                </h2>
                <div className="flex items-center gap-4">
                  <button
                    onClick={refreshDocuments}
                    disabled={documentsLoading}
                    className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    <svg 
                      className={`w-4 h-4 ${documentsLoading ? 'animate-spin' : ''}`} 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Yenile
                  </button>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Shield className="w-4 h-4 text-orange-500" />
                    Admin Görünümü
                  </div>
                </div>
              </div>

              {documentsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                  <span className="ml-3 text-gray-600">Belgeler yükleniyor...</span>
                </div>
              ) : documents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {documents
                    .filter((doc, index, arr) => arr.findIndex(d => d.id === doc.id) === index) // Remove duplicates
                    .map((doc) => (
                      <div
                        key={doc.id}
                        className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(doc.verification_status)}`}>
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

                        {/* Admin Actions */}
                        {isAdminOrModerator && (
                          <div className="space-y-2 mt-3">
                            {/* Approve/Reject buttons for pending documents */}
                            {doc.verification_status === 'pending' && (
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleDocumentApprove(doc)}
                                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700 transition-colors"
                                >
                                  <Check className="w-4 h-4" />
                                  Onayla
                                </button>
                                <button
                                  onClick={() => handleDocumentReject(doc)}
                                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-600 text-white rounded-md text-sm font-medium hover:bg-red-700 transition-colors"
                                >
                                  <X className="w-4 h-4" />
                                  Reddet
                                </button>
                              </div>
                            )}
                            
                            {/* Delete button for all documents */}
                            <button
                              onClick={() => handleDocumentDelete(doc)}
                              className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 border border-gray-300 rounded-md text-sm font-medium hover:bg-gray-200 hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                              Belgeyi Sil
                            </button>
                          </div>
                        )}

                        {/* Admin Info for Already Processed Documents */}
                        {isAdminOrModerator && doc.verification_status !== 'pending' && doc.verified_at && (
                          <div className="mt-3 p-2 bg-gray-50 rounded-md">
                            <p className="text-xs text-gray-600">
                              <strong>İşlem tarihi:</strong> {new Date(doc.verified_at).toLocaleDateString('tr-TR')} {new Date(doc.verified_at).toLocaleTimeString('tr-TR')}
                            </p>
                            {doc.verified_by_user && (
                              <p className="text-xs text-gray-600">
                                <strong>İşlemi yapan:</strong> {doc.verified_by_user.email}
                              </p>
                            )}
                          </div>
                        )}

                        {doc.rejection_reason && (
                          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
                            <p className="text-sm text-red-700">
                              <strong>Ret Nedeni:</strong> {doc.rejection_reason}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="mx-auto h-12 w-12 text-gray-400" />
                  <h4 className="mt-4 text-lg font-medium text-gray-900">Belge Bulunamadı</h4>
                  <p className="mt-2 text-gray-600">
                    Bu kullanıcı henüz herhangi bir belge yüklememiş.
                  </p>
                </div>
              )}
            </div>

            {/* Document Statistics */}
            {documents.length > 0 && (
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">İstatistikler</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-gray-900">{documents.length}</p>
                    <p className="text-sm text-gray-600">Toplam Belge</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">
                      {documents.filter(doc => doc.verification_status === 'verified').length}
                    </p>
                    <p className="text-sm text-gray-600">Onaylandı</p>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-lg">
                    <p className="text-2xl font-bold text-yellow-600">
                      {documents.filter(doc => doc.verification_status === 'pending').length}
                    </p>
                    <p className="text-sm text-gray-600">Beklemede</p>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <p className="text-2xl font-bold text-red-600">
                      {documents.filter(doc => doc.verification_status === 'rejected').length}
                    </p>
                    <p className="text-sm text-gray-600">Reddedildi</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AlumniProfile; 