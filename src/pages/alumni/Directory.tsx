import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Alumni, CommunicationPreference } from '../../types/alumni';
// @ts-expect-error - Legacy JSX hook without TypeScript types
import { useAuth } from '../../hooks/useAuth.jsx';
import {
  MapPin,
  Briefcase,
  GraduationCap,
  Mail,
  Phone,
  Eye,
  EyeOff,
  Lock,
  BookOpen,
  Search,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import DirectoryViewModeSwitch from '../../components/alumni/DirectoryViewModeSwitch';
import type { DirectoryViewMode } from '../../types/alumniDirectory';
import { DIRECTORY_VIEW_MODE_STORAGE_KEY } from '../../types/alumniDirectory';
import { seededShuffle } from '../../utils/brandShuffle';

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

const PAPER_GRAIN_STYLE = {
  backgroundImage:
    'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.06\'/%3E%3C/svg%3E")',
};

interface AlumniShelfGroup {
  year: string;
  items: AlumniWithPreferences[];
}

function buildShelfGroups(alumni: AlumniWithPreferences[], selectedYear: string): AlumniShelfGroup[] {
  if (selectedYear !== 'all') {
    return [{ year: selectedYear, items: alumni }];
  }

  const map = new Map<string, AlumniWithPreferences[]>();
  alumni.forEach((a) => {
    const y = a.graduation_year?.toString() || 'Belirsiz';
    if (!map.has(y)) map.set(y, []);
    map.get(y)!.push(a);
  });

  return Array.from(map.entries())
    .sort(([a], [b]) => {
      if (a === 'Belirsiz') return 1;
      if (b === 'Belirsiz') return -1;
      return Number(b) - Number(a);
    })
    .map(([year, items]) => ({ year, items }));
}

function AlumniCatalogCard({
  alumni,
  mailtoFallback,
}: {
  alumni: AlumniWithPreferences;
  mailtoFallback?: string;
}) {
  const profilePath = `/alumni/view/${
    alumni.member_id && alumni.member_id.trim() !== '' ? alumni.member_id : alumni.id
  }`;

  return (
    <article className="group relative flex h-full flex-col bg-[#faf8f5] p-6 shadow-sm ring-1 ring-stone-200/80 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md hover:ring-primary-200/50">
      <div className="absolute left-6 top-0 h-1 w-12 rounded-b-sm bg-primary-600/70" aria-hidden />

      <div className="mt-1 flex items-start gap-5">
        {alumni.communication_preferences?.profile_photo_visible !== false && alumni.profile_photo ? (
          <img
            className="h-[5.5rem] w-[5.5rem] shrink-0 rounded-md object-cover ring-1 ring-stone-200 shadow-sm"
            src={alumni.profile_photo}
            alt={`${alumni.first_name} ${alumni.last_name}`}
          />
        ) : (
          <div className="flex h-[5.5rem] w-[5.5rem] shrink-0 items-center justify-center rounded-md bg-stone-100 ring-1 ring-stone-200">
            <span className="font-serif text-2xl text-stone-500">
              {alumni.first_name?.charAt(0)}
              {alumni.last_name?.charAt(0)}
            </span>
          </div>
        )}

        <div className="min-w-0 flex-1 pt-0.5">
          <h3 className="font-serif text-xl font-medium leading-tight text-stone-900 sm:text-[1.35rem]">
            {alumni.first_name} {alumni.last_name}
          </h3>

          <div className="mt-2.5 space-y-1.5">
            {alumni.graduation_year && (
              <p className="flex items-center gap-2 text-sm font-semibold text-stone-800">
                <GraduationCap className="h-4 w-4 shrink-0 text-primary-600" />
                <span>{alumni.graduation_year} mezunu</span>
              </p>
            )}
            <p className="text-sm leading-snug text-stone-600 pl-6">
              {alumni.department || 'Bölüm belirtilmemiş'}
            </p>
          </div>

          {alumni.communication_preferences?.phone_number_visible && alumni.phone_number && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-stone-500">
              <Phone className="h-3.5 w-3.5 shrink-0" />
              {alumni.phone_number}
            </p>
          )}
        </div>
      </div>

      {alumni.current_job && (
        <div className="mt-4 space-y-1 border-t border-stone-200/60 pt-4">
          <div className="flex items-start gap-2 text-sm">
            <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-400" />
            <div className="min-w-0">
              <p className="font-medium text-stone-800">
                {alumni.current_job.title || 'Pozisyon belirtilmemiş'}
              </p>
              {alumni.current_job.company && (
                <p className="text-stone-500">{alumni.current_job.company}</p>
              )}
              {alumni.current_job.location && (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-400">
                  <MapPin className="h-3 w-3" />
                  {alumni.current_job.location}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {alumni.bio && (
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-stone-600">{alumni.bio}</p>
      )}

      {alumni.skills && alumni.skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {alumni.skills.slice(0, 3).map((skill, index) => (
            <span
              key={index}
              className="rounded-sm bg-stone-100 px-2 py-0.5 text-[11px] text-stone-600 ring-1 ring-stone-200/80"
            >
              {skill}
            </span>
          ))}
          {alumni.skills.length > 3 && (
            <span className="rounded-sm bg-stone-50 px-2 py-0.5 text-[11px] text-stone-400">
              +{alumni.skills.length - 3}
            </span>
          )}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <Link
          to={profilePath}
          className="inline-flex items-center gap-1 text-sm font-medium text-primary-600 transition-colors hover:text-primary-700"
        >
          Profili incele
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
        {alumni.communication_preferences?.contact_info_visible && (
          <div className="flex gap-1">
            {alumni.communication_preferences?.phone_number_visible && alumni.phone_number && (
              <a
                href={`tel:${alumni.phone_number}`}
                className="rounded-sm p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-600"
                title="Telefon"
              >
                <Phone className="h-4 w-4" />
              </a>
            )}
            {mailtoFallback && (
              <a
                href={`mailto:${mailtoFallback}`}
                className="rounded-sm p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-600"
                title="E-posta"
              >
                <Mail className="h-4 w-4" />
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function LibraryShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative -mx-4 -my-4 min-h-screen bg-[#f5f1eb] sm:-mx-6 sm:-my-6 lg:-mx-8 lg:-my-8">
      <div className="pointer-events-none fixed inset-0 opacity-[0.35]" style={PAPER_GRAIN_STYLE} />
      <div className="relative">{children}</div>
    </div>
  );
}

function readStoredViewMode(): DirectoryViewMode {
  try {
    const v = localStorage.getItem(DIRECTORY_VIEW_MODE_STORAGE_KEY);
    if (v === 'library' || v === 'standard') return v;
  } catch {
    /* ignore */
  }
  return 'standard';
}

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
  const [filterOpen, setFilterOpen] = useState(true);
  const [viewMode, setViewMode] = useState<DirectoryViewMode>(readStoredViewMode);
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

  const shelfGroups = useMemo(
    () => buildShelfGroups(filteredAlumni, selectedYear),
    [filteredAlumni, selectedYear]
  );

  const shuffledAlumni = useMemo(
    () => seededShuffle(filteredAlumni),
    [filteredAlumni]
  );

  const hasActiveFilters =
    searchTerm.trim().length > 0 || selectedDepartment !== 'all' || selectedYear !== 'all';

  const handleViewModeChange = (mode: DirectoryViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(DIRECTORY_VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      /* ignore */
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedDepartment('all');
    setSelectedYear('all');
  };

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
      <LibraryShell>
        <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-stone-100 ring-1 ring-stone-200">
              <BookOpen className="h-8 w-8 text-stone-400" />
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary-600">
              Mezun Kütüphanesi
            </p>
            <h1 className="mt-2 font-serif text-3xl font-light text-stone-900 sm:text-4xl">
              Alumni Kütüphanesi
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-stone-500">
              Raflardaki profilleri görebilmek için kendi profilinizin de katalogda yer alması gerekir.
            </p>
          </div>

          {isLocked ? (
            <div className="mt-8 rounded-sm border border-red-200/80 bg-red-50/80 p-6 ring-1 ring-red-100">
              <div className="mb-3 flex items-center justify-center gap-2">
                <Lock className="h-5 w-5 text-red-600" />
                <h3 className="font-serif text-lg text-red-800">Görünürlük kilitli</h3>
              </div>
              <p className="text-center text-sm leading-relaxed text-red-700">
                Mezun kütüphanesinden çıkış yaptınız. Tekrar görünür olabilmek için{' '}
                <strong>1 hafta ({DIRECTORY_OPT_OUT_LOCK_DAYS} gün)</strong> beklemeniz gerekir.
              </p>
              <div className="mt-4 rounded-sm border border-red-200/60 bg-white/80 p-4 text-center">
                <p className="text-sm text-red-700">
                  Kalan süre: <strong className="text-red-900">{remainingLabel}</strong>
                </p>
                {optOutAt && (
                  <p className="mt-1 text-xs text-red-500">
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
            <div className="mt-8 rounded-sm border border-amber-200/80 bg-[#faf8f5] p-6 ring-1 ring-amber-100">
              <h3 className="font-serif text-lg text-stone-800">Kütüphanede görünür olun</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Profilinizi alumni kütüphanesinde diğer mezunlara göstermek için izin vermeniz gerekiyor.
              </p>
              <p className="mt-3 text-sm italic text-stone-500">
                &ldquo;Yayınlanmayı kabul et ki yayınlananları göresin&rdquo; prensibi ile çalışır.
              </p>
              <p className="mt-4 rounded-sm border border-stone-200/80 bg-stone-50 px-3 py-2 text-xs text-stone-600">
                Aktif olduktan sonra kütüphaneden çıkış yaparsanız, tekrar görünür olabilmek için
                1 hafta ({DIRECTORY_OPT_OUT_LOCK_DAYS} gün) beklemeniz gerekir.
              </p>
            </div>
          )}

          {lockMessage && (
            <div className="mt-4 rounded-sm border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {lockMessage}
            </div>
          )}

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              onClick={() => navigate('/dashboard?tab=profile')}
              className="inline-flex items-center justify-center rounded-sm bg-primary-600 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
            >
              <Eye className="mr-2 h-4 w-4" />
              Profil tercihlerime git
            </button>
            <button
              onClick={() => toggleDirectoryVisibility()}
              disabled={isLocked}
              className={`inline-flex items-center justify-center rounded-sm border px-6 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
                isLocked
                  ? 'cursor-not-allowed border-stone-200 bg-stone-100 text-stone-400'
                  : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
              }`}
              title={
                isLocked
                  ? `Bu butonu kullanabilmek için ${remainingLabel} beklemeniz gerekiyor.`
                  : `Aktif olduktan sonra çıkarsanız tekrar görünür olmak için ${DIRECTORY_OPT_OUT_LOCK_DAYS} gün beklemeniz gerekir.`
              }
            >
              {isLocked ? (
                <>
                  <Lock className="mr-2 h-4 w-4" />
                  {remainingLabel} sonra aktif edilebilir
                </>
              ) : (
                <>
                  <Eye className="mr-2 h-4 w-4" />
                  Hızlı aktif et
                </>
              )}
            </button>
          </div>
        </div>
      </LibraryShell>
    );
  }

  if (loading) {
    return (
      <LibraryShell>
        <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-stone-200 border-t-primary-600" />
          <p className="mt-4 font-serif text-sm italic text-stone-500">Katalog rafları açılıyor…</p>
        </div>
      </LibraryShell>
    );
  }

  if (error) {
    return (
      <LibraryShell>
        <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
          <p className="text-red-600">{error}</p>
          <button
            onClick={loadAlumniData}
            className="mt-4 rounded-sm bg-primary-600 px-4 py-2 text-sm text-white hover:bg-primary-700"
          >
            Tekrar dene
          </button>
        </div>
      </LibraryShell>
    );
  }

  return (
    <LibraryShell>
      {/* Hero */}
      <header className="relative border-b border-stone-200/80 bg-[#faf8f5]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-4 py-8 sm:px-6 lg:px-8">
          <div className="min-w-0 max-w-2xl">
            <div className="mb-2 flex items-center gap-2 text-primary-600">
              <BookOpen className="h-4 w-4" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em]">
                Bilgi Üniversitesi
              </span>
            </div>
            <h1 className="font-serif text-3xl font-light tracking-tight text-stone-900 sm:text-4xl lg:text-[2.75rem]">
              Alumni <span className="font-normal text-primary-600">Kütüphanesi</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-stone-500 sm:text-base">
              {viewMode === 'library'
                ? 'Mezun profilleri, kütüphane raflarında sıralanmış katalog kartları gibi — isim, meslek ve mezuniyet yılınıza göre arayın.'
                : 'Mezun profilleri serbest düzende — raf veya kategori olmadan keşfedin, bağlantı kurun.'}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
            <div className="flex gap-6 border-l border-stone-200 pl-6">
              <div className="text-center sm:text-right">
                <p className="font-serif text-2xl text-primary-600">{filteredAlumni.length}</p>
                <p className="text-[10px] uppercase tracking-wider text-stone-400">Profil</p>
              </div>
              {viewMode === 'library' && (
                <div className="text-center sm:text-right">
                  <p className="font-serif text-2xl text-stone-700">{shelfGroups.length}</p>
                  <p className="text-[10px] uppercase tracking-wider text-stone-400">Raf</p>
                </div>
              )}
            </div>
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
                  toggleDirectoryVisibility({ skipConfirm: true });
                  return;
                }
                toggleDirectoryVisibility();
              }}
              className="inline-flex items-center text-xs font-medium text-stone-500 transition-colors hover:text-primary-600"
            >
              {currentUserVisible ? (
                <>
                  <EyeOff className="mr-1.5 h-3.5 w-3.5" />
                  Kütüphaneden çık
                </>
              ) : (
                <>
                  <Eye className="mr-1.5 h-3.5 w-3.5" />
                  Kütüphanede görün
                </>
              )}
            </button>
          </div>
        </div>
        {lockMessage && (
          <div className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
            <div className="rounded-sm border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {lockMessage}
            </div>
          </div>
        )}
      </header>

      {/* Main layout: collapsible filter panel + content */}
      <div className="relative flex w-full">
        {/* Filter + view sidebar */}
        <aside
          className={`sticky top-0 z-20 hidden h-screen shrink-0 flex-col border-r border-stone-200/80 bg-[#faf8f5]/95 backdrop-blur-md transition-[width] duration-300 ease-in-out lg:flex ${
            filterOpen ? 'w-72' : 'w-0 overflow-hidden border-r-0'
          }`}
        >
          <div
            className={`flex h-full w-72 min-h-0 flex-col ${
              filterOpen ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="min-h-0 flex-1 overflow-y-auto p-5 pb-3">
              <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">
                Filtreler
              </p>

              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="İsim, şirket veya pozisyon…"
                  className="w-full rounded-lg border border-stone-200 bg-white py-2.5 pl-10 pr-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <label className="mb-1.5 text-xs font-medium text-stone-500">Bölüm</label>
              <select
                className="mb-4 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
              >
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept === 'all' ? 'Tüm bölümler' : dept}
                  </option>
                ))}
              </select>

              <label className="mb-1.5 text-xs font-medium text-stone-500">Mezuniyet yılı</label>
              <select
                className="mb-4 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year === 'all' ? 'Tüm yıllar' : year}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mb-6 text-xs font-medium text-primary-600 hover:text-primary-700"
                >
                  Filtreleri temizle
                </button>
              )}

              <div className="mb-4 border-t border-stone-200 pt-5">
                <DirectoryViewModeSwitch
                  variant="sidebar"
                  value={viewMode}
                  onChange={handleViewModeChange}
                />
              </div>

              {filteredAlumni.length > 0 && (
                <p className="text-xs text-stone-400">{filteredAlumni.length} profil</p>
              )}
            </div>

            <div className="shrink-0 border-t border-stone-200 bg-[#faf8f5]/95 p-4">
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-600 transition-colors hover:border-primary-300 hover:text-primary-600"
                aria-label="Paneli gizle"
              >
                <PanelLeftClose className="h-4 w-4" />
                Paneli gizle
              </button>
            </div>
          </div>
        </aside>

        {!filterOpen && (
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className="sticky top-24 z-20 hidden h-fit shrink-0 self-start items-center gap-2 rounded-r-full border border-l-0 border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-600 shadow-md transition-colors hover:border-primary-300 hover:text-primary-600 lg:flex"
            aria-label="Filtre ve görünüm paneli"
          >
            <PanelLeftOpen className="h-4 w-4" />
            Filtre & Görünüm
          </button>
        )}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          {/* Mobile: filters + view */}
          <div className="mb-6 space-y-4 lg:hidden">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                placeholder="Ara…"
                className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <select
                className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm"
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
              >
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept === 'all' ? 'Tüm bölümler' : dept}
                  </option>
                ))}
              </select>
              <select
                className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year === 'all' ? 'Tüm yıllar' : year}
                  </option>
                ))}
              </select>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-primary-600"
              >
                Filtreleri temizle
              </button>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Görünüm
              </span>
              <DirectoryViewModeSwitch value={viewMode} onChange={handleViewModeChange} />
            </div>
          </div>

          {filteredAlumni.length === 0 ? (
            <div className="py-20 text-center">
              <BookOpen className="mx-auto h-12 w-12 text-stone-300" />
              <h3 className="mt-4 font-serif text-xl text-stone-700">Eşleşen profil yok</h3>
              <p className="mt-2 text-sm text-stone-500">Arama kriterlerinizi değiştirmeyi deneyin.</p>
            </div>
          ) : viewMode === 'library' ? (
            <div className="space-y-14">
              {shelfGroups.map((group) => (
                <section key={group.year} aria-label={`${group.year} mezunları`}>
                  <div className="mb-6 flex items-end gap-4 border-b border-stone-200/80 pb-4">
                    {group.year !== 'Belirsiz' && (
                      <span
                        className="font-serif text-5xl font-light leading-none text-primary-600/15 sm:text-6xl"
                        aria-hidden
                      >
                        {group.year}
                      </span>
                    )}
                    <div className="mb-1 min-w-0 flex-1">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-stone-400">
                        {group.year === 'Belirsiz' ? 'Belirsiz yıl' : `${group.year} mezunları`}
                      </p>
                      <p className="font-serif text-lg text-stone-700">{group.items.length} profil</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {group.items.map((alumni) => (
                      <AlumniCatalogCard
                        key={alumni.id}
                        alumni={alumni}
                        mailtoFallback={user?.email}
                      />
                    ))}
                  </div>

                  <div
                    className="mt-6 h-2 rounded-sm bg-gradient-to-b from-stone-300/50 to-stone-400/20 shadow-inner"
                    aria-hidden
                  />
                </section>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {shuffledAlumni.map((alumni) => (
                <AlumniCatalogCard
                  key={alumni.id}
                  alumni={alumni}
                  mailtoFallback={user?.email}
                />
              ))}
            </div>
          )}

          {filteredAlumni.length > 0 && (
            <p className="mt-16 text-center font-serif text-sm italic text-stone-400">
              {viewMode === 'library'
                ? '— Katalogun sonuna ulaştınız —'
                : '— Mezun ağının bir parçasısınız —'}
            </p>
          )}
        </main>
      </div>
    </LibraryShell>
  );
};

export default Directory; 

