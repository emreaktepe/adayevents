import React from 'react';
import { Clock } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import Button from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth.jsx';

const PendingApproval: React.FC = () => {
  const { profile } = useAuthStore();
  const { logout } = useAuth();

  return (
    <div className="min-h-screen bg-aday-cream flex items-center justify-center px-4">
      <div className="max-w-md text-center bg-white border border-aday-ink/10 rounded-2xl p-8 shadow-sm">
        <Clock className="w-12 h-12 text-aday-yellow mx-auto mb-4" />
        <h1 className="font-display text-2xl font-bold text-aday-ink">Onay Bekleniyor</h1>
        <p className="text-gray-600 mt-3">
          Merhaba {profile?.full_name}, üyelik başvurunuz admin ekibimiz tarafından inceleniyor.
          Onaylandığında e-posta ile bilgilendirileceksiniz.
        </p>
        <Button variant="outline" className="mt-6" onClick={() => logout()}>Çıkış Yap</Button>
      </div>
    </div>
  );
};

export default PendingApproval;
