import React, { useState, useEffect } from 'react';
import { eventsAPI } from '../services/api';
import Loading from '../components/common/Loading';
import { format } from 'date-fns';

const Events = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    category: '',
    dateRange: 'all',
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const data = await eventsAPI.getEvents();
      setEvents(data);
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredEvents = events.filter((event) => {
    const eventDate = new Date(event.date);
    const today = new Date();

    if (filters.dateRange === 'upcoming') {
      return eventDate >= today;
    } else if (filters.dateRange === 'past') {
      return eventDate < today;
    }

    if (filters.category && event.category !== filters.category) {
      return false;
    }

    return true;
  });

  const categories = [...new Set(events.map((event) => event.category))];

  if (loading) {
    return <Loading fullScreen />;
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-4">Events</h1>
        <p className="text-gray-600">
          Discover and participate in upcoming alumni events, workshops, and networking opportunities.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Event Category
            </label>
            <select
              className="w-full px-4 py-2 border rounded-md"
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date Range
            </label>
            <select
              className="w-full px-4 py-2 border rounded-md"
              value={filters.dateRange}
              onChange={(e) => setFilters({ ...filters, dateRange: e.target.value })}
            >
              <option value="all">All Events</option>
              <option value="upcoming">Upcoming Events</option>
              <option value="past">Past Events</option>
            </select>
          </div>
        </div>
      </div>

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredEvents.map((event) => (
          <div key={event.id} className="bg-white rounded-lg shadow-md overflow-hidden">
            {event.image_url && (
              <img
                src={event.image_url}
                alt={event.title}
                className="w-full h-48 object-cover"
              />
            )}
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                  {event.category}
                </span>
                <span className="text-gray-500">
                  {format(new Date(event.date), 'MMM d, yyyy')}
                </span>
              </div>
              <h3 className="text-xl font-semibold mb-2">{event.title}</h3>
              <p className="text-gray-600 mb-4">{event.description}</p>
              <div className="space-y-2">
                <p className="text-gray-600">
                  <i className="fas fa-clock mr-2"></i>
                  {format(new Date(event.date), 'h:mm a')}
                </p>
                <p className="text-gray-600">
                  <i className="fas fa-map-marker-alt mr-2"></i>
                  {event.location}
                </p>
              </div>
              <div className="mt-6">
                <button
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                  onClick={() => window.open(event.registration_url, '_blank')}
                >
                  Register Now
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredEvents.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-600">No events found matching your criteria.</p>
        </div>
      )}
    </div>
  );
};

export default Events; 