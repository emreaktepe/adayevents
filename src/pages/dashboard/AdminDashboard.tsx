import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BarChart3, Calendar, Mail, Settings, ShoppingBag, Store, Users } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { memberService } from '../../services/memberService';
import { brandService } from '../../services/brandService';
import { engagementService } from '../../services/engagementService';
import { settingsService } from '../../services/settingsService';
import {
  fetchContactFormSubmissions,
  fetchNewContactFormCount,
} from '../../services/contactFormService';
import type { ContactFormSubmission } from '../../types/contactForm';
import type { PlatformSettings } from '../../types/brand';
import BrandManagement from '../../components/admin/BrandManagement';
import EventManagement from '../../components/admin/EventManagement';
import MemberApprovalPanel from '../../components/admin/MemberApprovalPanel';
import UserManagement from '../../components/admin/UserManagement';
import ContactFormsManagement from '../../components/admin/ContactFormsManagement';
import AdminBlogPanel from '../../components/admin/AdminBlogPanel';
import HeroPostersManagement from '../../components/admin/HeroPostersManagement';
import DigitalMarketManagement from '../../components/admin/DigitalMarketManagement';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import toast from 'react-hot-toast';

type Tab = 'dashboard' | 'members' | 'brands' | 'market' | 'events' | 'contact' | 'community' | 'settings';
type MemberSubTab = 'approvals' | 'users';

const TAB_IDS: Tab[] = ['dashboard', 'members', 'brands', 'market', 'events', 'contact', 'community', 'settings'];

function parseTab(value: string | null): Tab {
  if (value && TAB_IDS.includes(value as Tab)) {
    return value as Tab;
  }
  return 'dashboard';
}

const AdminDashboard: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { supabaseUser } = useAuthStore();
  const adminId = (supabaseUser as { id?: string })?.id || '';
  const [tab, setTab] = useState<Tab>(() => parseTab(searchParams.get('tab')));
  const [memberSubTab, setMemberSubTab] = useState<MemberSubTab>('approvals');
  const [brandFilter, setBrandFilter] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0 });
  const [popupPending, setPopupPending] = useState(0);
  const [newContactCount, setNewContactCount] = useState(0);
  const [recentContacts, setRecentContacts] = useState<ContactFormSubmission[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [engagement, setEngagement] = useState<{ event_type: string; event_count: number }[]>([]);
  const [topBrands, setTopBrands] = useState<{ id: string; name: string; slug: string; view_count: number }[]>([]);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [memberStats, popupCount, contactCount, recent, s, eng, top] = await Promise.all([
        memberService.getMemberStats(),
        brandService.getPendingPopupCount(),
        fetchNewContactFormCount(),
        fetchContactFormSubmissions('new'),
        settingsService.getSettings(),
        engagementService.getSummary(30),
        engagementService.getTopBrands(5),
      ]);
      setStats(memberStats);
      setPopupPending(popupCount);
      setNewContactCount(contactCount);
      setRecentContacts(recent.slice(0, 5));
      setSettings(s);
      setEngagement(eng);
      setTopBrands(top);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    const nextTab = parseTab(searchParams.get('tab'));
    if (nextTab !== tab) {
      setTab(nextTab);
    }
  }, [searchParams]);

  const selectTab = (nextTab: Tab) => {
    setTab(nextTab);
    if (nextTab === 'dashboard') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: nextTab });
    }
  };

  const tabs: { id: Tab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'dashboard', label: 'Gösterge', icon: BarChart3 },
    { id: 'members', label: 'Üyeler', icon: Users, badge: stats.pending || undefined },
    { id: 'brands', label: 'Markalar', icon: Store, badge: popupPending || undefined },
    { id: 'market', label: 'Dijital Pazar', icon: ShoppingBag },
    { id: 'events', label: 'Etkinlikler', icon: Calendar },
    { id: 'contact', label: 'Form İnceleme', icon: Mail, badge: newContactCount || undefined },
    { id: 'community', label: 'Topluluk', icon: BarChart3 },
    { id: 'settings', label: 'Ayarlar', icon: Settings },
  ];

  const saveSettings = async () => {
    if (!settings) return;
    try {
      await settingsService.updateSettings(settings, adminId);
      toast.success('Ayarlar kaydedildi.');
    } catch {
      toast.error('Ayarlar kaydedilemedi.');
    }
  };

  if (loading && tab === 'dashboard') return <Loading />;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="w-56 bg-white border-r border-gray-200 p-4 flex-shrink-0">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-full bg-aday-blue flex items-center justify-center text-aday-red font-bold text-[8px] leading-none text-center">
            A<br />D
          </div>
          <span className="font-display font-bold text-sm">A DAY Events Admin</span>
        </div>
        <nav className="space-y-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTab(t.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === t.id ? 'bg-aday-blue text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <t.icon className="w-4 h-4" />
                {t.label}
              </span>
              {t.badge ? (
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab === t.id ? 'bg-white/20' : 'bg-amber-100 text-amber-700'}`}>
                  {t.badge}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
      </aside>

      <main className="flex-1 p-6 overflow-auto">
        {tab === 'dashboard' && (
          <div>
            <h1 className="font-display text-2xl font-bold mb-6">Gösterge Paneli</h1>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                { label: 'Toplam Üye', value: stats.total },
                { label: 'Onay Bekleyen', value: stats.pending },
                { label: 'Pop-up Bekleyen', value: popupPending },
                { label: 'Yeni İletişim', value: newContactCount },
              ].map((s) => (
                <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4">
                  <p className="text-sm text-gray-500">{s.label}</p>
                  <p className="text-2xl font-bold text-aday-ink mt-1">{s.value}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3 mb-8">
              {stats.pending > 0 && (
                <Button size="sm" onClick={() => { selectTab('members'); setMemberSubTab('approvals'); }}>
                  Üyelik Onayları ({stats.pending})
                </Button>
              )}
              {popupPending > 0 && (
                <Button size="sm" variant="outline" onClick={() => { setBrandFilter('popup_pending'); selectTab('brands'); }}>
                  Pop-up Başvuruları ({popupPending})
                </Button>
              )}
              {newContactCount > 0 && (
                <Button size="sm" variant="outline" onClick={() => selectTab('contact')}>
                  Form İnceleme ({newContactCount})
                </Button>
              )}
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-900">Son İletişim Formları</h2>
                <Button size="sm" variant="ghost" onClick={() => selectTab('contact')}>
                  Tümünü Gör
                </Button>
              </div>
              {recentContacts.length === 0 ? (
                <p className="text-sm text-gray-500">Yeni iletişim formu yok.</p>
              ) : (
                <div className="space-y-3">
                  {recentContacts.map((form) => (
                    <div
                      key={form.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3 border-b last:border-0"
                    >
                      <div>
                        <p className="font-medium text-sm text-gray-900">
                          {form.first_name} {form.last_name}
                        </p>
                        <p className="text-xs text-gray-500 truncate max-w-md">{form.message}</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => selectTab('contact')}>
                        İncele
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'members' && (
          <div>
            <h1 className="font-display text-2xl font-bold mb-4">Üye ve Kullanıcı Yönetimi</h1>
            <div className="flex gap-2 mb-6">
              <button
                type="button"
                onClick={() => setMemberSubTab('approvals')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${memberSubTab === 'approvals' ? 'bg-aday-blue text-white' : 'bg-white border text-gray-600'}`}
              >
                Onay Kuyruğu
              </button>
              <button
                type="button"
                onClick={() => setMemberSubTab('users')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${memberSubTab === 'users' ? 'bg-aday-blue text-white' : 'bg-white border text-gray-600'}`}
              >
                Tüm Kullanıcılar
              </button>
            </div>
            {memberSubTab === 'approvals' ? (
              <MemberApprovalPanel onStatsChange={loadDashboard} />
            ) : (
              <UserManagement />
            )}
          </div>
        )}

        {tab === 'brands' && (
          <div>
            <h1 className="font-display text-2xl font-bold mb-4">Marka ve Pop-up Yönetimi</h1>
            <BrandManagement
              initialStatusFilter={brandFilter}
              onPendingPopupChange={setPopupPending}
            />
          </div>
        )}

        {tab === 'market' && (
          <div>
            <h1 className="font-display text-2xl font-bold mb-4">Dijital Pop-Up Market</h1>
            <DigitalMarketManagement />
          </div>
        )}

        {tab === 'events' && (
          <div>
            <h1 className="font-display text-2xl font-bold mb-4">Etkinlik Yönetimi</h1>
            <EventManagement />
          </div>
        )}

        {tab === 'contact' && (
          <div>
            <h1 className="font-display text-2xl font-bold mb-4">İletişim Formu İnceleme</h1>
            <ContactFormsManagement onNewCountChange={setNewContactCount} />
          </div>
        )}

        {tab === 'community' && (
          <div>
            <h1 className="font-display text-2xl font-bold mb-6">Topluluk</h1>
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              <div className="bg-white rounded-xl border p-4">
                <h2 className="font-bold mb-3">Son 30 Gün Etkileşim</h2>
                {engagement.length === 0 ? (
                  <p className="text-gray-500 text-sm">Henüz veri yok.</p>
                ) : (
                  engagement.map((e) => (
                    <div key={e.event_type} className="flex justify-between py-2 border-b last:border-0 text-sm">
                      <span className="capitalize">{e.event_type.replace(/_/g, ' ')}</span>
                      <span className="font-bold">{e.event_count}</span>
                    </div>
                  ))
                )}
              </div>
              <div className="bg-white rounded-xl border p-4">
                <h2 className="font-bold mb-3">En Çok Görüntülenen Markalar</h2>
                {topBrands.map((b, i) => (
                  <div key={b.id} className="flex justify-between py-2 border-b last:border-0 text-sm">
                    <span>{i + 1}. {b.name}</span>
                    <span className="text-aday-blue font-medium">{b.view_count}</span>
                  </div>
                ))}
              </div>
            </div>
            <AdminBlogPanel />
          </div>
        )}

        {tab === 'settings' && settings && (
          <div>
            <h1 className="font-display text-2xl font-bold mb-6">Platform Ayarları</h1>
            <p className="text-sm text-gray-500 mb-4">
              Pop-up kampanya ayarları <strong>Markalar</strong> sekmesindeki &quot;Kampanya &amp; Ayarlar&quot; bölümünden yönetilir.
            </p>
            <div className="bg-white rounded-xl border p-6 space-y-4 max-w-lg">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.membership_applications_open}
                  onChange={(e) => setSettings({ ...settings, membership_applications_open: e.target.checked })}
                />
                <span>Üyelik başvuruları açık</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.brand_applications_open}
                  onChange={(e) => setSettings({ ...settings, brand_applications_open: e.target.checked })}
                />
                <span>Marka başvuruları açık</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.brand_listing_fee_enabled}
                  onChange={(e) => setSettings({ ...settings, brand_listing_fee_enabled: e.target.checked })}
                />
                <span>Marka listeleme ücreti aktif</span>
              </label>
              {settings.brand_listing_fee_enabled && (
                <>
                  <div>
                    <label className="text-sm text-gray-600">Liste ücreti (TL)</label>
                    <input
                      type="number"
                      value={settings.brand_listing_fee}
                      onChange={(e) => setSettings({ ...settings, brand_listing_fee: Number(e.target.value) })}
                      className="w-full mt-1 px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">Dekont notu</label>
                    <textarea
                      value={settings.receipt_note || ''}
                      onChange={(e) => setSettings({ ...settings, receipt_note: e.target.value })}
                      rows={2}
                      className="w-full mt-1 px-3 py-2 border rounded-lg"
                    />
                  </div>
                </>
              )}
              <Button onClick={saveSettings}>Kaydet</Button>
            </div>

            <div className="mt-8">
              <HeroPostersManagement />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
