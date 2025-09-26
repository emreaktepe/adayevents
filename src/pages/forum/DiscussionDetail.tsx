import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { forumService, ForumDiscussion, ForumReply } from '../../services/forumService';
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

const DiscussionDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [discussion, setDiscussion] = useState<ForumDiscussion | null>(null);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [newReply, setNewReply] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [editingReply, setEditingReply] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [authorModal, setAuthorModal] = useState<AuthorProfile | null>(null);
  const [loadingAuthor, setLoadingAuthor] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (id) {
      loadDiscussion();
      loadReplies();
      // Increment view count
      forumService.incrementViews(id);
    }
  }, [id]);

  useEffect(() => {
    // Get current user and role
    const getUser = async () => {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      setUser(currentUser);

      if (currentUser) {
        // Get user role
        const { data: userData } = await supabase
          .from('users')
          .select('role')
          .eq('id', currentUser.id)
          .maybeSingle();
        
        setUserRole(userData?.role || 'alumni');
      }
    };
    getUser();
  }, []);

  const loadDiscussion = async () => {
    if (!id) return;
    try {
      const data = await forumService.getDiscussion(id);
      setDiscussion(data);
    } catch (error) {
      console.error('Error loading discussion:', error);
      navigate('/forum');
    }
  };

  const loadReplies = async () => {
    if (!id) return;
    try {
      console.log('Loading replies for discussion ID:', id);
      const data = await forumService.getReplies(id);
      console.log('Loaded replies:', data);
      setReplies(data);
    } catch (error) {
      console.error('Error loading replies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      navigate('/auth/login');
      return;
    }

    if (!newReply.trim() || !id) return;

    if (discussion?.is_closed) {
      alert('Bu konu kilitlenmiştir, yeni yorum yapılamaz.');
      return;
    }

    try {
      setSubmitting(true);
      await forumService.createReply({
        discussion_id: id,
        content: newReply.trim()
      });
      setNewReply('');
      await loadReplies();
    } catch (error) {
      console.error('Error creating reply:', error);
      alert('Yanıt gönderilirken bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditReply = async (replyId: string) => {
    if (!editContent.trim()) return;

    try {
      await forumService.updateReply(replyId, editContent.trim());
      setEditingReply(null);
      setEditContent('');
      await loadReplies();
    } catch (error) {
      console.error('Error updating reply:', error);
      alert('Yanıt güncellenirken bir hata oluştu.');
    }
  };

  const handleDeleteReply = async (replyId: string) => {
    if (!confirm('Bu yanıtı silmek istediğinizden emin misiniz?')) return;

    try {
      await forumService.deleteReply(replyId);
      await loadReplies();
    } catch (error) {
      console.error('Error deleting reply:', error);
      alert('Yanıt silinirken bir hata oluştu.');
    }
  };

  const handleDeleteDiscussion = async () => {
    if (!id || !discussion) return;
    if (!confirm('Bu konuyu silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.')) return;

    try {
      await forumService.deleteDiscussion(id);
      navigate('/forum');
    } catch (error) {
      console.error('Error deleting discussion:', error);
      alert('Konu silinirken bir hata oluştu.');
    }
  };

  const handleTogglePin = async () => {
    if (!id || !discussion) return;

    try {
      await forumService.togglePin(id, !discussion.is_pinned);
      await loadDiscussion();
    } catch (error) {
      console.error('Error toggling pin:', error);
      alert('İşlem gerçekleştirilemedi.');
    }
  };

  const handleToggleLock = async () => {
    if (!id || !discussion) return;

    try {
      await forumService.toggleLock(id, !discussion.is_closed);
      await loadDiscussion();
    } catch (error) {
      console.error('Error toggling lock:', error);
      alert('İşlem gerçekleştirilemedi.');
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

  const canEdit = (authorId: string) => {
    return user && (user.id === authorId || ['admin', 'moderator'].includes(userRole || ''));
  };

  const isAdmin = userRole && ['admin', 'moderator'].includes(userRole);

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
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    );
  }

  if (!discussion) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h3 className="mt-2 text-sm font-medium text-gray-900">Konu bulunamadı</h3>
          <p className="mt-1 text-sm text-gray-500">Aradığınız konu mevcut değil.</p>
          <div className="mt-6">
            <Link
              to="/forum"
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Foruma Dön
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Navigation */}
      <nav className="flex mb-8" aria-label="Breadcrumb">
        <ol className="flex items-center space-x-4">
          <li>
            <Link to="/forum" className="text-gray-400 hover:text-gray-500">
              <svg className="flex-shrink-0 h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
              <span className="sr-only">Forum</span>
            </Link>
          </li>
          <li>
            <div className="flex items-center">
              <svg className="flex-shrink-0 h-5 w-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              <Link to="/forum" className="ml-4 text-sm font-medium text-gray-500 hover:text-gray-700">
                Forum
              </Link>
            </div>
          </li>
          <li>
            <div className="flex items-center">
              <svg className="flex-shrink-0 h-5 w-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              <span className="ml-4 text-sm font-medium text-gray-500 truncate">
                {discussion.title}
              </span>
            </div>
          </li>
        </ol>
      </nav>

      {/* Discussion */}
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {discussion.is_pinned && (
                <svg className="h-5 w-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 3a1 1 0 000 2v8a2 2 0 002 2h2.586l-1.293 1.293a1 1 0 101.414 1.414L10 15.414l2.293 2.293a1 1 0 001.414-1.414L12.414 15H15a2 2 0 002-2V5a1 1 0 100-2H3zm11.707 4.707a1 1 0 00-1.414-1.414L10 9.586 6.707 6.293a1 1 0 00-1.414 1.414l4 4a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              )}
              {discussion.is_closed && (
                <svg className="h-5 w-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
              )}
              <h1 className="text-2xl font-bold text-gray-900">{discussion.title}</h1>
            </div>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getCategoryColor(discussion.category)}`}>
              {getCategoryTranslation(discussion.category)}
            </span>
          </div>
          
          {/* Description - commenting out since not in interface */}
          {/* discussion.description && (
            <div className="mt-2">
              <p className="text-gray-600">{discussion.description}</p>
            </div>
          ) */}
          
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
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
                      className="h-8 w-8 rounded-full hover:opacity-80 transition-opacity"
                      src={discussion.author_avatar}
                      alt={discussion.author_name || 'User'}
                    />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center hover:bg-indigo-200 transition-colors">
                      <span className="text-sm font-medium text-indigo-700">
                        {(discussion.author_name || 'A').charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                </button>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">{discussion.author_name || 'Anonim'}</p>
                  <p className="text-sm text-gray-500">{formatDate(discussion.created_at)}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <span>{discussion.view_count} görüntüleme</span>
                <span>{replies.length} yanıt</span>
                {/* <span>{discussion.like_count} beğeni</span> - commenting out since not in interface */}
              </div>
            </div>

            {/* Admin/Moderator Actions */}
            {isAdmin && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleTogglePin}
                  className={`inline-flex items-center px-2.5 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 ${
                    discussion.is_pinned ? 'bg-yellow-50 border-yellow-300' : ''
                  }`}
                >
                  {discussion.is_pinned ? 'Sabitlemeyi Kaldır' : 'Sabitle'}
                </button>
                <button
                  onClick={handleToggleLock}
                  className={`inline-flex items-center px-2.5 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 ${
                    discussion.is_closed ? 'bg-red-50 border-red-300' : ''
                  }`}
                >
                  {discussion.is_closed ? 'Kilidi Aç' : 'Kilitle'}
                </button>
                {canEdit(discussion.author_id) && (
                  <button
                    onClick={handleDeleteDiscussion}
                    className="inline-flex items-center px-2.5 py-1.5 border border-red-300 shadow-sm text-xs font-medium rounded text-red-700 bg-red-50 hover:bg-red-100"
                  >
                    Sil
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        
        <div className="border-t border-gray-200 px-4 py-5 sm:px-6">
          <div className="prose max-w-none">
            {discussion.content.split('\n').map((paragraph, index) => (
              <p key={index} className="mb-4 last:mb-0">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* Replies */}
      <div className="mt-8">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Yanıtlar ({replies.length})
        </h3>

        <div className="space-y-6">
          {replies.map((reply) => (
            <div key={reply.id} className="bg-white shadow rounded-lg">
              <div className="px-4 py-5 sm:px-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        fetchAuthorProfile(reply.author_id);
                      }}
                      className="focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-full"
                    >
                      {reply.author?.profile_photo ? (
                        <img
                          className="h-8 w-8 rounded-full hover:opacity-80 transition-opacity"
                          src={reply.author.profile_photo}
                          alt={reply.author?.first_name || 'User'}
                        />
                      ) : (
                        <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center hover:bg-indigo-200 transition-colors">
                          <span className="text-sm font-medium text-indigo-700">
                            {(reply.author?.first_name || 'A').charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                    </button>
                    <div className="ml-3">
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-gray-900">
                          {reply.author ? `${reply.author.first_name} ${reply.author.last_name}` : 'Anonim'}
                        </p>
                        {/* is_answer property commented out since not in interface */}
                        {/* {reply.is_answer && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                            Kabul Edilen Cevap
                          </span>
                        )} */}
                      </div>
                      <p className="text-sm text-gray-500">{formatDate(reply.created_at)}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    {/* like_count commented out since not in interface */}
                    {/* <div className="flex items-center space-x-2 text-sm text-gray-500">
                      <span>{reply.like_count} beğeni</span>
                    </div> */}
                    
                    {canEdit(reply.author_id) && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => {
                            setEditingReply(reply.id);
                            setEditContent(reply.content);
                          }}
                          className="text-sm text-gray-500 hover:text-gray-700"
                        >
                          Düzenle
                        </button>
                        <button
                          onClick={() => handleDeleteReply(reply.id)}
                          className="text-sm text-red-500 hover:text-red-700"
                        >
                          Sil
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  {editingReply === reply.id ? (
                    <div className="space-y-3">
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        rows={4}
                      />
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEditReply(reply.id)}
                          className="px-3 py-1 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700"
                        >
                          Kaydet
                        </button>
                        <button
                          onClick={() => {
                            setEditingReply(null);
                            setEditContent('');
                          }}
                          className="px-3 py-1 bg-gray-300 text-gray-700 text-sm rounded hover:bg-gray-400"
                        >
                          İptal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="prose max-w-none">
                      {reply.content.split('\n').map((paragraph, index) => (
                        <p key={index} className="mb-2 last:mb-0">
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reply Form */}
      {user ? (
        <div className="mt-8">
          <div className="bg-white shadow sm:rounded-lg">
            <div className="px-4 py-5 sm:px-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900">
                Yanıt Yazın
              </h3>
              {discussion.is_closed ? (
                <p className="mt-1 max-w-2xl text-sm text-red-600">
                  Bu konu kilitlenmiştir, yeni yanıt yazılamaz.
                </p>
              ) : (
                <form onSubmit={handleSubmitReply} className="mt-4">
                  <div>
                    <textarea
                      value={newReply}
                      onChange={(e) => setNewReply(e.target.value)}
                      className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
                      rows={4}
                      placeholder="Yanıtınızı yazın..."
                      required
                      disabled={submitting}
                    />
                  </div>
                  <div className="mt-3 flex justify-end">
                    <button
                      type="submit"
                      disabled={submitting || !newReply.trim()}
                      className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submitting ? 'Gönderiliyor...' : 'Yanıtla'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                Yanıt yazmak için{' '}
                <Link to="/auth/login" className="font-medium underline">
                  giriş yapın
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      )}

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

export default DiscussionDetail;
