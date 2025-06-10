import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { forumService, ForumDiscussion } from '../../services/forumService';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';

// Author profile interface
interface AuthorProfile {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone_number?: string;
  faculty?: string;
  department?: string;
  graduation_year?: number;
  bio?: string;
  avatar_url?: string;
  current_job?: any;
  address?: any;
}

const Forum: React.FC = () => {
  const [discussions, setDiscussions] = useState<ForumDiscussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [user, setUser] = useState<any>(null);
  const [authorModal, setAuthorModal] = useState<AuthorProfile | null>(null);
  const [loadingAuthor, setLoadingAuthor] = useState(false);

  useEffect(() => {
    // Get current user
    const getUser = async () => {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);
    };
    getUser();

    // Listen to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const categories = ['all', 'general', 'career', 'events', 'alumni'];

  useEffect(() => {
    loadDiscussions();
  }, [selectedCategory, searchTerm]);

  const loadDiscussions = async () => {
    try {
      setLoading(true);
      const data = await forumService.getDiscussions(
        selectedCategory === 'all' ? undefined : selectedCategory,
        searchTerm.trim() || undefined
      );
      setDiscussions(data);
    } catch (error) {
      console.error('Error loading discussions:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      general: 'bg-gray-100 text-gray-800',
      career: 'bg-blue-100 text-blue-800',
      events: 'bg-green-100 text-green-800',
      alumni: 'bg-purple-100 text-purple-800'
    };
    return colors[category as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getCategoryTranslation = (category: string) => {
    const translations = {
      general: 'Genel',
      career: 'Kariyer',
      events: 'Etkinlikler',
      alumni: 'Mezunlar'
    };
    return translations[category as keyof typeof translations] || category;
  };

  const fetchAuthorProfile = async (authorId: string) => {
    if (!authorId) return;
    setLoadingAuthor(true);
    try {
      // First get user email
      const { data: userData } = await supabase
        .from('users')
        .select('email')
        .eq('id', authorId)
        .single();

      // Check if the author is an alumni
      const { data: alumniData } = await supabase
        .from('alumni')
        .select(`
          id,
          first_name,
          last_name,
          faculty,
          department,
          graduation_year,
          bio,
          profile_photo,
          current_job,
          address,
          phone_number
        `)
        .eq('user_id', authorId)
        .single();

      if (alumniData) {
        setAuthorModal({
          id: alumniData.id,
          first_name: alumniData.first_name,
          last_name: alumniData.last_name,
          email: userData?.email,
          phone_number: alumniData.phone_number,
          faculty: alumniData.faculty,
          department: alumniData.department,
          graduation_year: alumniData.graduation_year,
          bio: alumniData.bio,
          avatar_url: alumniData.profile_photo,
          current_job: alumniData.current_job,
          address: alumniData.address
        });
      } else {
        // If not an alumni, get basic user profile
        const { data: profileData } = await supabase
          .from('user_profiles')
          .select(`
            id,
            first_name,
            last_name,
            avatar_url,
            bio
          `)
          .eq('id', authorId)
          .single();

        if (profileData) {
          setAuthorModal({
            id: profileData.id,
            first_name: profileData.first_name,
            last_name: profileData.last_name,
            email: userData?.email,
            bio: profileData.bio,
            avatar_url: profileData.avatar_url
          });
        }
      }
    } catch (error) {
      console.error('Error fetching author profile:', error);
    } finally {
      setLoadingAuthor(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Mezunlar Forumu
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Mezun arkadaşlarınızla bağlantı kurun, deneyimlerinizi paylaşın ve size önemli konuları tartışın.
        </p>
      </div>

      {/* Search and filters */}
      <div className="mt-8 flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Konularda ara..."
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-4">
          <select
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="all">Tüm Kategoriler</option>
            {categories.slice(1).map((category) => (
              <option key={category} value={category}>
                {getCategoryTranslation(category)}
              </option>
            ))}
          </select>
          {user && (
            <Link
              to="/forum/new"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Yeni Konu Aç
            </Link>
          )}
        </div>
      </div>

      {/* Login prompt for guests */}
      {!user && (
        <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                Yeni konu açmak ve tartışmalara katılmak için{' '}
                <Link to="/auth/login" className="font-medium underline">
                  giriş yapın
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Forum discussions */}
      <div className="mt-8 bg-white shadow overflow-hidden sm:rounded-md">
        {discussions.length > 0 ? (
          <ul className="divide-y divide-gray-200">
            {discussions.map((discussion) => (
              <li key={discussion.id}>
                <Link to={`/forum/${discussion.id}`} className="block hover:bg-gray-50">
                  <div className="px-4 py-4 sm:px-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center flex-1 min-w-0">
                        <div className="flex-shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              fetchAuthorProfile(discussion.author_id);
                            }}
                            className="focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-full"
                          >
                            {discussion.author_avatar ? (
                              <img
                                className="h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                                src={discussion.author_avatar}
                                alt={discussion.author_name}
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center hover:bg-indigo-200 transition-colors">
                                <span className="text-sm font-medium text-indigo-700">
                                  {(discussion.author_name || 'A').charAt(0).toUpperCase()}
                                </span>
                              </div>
                            )}
                          </button>
                        </div>
                        <div className="ml-4 flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {discussion.is_pinned && (
                              <svg className="h-4 w-4 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 6.707 6.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                              </svg>
                            )}
                            {discussion.is_closed && (
                              <svg className="h-4 w-4 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                              </svg>
                            )}
                            <p className="text-sm font-medium text-indigo-600 truncate">
                              {discussion.title}
                            </p>
                          </div>
                          <p className="text-sm text-gray-500">
                            {discussion.author_name || 'Anonim'} tarafından gönderildi
                          </p>
                        </div>
                      </div>
                      <div className="ml-2 flex-shrink-0 flex">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(discussion.category)}`}>
                          {getCategoryTranslation(discussion.category)}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 sm:flex sm:justify-between">
                      <div className="sm:flex">
                        <p className="flex items-center text-sm text-gray-500">
                          {discussion.content.length > 100 
                            ? `${discussion.content.substring(0, 100)}...` 
                            : discussion.content}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                        <div className="flex items-center">
                          <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                          </svg>
                          {discussion.reply_count || 0} yanıt
                        </div>
                        <div className="ml-4 flex items-center">
                          <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                                                      {discussion.view_count} görüntüleme
                        </div>
                      </div>
                    </div>
                    {discussion.last_reply_at && discussion.last_reply_author && (
                      <div className="mt-2 text-sm text-gray-500">
                        Son yanıt: {discussion.last_reply_author} - {formatDate(discussion.last_reply_at)}
                      </div>
                    )}
                    <div className="mt-2 text-xs text-gray-400">
                      {formatDate(discussion.created_at)}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-center py-12">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">Henüz tartışma yok</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || selectedCategory !== 'all' 
                ? 'Arama kriterlerinize uygun tartışma bulunamadı.'
                : 'İlk tartışmayı başlatın!'}
            </p>
            {user && !searchTerm && selectedCategory === 'all' && (
              <div className="mt-6">
                <Link
                  to="/forum/new"
                  className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  Yeni Konu Aç
                </Link>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Author Profile Modal */}
      {authorModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" onClick={() => setAuthorModal(null)}>
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="mt-3">
              {/* Header */}
              <div className="flex items-center gap-3 mb-4">
                {authorModal.avatar_url ? (
                  <img
                    className="h-12 w-12 rounded-full"
                    src={authorModal.avatar_url}
                    alt={`${authorModal.first_name} ${authorModal.last_name}`}
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
                    <span className="text-lg font-medium text-indigo-700">
                      {authorModal.first_name?.charAt(0)}{authorModal.last_name?.charAt(0)}
                    </span>
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    {authorModal.first_name} {authorModal.last_name}
                  </h3>
                  <p className="text-sm text-gray-500">Profil Bilgileri</p>
                </div>
                <button
                  onClick={() => setAuthorModal(null)}
                  className="ml-auto text-gray-400 hover:text-gray-600"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div className="space-y-4">
                {/* Contact Info */}
                {authorModal.email && (
                  <div className="flex items-center gap-2">
                    <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                    </svg>
                    <span className="text-sm text-gray-600">{authorModal.email}</span>
                  </div>
                )}

                {authorModal.phone_number && (
                  <div className="flex items-center gap-2">
                    <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    <span className="text-sm text-gray-600">{authorModal.phone_number}</span>
                  </div>
                )}

                {/* Education Info */}
                {(authorModal.faculty || authorModal.department || authorModal.graduation_year) && (
                  <div className="border-t pt-3">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Eğitim Bilgileri</h4>
                    {authorModal.faculty && (
                      <div className="flex items-center gap-2 mb-1">
                        <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                        </svg>
                        <span className="text-sm text-gray-600">{authorModal.faculty}</span>
                      </div>
                    )}
                    {authorModal.department && (
                      <p className="text-sm text-gray-500 ml-6">{authorModal.department}</p>
                    )}
                    {authorModal.graduation_year && (
                      <p className="text-sm text-gray-500 ml-6">Mezuniyet: {authorModal.graduation_year}</p>
                    )}
                  </div>
                )}

                {/* Job Info */}
                {authorModal.current_job && (
                  <div className="border-t pt-3">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">İş Bilgileri</h4>
                    <div className="flex items-center gap-2">
                      <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2-2v2m8 0V6a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2V6" />
                      </svg>
                      <span className="text-sm text-gray-600">
                        {typeof authorModal.current_job === 'object'
                          ? `${authorModal.current_job.title || ''} - ${authorModal.current_job.company || ''}`
                          : authorModal.current_job
                        }
                      </span>
                    </div>
                  </div>
                )}

                {/* Bio */}
                {authorModal.bio && (
                  <div className="border-t pt-3">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Hakkında</h4>
                    <p className="text-sm text-gray-600">{authorModal.bio}</p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setAuthorModal(null)}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Kapat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading Modal */}
      {loadingAuthor && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-md shadow-lg">
            <div className="flex items-center gap-3">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              <span className="text-gray-700">Profil yükleniyor...</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Forum; 