import React from 'react';
import { Link } from 'react-router-dom';

const About = () => {
  return (
    <div className="max-w-4xl mx-auto">
      {/* Hero Section */}
      <section className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">About Alumni Portal</h1>
        <p className="text-xl text-gray-600">
          Connecting graduates, fostering relationships, and creating opportunities for growth and success.
        </p>
      </section>

      {/* Mission & Vision */}
      <section className="mb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4">Our Mission</h2>
            <p className="text-gray-600">
              To create a vibrant and engaged alumni community that supports lifelong learning,
              professional development, and meaningful connections between graduates and their alma mater.
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-4">Our Vision</h2>
            <p className="text-gray-600">
              To be the leading platform for alumni engagement, fostering a strong network of
              graduates who contribute to each other's success and the growth of our institution.
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mb-12">
        <h2 className="text-2xl font-bold mb-6">What We Offer</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <i className="fas fa-users text-3xl text-blue-600 mb-4"></i>
            <h3 className="text-xl font-semibold mb-2">Alumni Network</h3>
            <p className="text-gray-600">
              Connect with fellow graduates, share experiences, and build lasting relationships.
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <i className="fas fa-briefcase text-3xl text-blue-600 mb-4"></i>
            <h3 className="text-xl font-semibold mb-2">Career Support</h3>
            <p className="text-gray-600">
              Access job opportunities, mentorship programs, and professional development resources.
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <i className="fas fa-calendar text-3xl text-blue-600 mb-4"></i>
            <h3 className="text-xl font-semibold mb-2">Events & Activities</h3>
            <p className="text-gray-600">
              Participate in networking events, workshops, and social gatherings.
            </p>
          </div>
        </div>
      </section>

      {/* Join Section */}
      <section className="bg-blue-600 text-white rounded-lg p-8 text-center">
        <h2 className="text-2xl font-bold mb-4">Join Our Community</h2>
        <p className="mb-6">
          Become part of our growing alumni network and start connecting with fellow graduates today.
        </p>
        <div className="space-x-4">
          <Link
            to="/register"
            className="bg-white text-blue-600 px-6 py-3 rounded-md font-semibold hover:bg-gray-100"
          >
            Register Now
          </Link>
          <Link
            to="/contact"
            className="border-2 border-white px-6 py-3 rounded-md font-semibold hover:bg-white hover:text-blue-600"
          >
            Contact Us
          </Link>
        </div>
      </section>

      {/* Team Section */}
      <section className="mt-12">
        <h2 className="text-2xl font-bold mb-6">Our Team</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow-md text-center">
            <div className="w-32 h-32 mx-auto mb-4 rounded-full bg-gray-200"></div>
            <h3 className="text-xl font-semibold mb-2">John Doe</h3>
            <p className="text-gray-600 mb-2">Alumni Relations Director</p>
            <p className="text-sm text-gray-500">
              Dedicated to fostering strong alumni connections and community engagement.
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md text-center">
            <div className="w-32 h-32 mx-auto mb-4 rounded-full bg-gray-200"></div>
            <h3 className="text-xl font-semibold mb-2">Jane Smith</h3>
            <p className="text-gray-600 mb-2">Career Services Manager</p>
            <p className="text-sm text-gray-500">
              Helping alumni achieve their professional goals through mentorship and resources.
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md text-center">
            <div className="w-32 h-32 mx-auto mb-4 rounded-full bg-gray-200"></div>
            <h3 className="text-xl font-semibold mb-2">Mike Johnson</h3>
            <p className="text-gray-600 mb-2">Events Coordinator</p>
            <p className="text-sm text-gray-500">
              Creating memorable experiences and networking opportunities for our alumni.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
