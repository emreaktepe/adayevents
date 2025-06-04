import React, { useState } from 'react';
import { Link } from 'react-router-dom';

interface Alumni {
  id: string;
  name: string;
  graduationYear: number;
  department: string;
  currentPosition: string;
  company: string;
  location: string;
  avatar: string;
}

const mockAlumni: Alumni[] = [
  {
    id: '1',
    name: 'Ahmet Yılmaz',
    graduationYear: 2018,
    department: 'Computer Engineering',
    currentPosition: 'Senior Software Engineer',
    company: 'Tech Innovators',
    location: 'Istanbul, Turkey',
    avatar: 'https://via.placeholder.com/150',
  },
  {
    id: '2',
    name: 'Ayşe Demir',
    graduationYear: 2019,
    department: 'Business Administration',
    currentPosition: 'Marketing Manager',
    company: 'Global Brands',
    location: 'London, UK',
    avatar: 'https://via.placeholder.com/150',
  },
  {
    id: '3',
    name: 'Mehmet Kaya',
    graduationYear: 2020,
    department: 'Industrial Engineering',
    currentPosition: 'Project Manager',
    company: 'Manufacturing Solutions',
    location: 'Berlin, Germany',
    avatar: 'https://via.placeholder.com/150',
  },
];

const Directory: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedYear, setSelectedYear] = useState('all');

  const departments = ['all', 'Computer Engineering', 'Business Administration', 'Industrial Engineering'];
  const years = ['all', '2018', '2019', '2020', '2021', '2022', '2023'];

  const filteredAlumni = mockAlumni.filter((alumni) => {
    const matchesSearch = alumni.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alumni.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alumni.currentPosition.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = selectedDepartment === 'all' || alumni.department === selectedDepartment;
    const matchesYear = selectedYear === 'all' || alumni.graduationYear.toString() === selectedYear;

    return matchesSearch && matchesDepartment && matchesYear;
  });

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Alumni Directory
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Connect with fellow BILGI graduates and expand your professional network.
        </p>
      </div>

      {/* Search and filters */}
      <div className="mt-8 flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search by name, company, or position..."
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-4">
          <select
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
          >
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept === 'all' ? 'All Departments' : dept}
              </option>
            ))}
          </select>
          <select
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year === 'all' ? 'All Years' : year}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Alumni grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredAlumni.map((alumni) => (
          <div
            key={alumni.id}
            className="bg-white overflow-hidden shadow rounded-lg"
          >
            <div className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <img
                    className="h-12 w-12 rounded-full"
                    src={alumni.avatar}
                    alt={alumni.name}
                  />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-gray-900">
                    {alumni.name}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {alumni.graduationYear} • {alumni.department}
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-sm font-medium text-gray-900">
                  {alumni.currentPosition}
                </p>
                <p className="text-sm text-gray-500">{alumni.company}</p>
                <p className="text-sm text-gray-500">{alumni.location}</p>
              </div>
              <div className="mt-4">
                <Link
                  to={`/alumni/${alumni.id}`}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                >
                  View Profile
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredAlumni.length === 0 && (
        <div className="mt-8 text-center">
          <p className="text-gray-500">No alumni found matching your criteria.</p>
        </div>
      )}
    </div>
  );
};

export default Directory; 