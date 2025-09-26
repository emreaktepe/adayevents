import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

const ForumDebug: React.FC = () => {
  const [forums, setForums] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchForums();
  }, []);

  const fetchForums = async () => {
    try {
      const { data, error } = await supabase
        .from('forums')
        .select('*')
        .limit(5);

      if (error) {
        console.error('Error:', error);
      } else {
        setForums(data || []);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fixAuthors = async () => {
    setLoading(true);
    try {
      for (const forum of forums) {
        if (!forum.author_name && forum.author_id) {
          // Try alumni first
          const { data: alumni } = await supabase
            .from('alumni')
            .select('first_name, last_name, profile_photo')
            .eq('user_id', forum.author_id)
            .single();

          if (alumni) {
            await supabase
              .from('forums')
              .update({
                author_name: `${alumni.first_name} ${alumni.last_name}`,
                author_avatar: alumni.profile_photo
              })
              .eq('id', forum.id);
          } else {
            // Try user_profiles
            const { data: profile } = await supabase
              .from('user_profiles')
              .select('first_name, last_name, avatar_url')
              .eq('id', forum.author_id)
              .single();

            if (profile) {
              await supabase
                .from('forums')
                .update({
                  author_name: `${profile.first_name} ${profile.last_name}`,
                  author_avatar: profile.avatar_url
                })
                .eq('id', forum.id);
            }
          }
        }
      }
      // Refresh data
      fetchForums();
    } catch (error) {
      console.error('Error fixing authors:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Forum Debug</h1>
      
      <button 
        onClick={fixAuthors}
        className="mb-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        disabled={loading}
      >
        Fix Author Names
      </button>

      <div className="space-y-4">
        {forums.map((forum) => (
          <div key={forum.id} className="border p-4 rounded">
            <h3 className="font-semibold">{forum.title}</h3>
            <p className="text-sm text-gray-600">ID: {forum.id}</p>
            <p className="text-sm text-gray-600">Author ID: {forum.author_id}</p>
            <p className="text-sm text-gray-600">Author Name: {forum.author_name || 'MISSING'}</p>
            <p className="text-sm text-gray-600">Author Avatar: {forum.author_avatar || 'MISSING'}</p>
            <p className="text-sm text-gray-600">Category: {forum.category}</p>
            <p className="text-sm text-gray-600">Content: {forum.content?.substring(0, 100)}...</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ForumDebug;
