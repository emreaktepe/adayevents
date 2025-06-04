import React from 'react';

const JobCard = ({ job }) => {
  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      {/* Job Title and Company */}
      <div className="mb-4">
        <h3 className="text-xl font-semibold text-gray-900">{job.title}</h3>
        <p className="text-gray-600">{job.company}</p>
      </div>

      {/* Job Category */}
      <span className="inline-block px-3 py-1 text-sm font-semibold text-blue-600 bg-blue-100 rounded-full mb-4">
        {job.category}
      </span>

      {/* Job Details */}
      <div className="space-y-2 mb-4">
        <p className="text-gray-600">
          <i className="fas fa-map-marker-alt mr-2"></i>
          {job.location}
        </p>
        <p className="text-gray-600">
          <i className="fas fa-briefcase mr-2"></i>
          {job.type}
        </p>
        {job.salary && (
          <p className="text-gray-600">
            <i className="fas fa-money-bill-wave mr-2"></i>
            {job.salary}
          </p>
        )}
      </div>

      {/* Job Description */}
      <p className="text-gray-600 mb-4 line-clamp-3">{job.description}</p>

      {/* Requirements */}
      {job.requirements && (
        <div className="mb-4">
          <h4 className="text-sm font-semibold text-gray-700 mb-2">Requirements:</h4>
          <ul className="list-disc list-inside text-gray-600 text-sm">
            {job.requirements.map((req, index) => (
              <li key={index}>{req}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Posted Date */}
      <p className="text-sm text-gray-500 mb-4">
        Posted {new Date(job.posted_date).toLocaleDateString()}
      </p>

      {/* Apply Button */}
      <a
        href={job.application_url}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full text-center bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
      >
        Apply Now
      </a>
    </div>
  );
};

export default JobCard; 