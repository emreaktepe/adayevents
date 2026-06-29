import React from 'react';
import { Link } from 'react-router-dom';
import { XCircle } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import Button from '../../components/ui/Button';

const MembershipRejected: React.FC = () => {
  const { profile } = useAuthStore();

  return (
    <div className="min-h-screen bg-aday-cream flex items-center justify-center px-4">
      <div className="max-w-md text-center bg-white border border-aday-ink/10 rounded-2xl p-8 shadow-sm">
        <XCircle className="w-12 h-12 text-aday-red mx-auto mb-4" />
        <h1 className="font-display text-2xl font-bold text-aday-ink">Başvuru Reddedildi</h1>
        <p className="text-gray-600 mt-3">
          Üzgünüz, üyelik başvurunuz onaylanmadı.
          {profile?.rejection_reason && (
            <span className="block mt-2 text-sm text-red-600">{profile.rejection_reason}</span>
          )}
        </p>
        <Link to="/uyelik" className="mt-6 inline-block">
          <Button>Yeniden Başvur</Button>
        </Link>
      </div>
    </div>
  );
};

export default MembershipRejected;
