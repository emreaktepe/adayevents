import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { Card } from '../ui/Card';
import Badge from '../ui/Badge';
import ReapplicationFlow from './ReapplicationFlow';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  MessageSquare,
  Calendar,
  Info
} from 'lucide-react';

interface AdminNote {
  id: string;
  note_type: 'approval' | 'rejection' | 'general' | 'warning';
  note: string;
  created_at: string;
}

interface Alumni {
  admin_approval_status: string;
  membership_status: string;
  onboarding_status: string;
  admin_approval_date?: string;
  rejection_reason?: string;
}

const ApplicationStatus: React.FC = () => {
  const { user } = useAuthStore();
  const [alumni, setAlumni] = useState<Alumni | null>(null);
  const [adminNotes, setAdminNotes] = useState<AdminNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchApplicationStatus();
    }
  }, [user?.id]);

  const fetchApplicationStatus = async () => {
    try {
      setLoading(true);

      // Fetch alumni status (get latest record in case of duplicates)
      const { data: alumniData, error: alumniError } = await supabase
        .from('alumni')
        .select(`
          admin_approval_status,
          membership_status,
          onboarding_status,
          admin_approval_date,
          rejection_reason
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (alumniError) throw alumniError;
      setAlumni(alumniData);

      // Fetch admin notes (only non-internal ones)
      try {
        const { data: notesData, error: notesError } = await supabase
          .from('admin_notes')
          .select('id, note_type, note, created_at')
          .eq('user_id', user?.id)
          .eq('is_internal', false)
          .order('created_at', { ascending: false });

        if (!notesError) {
          setAdminNotes(notesData || []);
        } else {
          console.warn('Admin notes fetch failed:', notesError);
          setAdminNotes([]);
        }
      } catch (notesError) {
        console.warn('Admin notes not available:', notesError);
        setAdminNotes([]);
      }

    } catch (error) {
      console.error('Error fetching application status:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle className="w-6 h-6 text-green-600" />;
      case 'rejected': return <XCircle className="w-6 h-6 text-red-600" />;
      case 'pending': return <Clock className="w-6 h-6 text-yellow-600" />;
      default: return <Info className="w-6 h-6 text-blue-600" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'approved': return 'Onaylandı';
      case 'rejected': return 'Reddedildi';
      case 'pending': return 'İnceleniyor';
      case 'under_review': return 'İnceleme Altında';
      default: return 'Bilinmeyen';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'success';
      case 'rejected': return 'error';
      case 'pending': return 'warning';
      default: return 'info';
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
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </div>
      </Card>
    );
  }

  if (!alumni) {
    return (
      <Card className="p-6">
        <div className="text-center text-gray-500">
          <Info className="w-8 h-8 mx-auto mb-2" />
          <p>Başvuru bilgisi bulunamadı.</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Application Status */}
      <Card className="p-6">
        <h3 className="text-xl font-semibold mb-4">Başvuru Durumu</h3>
        
        <div className="flex items-center gap-3 mb-4">
          {getStatusIcon(alumni.admin_approval_status)}
          <div>
            <Badge variant={getStatusColor(alumni.admin_approval_status)} className="mb-1">
              {getStatusText(alumni.admin_approval_status)}
            </Badge>
            <p className="text-sm text-gray-600">
              {alumni.admin_approval_status === 'approved' && 'Tebrikler! Üyeliğiniz onaylandı.'}
              {alumni.admin_approval_status === 'rejected' && 'Üzgünüz, başvurunuz reddedildi.'}
              {alumni.admin_approval_status === 'pending' && 'Başvurunuz inceleniyor. Lütfen bekleyiniz.'}
            </p>
          </div>
        </div>

        {alumni.admin_approval_date && (
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
            <Calendar className="w-4 h-4" />
            <span>İnceleme Tarihi: {formatDate(alumni.admin_approval_date)}</span>
          </div>
        )}

        {/* Status Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
          <div>
            <p className="text-sm font-medium text-gray-600">Onboarding</p>
            <p className="text-sm">{getStatusText(alumni.onboarding_status)}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-600">Üyelik Durumu</p>
            <p className="text-sm">{getStatusText(alumni.membership_status)}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-600">Admin Onayı</p>
            <p className="text-sm">{getStatusText(alumni.admin_approval_status)}</p>
          </div>
        </div>
      </Card>

      {/* Admin Notes */}
      {adminNotes.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare className="w-5 h-5 text-gray-600" />
            <h3 className="text-lg font-semibold">Yönetici Notları</h3>
          </div>

          <div className="space-y-4">
            {adminNotes.map((note) => (
              <div key={note.id} className="border-l-4 border-blue-200 pl-4 pb-4">
                <div className="flex items-start gap-2 mb-2">
                  {getNoteIcon(note.note_type)}
                  <div className="flex-1">
                    <p className="text-gray-800 mb-2">{note.note}</p>
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(note.created_at)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Action Items */}
      {alumni.admin_approval_status === 'rejected' && (
        <ReapplicationFlow 
          rejectionReason={alumni.rejection_reason}
          lastRejectionDate={alumni.admin_approval_date}
        />
      )}

      {alumni.admin_approval_status === 'pending' && (
        <Card className="p-6 border-yellow-200 bg-yellow-50">
          <div className="flex items-start gap-3">
            <Clock className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-1" />
            <div>
              <h4 className="font-semibold text-yellow-800 mb-2">İnceleme Süreci</h4>
              <p className="text-yellow-700">
                Başvurunuz admin ekibimiz tarafından inceleniyor. 
                En kısa sürede size dönüş yapacağız. Sabırlı olduğunuz için teşekkürler.
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default ApplicationStatus;
