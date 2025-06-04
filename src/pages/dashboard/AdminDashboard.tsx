import React, { useState, useEffect } from 'react';
import { Link, Routes, Route } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
// @ts-ignore
import AdminTable from '../../components/admin/AdminTable';

interface Stat {
  id: string;
  name: string;
  value: string;
  change: string;
  changeType: 'increase' | 'decrease';
}

const mockStats: Stat[] = [
  {
    id: '1',
    name: 'Total Alumni',
    value: '15,234',
    change: '12%',
    changeType: 'increase',
  },
  {
    id: '2',
    name: 'Active Events',
    value: '8',
    change: '3%',
    changeType: 'increase',
  },
  {
    id: '3',
    name: 'Job Postings',
    value: '24',
    change: '5%',
    changeType: 'decrease',
  },
  {
    id: '4',
    name: 'Forum Posts',
    value: '1,234',
    change: '8%',
    changeType: 'increase',
  },
];

const mockEvents = [
  { id: '1', title: 'Tech Career Fair 2024', date: '2024-03-15', location: 'Santral Campus', type: 'networking' },
  { id: '2', title: 'Alumni Reunion 2024', date: '2024-04-20', location: 'Dolapdere Campus', type: 'reunion' },
];

const mockJobs = [
  { id: '1', title: 'Frontend Developer', company: 'Tech Innovators', posted: '2024-07-01', location: 'Remote' },
  { id: '2', title: 'Data Analyst', company: 'DataCorp', posted: '2024-06-15', location: 'Istanbul' },
];

const mockNews = [
  { id: '1', title: 'Alumni Day Announced', date: '2024-07-10', author: 'Admin' },
  { id: '2', title: 'New Career Center Opened', date: '2024-06-20', author: 'Admin' },
];

const AdminDashboard: React.FC = () => {
  const [selectedTab, setSelectedTab] = useState('overview');
  const [alumni, setAlumni] = useState<any[]>([]);
  const [alumniLoading, setAlumniLoading] = useState(false);
  const [userRole, setUserRole] = useState<string>('');

  useEffect(() => {
    // Fetch current user role
    const fetchRole = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from('users')
          .select('role')
          .eq('id', user.id)
          .single();
        setUserRole(data?.role || '');
      }
    };
    fetchRole();
  }, []);

  useEffect(() => {
    if (selectedTab === 'alumni') {
      setAlumniLoading(true);
      supabase
        .from('alumni')
        .select('*')
        .then(({ data }) => {
          setAlumni(data || []);
          setAlumniLoading(false);
        });
    }
  }, [selectedTab]);

  const handleApprove = async (alumniId: string) => {
    await supabase
      .from('alumni')
      .update({ membership_status: 'active' })
      .eq('id', alumniId);
    // Refresh list
    setAlumniLoading(true);
    const { data } = await supabase.from('alumni').select('*');
    setAlumni(data || []);
    setAlumniLoading(false);
  };

  const handleDeactivate = async (alumniId: string) => {
    await supabase
      .from('alumni')
      .update({ membership_status: 'inactive' })
      .eq('id', alumniId);
    // Refresh list
    setAlumniLoading(true);
    const { data } = await supabase.from('alumni').select('*');
    setAlumni(data || []);
    setAlumniLoading(false);
  };

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Admin Dashboard
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Manage your alumni portal and monitor its performance.
        </p>
      </div>

      {/* Navigation tabs */}
      <div className="mt-8 border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setSelectedTab('overview')}
            className={`${
              selectedTab === 'overview'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Overview
          </button>
          <button
            onClick={() => setSelectedTab('alumni')}
            className={`${
              selectedTab === 'alumni'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Alumni Management
          </button>
          <button
            onClick={() => setSelectedTab('events')}
            className={`${
              selectedTab === 'events'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Etkinlik Yönetimi
          </button>
          <button
            onClick={() => setSelectedTab('jobs')}
            className={`${
              selectedTab === 'jobs'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            İş İlanı Yönetimi
          </button>
          <button
            onClick={() => setSelectedTab('news')}
            className={`${
              selectedTab === 'news'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Haber Yönetimi
          </button>
        </nav>
      </div>

      {/* Stats */}
      <div className="mt-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {mockStats.map((stat) => (
            <div
              key={stat.id}
              className="bg-white overflow-hidden shadow rounded-lg"
            >
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-500 truncate">
                      {stat.name}
                    </div>
                    <div className="mt-1 text-3xl font-semibold text-gray-900">
                      {stat.value}
                    </div>
                  </div>
                  <div
                    className={`${
                      stat.changeType === 'increase'
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}
                  >
                    <span className="text-sm font-medium">
                      {stat.changeType === 'increase' ? '+' : '-'}
                      {stat.change}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div className="mt-8">
        <h2 className="text-lg font-medium text-gray-900">Quick Actions</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            to="/admin/events/new"
            className="relative block w-full rounded-lg border-2 border-dashed border-gray-300 p-12 text-center hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span className="mt-2 block text-sm font-medium text-gray-900">
              Create New Event
            </span>
          </Link>

          <Link
            to="/admin/jobs/new"
            className="relative block w-full rounded-lg border-2 border-dashed border-gray-300 p-12 text-center hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
            <span className="mt-2 block text-sm font-medium text-gray-900">
              Post New Job
            </span>
          </Link>

          <Link
            to="/admin/news/new"
            className="relative block w-full rounded-lg border-2 border-dashed border-gray-300 p-12 text-center hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
              />
            </svg>
            <span className="mt-2 block text-sm font-medium text-gray-900">
              Publish News
            </span>
          </Link>
        </div>
      </div>

      {/* Recent activity */}
      <div className="mt-8">
        <h2 className="text-lg font-medium text-gray-900">Recent Activity</h2>
        <div className="mt-4 bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            <li className="px-4 py-4 sm:px-6">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-indigo-600 truncate">
                  New alumni registration
                </p>
                <div className="ml-2 flex-shrink-0 flex">
                  <p className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                    Completed
                  </p>
                </div>
              </div>
              <div className="mt-2 sm:flex sm:justify-between">
                <div className="sm:flex">
                  <p className="flex items-center text-sm text-gray-500">
                    Ahmet Yılmaz registered as a new alumni
                  </p>
                </div>
                <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                  <p>2 hours ago</p>
                </div>
              </div>
            </li>
            <li className="px-4 py-4 sm:px-6">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-indigo-600 truncate">
                  New job posting
                </p>
                <div className="ml-2 flex-shrink-0 flex">
                  <p className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                    Completed
                  </p>
                </div>
              </div>
              <div className="mt-2 sm:flex sm:justify-between">
                <div className="sm:flex">
                  <p className="flex items-center text-sm text-gray-500">
                    Senior Software Engineer position posted by Tech Innovators
                  </p>
                </div>
                <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                  <p>5 hours ago</p>
                </div>
              </div>
            </li>
            <li className="px-4 py-4 sm:px-6">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-indigo-600 truncate">
                  Event registration
                </p>
                <div className="ml-2 flex-shrink-0 flex">
                  <p className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                    Completed
                  </p>
                </div>
              </div>
              <div className="mt-2 sm:flex sm:justify-between">
                <div className="sm:flex">
                  <p className="flex items-center text-sm text-gray-500">
                    15 new registrations for Tech Career Fair 2024
                  </p>
                </div>
                <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                  <p>1 day ago</p>
                </div>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {selectedTab === 'alumni' && (
        <div className="mt-8">
          <AdminTable
            title="Alumni Management"
            columns={[
              { key: 'first_name', label: 'First Name' },
              { key: 'last_name', label: 'Last Name' },
              { key: 'email', label: 'Email', render: (_: any, row: any) => row.email || '-' },
              { key: 'membership_status', label: 'Status', render: (val: string) => val.charAt(0).toUpperCase() + val.slice(1) },
              {
                key: 'actions',
                label: 'Actions',
                render: (_: any, row: any) => (
                  <div className="flex space-x-2">
                    {userRole === 'admin' && row.membership_status !== 'active' && (
                      <button
                        className="bg-green-500 text-white px-2 py-1 rounded"
                        onClick={() => handleApprove(row.id)}
                      >
                        Approve
                      </button>
                    )}
                    {userRole === 'admin' && row.membership_status !== 'inactive' && (
                      <button
                        className="bg-yellow-500 text-white px-2 py-1 rounded"
                        onClick={() => handleDeactivate(row.id)}
                      >
                        Deactivate
                      </button>
                    )}
                  </div>
                )
              }
            ]}
            data={alumni}
            isLoading={alumniLoading}
            onEdit={() => {}}
            onDelete={() => {}}
            onAdd={() => {}}
          />
        </div>
      )}

      {selectedTab === 'events' && (
        <div className="mt-8">
          <AdminTable
            title="Etkinlik Yönetimi"
            columns={[
              { key: 'title', label: 'Başlık' },
              { key: 'date', label: 'Tarih' },
              { key: 'location', label: 'Lokasyon' },
              { key: 'type', label: 'Tür' },
            ]}
            data={mockEvents}
            isLoading={false}
            onEdit={() => {}}
            onDelete={() => {}}
            onAdd={() => {}}
          />
        </div>
      )}

      {selectedTab === 'jobs' && (
        <div className="mt-8">
          <AdminTable
            title="İş İlanı Yönetimi"
            columns={[
              { key: 'title', label: 'Pozisyon' },
              { key: 'company', label: 'Şirket' },
              { key: 'posted', label: 'Yayın Tarihi' },
              { key: 'location', label: 'Lokasyon' },
            ]}
            data={mockJobs}
            isLoading={false}
            onEdit={() => {}}
            onDelete={() => {}}
            onAdd={() => {}}
          />
        </div>
      )}

      {selectedTab === 'news' && (
        <div className="mt-8">
          <AdminTable
            title="Haber Yönetimi"
            columns={[
              { key: 'title', label: 'Başlık' },
              { key: 'date', label: 'Tarih' },
              { key: 'author', label: 'Yazar' },
            ]}
            data={mockNews}
            isLoading={false}
            onEdit={() => {}}
            onDelete={() => {}}
            onAdd={() => {}}
          />
        </div>
      )}
    </div>
  );
};

export default AdminDashboard; 