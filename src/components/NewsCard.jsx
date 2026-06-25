import React from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';

const NewsCard = ({ article }) => {
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      {/* Article Image */}
      <div className="aspect-video w-full bg-gray-200 overflow-hidden">
        {article.image_url && (
          <img
            src={article.image_url}
            alt={article.title}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      <div className="p-6">
        {/* Article Category */}
        <span className="inline-block px-3 py-1 text-sm font-semibold text-primary bg-primary-50 border border-primary-100 rounded-md mb-2">
          {article.category}
        </span>

        {/* Article Title */}
        <h3 className="text-xl font-semibold mb-2">{article.title}</h3>

        {/* Article Description */}
        <p className="text-gray-600 mb-4 line-clamp-3">{article.description}</p>

        {/* Article Metadata */}
        <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
          <div className="flex items-center">
            <i className="far fa-calendar mr-2"></i>
            {format(new Date(article.published_date), 'MMMM d, yyyy')}
          </div>
          <div className="flex items-center">
            <i className="far fa-clock mr-2"></i>
            {article.reading_time} min read
          </div>
        </div>

        {/* Author Info */}
        <div className="flex items-center mb-4">
          <div className="w-10 h-10 rounded-full bg-gray-200 mr-3">
            {article.author_image && (
              <img
                src={article.author_image}
                alt={article.author_name}
                className="w-full h-full rounded-full object-cover"
              />
            )}
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">{article.author_name}</p>
            <p className="text-sm text-gray-500">{article.author_title}</p>
          </div>
        </div>

        {/* Read More Link */}
        <Link
          to={`/news/${article.id}`}
          className="block w-full text-center bg-primary text-white px-4 py-2 rounded-md hover:bg-primary-700 transition-colors"
        >
          Read More
        </Link>
      </div>
    </div>
  );
};

export default NewsCard;
