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
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {news.slice(0, 3).map((item) => (
            <Card key={item.id} hoverable className="h-full flex flex-col">
              <div className="relative h-48 w-full">
                <img
                  src={item.featuredImage || 'https://images.pexels.com/photos/3184360/pexels-photo-3184360.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2'}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute top-4 left-4">
                  <Badge
                    className={categoryColors[item.category]}
                  >
                    {item.category.charAt(0).toUpperCase() + item.category.slice(1)}
                  </Badge>
                </div>
              </div>
              
              <CardContent className="flex-grow flex flex-col">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {item.title}
                </h3>
                
                <div className="mt-2 flex items-center text-sm text-gray-500 space-x-4">
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 mr-1 flex-shrink-0" />
                    <span>{formatDate(item.publishedAt || item.createdAt)}</span>
                  </div>
                  
                  <div className="flex items-center">
                    <User className="h-4 w-4 mr-1 flex-shrink-0" />
                    <span>Admin</span>
                  </div>
                </div>
                
                <p className="mt-4 text-gray-600">
                  {truncateText(item.excerpt || item.content, 150)}
                </p>
                
                <div className="mt-auto pt-6">
                  <Link to={`/news/${item.slug}`}>
                    <Button variant="link" className="p-0 h-auto text-primary">
                      Devamını Oku
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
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