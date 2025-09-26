import React from 'react';

const StatCard = ({ title, value, icon, color }) => (
  <div className="bg-white rounded-lg shadow-md p-6">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className="text-2xl font-semibold text-gray-900 mt-1">{value}</p>
      </div>
      <div className={`p-3 rounded-full ${color}`}>
        <i className={`${icon} text-white text-xl`}></i>
      </div>
    </div>
  </div>
);

const DashboardStats = ({ stats }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatCard
        title="Total Alumni"
        value={stats.totalAlumni}
        icon="fas fa-users"
        color="bg-blue-500"
      />
      <StatCard
        title="Active Events"
        value={stats.activeEvents}
        icon="fas fa-calendar-alt"
        color="bg-green-500"
      />
      <StatCard
        title="Job Postings"
        value={stats.jobPostings}
        icon="fas fa-briefcase"
        color="bg-purple-500"
      />
      <StatCard
        title="News Articles"
        value={stats.newsArticles}
        icon="fas fa-newspaper"
        color="bg-orange-500"
      />
    </div>
  );
};

export default DashboardStats;
