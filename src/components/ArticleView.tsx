import React from 'react';
import { format } from 'date-fns';

const ArticleView = ({ article }) => {
  return (
    <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md overflow-hidden">
      {/* Article Header Image */}
      <div className="h-96 bg-gray-200">
        {article.image_url && (
          <img
            src={article.image_url}
            alt={article.title}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      <div className="p-8">
        {/* Article Category */}
        <span className="inline-block px-3 py-1 text-sm font-semibold text-blue-600 bg-blue-100 rounded-full mb-4">
          {article.category}
        </span>

        {/* Article Title */}
        <h1 className="text-3xl font-bold mb-4">{article.title}</h1>

        {/* Article Metadata */}
        <div className="flex items-center justify-between text-sm text-gray-500 mb-6">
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
        <div className="flex items-center mb-8 pb-6 border-b">
          <div className="w-12 h-12 rounded-full bg-gray-200 mr-4">
            {article.author_image && (
              <img
                src={article.author_image}
                alt={article.author_name}
                className="w-full h-full rounded-full object-cover"
              />
            )}
          </div>
          <div>
            <p className="font-medium text-gray-900">{article.author_name}</p>
            <p className="text-sm text-gray-500">{article.author_title}</p>
          </div>
        </div>

        {/* Article Content */}
        <div className="prose max-w-none">
          {article.content}
        </div>

        {/* Tags */}
        {article.tags && article.tags.length > 0 && (
          <div className="mt-8 pt-6 border-t">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Tags:</h3>
            <div className="flex flex-wrap gap-2">
              {article.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Share Buttons */}
        <div className="mt-8 pt-6 border-t">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Share this article:</h3>
          <div className="flex space-x-4">
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(window.location.href)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-600"
            >
              <i className="fab fa-twitter text-xl"></i>
            </a>
            <a
              href={`https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(window.location.href)}&title=${encodeURIComponent(article.title)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800"
            >
              <i className="fab fa-linkedin text-xl"></i>
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800"
            >
              <i className="fab fa-facebook text-xl"></i>
            </a>
          </div>
        </div>

        {/* Related Articles */}
        {article.related_articles && article.related_articles.length > 0 && (
          <div className="mt-8 pt-6 border-t">
            <h3 className="text-xl font-semibold mb-4">Related Articles</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {article.related_articles.map((relatedArticle) => (
                <div key={relatedArticle.id} className="flex space-x-4">
                  <div className="w-24 h-24 bg-gray-200 rounded-lg overflow-hidden">
                    {relatedArticle.image_url && (
                      <img
                        src={relatedArticle.image_url}
                        alt={relatedArticle.title}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-1">
                      {relatedArticle.title}
                    </h4>
                    <p className="text-sm text-gray-500">
                      {format(new Date(relatedArticle.published_date), 'MMM d, yyyy')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ArticleView; 