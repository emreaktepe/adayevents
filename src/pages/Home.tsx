import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import Hero from '../components/home/Hero';
import StatsSection from '../components/home/StatsSection';
import NewsSection from '../components/home/NewsSection';
import EventsSection from '../components/home/EventsSection';
import JobsSection from '../components/home/JobsSection';
import TestimonialsSection from '../components/home/TestimonialsSection';

const Home: React.FC = () => {
  const { user, profile } = useAuthStore();
  const navigate = useNavigate();

  // Redirect authenticated users to their dashboard
  useEffect(() => {
    if (user && profile) {
      if (profile.membership_status === 'pending') {
        navigate('/dashboard');
      } else if (profile.membership_status === 'active') {
        navigate('/dashboard');
      }
    }
  }, [user, profile, navigate]);

  // Show public homepage for non-authenticated users
  return (
    <div className="bg-white min-h-screen">
      <Hero />
      <StatsSection />
      <NewsSection news={[]} />
      <EventsSection events={[]} />
      <JobsSection jobs={[]} />
      <TestimonialsSection />
    </div>
  );
};

export default Home;