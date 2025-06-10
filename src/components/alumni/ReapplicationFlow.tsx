import React, { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useNavigate } from 'react-router-dom';
import { Card } from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { 
  RefreshCw, 
  Edit, 
  AlertTriangle, 
  CheckCircle,
  ArrowRight,
  FileText
} from 'lucide-react';

interface ReapplicationFlowProps {
  rejectionReason?: string;
  lastRejectionDate?: string;
}

const ReapplicationFlow: React.FC<ReapplicationFlowProps> = ({ 
  rejectionReason, 
  lastRejectionDate 
}) => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  console.log('ReapplicationFlow render:', { showConfirm, rejectionReason });

  // Allow immediate reapplication (no waiting period)
  const canReapply = () => {
    return true; // Always allow reapplication
  };

  const resetApplicationStatus = () => {
    console.log('Yeniden başvur butonuna tıklandı');
    navigate('/onboarding');
  };

  const goToProfileEdit = () => {
    navigate('/profile');
  };


  if (showConfirm) {
    return (
      <Card className="p-6 border-blue-200 bg-blue-50">
        <div className="text-center">
          <RefreshCw className="w-12 h-12 mx-auto mb-4 text-blue-600" />
          <h4 className="font-semibold text-blue-800 mb-3">Yeniden Başvuru Onayı</h4>
          <p className="text-blue-700 mb-4">
            Yeniden başvuru yaparak profil bilgilerinizi güncelleyebilir ve tekrar değerlendirme sürecine girebilirsiniz.
          </p>
          
          {rejectionReason && (
            <div className="bg-white p-3 rounded border border-blue-200 mb-4">
              <p className="text-sm font-medium text-blue-800 mb-1">Önceki Red Sebebi:</p>
              <p className="text-sm text-blue-700">{rejectionReason}</p>
            </div>
          )}

          <div className="bg-white p-4 rounded border border-blue-200 mb-4 text-left">
            <h5 className="font-medium text-blue-800 mb-2">Yeniden başvuru süreci:</h5>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Profil bilgilerinizi güncelleyebilirsiniz</li>
              <li>• Eksik belgeleri tamamlayabilirsiniz</li>
              <li>• Başvurunuz tekrar admin incelemesine girer</li>
              <li>• Süreç yaklaşık 2-3 iş günü sürer</li>
            </ul>
          </div>

          <div className="flex gap-3 justify-center">
            <Button
              onClick={() => setShowConfirm(false)}
              variant="outline"
            >
              İptal
            </Button>
            <Button
              onClick={resetApplicationStatus}
              variant="primary"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Yeniden Başvur
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 border-green-200 bg-green-50">
      <div className="text-center">
        <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-600" />
        <h4 className="font-semibold text-green-800 mb-3">Yeniden Başvuru Yapabilirsiniz</h4>
        <p className="text-green-700 mb-4">
          Profil bilgilerinizi düzenleyerek veya tamamen yeni bir başvuru yaparak tekrar değerlendirme sürecine girebilirsiniz.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {/* Option 1: Edit Profile */}
          <div className="bg-white p-4 rounded border border-green-200">
            <Edit className="w-8 h-8 mx-auto mb-2 text-green-600" />
            <h5 className="font-medium text-green-800 mb-2">Profil Düzenle</h5>
            <p className="text-sm text-green-700 mb-3">
              Mevcut bilgilerinizi güncelleyin ve eksiklikleri tamamlayın.
            </p>
            <Button
              onClick={goToProfileEdit}
              variant="outline"
              size="sm"
              className="w-full"
            >
              <Edit className="w-4 h-4 mr-2" />
              Profili Düzenle
            </Button>
          </div>

          {/* Option 2: Fresh Application */}
          <div className="bg-white p-4 rounded border border-green-200">
            <RefreshCw className="w-8 h-8 mx-auto mb-2 text-green-600" />
            <h5 className="font-medium text-green-800 mb-2">Yeni Başvuru</h5>
            <p className="text-sm text-green-700 mb-3">
              Baştan başlayarak tüm bilgilerinizi yeniden girin.
            </p>
            <Button
              onClick={resetApplicationStatus}
              variant="primary"
              size="sm"
              className="w-full"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Yeniden Başvur
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-sm text-green-600">
          <FileText className="w-4 h-4" />
          <span>Lütfen red sebebini dikkate alarak gerekli düzeltmeleri yapın</span>
        </div>
      </div>
    </Card>
  );
};

export default ReapplicationFlow;