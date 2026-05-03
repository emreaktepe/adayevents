import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth.jsx';
import { supabase } from '../../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { DuesService } from '../../services/duesService';
import { CheckCircle, Copy, CreditCard, AlertTriangle, Upload, FileText, X } from 'lucide-react';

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
  const initialMembershipFee = DuesService.getInitialMembershipFee();
  const annualMembershipDues = DuesService.getAnnualMembershipDues();
  const [profile, setProfile] = useState<AlumniProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [hasExistingPayment, setHasExistingPayment] = useState(false);
  
  // Dekont yükleme state'leri
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);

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

        // Mevcut ödeme durumunu kontrol et
        await checkExistingPayment();
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkExistingPayment = async () => {
    if (!user) return;

    try {
      // Aktif aidat dönemini bul
      const currentYear = new Date().getFullYear();
      const periods = await DuesService.getDuesPeriods();
      const activePeriod = periods.find(p => p.year === currentYear && p.is_active);
      
      if (!activePeriod) return;

      // Mevcut ödeme kaydını kontrol et
      const { data: existingPayment } = await supabase
        .from('dues_payments')
        .select('*')
        .eq('user_id', user.id)
        .eq('dues_period_id', activePeriod.id)
        .single();

      if (existingPayment) {
        setHasExistingPayment(true);
        setPaymentConfirmed(true);
      }
    } catch (error) {
      // Ödeme kaydı yoksa hata normal
      console.log('No existing payment found');
    }
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('Kopyalama hatası:', error);
    }
  };

  // Dekont dosyası seçme
  const handleReceiptSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Dosya tipi kontrolü (PDF, JPG, PNG)
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      setReceiptError('Sadece PDF, JPG veya PNG formatında dosya yükleyebilirsiniz.');
      return;
    }

    // Dosya boyutu kontrolü (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setReceiptError('Dosya boyutu 10MB\'dan küçük olmalıdır.');
      return;
    }

    setReceiptError(null);
    setReceiptFile(file);
  };

  // Dekont dosyası kaldırma
  const handleReceiptRemove = () => {
    setReceiptFile(null);
    setReceiptError(null);
    if (receiptInputRef.current) {
      receiptInputRef.current.value = '';
    }
  };

  // Dekont yükleme
  const uploadReceipt = async (): Promise<string | null> => {
    if (!receiptFile || !user) return null;

    try {
      setReceiptUploading(true);
      const fileExt = receiptFile.name.split('.').pop();
      const fileName = `${user.id}/dekont/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('graduation-documents')
        .upload(fileName, receiptFile, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      return fileName;
    } catch (error) {
      console.error('Dekont yükleme hatası:', error);
      setReceiptError('Dekont yüklenirken hata oluştu. Lütfen tekrar deneyin.');
      return null;
    } finally {
      setReceiptUploading(false);
    }
  };

  const handlePaymentConfirmation = async () => {
    if (!user || !profile) return;

    // Dekont zorunluluğu kontrolü
    if (!receiptFile) {
      setReceiptError('Ödeme bildirimi için dekont yüklemeniz zorunludur.');
      return;
    }

    try {
      setConfirmingPayment(true);
      
      // Aktif aidat dönemini bul
      const currentYear = new Date().getFullYear();
      const periods = await DuesService.getDuesPeriods();
      const activePeriod = periods.find(p => p.year === currentYear && p.is_active);
      
      if (!activePeriod) {
        alert('Aktif aidat dönemi bulunamadı. Lütfen yönetici ile iletişime geçin.');
        return;
      }

      // Önce mevcut ödeme kaydını kontrol et
      const { data: existingPayment, error: checkError } = await supabase
        .from('dues_payments')
        .select('*')
        .eq('user_id', user.id)
        .eq('dues_period_id', activePeriod.id)
        .single();

      if (checkError && checkError.code !== 'PGRST116') {
        // PGRST116 = "No rows returned" - bu normal, ödeme kaydı yok demek
        throw checkError;
      }

      if (existingPayment) {
        // Zaten ödeme kaydı var
        setPaymentConfirmed(true);
        alert('Ödeme bildiriminiz daha önce alınmış. Yöneticiler tarafından değerlendirilmesi bekleniyor.');
        return;
      }

      // Önce dekontu yükle
      const receiptPath = await uploadReceipt();
      if (!receiptPath) {
        alert('Dekont yüklenirken hata oluştu. Lütfen tekrar deneyin.');
        return;
      }

      // Ödeme kaydı oluştur (dekont yolu ile birlikte)
      await DuesService.createPayment({
        user_id: user.id,
        dues_period_id: activePeriod.id,
        amount: initialMembershipFee,
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'bank_transfer',
        reference_number: `PENDING-${Date.now()}`,
        notes: 'İlk üyelik giriş aidatı ödeme bildirimi',
        receipt_file_path: receiptPath
      });

      setPaymentConfirmed(true);
      alert('Ödeme bildiriminiz ve dekontunuz alındı! Yöneticiler tarafından doğrulandıktan sonra üyeliğiniz aktifleştirilecektir.');
      
    } catch (error: any) {
      console.error('Ödeme bildirimi hatası:', error);
      
      // Duplicate key hatası için özel mesaj
      if (error.code === '23505') {
        setPaymentConfirmed(true);
        alert('Ödeme bildiriminiz daha önce alınmış. Yöneticiler tarafından değerlendirilmesi bekleniyor.');
      } else {
        alert('Ödeme bildirimi sırasında hata oluştu: ' + (error.message || 'Bilinmeyen hata'));
      }
    } finally {
      setConfirmingPayment(false);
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

            {/* Payment Section */}
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg p-6 mb-8">
              <div className="flex items-center mb-4">
                <CreditCard className="h-6 w-6 text-green-600 mr-3" />
                <h3 className="text-xl font-bold text-green-900">
                  Aidat Ödemenizi Yapın
                </h3>
              </div>
              
              <div className="bg-white rounded-lg p-6 mb-6 shadow-sm">
                <div className="flex items-start mb-4">
                  <AlertTriangle className="h-5 w-5 text-amber-500 mr-2 mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-gray-700">
                    <p className="font-medium text-amber-800 mb-2">Önemli Bilgilendirme:</p>
                    <p className="mb-2">
                      "Dernekler Kanununa göre üye olmamda herhangi bir sakınca yoktur. İlk sefere mahsus olmak üzere giriş 
                      ödentisi olarak <strong>{initialMembershipFee.toLocaleString('tr-TR')} TL</strong> ve gelecek yılların Dernek Yönetim Kurulu tarafından belirlenecek aidatlarını 
                      ödemeyi kabul ve taahhüt ederim."
                    </p>
                    <p className="text-xs text-gray-500 mt-2">
                      * Üyelik yenileme/yıllık aidat: {annualMembershipDues.toLocaleString('tr-TR')} TL (mevcut üyeler için)
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm">
                <h4 className="font-semibold text-gray-900 mb-4">Banka Bilgileri</h4>
                
                <div className="space-y-4">
                  {/* Alıcı Adı Soyadı - Öne çıkarılmış */}
                  <div className="bg-green-50 border-2 border-green-200 p-4 rounded-lg">
                    <label className="block text-sm font-medium text-green-700 mb-1">Alıcı Adı Soyadı</label>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold text-green-900">İSTANBUL BİLGİ ÜNİVERSİTESİ MEZUNLAR DERNEĞİ</span>
                      <button
                        onClick={() => copyToClipboard('İSTANBUL BİLGİ ÜNİVERSİTESİ MEZUNLAR DERNEĞİ', 'recipient')}
                        className="text-green-600 hover:text-green-700"
                      >
                        {copiedField === 'recipient' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Banka</label>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-semibold text-gray-900">Garanti BBVA</span>
                        <button
                          onClick={() => copyToClipboard('Garanti BBVA', 'bank')}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          {copiedField === 'bank' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Şube</label>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-semibold text-gray-900">Etiler – 340</span>
                        <button
                          onClick={() => copyToClipboard('Etiler – 340', 'branch')}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          {copiedField === 'branch' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Hesap No</label>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-semibold text-gray-900">6291154</span>
                        <button
                          onClick={() => copyToClipboard('6291154', 'account')}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          {copiedField === 'account' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Giriş Aidatı</label>
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-bold text-green-600">{initialMembershipFee.toLocaleString('tr-TR')} TL</span>
                        <button
                          onClick={() => copyToClipboard(initialMembershipFee.toString(), 'amount')}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          {copiedField === 'amount' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50 p-4 rounded-lg">
                    <label className="block text-sm font-medium text-gray-700 mb-1">IBAN</label>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-mono font-semibold text-blue-900 tracking-wider">
                        TR52 0006 2000 3400 0006 2911 54
                      </span>
                      <button
                        onClick={() => copyToClipboard('TR52 0006 2000 3400 0006 2911 54', 'iban')}
                        className="text-blue-600 hover:text-blue-700"
                      >
                        {copiedField === 'iban' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <h5 className="font-medium text-yellow-800 mb-2">Ödeme Talimatları:</h5>
                  <ul className="text-sm text-yellow-700 space-y-1">
                    <li>• Ödeme açıklamasına adınızı ve soyadınızı yazın</li>
                    <li>• Havale/EFT dekontunuzu aşağıya yükleyin</li>
                    <li>• Dekont yükledikten sonra "Ödemeyi Yaptım" butonuna tıklayın</li>
                  </ul>
                </div>

                {/* Dekont Yükleme Alanı */}
                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h5 className="font-medium text-blue-800 mb-3 flex items-center">
                    <Upload className="h-5 w-5 mr-2" />
                    Ödeme Dekontu Yükle <span className="text-red-500 ml-1">*</span>
                  </h5>
                  
                  <input
                    ref={receiptInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleReceiptSelect}
                    className="hidden"
                    id="receipt-upload"
                  />
                  
                  {!receiptFile ? (
                    <label
                      htmlFor="receipt-upload"
                      className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-blue-300 rounded-lg cursor-pointer bg-white hover:bg-blue-50 transition-colors"
                    >
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <FileText className="w-10 h-10 mb-3 text-blue-400" />
                        <p className="mb-2 text-sm text-blue-600">
                          <span className="font-semibold">Dekont dosyasını seçin</span>
                        </p>
                        <p className="text-xs text-blue-500">PDF, JPG veya PNG (max. 10MB)</p>
                      </div>
                    </label>
                  ) : (
                    <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-blue-200">
                      <div className="flex items-center">
                        <FileText className="w-8 h-8 text-blue-500 mr-3" />
                        <div>
                          <p className="font-medium text-gray-900">{receiptFile.name}</p>
                          <p className="text-xs text-gray-500">
                            {(receiptFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleReceiptRemove}
                        className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full transition-colors"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  )}
                  
                  {receiptError && (
                    <p className="mt-2 text-sm text-red-600 flex items-center">
                      <AlertTriangle className="h-4 w-4 mr-1" />
                      {receiptError}
                    </p>
                  )}
                  
                  <p className="mt-2 text-xs text-blue-600">
                    * Dekont yüklemek zorunludur. Dekontunuz belgelerinizle birlikte kontrol edilecektir.
                  </p>
                </div>

                <div className="mt-6 text-center">
                  {paymentConfirmed ? (
                    <div className="bg-green-100 border border-green-300 rounded-lg p-4">
                      <div className="flex items-center justify-center mb-2">
                        <CheckCircle className="h-6 w-6 text-green-600 mr-2" />
                        <span className="font-semibold text-green-800">
                          {hasExistingPayment ? 'Ödeme Kaydınız Mevcut!' : 'Ödeme Bildirimi Alındı!'}
                        </span>
                      </div>
                      <p className="text-sm text-green-700">
                        {hasExistingPayment 
                          ? 'Daha önce ödeme bildiriminiz alınmış. Yöneticiler tarafından değerlendirilmesi bekleniyor.'
                          : 'Ödemeniz ve dekontunuz yöneticiler tarafından doğrulandıktan sonra üyeliğiniz aktifleştirilecektir.'
                        }
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <button
                        onClick={handlePaymentConfirmation}
                        disabled={confirmingPayment || receiptUploading || !receiptFile}
                        className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-8 py-3 rounded-lg font-semibold text-lg shadow-md transition-colors"
                      >
                        {confirmingPayment || receiptUploading ? (
                          <div className="flex items-center">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            {receiptUploading ? 'Dekont yükleniyor...' : 'Bildiriliyor...'}
                          </div>
                        ) : (
                          'Ödemeyi Yaptım'
                        )}
                      </button>
                      {!receiptFile && (
                        <p className="text-sm text-gray-500">
                          Butonu aktif etmek için önce dekontunuzu yükleyin
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* What's Next */}
            <div className="bg-blue-50 rounded-lg p-6 mb-8">
              <h3 className="text-lg font-semibold text-blue-900 mb-4">
                Sırada Ne Var?
              </h3>
              <div className="space-y-3">
                <div className="flex items-start">
                  <span className="flex-shrink-0 h-6 w-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-medium mr-3 mt-0.5">
                    1
                  </span>
                  <div>
                    <p className="text-sm font-medium text-green-800">
                      Aidat Ödemenizi Yapın
                    </p>
                    <p className="text-sm text-green-700">
                      {initialMembershipFee.toLocaleString('tr-TR')} TL giriş ödentisini yukarıdaki bilgilerle yapın
                    </p>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="flex-shrink-0 h-6 w-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-medium mr-3 mt-0.5">
                    2
                  </span>
                  <div>
                    <p className="text-sm font-medium text-blue-900">
                      Admin Değerlendirmesi
                    </p>
                    <p className="text-sm text-blue-700">
                      Dernek yöneticileri başvurunuzu ve ödemenizi inceleyecek
                    </p>
                  </div>
                </div>
                <div className="flex items-start">
                  <span className="flex-shrink-0 h-6 w-6 bg-gray-300 text-gray-600 rounded-full flex items-center justify-center text-xs font-medium mr-3 mt-0.5">
                    3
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
                    4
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
                  <a href="mailto:info@bilgimezun.com.tr" className="text-sm text-blue-600 hover:underline">info@bilgimezun.com.tr</a>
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