import React from 'react';

const About: React.FC = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-6">About Us</h1>
      
      <div className="prose max-w-none">
        <p className="text-gray-600 mb-4">
          Welcome to our Alumni Network Platform. We are dedicated to connecting graduates, 
          fostering professional relationships, and creating opportunities for growth and collaboration.
        </p>

        <h2 className="text-2xl font-semibold text-gray-700 mt-8 mb-4">Our Mission</h2>
        <p className="text-gray-600 mb-4">
          Our mission is to build and maintain a strong, supportive community of alumni who can 
          help each other grow professionally and personally. We aim to facilitate meaningful 
          connections and provide valuable resources for our members.
        </p>

        <h2 className="text-2xl font-semibold text-gray-700 mt-8 mb-4">What We Offer</h2>
        <ul className="list-disc list-inside text-gray-600 mb-4">
          <li>Professional networking opportunities</li>
          <li>Career development resources</li>
          <li>Event organization and participation</li>
          <li>Job postings and career opportunities</li>
          <li>News and updates from the community</li>
          <li>Discussion forums for knowledge sharing</li>
        </ul>

        <h2 className="text-2xl font-semibold text-gray-700 mt-8 mb-4">Join Our Community</h2>
        <p className="text-gray-600 mb-4">
          Whether you're a recent graduate or an experienced professional, our platform offers 
          something for everyone. Join us to stay connected, share experiences, and grow together.
        </p>
      </div>
    </div>
  );
};

export default About; 