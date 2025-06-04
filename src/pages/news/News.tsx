import React, { useState } from 'react';
import { Link } from 'react-router-dom';

interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  author: string;
  publishDate: string;
  category: 'university' | 'alumni' | 'research' | 'events';
  image: string;
}

const mockNews: NewsArticle[] = [
  {
    id: '1',
    title: 'BILGI Ranks Among Top Universities in Turkey',
    summary: 'Istanbul Bilgi University has been ranked among the top universities in Turkey according to the latest rankings.',
    content: 'Istanbul Bilgi University has achieved a significant milestone by being ranked among the top universities in Turkey...',
    author: 'BILGI Communications',
    publishDate: '2024-02-15',
    category: 'university',
    image: 'https://via.placeholder.com/800x400',
  },
  {
    id: '2',
    title: 'Alumni Success Story: From BILGI to Silicon Valley',
    summary: 'Meet our successful alumni who made it to Silicon Valley and learn about their journey.',
    content: 'In this inspiring story, we follow the journey of our alumni who started their career at BILGI and now work in Silicon Valley...',
    author: 'Alumni Relations',
    publishDate: '2024-02-20',
    category: 'alumni',
    image: 'https://via.placeholder.com/800x400',
  },
  {
    id: '3',
    title: 'New Research Center for Artificial Intelligence',
    summary: 'BILGI establishes a new research center focused on artificial intelligence and machine learning.',
    content: 'Istanbul Bilgi University is proud to announce the establishment of a new research center dedicated to artificial intelligence...',
    author: 'Research Office',
    publishDate: '2024-02-25',
    category: 'research',
    image: 'https://via.placeholder.com/800x400',
  },
];

const News: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = ['all', 'university', 'alumni', 'research', 'events'];

  const filteredNews = mockNews.filter((article) => {
    const matchesSearch = article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      article.summary.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || article.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          News & Updates
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Stay informed about the latest news and developments from BILGI.
        </p>
      </div>

      {/* Search and filters */}
      <div className="mt-8 flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search news..."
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
            {categories.map((category) => (
              <option key={category} value={category}>
                {category === 'all' ? 'All Categories' : category.charAt(0).toUpperCase() + category.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Featured article */}
      {filteredNews.length > 0 && (
        <div className="mt-8">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="relative">
              <img
                className="w-full h-64 object-cover"
                src={filteredNews[0].image}
                alt={filteredNews[0].title}
              />
              <div className="absolute top-0 right-0 mt-2 mr-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                  {filteredNews[0].category.charAt(0).toUpperCase() + filteredNews[0].category.slice(1)}
                </span>
              </div>
            </div>
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900">
                {filteredNews[0].title}
              </h2>
              <p className="mt-2 text-gray-500">
                {filteredNews[0].summary}
              </p>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center text-sm text-gray-500">
                  <span>{filteredNews[0].author}</span>
                  <span className="mx-2">•</span>
                  <span>
                    {new Date(filteredNews[0].publishDate).toLocaleDateString('tr-TR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <Link
                  to={`/news/${filteredNews[0].id}`}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                >
                  Read more
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* News grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredNews.slice(1).map((article) => (
          <div
            key={article.id}
            className="bg-white overflow-hidden shadow rounded-lg"
          >
            <div className="relative">
              <img
                className="w-full h-48 object-cover"
                src={article.image}
                alt={article.title}
              />
              <div className="absolute top-0 right-0 mt-2 mr-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                  {article.category.charAt(0).toUpperCase() + article.category.slice(1)}
                </span>
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900">
                {article.title}
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                {article.summary}
              </p>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center text-sm text-gray-500">
                  <span>{article.author}</span>
                  <span className="mx-2">•</span>
                  <span>
                    {new Date(article.publishDate).toLocaleDateString('tr-TR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <Link
                  to={`/news/${article.id}`}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                >
                  Read more
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredNews.length === 0 && (
        <div className="mt-8 text-center">
          <p className="text-gray-500">No news articles found matching your criteria.</p>
        </div>
      )}
    </div>
  );
};

export default News; 