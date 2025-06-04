import React, { useState } from 'react';
import { Link } from 'react-router-dom';

interface ForumPost {
  id: string;
  title: string;
  content: string;
  author: {
    id: string;
    name: string;
    avatar: string;
  };
  category: 'general' | 'career' | 'events' | 'alumni';
  createdAt: string;
  replies: number;
  views: number;
  lastReply?: {
    author: string;
    date: string;
  };
}

const mockPosts: ForumPost[] = [
  {
    id: '1',
    title: 'Looking for Software Engineering Internship',
    content: 'I am a final year Computer Engineering student looking for internship opportunities...',
    author: {
      id: '1',
      name: 'Ahmet Yılmaz',
      avatar: 'https://via.placeholder.com/150',
    },
    category: 'career',
    createdAt: '2024-02-15T10:00:00Z',
    replies: 5,
    views: 120,
    lastReply: {
      author: 'Mehmet Kaya',
      date: '2024-02-16T15:30:00Z',
    },
  },
  {
    id: '2',
    title: 'Alumni Reunion 2024 - Who\'s Coming?',
    content: 'Let\'s discuss the upcoming alumni reunion and share our expectations...',
    author: {
      id: '2',
      name: 'Ayşe Demir',
      avatar: 'https://via.placeholder.com/150',
    },
    category: 'events',
    createdAt: '2024-02-20T14:00:00Z',
    replies: 12,
    views: 250,
    lastReply: {
      author: 'Zeynep Yıldız',
      date: '2024-02-21T09:15:00Z',
    },
  },
  {
    id: '3',
    title: 'Share Your Success Stories',
    content: 'Let\'s create a thread where we can share our career success stories...',
    author: {
      id: '3',
      name: 'Mehmet Kaya',
      avatar: 'https://via.placeholder.com/150',
    },
    category: 'alumni',
    createdAt: '2024-02-25T16:45:00Z',
    replies: 8,
    views: 180,
    lastReply: {
      author: 'Ali Öztürk',
      date: '2024-02-26T11:20:00Z',
    },
  },
];

const Forum: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = ['all', 'general', 'career', 'events', 'alumni'];

  const filteredPosts = mockPosts.filter((post) => {
    const matchesSearch = post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || post.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Alumni Forum
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Connect with fellow alumni, share experiences, and discuss topics that matter to you.
        </p>
      </div>

      {/* Search and filters */}
      <div className="mt-8 flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search discussions..."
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
          <Link
            to="/forum/new"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
          >
            New Discussion
          </Link>
        </div>
      </div>

      {/* Forum posts */}
      <div className="mt-8 bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {filteredPosts.map((post) => (
            <li key={post.id}>
              <Link to={`/forum/${post.id}`} className="block hover:bg-gray-50">
                <div className="px-4 py-4 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <img
                          className="h-10 w-10 rounded-full"
                          src={post.author.avatar}
                          alt={post.author.name}
                        />
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-indigo-600">
                          {post.title}
                        </p>
                        <p className="text-sm text-gray-500">
                          Posted by {post.author.name}
                        </p>
                      </div>
                    </div>
                    <div className="ml-2 flex-shrink-0 flex">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                        {post.category.charAt(0).toUpperCase() + post.category.slice(1)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 sm:flex sm:justify-between">
                    <div className="sm:flex">
                      <p className="flex items-center text-sm text-gray-500">
                        {post.content.substring(0, 100)}...
                      </p>
                    </div>
                    <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                      <div className="flex items-center">
                        <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                        {post.replies} replies
                      </div>
                      <div className="ml-4 flex items-center">
                        <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        {post.views} views
                      </div>
                    </div>
                  </div>
                  {post.lastReply && (
                    <div className="mt-2 text-sm text-gray-500">
                      Last reply by {post.lastReply.author} on{' '}
                      {new Date(post.lastReply.date).toLocaleDateString('tr-TR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </div>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {filteredPosts.length === 0 && (
        <div className="mt-8 text-center">
          <p className="text-gray-500">No discussions found matching your criteria.</p>
        </div>
      )}
    </div>
  );
};

export default Forum; 