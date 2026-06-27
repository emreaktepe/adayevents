import React, { useState } from 'react';
import { Plus, Edit3, Trash2, Calendar, Headphones, Music } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import ImageUpload from '../ui/ImageUpload';
import { formatDate } from '../../lib/utils';

interface SimplePodcast {
  id: string;
  title: string;
  description: string;
  spotifyEmbedHtml: string;
  coverImage?: string;
  status: 'published' | 'draft';
  createdAt: Date;
  updatedAt: Date;
}

interface PodcastManagementProps {
  podcasts: SimplePodcast[];
  onCreatePodcast: (podcast: Omit<SimplePodcast, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdatePodcast: (id: string, podcast: Partial<SimplePodcast>) => void;
  onDeletePodcast: (id: string) => void;
}

const statusColors = {
  published: 'bg-green-100 text-green-800',
  draft: 'bg-gray-100 text-gray-800',
};

const PodcastManagement: React.FC<PodcastManagementProps> = ({
  podcasts,
  onCreatePodcast,
  onUpdatePodcast,
  onDeletePodcast
}) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingPodcast, setEditingPodcast] = useState<SimplePodcast | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    spotifyEmbedHtml: '',
    coverImage: '',
    status: 'draft' as 'published' | 'draft'
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
  };


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingPodcast) {
      onUpdatePodcast(editingPodcast.id, formData);
      setEditingPodcast(null);
    } else {
      onCreatePodcast(formData);
    }

    resetForm();
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      spotifyEmbedHtml: '',
      coverImage: '',
      status: 'draft'
    });
    setShowCreateForm(false);
  };

  const startEdit = (podcast: SimplePodcast) => {
    setEditingPodcast(podcast);
    setFormData({
      title: podcast.title,
      description: podcast.description,
      spotifyEmbedHtml: podcast.spotifyEmbedHtml,
      coverImage: podcast.coverImage || '',
      status: podcast.status
    });
    setShowCreateForm(true);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-2xl font-bold text-gray-900">Podcast Yönetimi</h2>
          <p className="text-sm sm:text-base text-gray-600">Derneğin podcast'lerini yönetin ve yeni bölümler ekleyin.</p>
        </div>
        <Button 
          onClick={() => setShowCreateForm(true)} 
          leftIcon={<Plus size={16} className="sm:w-5 sm:h-5" />}
          className="w-full sm:w-auto"
        >
          Yeni Podcast Ekle
        </Button>
      </div>

      {/* Create/Edit Form */}
      {showCreateForm && (
        <Card>
          <CardContent className="p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold mb-4">
              {editingPodcast ? 'Podcast Düzenle' : 'Yeni Podcast Ekle'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Podcast Başlığı
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
                    placeholder="Podcast başlığını girin"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <ImageUpload
                    label="Kapak Görseli (Opsiyonel)"
                    value={formData.coverImage}
                    onChange={(url) => setFormData(prev => ({ ...prev, coverImage: url }))}
                    folder="podcast"
                    helperText="Önerilen boyut: 400x400 piksel (kare görsel)"
                    previewHeight="h-32"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Durum
                  </label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="draft">Taslak</option>
                    <option value="published">Yayında</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Podcast Açıklaması
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
                  placeholder="Podcast hakkında kısa açıklama yazın"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Spotify Embed HTML Kodu
                </label>
                <textarea
                  name="spotifyEmbedHtml"
                  value={formData.spotifyEmbedHtml}
                  onChange={handleInputChange}
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500 font-mono text-sm"
                  placeholder='<iframe src="https://open.spotify.com/embed/episode/..." width="100%" height="352" frameBorder="0" allowtransparency="true" allow="encrypted-media"></iframe>'
                        required
                      />
                <p className="text-sm text-gray-500 mt-1">
                  Spotify'dan embed kodunu kopyalayıp buraya yapıştırın
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-end gap-3">
                <Button type="button" variant="outline" onClick={resetForm} className="w-full sm:w-auto">
                  İptal
                </Button>
                <Button type="submit" className="bg-purple-600 hover:bg-purple-700 w-full sm:w-auto">
                  {editingPodcast ? 'Güncelle' : 'Ekle'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Podcast List */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6">
        {podcasts.map((podcast) => (
          <Card key={podcast.id} className="overflow-hidden">
            <CardContent className="p-0">
              <div className="flex flex-col sm:flex-row">
                <div className="w-full sm:w-48 h-32 sm:h-32 flex-shrink-0">
                  <img
                    src={podcast.coverImage || 'https://images.pexels.com/photos/7672236/pexels-photo-7672236.jpeg?auto=compress&cs=tinysrgb&w=400'}
                    alt={podcast.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                
                <div className="flex-1 p-4 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
                        <h3 className="text-base sm:text-lg font-semibold text-gray-900 truncate">{podcast.title}</h3>
                        <Badge className={`${statusColors[podcast.status]} text-xs w-fit`}>
                          {podcast.status === 'published' ? 'Yayında' : 'Taslak'}
                        </Badge>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row sm:items-center text-xs sm:text-sm text-gray-500 gap-2 sm:gap-4 mb-3">
                        <span className="flex items-center">
                          <Calendar className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                          {formatDate(podcast.createdAt)}
                        </span>
                        <span className="flex items-center">
                          <Music className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                          Spotify Embed
                        </span>
                      </div>
                      
                      <p className="text-gray-600 text-xs sm:text-sm line-clamp-2 mb-3">
                        {podcast.description}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-2 sm:ml-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startEdit(podcast)}
                        className="flex-1 sm:flex-none text-xs sm:text-sm"
                      >
                        <Edit3 size={14} className="sm:w-4 sm:h-4" />
                        <span className="ml-1 sm:hidden">Düzenle</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onDeletePodcast(podcast.id)}
                        className="text-red-600 hover:text-red-700 hover:border-red-300 flex-1 sm:flex-none text-xs sm:text-sm"
                      >
                        <Trash2 size={14} className="sm:w-4 sm:h-4" />
                        <span className="ml-1 sm:hidden">Sil</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {podcasts.length === 0 && (
        <Card>
          <CardContent className="text-center py-8 sm:py-12">
            <Headphones className="h-12 w-12 sm:h-16 sm:w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">Henüz podcast yok</h3>
            <p className="text-sm sm:text-base text-gray-600 mb-4">İlk podcast'inizi ekleyerek başlayın.</p>
            <Button 
              onClick={() => setShowCreateForm(true)} 
              leftIcon={<Plus size={16} className="sm:w-5 sm:h-5" />}
              className="w-full sm:w-auto"
            >
              İlk Podcast'i Ekle
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default PodcastManagement;
