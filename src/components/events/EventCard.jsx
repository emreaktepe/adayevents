import React from 'react';
import { format } from 'date-fns';

const EventCard = ({ event }) => {
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      {/* Event Image */}
      <div className="h-48 bg-gray-200">
        {event.image_url && (
          <img
            src={event.image_url}
            alt={event.title}
            className="w-full h-full object-cover"
          />
        )}
      </div>

      <div className="p-6">
        {/* Event Category */}
        <span className="inline-block px-3 py-1 text-sm font-semibold text-blue-600 bg-blue-100 rounded-full mb-2">
          {event.category}
        </span>

        {/* Event Title */}
        <h3 className="text-xl font-semibold mb-2">{event.title}</h3>

        {/* Event Description */}
        <p className="text-gray-600 mb-4 line-clamp-2">{event.description}</p>

        {/* Event Details */}
        <div className="space-y-2 mb-4">
          <p className="text-gray-600">
            <i className="far fa-calendar mr-2"></i>
            {format(new Date(event.date), 'MMMM d, yyyy')}
          </p>
          <p className="text-gray-600">
            <i className="far fa-clock mr-2"></i>
            {format(new Date(event.date), 'h:mm a')}
          </p>
          <p className="text-gray-600">
            <i className="fas fa-map-marker-alt mr-2"></i>
            {event.location}
          </p>
        </div>

        {/* Registration Button */}
        <a
          href={event.registration_url}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full text-center bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
        >
          Register Now
        </a>
      </div>
    </div>
  );
};

export default EventCard; 