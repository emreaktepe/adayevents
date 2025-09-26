import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Card } from '../ui/Card';
import Badge from '../ui/Badge';
import { 
  MessageSquare, 
  Calendar, 
  User, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Info
} from 'lucide-react';

interface AdminNote {
  id: string;
  note_type: 'approval' | 'rejection' | 'general' | 'warning';
  note: string;
  is_internal: boolean;
  created_at: string;
  admin: {
    id: string;
    email: string;
  };
}

interface AdminNotesHistoryProps {
  userId: string;
  alumniName: string;
}

const AdminNotesHistory: React.FC<AdminNotesHistoryProps> = ({ userId, alumniName }) => {
  const [notes, setNotes] = useState<AdminNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminNotes();
  }, [userId]);

  const fetchAdminNotes = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('admin_notes')
        .select(`
          id,
          note_type,
          note,
          is_internal,
          created_at,
          admin:admin_id (
            id,
            email
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setNotes(data || []);
    } catch (err) {
      console.error('Error fetching admin notes:', err);
      setError('Admin notları yüklenirken hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const getNoteIcon = (type: string) => {
    switch (type) {
      case 'approval': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'rejection': return <XCircle className="w-4 h-4 text-red-600" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      default: return <Info className="w-4 h-4 text-blue-600" />;
    }
  };

  const getNoteColor = (type: string) => {
    switch (type) {
      case 'approval': return 'success';
      case 'rejection': return 'error';
      case 'warning': return 'warning';
      default: return 'info';
    }
  };

  const getNoteTypeText = (type: string) => {
    switch (type) {
      case 'approval': return 'Onay';
      case 'rejection': return 'Red';
      case 'warning': return 'Uyarı';
      default: return 'Genel';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('tr-TR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-3/4"></div>
          </div>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6">
        <div className="text-red-600 text-center">
          <AlertTriangle className="w-8 h-8 mx-auto mb-2" />
          <p>{error}</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="w-5 h-5 text-gray-600" />
        <h3 className="text-lg font-semibold">Admin Notları</h3>
        <span className="text-sm text-gray-500">({alumniName})</span>
      </div>

      {notes.length === 0 ? (
        <div className="text-center text-gray-500 py-8">
          <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>Henüz admin notu bulunmuyor.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notes.map((note) => (
            <div key={note.id} className="border-l-4 border-gray-200 pl-4 pb-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {getNoteIcon(note.note_type)}
                    <Badge variant={getNoteColor(note.note_type)}>
                      {getNoteTypeText(note.note_type)}
                    </Badge>
                    {note.is_internal && (
                      <Badge variant="secondary">
                        Dahili
                      </Badge>
                    )}
                  </div>
                  
                  <p className="text-gray-800 mb-2">{note.note}</p>
                  
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <User className="w-4 h-4" />
                      <span>{note.admin?.email || 'Bilinmeyen Admin'}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(note.created_at)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export default AdminNotesHistory;
