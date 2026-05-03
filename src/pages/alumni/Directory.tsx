import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Alumni, CommunicationPreference } from '../../types/alumni';
// @ts-expect-error - Legacy JSX hook without TypeScript types
import { useAuth } from '../../hooks/useAuth.jsx';
import { MapPin, Briefcase, GraduationCap, Mail, Phone, Users, Eye, EyeOff, Lock } from 'lucide-react';

interface AlumniWithPreferences extends Omit<Alumni, 'communication_preferences'> {
  communication_preferences?: CommunicationPreference;
}

// Kütüphaneden çıkıştan sonra tekrar görünürlüğün açılabilmesi için
// beklenmesi gereken süre. Spam-toggle davranışını engellemek için.
const DIRECTORY_OPT_OUT_LOCK_DAYS = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const getOptOutLockRemainingMs = (optOutAt?: string | null): number => {
  if (!optOutAt) return 0;
  const lockUntil = new Date(optOutAt).getTime() + DIRECTORY_OPT_OUT_LOCK_DAYS * MS_PER_DAY;
  const remaining = lockUntil - Date.now();
  return remaining > 0 ? remaining : 0;
};

const formatRemainingLock = (ms: number): string => {
  if (ms <= 0) return '';
  const totalMinutes = Math.ceil(ms / (60 * 1000));
  if (totalMinutes < 60) return `${totalMinutes} dakika`;
  const totalHours = Math.ceil(ms / (60 * 60 * 1000));
  if (totalHours < 24) return `${totalHours} saat`;
  const days = Math.ceil(ms / MS_PER_DAY);
  return `${days} gün`;
};

// Migration henuz uygulanmamissa directory_opt_out_at kolonu bulunamaz.
const isMissingDirectoryOptOutColumn = (error: any): boolean => {
  if (!error) return false;
  const msg = (error.message || '').toLowerCase();
  return (
    msg.includes('directory_opt_out_at') &&
    (msg.includes('schema cache') || msg.includes('does not exist') || msg.includes('could not find'))
  );
};

const Directory: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedYear, setSelectedYear] = useState('all');
  const [alumniList, setAlumniList] = useState<AlumniWithPreferences[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<string[]>(['all']);
  const [years, setYears] = useState<string[]>(['all']);
  const [currentUserVisible, setCurrentUserVisible] = useState<boolean>(false);
  const [optOutAt, setOptOutAt] = useState<string | null>(null);
  const [lockMessage, setLockMessage] = useState<string | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  const lockRemainingMs = getOptOutLockRemainingMs(optOutAt);
  const isLocked = lockRemainingMs > 0 && !currentUserVisible;

  // Load alumni data
  useEffect(() => {
    loadAlumniData();
  }, []);

  const loadAlumniData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get current user's visibility status
      if (user) {
        const { data: currentUserData } = await supabase
          .from('alumni')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (currentUserData) {
          const { data: currentUserPrefs } = await supabase
            .from('communication_preferences')
            .select('*')
            .eq('user_id', user.id)
            .single();

          // Set current user visibility based on preferences
          setCurrentUserVisible(currentUserPrefs?.alumni_directory_visible === true);
          setOptOutAt(currentUserPrefs?.directory_opt_out_at ?? null);
        }
      }

      // Fetch all alumni data first
      const { data: alumniData, error: alumniError } = await supabase
        .from('alumni')
        .select('*');

      if (alumniError) throw alumniError;

      // Fetch all communication preferences
      const { data: prefsData, error: prefsError } = await supabase
        .from('communication_preferences')
        .select('*');

      if (prefsError) throw prefsError;

      // Fetch roles for all alumni users
      const userIds = (alumniData || []).map(a => a.user_id).filter(Boolean);
      const rolesByUserId: Record<string, string> = {};
      if (userIds.length > 0) {
        const { data: usersData } = await supabase
          .from('users')
          .select('id, role')
          .in('id', userIds as any);
        (usersData || []).forEach((u: any) => {
          rolesByUserId[u.id] = u.role || 'alumni';
        });
      }

      // Combine alumni data with preferences and roles
      const alumniWithPrefs = alumniData?.map(alumni => {
        const prefs = prefsData?.find(p => p.user_id === alumni.user_id);
        return {
          ...alumni,
          communication_preferences: prefs,
          _role: rolesByUserId[alumni.user_id as any] || 'alumni'
        };
      }) || [];

      // Sadece "Alumni Kütüphanesinde Görünür Ol" tercihi aktif olan kullanıcıları göster.
      // Tercih kaydı yoksa veya alumni_directory_visible true değilse listede görünmez.
      // Kendi kaydımız her zaman görünür (kullanıcı kendi profilini her halükârda görmeli).
      const visibleAlumni = alumniWithPrefs.filter(alumni => {
        if (user && alumni.user_id === user.id) return true;
        return alumni.communication_preferences?.alumni_directory_visible === true;
      });

      setAlumniList(visibleAlumni);

      // Extract unique departments and years for filters
      const uniqueDepartments = [...new Set(visibleAlumni
        .map(a => a.department)
        .filter(Boolean)
      )];
      setDepartments(['all', ...uniqueDepartments]);

      const uniqueYears = [...new Set(visibleAlumni
        .map(a => a.graduation_year?.toString())
        .filter(Boolean)
      )].sort();
      setYears(['all', ...uniqueYears]);

    } catch (err) {
      console.error('Error loading alumni data:', err);
      setError('Alumni verileri yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const filteredAlumni = alumniList.filter((alumni) => {
    const matchesSearch = 
      alumni.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alumni.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alumni.current_job?.company?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      alumni.current_job?.title?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesDepartment = selectedDepartment === 'all' || alumni.department === selectedDepartment;
    const matchesYear = selectedYear === 'all' || alumni.graduation_year?.toString() === selectedYear;

    return matchesSearch && matchesDepartment && matchesYear;
  });

  const toggleDirectoryVisibility = async (options?: { skipConfirm?: boolean }) => {
    if (!user) return;

    setLockMessage(null);
    const newVisibility = !currentUserVisible;

    // Tekrar görünür olmaya çalışıyorsa ve kilit süresi dolmadıysa engelle
    if (newVisibility) {
      const remaining = getOptOutLockRemainingMs(optOutAt);
      if (remaining > 0) {
        setLockMessage(
          `Kütüphaneden çıkış yaptıktan sonra ${DIRECTORY_OPT_OUT_LOCK_DAYS} gün boyunca tekrar görünür olunamaz. ` +
          `Kalan süre: ${formatRemainingLock(remaining)}.`
        );
        return;
      }

      // Hızlı aktif etmeden once kullaniciyi bilgilendir:
      // Gorunur olduktan sonra cikis yaparsa 7 gun beklemek zorunda.
      if (!options?.skipConfirm) {
        const ok = window.confirm(
          `Mezun kütüphanesinde görünür olmak üzeresiniz.\n\n` +
          `⚠️ Önemli: Aktif olduktan sonra kütüphaneden tekrar çıkış yaparsanız, ` +
          `tekrar görünür olabilmek için 1 hafta (${DIRECTORY_OPT_OUT_LOCK_DAYS} gün) ` +
          `beklemeniz gerekecektir.\n\n` +
          `Devam etmek istiyor musunuz?`
        );
        if (!ok) return;
      }
    }

    try {
      // Get current alumni record
      const { data: alumniData } = await supabase
        .from('alumni')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!alumniData) return;

      // Get current communication preferences
      const { data: existingPrefs } = await supabase
        .from('communication_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      // Çıkış yapılıyorsa kilit zamanını ayarla; tekrar girişte temizle
      const nextOptOutAt = newVisibility ? null : new Date().toISOString();

      const runSave = async (includeLock: boolean) => {
        if (existingPrefs) {
          const payload: Record<string, any> = {
            alumni_directory_visible: newVisibility,
          };
          if (includeLock) payload.directory_opt_out_at = nextOptOutAt;
          return supabase
            .from('communication_preferences')
            .update(payload)
            .eq('user_id', user.id);
        }
        const payload: Record<string, any> = {
          user_id: user.id,
          alumni_id: alumniData.id,
          alumni_directory_visible: newVisibility,
          email_notifications: true,
          sms_notifications: false,
          newsletter_subscription: true,
          event_notifications: true,
          job_notifications: true,
          contact_info_visible: true,
          profile_public: true,
          marketing_communications: false,
          data_processing_consent: true,
          terms_conditions_accepted: true,
          privacy_policy_accepted: true,
          consent_date: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        if (includeLock) payload.directory_opt_out_at = nextOptOutAt;
        return supabase.from('communication_preferences').insert(payload);
      };

      let { error: saveError } = await runSave(true);
      let lockFeatureMissing = false;
      if (saveError && isMissingDirectoryOptOutColumn(saveError)) {
        console.warn(
          'directory_opt_out_at kolonu bulunamadi. supabase/add_directory_opt_out_lock.sql ' +
          'dosyasini Supabase SQL Editor\'da calistirin. Kilit ozelligi simdilik devre disi.'
        );
        lockFeatureMissing = true;
        ({ error: saveError } = await runSave(false));
      }
      if (saveError) throw saveError;

      setCurrentUserVisible(newVisibility);
      if (!lockFeatureMissing) {
        setOptOutAt(nextOptOutAt);
      }

      // Reload alumni data to reflect changes
      if (newVisibility) {
        loadAlumniData();
      }

    } catch (error) {
      console.error('Error updating directory visibility:', error);
    }
  };

  // Show message if user hasn't opted in to directory visibility
  if (!loading && !currentUserVisible) {
    const remainingLabel = isLocked ? formatRemainingLock(lockRemainingMs) : '';
    return (
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <Users className="mx-auto h-16 w-16 text-gray-400" />
          <h1 className="mt-4 text-3xl font-extrabold text-gray-900">
            Alumni Kütüphanesi
          </h1>

          {isLocked ? (
            <div className="mt-4 p-6 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center justify-center mb-2">
                <Lock className="h-6 w-6 text-red-600 mr-2" />
                <h3 className="text-lg font-medium text-red-800">
                  Görünürlük Kilitli
                </h3>
              </div>
              <p className="text-red-700 mb-2">
                Mezun kütüphanesinden çıkış yaptınız. Kötüye kullanımı önlemek için
                tekrar görünür olabilmeniz için <strong>1 hafta ({DIRECTORY_OPT_OUT_LOCK_DAYS} gün)</strong> beklemeniz gerekir.
              </p>
              <div className="mt-3 p-3 bg-white border border-red-200 rounded-md">
                <p className="text-sm text-red-700">
                  Kalan süre: <strong className="text-red-900">{remainingLabel}</strong>
                </p>
                {optOutAt && (
                  <p className="text-xs text-red-500 mt-1">
                    Tekrar aktif edebileceğiniz tarih:{' '}
                    <strong>
                      {new Date(
                        new Date(optOutAt).getTime() + DIRECTORY_OPT_OUT_LOCK_DAYS * MS_PER_DAY
                      ).toLocaleString('tr-TR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </strong>
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-4 p-6 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h3 className="text-lg font-medium text-yellow-800 mb-2">
                Alumni Kütüphanesinde Görünür Ol
              </h3>
              <p className="text-yellow-700 mb-2">
                Profilinizi alumni kütüphanesinde diğer mezunlara göstermek için izin vermeniz gerekiyor.
              </p>
              <p className="text-sm text-yellow-600 mb-2">
                "Yayınlanmayı kabul et ki yayınlananları göresin" prensibi ile çalışır.
              </p>
              <p className="text-xs text-yellow-700 bg-yellow-100 border border-yellow-200 rounded px-3 py-2 inline-block">
                ℹ️ Not: Aktif olduktan sonra kütüphaneden çıkış yaparsanız, tekrar görünür olabilmek için
                1 hafta ({DIRECTORY_OPT_OUT_LOCK_DAYS} gün) beklemeniz gerekir.
              </p>
            </div>
          )}

          {lockMessage && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
              {lockMessage}
            </div>
          )}

          <div className="mt-8 flex justify-center space-x-4">
            <button
              onClick={() => navigate('/dashboard?tab=profile')}
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <Eye className="mr-2 h-5 w-5" />
              Profil Tercihlerime Git
            </button>
            <button
              onClick={() => toggleDirectoryVisibility()}
              disabled={isLocked}
              className={`inline-flex items-center px-6 py-3 border text-base font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
                isLocked
                  ? 'border-gray-200 text-gray-400 bg-gray-100 cursor-not-allowed'
                  : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
              }`}
              title={
                isLocked
                  ? `Bu butonu kullanabilmek için ${remainingLabel} beklemeniz gerekiyor.`
                  : `Aktif olduktan sonra çıkarsanız tekrar görünür olmak için ${DIRECTORY_OPT_OUT_LOCK_DAYS} gün beklemeniz gerekir.`
              }
            >
              {isLocked ? (
                <>
                  <Lock className="mr-2 h-5 w-5" />
                  {remainingLabel} Sonra Aktif Edilebilir
                </>
              ) : (
                <>
                  <Eye className="mr-2 h-5 w-5" />
                  Hızlı Aktif Et
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-500">Alumni kütüphanesi yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-red-600">{error}</p>
          <button
            onClick={loadAlumniData}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            Tekrar Dene
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl sm:tracking-tight lg:text-6xl">
          Alumni Kütüphanesi
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          BILGI mezunları ile bağlantı kurun ve profesyonel ağınızı genişletin.
        </p>
        <div className="mt-4 flex items-center justify-center space-x-4">
          <span className="text-sm text-gray-600">
            {filteredAlumni.length} alumni görüntüleniyor
          </span>
          <button
            onClick={() => {
              if (currentUserVisible) {
                const ok = window.confirm(
                  `Mezun kütüphanesinden çıkmak istediğinize emin misiniz?\n\n` +
                  `⚠️ Önemli: Çıkış yaptıktan sonra tekrar görünür olabilmek için ` +
                  `1 hafta (${DIRECTORY_OPT_OUT_LOCK_DAYS} gün) beklemeniz gerekir. ` +
                  `Bu süre içinde kütüphaneye geri dönemezsiniz.`
                );
                if (!ok) return;
                // Cikis islemi icin tekrar onay sormaya gerek yok
                toggleDirectoryVisibility({ skipConfirm: true });
                return;
              }
              toggleDirectoryVisibility();
            }}
            className="inline-flex items-center text-sm text-indigo-600 hover:text-indigo-500"
          >
            {currentUserVisible ? (
              <>
                <EyeOff className="mr-1 h-4 w-4" />
                Kütüphaneden Çık
              </>
            ) : (
              <>
                <Eye className="mr-1 h-4 w-4" />
                Kütüphanede Görün
              </>
            )}
          </button>
        </div>
        {lockMessage && (
          <div className="mt-3 mx-auto max-w-xl p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
            {lockMessage}
          </div>
        )}
      </div>

      {/* Search and filters */}
      <div className="mt-8 flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <input
            type="text"
            placeholder="İsim, şirket veya pozisyon ile ara..."
            className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-4">
          <select
            className="px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent min-w-[150px]"
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
          >
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept === 'all' ? 'Tüm Bölümler' : dept}
              </option>
            ))}
          </select>
          <select
            className="px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent min-w-[120px]"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
          >
            {years.map((year) => (
              <option key={year} value={year}>
                {year === 'all' ? 'Tüm Yıllar' : year}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Alumni grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredAlumni.map((alumni) => (
          <div
            key={alumni.id}
            className="bg-white overflow-hidden shadow-lg rounded-lg hover:shadow-xl transition-shadow duration-300"
          >
            <div className="p-6">
              {/* Profile Header */}
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  {/* Profil fotoğrafı - izin varsa göster */}
                  {alumni.communication_preferences?.profile_photo_visible !== false && alumni.profile_photo ? (
                    <img
                      className="h-16 w-16 rounded-full object-cover border-2 border-gray-200"
                      src={alumni.profile_photo}
                      alt={`${alumni.first_name} ${alumni.last_name}`}
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-full border-2 border-gray-200 bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center">
                      <span className="text-white text-xl font-semibold">
                        {alumni.first_name?.charAt(0)}{alumni.last_name?.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {alumni.first_name} {alumni.last_name}
                  </h3>
                  {/* Cep telefonu - izin varsa göster */}
                  {alumni.communication_preferences?.phone_number_visible && alumni.phone_number && (
                    <div className="flex items-center text-xs text-gray-600 mb-1">
                      <Phone className="h-3 w-3 mr-1" />
                      {alumni.phone_number}
                    </div>
                  )}
                  <div className="flex items-center text-sm text-gray-500">
                    <GraduationCap className="h-4 w-4 mr-1" />
                    {alumni.graduation_year} • {alumni.department || 'Bölüm Belirtilmemiş'}
                  </div>
                </div>
              </div>

              {/* Current Job */}
              {alumni.current_job && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center text-sm">
                    <Briefcase className="h-4 w-4 mr-2 text-gray-400" />
                    <span className="font-medium text-gray-900">
                      {alumni.current_job.title || 'Pozisyon Belirtilmemiş'}
                    </span>
                  </div>
                  {alumni.current_job.company && (
                    <p className="text-sm text-gray-600 ml-6">
                      {alumni.current_job.company}
                    </p>
                  )}
                  {alumni.current_job.location && (
                    <div className="flex items-center text-sm text-gray-500 ml-6">
                      <MapPin className="h-3 w-3 mr-1" />
                      {alumni.current_job.location}
                    </div>
                  )}
                </div>
              )}

              {/* Bio */}
              {alumni.bio && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 line-clamp-3">
                    {alumni.bio}
                  </p>
                </div>
              )}

              {/* Skills */}
              {alumni.skills && alumni.skills.length > 0 && (
                <div className="mt-4">
                  <div className="flex flex-wrap gap-1">
                    {alumni.skills.slice(0, 3).map((skill, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800"
                      >
                        {skill}
                      </span>
                    ))}
                    {alumni.skills.length > 3 && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                        +{alumni.skills.length - 3} daha
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-6 flex gap-3">
                <Link
                  to={`/alumni/view/${alumni.member_id && alumni.member_id.trim() !== '' ? alumni.member_id : alumni.id}`}
                  className="flex-1 text-center px-4 py-2 border border-indigo-600 text-indigo-600 rounded-md hover:bg-indigo-50 transition-colors duration-200 text-sm font-medium"
                >
                  Profili Görüntüle
                </Link>
                {alumni.communication_preferences?.contact_info_visible && (
                  <div className="flex gap-2">
                    {alumni.communication_preferences?.phone_number_visible && alumni.phone_number && (
                      <a
                        href={`tel:${alumni.phone_number}`}
                        className="p-2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                        title="Telefon"
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                    )}
                    <a
                      href={`mailto:${user?.email}`}
                      className="p-2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                      title="E-posta"
                    >
                      <Mail className="h-4 w-4" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* No results */}
      {filteredAlumni.length === 0 && !loading && (
        <div className="mt-8 text-center py-12">
          <Users className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">
            Hiç alumni bulunamadı
          </h3>
          <p className="mt-2 text-gray-500">
            Arama kriterlerinizi değiştirmeyi deneyin.
          </p>
        </div>
      )}
    </div>
  );
};

export default Directory; 

