import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { PlusCircle, Edit, Trash2, Search, CheckSquare, XSquare, Clock } from 'lucide-react';
import Loading from '../../components/ui/Loading';

interface NewsArticle {
  id: string;
  title: string;
  category: string;
  status: 'published' | 'draft' | 'archived';
  author_name: string;
  published_at: string;
  created_at: string;
  views: number;
}

const ManageNews: React.FC = () => {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchNews();
  }, []);

  const fetchNews = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('news')
        .select('id, title, category, status, author_name, published_at, created_at, views')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNews(data || []);
    } catch (error) {
      console.error('Error fetching news:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteNews = async (newsId: string) => {
    if (window.confirm('Bu haberi silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.')) {
      try {
        const { error } = await supabase.from('news').delete().eq('id', newsId);
        if (error) throw error;
        fetchNews(); // Refresh list
      } catch (error) {
        console.error('Error deleting news:', error);
        alert('Haber silinirken bir hata oluştu.');
      }
    }
  };
  
  const getStatusChip = (status: NewsArticle['status']) => {
    switch (status) {
      case 'published':
        return <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-medium bg-green-100 text-green-800"><CheckSquare size={14} />Yayınlandı</span>;
      case 'draft':
        return <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800"><Clock size={14} />Taslak</span>;
      case 'archived':
        return <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800"><XSquare size={14} />Arşivlendi</span>;
      default:
        return null;
    }
  };

  const filteredNews = news.filter(article =>
    article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    article.author_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <header className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Haber Yönetimi</h1>
          <p className="text-gray-500 mt-1">Yeni haberler oluşturun, mevcutları düzenleyin veya silin.</p>
        </div>
        <Link to="/admin/news/create" className="inline-flex items-center gap-2 bg-blue-600 text-white py-2 px-4 rounded-lg shadow-sm hover:bg-blue-700 transition-colors">
          <PlusCircle size={20} />
          <span>Yeni Haber Ekle</span>
        </Link>
      </header>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Başlık veya yazara göre ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border rounded-md"
            />
          </div>
        </div>

        {loading ? (
          <Loading />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Başlık</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Yazar</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kategori</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Durum</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Görüntülenme</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-mouthor_namedium text-gray-500 uppercase tracking-wider">Yayın Tarihi</th>
                  <th scope="col" className="relative px-6 py-3"><span className="sr-only">Eylemler</span></th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredNews.map((article) => (
                  <tr key={article.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{article.title}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{article.author_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{article.category}</td>
                    <td className="px-6 py-4 whitespace-nowrap">{getStatusChip(article.status)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{article.views}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {article.published_at ? format(new Date(article.published_at), 'dd MMM yyyy, HH:mm', { locale: tr }) : 'Yayınlanmadı'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-3">
                        <Link to={`/admin/news/edit/${article.id}`} className="text-blue-600 hover:text-blue-900"><Edit size={18} /></Link>
                        <button onClick={() => deleteNews(article.id)} className="text-red-600 hover:text-red-900"><Trash2 size={18} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageNews; 