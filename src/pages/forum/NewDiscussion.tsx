import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { forumService, CreateDiscussionData } from '../../services/forumService';
import { supabase } from '../../lib/supabase';

const NewDiscussion: React.FC = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<'general' | 'career' | 'events' | 'alumni'>('general');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is authenticated
    const getUser = async () => {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) {
        navigate('/auth/login');
        return;
      }
      setUser(currentUser);
    };
    getUser();
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      navigate('/auth/login');
      return;
    }

    if (!title.trim() || !description.trim() || !content.trim()) {
      alert('Lütfen tüm alanları doldurun.');
      return;
    }

    try {
      setLoading(true);
      
      const discussionData: CreateDiscussionData = {
        title: title.trim(),
        description: description.trim(),
        content: content.trim(),
        category
      };

      const newDiscussion = await forumService.createDiscussion(discussionData);
      if (newDiscussion) {
        navigate(`/forum/${newDiscussion.id}`);
      } else {
        throw new Error('Konu oluşturulamadı');
      }
    } catch (error) {
      console.error('Error creating discussion:', error);
      alert('Konu oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { value: 'general', label: 'Genel', description: 'Genel konular ve tartışmalar' },
    { value: 'career', label: 'Kariyer', description: 'İş fırsatları, kariyer tavsiyeleri' },
    { value: 'events', label: 'Etkinlikler', description: 'Mezun etkinlikleri, buluşmalar' },
    { value: 'alumni', label: 'Mezunlar', description: 'Mezun hikayeler, deneyimler' }
  ];

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="md:flex md:items-center md:justify-between">
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
            Yeni Konu Oluştur
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Toplulukla paylaşmak istediğiniz konuyu oluşturun
          </p>
        </div>
        <div className="mt-4 flex md:mt-0 md:ml-4">
          <button
            type="button"
            onClick={() => navigate('/forum')}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            İptal
          </button>
        </div>
      </div>

      <div className="mt-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Category Selection */}
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700">
              Kategori
            </label>
            <div className="mt-1 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {categories.map((cat) => (
                <div key={cat.value}>
                  <label className="relative block cursor-pointer rounded-lg border border-gray-300 bg-white px-6 py-4 shadow-sm focus:outline-none sm:flex sm:justify-between">
                    <input
                      type="radio"
                      name="category"
                      value={cat.value}
                      checked={category === cat.value}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="sr-only"
                      aria-labelledby={`category-${cat.value}-label`}
                      aria-describedby={`category-${cat.value}-description`}
                    />
                    <span className="flex items-center">
                      <span className="flex flex-col text-sm">
                        <span
                          id={`category-${cat.value}-label`}
                          className={`font-medium ${
                            category === cat.value ? 'text-indigo-900' : 'text-gray-900'
                          }`}
                        >
                          {cat.label}
                        </span>
                        <span
                          id={`category-${cat.value}-description`}
                          className={`${
                            category === cat.value ? 'text-indigo-700' : 'text-gray-500'
                          }`}
                        >
                          {cat.description}
                        </span>
                      </span>
                    </span>
                    <span
                      className={`${
                        category === cat.value ? 'border-indigo-200 bg-indigo-50' : 'border-transparent'
                      } pointer-events-none absolute -inset-px rounded-lg border-2`}
                      aria-hidden="true"
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700">
              Başlık
            </label>
            <div className="mt-1">
              <input
                type="text"
                name="title"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
                placeholder="Konunuzun başlığını yazın..."
                maxLength={200}
                required
              />
            </div>
            <p className="mt-2 text-sm text-gray-500">
              {title.length}/200 karakter
            </p>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700">
              Kısa Açıklama
            </label>
            <div className="mt-1">
              <textarea
                id="description"
                name="description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
                placeholder="Konunuzun kısa bir özetini yazın..."
                maxLength={300}
                required
              />
            </div>
            <p className="mt-2 text-sm text-gray-500">
              {description.length}/300 karakter
            </p>
          </div>

          {/* Content */}
          <div>
            <label htmlFor="content" className="block text-sm font-medium text-gray-700">
              İçerik
            </label>
            <div className="mt-1">
              <textarea
                id="content"
                name="content"
                rows={8}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="shadow-sm focus:ring-indigo-500 focus:border-indigo-500 block w-full sm:text-sm border-gray-300 rounded-md"
                placeholder="Konunuzun detaylarını yazın..."
                required
              />
            </div>
            <p className="mt-2 text-sm text-gray-500">
              Markdown formatını kullanabilirsiniz.
            </p>
          </div>

          {/* Submit buttons */}
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => navigate('/forum')}
              className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={loading || !title.trim() || !description.trim() || !content.trim()}
              className="ml-3 inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Oluşturuluyor...
                </>
              ) : (
                'Konuyu Oluştur'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewDiscussion;
