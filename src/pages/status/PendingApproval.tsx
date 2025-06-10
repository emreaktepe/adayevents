import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.jsx';
import { supabase } from '../../lib/supabase';
import { useNavigate } from 'react-router-dom';

interface AlumniProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  faculty: string;
  department: string;
  graduation_year: number;
  membership_status: string;
  created_at: string;
}

const PendingApproval: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<AlumniProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('alumni')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      
      if (data) {
        setProfile(data);
        // Check if status changed
        if (data.membership_status === 'active') {
          navigate('/alumni-dashboard');
        } else if (data.membership_status === 'rejected') {
          navigate('/membership-rejected');
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Profil bulunamadı</h2>
          <button
            onClick={() => navigate('/onboarding')}
            className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg"
          >
            Onboarding'e Dön
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-xl font-semibold text-gray-900">
              Bilgi Alumni - Onay Bekliyor
            </h1>
            <button
              onClick={logout}
              className="text-red-600 hover:text-red-500 font-medium"
            >
              Çıkış Yap
            </button>
          </div>
        </div>
      </div>

      {/* Status Banner */}
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex">
            <div className="flex-shrink-0">
              ⏳
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">
                <strong>Üyelik başvurunuz admin onayı bekliyor.</strong> 
                Başvurunuz değerlendirilirken lütfen sabırla bekleyin.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-8">
            <div className="text-center mb-8">
              <div className="mx-auto h-24 w-24 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
                <span className="text-4xl">⏳</span>
              </div>
              <h2 className="text-3xl font-bold text-gray-900">
                Başvurunuz Alındı!
              </h2>
              <p className="mt-2 text-lg text-gray-600">
                Sayın {profile.first_name} {profile.last_name}, 
                üyelik başvurunuz başarıyla tamamlandı.
              </p>
            </div>

            {/* Access Restriction Notice */}
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-6 mb-8">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg className="h-6 w-6 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 15.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-lg font-medium text-orange-800">
                    Erişim Kısıtlaması
                  </h3>
                  <p className="mt-2 text-sm text-orange-700">
                    Başvurunuz onaylanana kadar sistemin hiçbir özelliğini kullanamayacaksınız. 
                    Menüler, sayfalar ve tüm işlevler geçici olarak devre dışıdır.
                  </p>
                  <ul className="mt-2 text-sm text-orange-700 list-disc list-inside">
                    <li>Alumni dizini erişimi yok</li>
                    <li>Etkinlik katılımı yok</li>
                    <li>İş ilanları görüntüleme yok</li>
                    <li>Forum katılımı yok</li>
                    <li>Mesajlaşma sistemi yok</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Application Details */}
            <div className="border rounded-lg p-6 mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Başvuru Detayları
              </h3>
              <dl className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-medium text-gray-500">
                    Başvuru Tarihi
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {new Date(profile.created_at).toLocaleDateString('tr-TR')}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">
                    Başvuru Durumu
                  </dt>
                  <dd className="mt-1">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                      Onay Bekliyor
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">
                    Ad Soyad
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {profile.first_name} {profile.last_name}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">
                    E-posta
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {profile.email}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">
                    Fakülte
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {profile.faculty}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">
                    Bölüm
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {profile.department}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">
                    Mezuniyet Yılı
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {profile.graduation_year}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">
                    Telefon
                  </dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {profile.phone}
                  </dd>
                </div>
              </dl>
            </div>

            {/* What's Next */}
            <div className="bg-blue-50 rounded-lg p-6 mb-8">
              <h3 className="text-lg font-semibold text-blue-900 mb-4">
                Sırada Ne Var?
              </h3>
              <div className="space-y-3">
                <div className="flex items-start">
                  <span className="flex-shrink-0 h-6 w-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-medium mr-3 mt-0.5">
                    1
                  </span>
                  <div>
                    <p className="text-sm font-medium text-blue-900">
                      Admin Değerlendirmesi
                    </p>
                    <p className="text-sm text-blue-700">
                      Dernek yöneticileri başvurunuzu inceleyecek
                    </p>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="flex-shrink-0 h-6 w-6 bg-gray-300 text-gray-600 rounded-full flex items-center justify-center text-xs font-medium mr-3 mt-0.5">
                    2
                  </span>
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Onay Bildirimi
                    </p>
                    <p className="text-sm text-gray-600">
                      Karar e-posta ile bildirilecek
                    </p>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="flex-shrink-0 h-6 w-6 bg-gray-300 text-gray-600 rounded-full flex items-center justify-center text-xs font-medium mr-3 mt-0.5">
                    3
                  </span>
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Üyelik Aktivasyonu
                    </p>
                    <p className="text-sm text-gray-600">
                      Alumni platformuna tam erişim
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                İletişim
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Başvurunuzla ilgili sorularınız için aşağıdaki iletişim bilgilerini kullanabilirsiniz:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-900">E-posta</p>
                  <p className="text-sm text-blue-600">alumni@bilgi.edu.tr</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Telefon</p>
                  <p className="text-sm text-gray-600">+90 212 311 50 00</p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8 flex justify-center space-x-4">
              <button
                onClick={() => window.location.reload()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium"
              >
                Durumu Yenile
              </button>
              <button
                onClick={() => navigate('/profile-preview')}
                className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-2 rounded-lg font-medium"
              >
                Profilimi Görüntüle
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PendingApproval;