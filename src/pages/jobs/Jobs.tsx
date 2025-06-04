import React, { useState } from 'react';
import { Link } from 'react-router-dom';

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  type: 'full-time' | 'part-time' | 'internship' | 'remote';
  description: string;
  requirements: string[];
  postedDate: string;
  logo: string;
}

const mockJobs: Job[] = [
  {
    id: '1',
    title: 'Senior Software Engineer',
    company: 'Tech Innovators',
    location: 'Istanbul, Turkey',
    type: 'full-time',
    description: 'We are looking for an experienced software engineer to join our team.',
    requirements: [
      '5+ years of experience in software development',
      'Strong knowledge of JavaScript/TypeScript',
      'Experience with React and Node.js',
      'Bachelor\'s degree in Computer Science or related field',
    ],
    postedDate: '2024-02-15',
    logo: 'https://via.placeholder.com/150',
  },
  {
    id: '2',
    title: 'Marketing Intern',
    company: 'Global Brands',
    location: 'Remote',
    type: 'internship',
    description: 'Join our marketing team for a 3-month internship program.',
    requirements: [
      'Currently enrolled in a marketing or related program',
      'Strong communication skills',
      'Basic knowledge of digital marketing',
      'Proficiency in English',
    ],
    postedDate: '2024-02-20',
    logo: 'https://via.placeholder.com/150',
  },
  {
    id: '3',
    title: 'UX/UI Designer',
    company: 'Creative Solutions',
    location: 'London, UK',
    type: 'full-time',
    description: 'We are seeking a talented UX/UI designer to create beautiful and functional interfaces.',
    requirements: [
      '3+ years of experience in UX/UI design',
      'Proficiency in Figma and Adobe Creative Suite',
      'Strong portfolio showcasing web and mobile designs',
      'Experience with user research and testing',
    ],
    postedDate: '2024-02-25',
    logo: 'https://via.placeholder.com/150',
  },
];

const Jobs: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');

  const jobTypes = ['all', 'full-time', 'part-time', 'internship', 'remote'];
  const locations = ['all', 'Istanbul, Turkey', 'London, UK', 'Remote'];

  const filteredJobs = mockJobs.filter((job) => {
    const matchesSearch = job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === 'all' || job.type === selectedType;
    const matchesLocation = selectedLocation === 'all' || job.location === selectedLocation;

    return matchesSearch && matchesType && matchesLocation;
  });

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Job Opportunities
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Find your next career opportunity with BILGI alumni companies.
        </p>
      </div>

      {/* Search and filters */}
      <div className="mt-8 flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search jobs..."
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-4">
          <select
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            {jobTypes.map((type) => (
              <option key={type} value={type}>
                {type === 'all' ? 'All Types' : type.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
              </option>
            ))}
          </select>
          <select
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
          >
            {locations.map((location) => (
              <option key={location} value={location}>
                {location === 'all' ? 'All Locations' : location}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Jobs list */}
      <div className="mt-8 space-y-6">
        {filteredJobs.map((job) => (
          <div
            key={job.id}
            className="bg-white overflow-hidden shadow rounded-lg"
          >
            <div className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <img
                    className="h-12 w-12 rounded-full"
                    src={job.logo}
                    alt={job.company}
                  />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-gray-900">
                    {job.title}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {job.company}
                  </p>
                </div>
                <div className="ml-auto">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                    {job.type.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                  </span>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-sm text-gray-500">
                  {job.description}
                </p>
              </div>
              <div className="mt-4">
                <h4 className="text-sm font-medium text-gray-900">Requirements:</h4>
                <ul className="mt-2 list-disc list-inside text-sm text-gray-500">
                  {job.requirements.map((requirement, index) => (
                    <li key={index}>{requirement}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center text-sm text-gray-500">
                  <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {job.location}
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Posted {new Date(job.postedDate).toLocaleDateString('tr-TR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </div>
              </div>
              <div className="mt-6">
                <Link
                  to={`/jobs/${job.id}`}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                >
                  Apply Now
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredJobs.length === 0 && (
        <div className="mt-8 text-center">
          <p className="text-gray-500">No jobs found matching your criteria.</p>
        </div>
      )}
    </div>
  );
};

export default Jobs; 