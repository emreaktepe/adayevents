import React from 'react';
import { Link } from 'react-router-dom';

const AlumniCard = ({ alumni }) => {
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="p-6">
        <div className="flex items-center mb-4">
          <div className="w-16 h-16 rounded-full bg-gray-200 mr-4">
            {alumni.profile_image && (
              <img
                src={alumni.profile_image}
                alt={alumni.name}
                className="w-full h-full rounded-full object-cover"
              />
            )}
          </div>
          <div>
            <h3 className="text-xl font-semibold">{alumni.name}</h3>
            <p className="text-gray-600">{alumni.graduation_year}</p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-gray-600">
            <i className="fas fa-graduation-cap mr-2"></i>
            {alumni.department}
          </p>
          <p className="text-gray-600">
            <i className="fas fa-briefcase mr-2"></i>
            {alumni.current_position}
          </p>
          <p className="text-gray-600">
            <i className="fas fa-building mr-2"></i>
            {alumni.company}
          </p>
          <p className="text-gray-600">
            <i className="fas fa-map-marker-alt mr-2"></i>
            {alumni.location}
          </p>
        </div>

        <div className="mt-4 flex space-x-2">
          {alumni.linkedin_url && (
            <a
              href={alumni.linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800"
            >
              <i className="fab fa-linkedin"></i>
            </a>
          )}
          {alumni.twitter_url && (
            <a
              href={alumni.twitter_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-600"
            >
              <i className="fab fa-twitter"></i>
            </a>
          )}
        </div>

        <div className="mt-6">
          <Link
            to={`/alumni/${alumni.id}`}
            className="block w-full text-center bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            View Profile
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AlumniCard; 