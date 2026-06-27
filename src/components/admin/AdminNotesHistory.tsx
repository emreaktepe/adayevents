import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { Card } from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import {
  MessageSquare,
  Calendar,
  User,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info,
  Pencil,
  Save,
  X,
  Plus,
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
  } | null;
}

interface AdminNotesHistoryProps {
  userId: string;
  alumniName: string;
  alumniId?: string;
  editable?: boolean;
  refreshKey?: number;
}

const AdminNotesHistory: React.FC<AdminNotesHistoryProps> = ({
  userId,
  alumniName,
  alumniId,
  editable = false,
  refreshKey = 0,
}) => {
  const { user: currentAdmin } = useAuthStore();
  const [notes, setNotes] = useState<AdminNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newNote, setNewNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchAdminNotes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let query = supabase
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
        .order('created_at', { ascending: false });

      if (alumniId) {
        query = query.or(`user_id.eq.${userId},alumni_id.eq.${alumniId}`);
      } else {
        query = query.eq('user_id', userId);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;

      setNotes((data as AdminNote[]) || []);
    } catch (err) {
      console.error('Error fetching admin notes:', err);
      setError('Admin notları yüklenirken hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, [userId, alumniId]);

  useEffect(() => {
    fetchAdminNotes();
  }, [fetchAdminNotes, refreshKey]);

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
      minute: '2-digit',
    });
  };

  const handleAddNote = async () => {
    const trimmed = newNote.trim();
    if (!trimmed || !currentAdmin?.id) return;

    try {
      setSaving(true);
      setError(null);

      const { error: insertError } = await supabase.from('admin_notes').insert({
        user_id: userId,
        alumni_id: alumniId || null,
        admin_id: currentAdmin.id,
        note_type: 'general',
        note: trimmed,
        is_internal: true,
      });

      if (insertError) throw insertError;

      setNewNote('');
      await fetchAdminNotes();
    } catch (err) {
      console.error('Error adding admin note:', err);
      setError('Not eklenirken hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (noteId: string) => {
    const trimmed = editText.trim();
    if (!trimmed) return;

    try {
      setSaving(true);
      setError(null);

      const { error: updateError } = await supabase
        .from('admin_notes')
        .update({ note: trimmed })
        .eq('id', noteId);

      if (updateError) throw updateError;

      setEditingId(null);
      setEditText('');
      await fetchAdminNotes();
    } catch (err) {
      console.error('Error updating admin note:', err);
      setError('Not güncellenirken hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (note: AdminNote) => {
    setEditingId(note.id);
    setEditText(note.note);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditText('');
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

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="w-5 h-5 text-gray-600" />
        <h3 className="text-lg font-semibold">Admin Notları</h3>
        <span className="text-sm text-gray-500">({alumniName})</span>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {editable && (
        <div className="mb-5 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Yeni Not Ekle
          </label>
          <textarea
            value={newNote}
            onChange={(e) => setNewNote(e.target.value.slice(0, 500))}
            placeholder="Kullanıcı hakkında admin notu..."
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-h-[80px] resize-y text-sm"
            maxLength={500}
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-gray-400">{newNote.length}/500</span>
            <Button
              size="sm"
              onClick={handleAddNote}
              disabled={saving || !newNote.trim()}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Not Ekle
            </Button>
          </div>
        </div>
      )}

      {notes.length === 0 ? (
        <div className="text-center text-gray-500 py-8">
          <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>Henüz admin notu bulunmuyor.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notes.map((note) => (
            <div key={note.id} className="border-l-4 border-gray-200 pl-4 pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    {getNoteIcon(note.note_type)}
                    <Badge variant={getNoteColor(note.note_type)}>
                      {getNoteTypeText(note.note_type)}
                    </Badge>
                    {note.is_internal && (
                      <Badge variant="secondary">Dahili</Badge>
                    )}
                  </div>

                  {editingId === note.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value.slice(0, 500))}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm min-h-[80px] resize-y"
                        maxLength={500}
                      />
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleSaveEdit(note.id)}
                          disabled={saving || !editText.trim()}
                          leftIcon={<Save className="h-4 w-4" />}
                        >
                          Kaydet
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={cancelEditing}
                          disabled={saving}
                          leftIcon={<X className="h-4 w-4" />}
                        >
                          İptal
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-800 mb-2 whitespace-pre-wrap">{note.note}</p>
                  )}

                  {editingId !== note.id && (
                    <div className="flex items-center gap-4 text-sm text-gray-500 flex-wrap">
                      <div className="flex items-center gap-1">
                        <User className="w-4 h-4" />
                        <span>{note.admin?.email || 'Bilinmeyen Admin'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDate(note.created_at)}</span>
                      </div>
                    </div>
                  )}
                </div>

                {editable && editingId !== note.id && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => startEditing(note)}
                    className="flex-shrink-0 text-gray-500 hover:text-blue-600"
                    aria-label="Notu düzenle"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};

export default AdminNotesHistory;
