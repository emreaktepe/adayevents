import React, { useState, useEffect } from 'react';
import { alumniAPI } from '../services/api';
import Loading from '../components/common/Loading';

const AlumniDirectory = () => {
  const [alumni, setAlumni] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    graduationYear: '',
    department: '',
    location: '',
  });

  useEffect(() => {
    fetchAlumni();
  }, []);

  const fetchAlumni = async () => {
    try {
      const data = await alumniAPI.getAlumni();
      setAlumni(data);
    } catch (error) {
      console.error('Error fetching alumni:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAlumni = alumni.filter((alum) => {
    const matchesSearch = 
      alum.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alum.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alum.current_position.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilters = 
      (!filters.graduationYear || alum.graduation_year === filters.graduationYear) &&
      (!filters.department || alum.department === filters.department) &&
      (!filters.location || alum.location.toLowerCase().includes(filters.location.toLowerCase()));

    return matchesSearch && matchesFilters;
  });

  const departments = [...new Set(alumni.map((alum) => alum.department))];
  const graduationYears = [...new Set(alumni.map((alum) => alum.graduation_year))].sort((a, b) => b - a);

  if (loading) {
    return <Loading fullScreen />;
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-4">Alumni Directory</h1>
        <p className="text-gray-600">
          Connect with fellow graduates and expand your professional network.
        </p>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <input
              type="text"
              placeholder="Search by name, department, or position..."
              className="w-full px-4 py-2 border rounded-md"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div>
            <select
              className="w-full px-4 py-2 border rounded-md"
              value={filters.department}
              onChange={(e) => setFilters({ ...filters, department: e.target.value })}
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
          <div>
            <select
              className="w-full px-4 py-2 border rounded-md"
              value={filters.graduationYear}
              onChange={(e) => setFilters({ ...filters, graduationYear: e.target.value })}
            >
              <option value="">All Years</option>
              {graduationYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Alumni Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAlumni.map((alum) => (
          <div key={alum.id} className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="w-16 h-16 rounded-full bg-gray-200 mr-4">
                  {alum.profile_image && (
                    <img
                      src={alum.profile_image}
                      alt={alum.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-semibold">{alum.name}</h3>
                  <p className="text-gray-600">{alum.graduation_year}</p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-gray-600">
                  <i className="fas fa-graduation-cap mr-2"></i>
                  {alum.department}
                </p>
                <p className="text-gray-600">
                  <i className="fas fa-briefcase mr-2"></i>
                  {alum.current_position}
                </p>
                <p className="text-gray-600">
                  <i className="fas fa-building mr-2"></i>
                  {alum.company}
                </p>
                <p className="text-gray-600">
                  <i className="fas fa-map-marker-alt mr-2"></i>
                  {alum.location}
                </p>
              </div>
              <div className="mt-4 flex space-x-2">
                {alum.linkedin_url && (
                  <a
                    href={alum.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <i className="fab fa-linkedin"></i>
                  </a>
                )}
                {alum.twitter_url && (
                  <a
                    href={alum.twitter_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-600"
                  >
                    <i className="fab fa-twitter"></i>
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredAlumni.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-600">No alumni found matching your search criteria.</p>
        </div>
      )}
    </div>
  );
};

export default AlumniDirectory; 