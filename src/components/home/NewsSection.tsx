import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, User } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { formatDate, truncateText } from '../../lib/utils';
import { News, NewsCategory } from '../../types';

interface NewsSectionProps {
  news: News[];
}

const categoryColors: Record<NewsCategory, string> = {
  announcement: 'bg-blue-100 text-blue-800',
  achievement: 'bg-green-100 text-green-800',
  news: 'bg-purple-100 text-purple-800',
  interview: 'bg-orange-100 text-orange-800',
};

const NewsSection: React.FC<NewsSectionProps> = ({ news }) => {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900">Son Haberler</h2>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl mx-auto">
            Mezunlarımızın başarıları, üniversite duyuruları ve dernek faaliyetleri hakkında güncel bilgiler.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {news.slice(0, 3).map((item) => (
            <Link key={item.id} to={`/news/${item.slug}`} className="group">
              <Card hoverable className="h-full flex flex-col overflow-hidden transition-all duration-300 group-hover:shadow-xl">
                <div className="relative aspect-video w-full overflow-hidden">
                  <img
                    src={item.featuredImage || 'https://images.pexels.com/photos/3184360/pexels-photo-3184360.jpeg?auto=compress&cs=tinysrgb&w=600&h=400&dpr=2'}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3">
                    <Badge
                      className={`${categoryColors[item.category]} text-xs px-2 py-1`}
                    >
                      {item.category.charAt(0).toUpperCase() + item.category.slice(1)}
                    </Badge>
                  </div>
                </div>
                
                <CardContent className="flex-grow flex flex-col p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                    {item.title}
                  </h3>
                  
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {truncateText(item.excerpt || item.content, 100)}
                  </p>
                  
                  <div className="mt-auto flex items-center text-xs text-gray-500 space-x-3">
                    <div className="flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      <span>{formatDate(item.publishedAt || item.createdAt)}</span>
                    </div>
                    
                    <div className="flex items-center">
                      <User className="h-3 w-3 mr-1" />
                      <span>Admin</span>
                    </div>
                  </div>
                  
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <span className="text-sm font-medium text-blue-600 group-hover:text-blue-700 transition-colors">
                      Devamını Oku →
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
        
        <div className="mt-12 text-center">
          <Link to="/news">
            <Button variant="outline" size="lg">
              Tüm Haberleri Gör
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default NewsSection;
