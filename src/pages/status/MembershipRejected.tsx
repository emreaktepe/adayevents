import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.jsx';
import { supabase } from '../../lib/supabase';
import { Card } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { AlertCircle, Mail, Phone, RefreshCw, ArrowLeft, FileText } from 'lucide-react';

interface RejectionData {
  reason: string;
  rejected_at: string;
  rejected_by: string;
  admin_notes?: string;
}

interface AlumniProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  rejection_reason?: string;
  admin_approval_date?: string;
  created_at: string;
}

const MembershipRejected: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<AlumniProfile | null>(null);
  const [rejectionData, setRejectionData] = useState<RejectionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reapplying, setReapplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRejectionData();
  }, [user]);

  const fetchRejectionData = async () => {
    if (!user) return;

    try {
      setError(null);
      const { data, error } = await supabase
        .from('alumni')
        .select('*')
        .eq('user_id', user.id)
        .eq('admin_approval_status', 'rejected')
        .single();

      if (error) throw error;
      
      if (data) {
        setProfile(data);
        setRejectionData({
          reason: data.rejection_reason || 'Sebep belirtilmemiş',
          rejected_at: data.admin_approval_date || data.created_at,
          rejected_by: 'Admin', // Bu bilgi normalde admin_notes'tan gelecek
          admin_notes: data.admin_notes
        });

        // Check if status changed to approved
        if (data.admin_approval_status === 'approved') {
          navigate('/dashboard');
        } else if (data.admin_approval_status === 'pending') {
          navigate('/pending-approval');
        }
      }
    } catch (error) {
      console.error('Error fetching rejection data:', error);
      setError('Başvuru bilgileri yüklenirken hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handleReapply = async () => {
    if (!user || reapplying) return;
    setReapplying(true);
    setError(null);
    try {
      navigate('/onboarding');
    } catch (err) {
      console.error('Reapply navigation error:', err);
      setError('Yeniden başvuru sayfasına yönlendirilemedi. Lütfen tekrar deneyin.');
    } finally {
      setReapplying(false);
    }
  };

  const handleEditProfile = () => {
    navigate('/onboarding');
  };

  const handleContactSupport = () => {
    window.open('mailto:info@bilgimezun.com.tr?subject=Reddedilen Başvuru - ' + profile?.id, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <RefreshCw className="animate-spin h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">Başvuru durumu kontrol ediliyor...</p>
        </div>
      </div>
    );
  }

  if (!profile || !rejectionData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="p-8 max-w-md w-full text-center">
          <AlertCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Başvuru bulunamadı</h2>
          <p className="text-gray-600 mb-4">
            Reddedilen bir başvuru kaydı bulunamadı.
          </p>
          <Button onClick={() => navigate('/onboarding')} variant="primary">
            Yeni Başvuru Yap
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Button
                onClick={() => navigate('/')}
                variant="outline"
                size="sm"
                className="mr-4"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Ana Sayfa
              </Button>
              <h1 className="text-xl font-semibold text-gray-900">
                Bilgi Alumni - Başvuru Durumu
              </h1>
            </div>
            <Button onClick={logout} variant="outline" size="sm">
              Çıkış Yap
            </Button>
          </div>
        </div>
      </div>

      {/* Status Banner */}
      <div className="bg-red-50 border-l-4 border-red-400 p-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <p className="text-sm text-red-800">
                <strong>Üyelik başvurunuz reddedilmiştir.</strong> 
                Aşağıdaki bilgileri inceleyerek yeniden başvuru yapabilirsiniz.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <AlertCircle className="h-5 w-5 text-red-400" />
              <div className="ml-3">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Status Card */}
          <div className="lg:col-span-2">
            <Card className="p-8">
              <div className="text-center mb-8">
                <div className="mx-auto h-24 w-24 bg-red-100 rounded-full flex items-center justify-center mb-4">
                  <AlertCircle className="h-12 w-12 text-red-500" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900">
                  Başvuru Reddedildi
                </h2>
                <p className="mt-2 text-lg text-gray-600">
                  Sayın {profile.first_name} {profile.last_name}, 
                  üyelik başvurunuz maalesef onaylanamamıştır.
                </p>
              </div>

              {/* Rejection Details */}
              <div className="border rounded-lg p-6 mb-8 bg-red-50">
                <h3 className="text-lg font-semibold text-red-900 mb-4 flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Reddetme Detayları
                </h3>
                <dl className="grid grid-cols-1 gap-4">
                  <div>
                    <dt className="text-sm font-medium text-red-700">
                      Reddetme Sebebi
                    </dt>
                    <dd className="mt-1 text-sm text-red-900 font-medium">
                      {rejectionData.reason}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-red-700">
                      Reddetme Tarihi
                    </dt>
                    <dd className="mt-1 text-sm text-red-900">
                      {new Date(rejectionData.rejected_at).toLocaleDateString('tr-TR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </dd>
                  </div>
                  {rejectionData.admin_notes && (
                    <div>
                      <dt className="text-sm font-medium text-red-700">
                        Admin Notları
                      </dt>
                      <dd className="mt-1 text-sm text-red-900">
                        {rejectionData.admin_notes}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {/* What to do next */}
              <div className="bg-blue-50 rounded-lg p-6 mb-8">
                <h3 className="text-lg font-semibold text-blue-900 mb-4">
                  Ne Yapmalıyım?
                </h3>
                <div className="space-y-4">
                  <div className="flex items-start">
                    <span className="flex-shrink-0 h-6 w-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-medium mr-3 mt-0.5">
                      1
                    </span>
                    <div>
                      <p className="text-sm font-medium text-blue-900">
                        Reddetme Sebebini İnceleyin
                      </p>
                      <p className="text-sm text-blue-700">
                        Yukarıda belirtilen sebepleri dikkatlice okuyun
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <span className="flex-shrink-0 h-6 w-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-medium mr-3 mt-0.5">
                      2
                    </span>
                    <div>
                      <p className="text-sm font-medium text-blue-900">
                        Profilinizi Güncelleyin
                      </p>
                      <p className="text-sm text-blue-700">
                        Eksik bilgileri tamamlayın ve belgeleri yükleyin
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <span className="flex-shrink-0 h-6 w-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-medium mr-3 mt-0.5">
                      3
                    </span>
                    <div>
                      <p className="text-sm font-medium text-blue-900">
                        Yeniden Başvuru Yapın
                      </p>
                      <p className="text-sm text-blue-700">
                        Düzeltmeleri yaptıktan sonra tekrar başvurabilirsiniz
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  onClick={handleEditProfile}
                  variant="primary"
                  className="flex-1"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Profili Düzenle
                </Button>
                <Button
                  onClick={handleReapply}
                  variant="outline"
                  className="flex-1"
                  disabled={reapplying}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${reapplying ? 'animate-spin' : ''}`} />
                  {reapplying ? 'Yönlendiriliyor...' : 'Yeniden Başvur'}
                </Button>
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Contact Support */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Yardıma İhtiyacınız mı Var?
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Başvurunuzla ilgili sorularınız için bizimle iletişime geçin.
              </p>
              <div className="space-y-3">
                <Button
                  onClick={handleContactSupport}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  <Mail className="h-4 w-4 mr-2" />
                  E-posta Gönder
                </Button>
                <Button
                  onClick={() => window.open('tel:+902123115000')}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  <Phone className="h-4 w-4 mr-2" />
                  Telefon Et
                </Button>
              </div>
            </Card>

            {/* Common Rejection Reasons */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Sık Reddetme Sebepleri
              </h3>
              <ul className="text-sm text-gray-600 space-y-2">
                <li>• Eksik mezuniyet belgesi</li>
                <li>• Hatalı kişisel bilgiler</li>
                <li>• Eksik profil bilgileri</li>
                <li>• Geçersiz referans bilgileri</li>
                <li>• Mezuniyet yılı doğrulaması</li>
              </ul>
            </Card>

            {/* Application Timeline */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Başvuru Süreci
              </h3>
              <div className="space-y-3">
                <div className="flex items-center">
                  <div className="h-3 w-3 bg-green-500 rounded-full mr-3"></div>
                  <span className="text-sm text-gray-600">Başvuru Gönderildi</span>
                </div>
                <div className="flex items-center">
                  <div className="h-3 w-3 bg-green-500 rounded-full mr-3"></div>
                  <span className="text-sm text-gray-600">Admin İncelemesi</span>
                </div>
                <div className="flex items-center">
                  <div className="h-3 w-3 bg-red-500 rounded-full mr-3"></div>
                  <span className="text-sm text-gray-600">Başvuru Reddedildi</span>
                </div>
                <div className="flex items-center">
                  <div className="h-3 w-3 bg-gray-300 rounded-full mr-3"></div>
                  <span className="text-sm text-gray-400">Yeniden Başvuru</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MembershipRejected;
