import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Calendar, CheckCircle, Edit, ExternalLink, Plus, Store, Trash2, Users, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { eventService } from '../../services/eventService';
import { settingsService } from '../../services/settingsService';
import type {
  AdayEvent,
  EventBrandApplication,
  EventBrandApplicationStatus,
  EventFormInput,
  EventRegistration,
  EventRegistrationStatus,
} from '../../types/event';
import Button from '../ui/Button';
import Loading from '../ui/Loading';

const EMPTY_FORM: EventFormInput = {
  title: '',
  description: '',
  start_date: '',
  end_date: '',
  location: '',
  venue: '',
  status: 'draft',
  brand_applications_open: false,
  public_registration_open: false,
  max_attendees: null,
  max_brand_slots: null,
  price: null,
  category: 'social',
  type: 'public',
  featured: false,
  show_attendee_count: true,
  requires_receipt: false,
  allow_waitlist: false,
  registration_required: false,
  custom_fields: [],
};

type BrandAppFilter = 'all' | EventBrandApplicationStatus;

const brandStatusLabel: Record<EventBrandApplicationStatus, string> = {
  pending: 'Bekliyor',
  approved: 'Onaylı',
  rejected: 'Reddedildi',
};

const brandStatusClass: Record<EventBrandApplicationStatus, string> = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
};

const EventManagement: React.FC = () => {
  const { supabaseUser } = useAuthStore();
  const userId = (supabaseUser as { id?: string })?.id;
  const [events, setEvents] = useState<AdayEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<EventFormInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [regModal, setRegModal] = useState<{ event: AdayEvent; registrations: EventRegistration[] } | null>(null);
  const [brandModal, setBrandModal] = useState<{ event: AdayEvent; applications: EventBrandApplication[] } | null>(null);
  const [brandFilter, setBrandFilter] = useState<BrandAppFilter>('all');
  const [brandActionLoading, setBrandActionLoading] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await eventService.getAllEvents();
      const withCounts = await Promise.all(
        data.map(async (ev) => {
          const registration_count = await eventService.getRegistrationCount(ev.id);
          const brand_application_counts =
            ev.popup_event_role === 'brand_application' || ev.brand_applications_open
              ? await eventService.getBrandApplicationCounts(ev.id)
              : undefined;
          return { ...ev, registration_count, brand_application_counts };
        })
      );
      setEvents(withCounts);
    } catch (err) {
      console.error(err);
      toast.error('Etkinlikler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setCoverFile(null);
    setShowForm(true);
  };

  const openEdit = (ev: AdayEvent) => {
    setEditingId(ev.id);
    setForm({
      title: ev.title,
      description: ev.description || '',
      start_date: ev.start_date?.slice(0, 16) || '',
      end_date: ev.end_date?.slice(0, 16) || '',
      location: ev.location || '',
      venue: ev.venue || '',
      cover_image_url: ev.cover_image_url || '',
      status: ev.status,
      brand_applications_open: ev.brand_applications_open,
      public_registration_open: ev.public_registration_open,
      max_attendees: ev.max_attendees,
      max_brand_slots: ev.max_brand_slots,
      price: ev.price,
      category: ev.category || 'social',
      type: ev.type || 'public',
      featured: ev.featured,
      show_attendee_count: ev.show_attendee_count,
      requires_receipt: ev.requires_receipt,
      allow_waitlist: ev.allow_waitlist,
      registration_required: ev.registration_required,
      receipt_note: ev.receipt_note || '',
      custom_fields: ev.custom_fields || [],
    });
    setCoverFile(null);
    setShowForm(true);
  };

  const saveEvent = async () => {
    if (!form.title.trim() || !form.start_date) {
      toast.error('Başlık ve başlangıç tarihi zorunludur.');
      return;
    }
    setSaving(true);
    try {
      let coverUrl = form.cover_image_url;
      if (coverFile && userId) {
        coverUrl = await eventService.uploadEventCover(userId, coverFile);
      }
      const payload = {
        ...form,
        start_date: new Date(form.start_date).toISOString(),
        end_date: form.end_date ? new Date(form.end_date).toISOString() : undefined,
        cover_image_url: coverUrl,
      };
      let savedEvent: AdayEvent;
      if (editingId) {
        savedEvent = await eventService.updateEvent(editingId, payload);
        toast.success('Etkinlik güncellendi.');
      } else {
        savedEvent = await eventService.createEvent(payload as EventFormInput & { title: string; start_date: string }, userId);
        toast.success('Etkinlik oluşturuldu.');
      }

      if (savedEvent.popup_event_role === 'brand_application' && userId) {
        await settingsService.updateSettings(
          {
            popup_brand_event_id: savedEvent.id,
            popup_brand_event_active: savedEvent.status === 'published',
            popup_brand_applications_open: savedEvent.brand_applications_open,
            popup_campaign_active:
              savedEvent.status === 'published' && savedEvent.brand_applications_open,
          },
          userId
        );
      }
      setShowForm(false);
      load();
    } catch (err) {
      toast.error((err as Error).message || 'Kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  const deleteEvent = async (ev: AdayEvent) => {
    if (!window.confirm(`"${ev.title}" silinsin mi?`)) return;
    try {
      await eventService.deleteEvent(ev.id);
      toast.success('Etkinlik silindi.');
      load();
    } catch {
      toast.error('Silinemedi.');
    }
  };

  const openRegistrations = async (ev: AdayEvent) => {
    try {
      const data = await eventService.getEventWithRegistrations(ev.id);
      setRegModal({ event: data.event, registrations: data.registrations });
    } catch {
      toast.error('Kayıtlar yüklenemedi.');
    }
  };

  const openBrandApplications = async (ev: AdayEvent) => {
    try {
      const applications = await eventService.getBrandApplications(ev.id);
      setBrandFilter('all');
      setBrandModal({ event: ev, applications });
    } catch {
      toast.error('Marka başvuruları yüklenemedi.');
    }
  };

  const refreshBrandModal = async () => {
    if (!brandModal) return;
    const applications = await eventService.getBrandApplications(brandModal.event.id);
    setBrandModal({ event: brandModal.event, applications });
    load();
  };

  const updateRegStatus = async (regId: string, status: EventRegistrationStatus) => {
    try {
      await eventService.updateRegistrationStatus(regId, status);
      if (regModal) {
        const data = await eventService.getEventWithRegistrations(regModal.event.id);
        setRegModal({ event: data.event, registrations: data.registrations });
      }
    } catch {
      toast.error('Durum güncellenemedi.');
    }
  };

  const updateBrandAppStatus = async (
    app: EventBrandApplication,
    status: 'approved' | 'rejected'
  ) => {
    let adminNotes: string | undefined;
    if (status === 'rejected') {
      const reason = window.prompt('Red gerekçesi (opsiyonel):');
      if (reason === null) return;
      adminNotes = reason.trim() || undefined;
    }
    setBrandActionLoading(app.id);
    try {
      await eventService.updateBrandApplicationStatus(app.id, status, adminNotes);
      toast.success(status === 'approved' ? 'Pop-up başvurusu onaylandı.' : 'Pop-up başvurusu reddedildi.');
      await refreshBrandModal();
    } catch {
      toast.error('Başvuru durumu güncellenemedi.');
    } finally {
      setBrandActionLoading(null);
    }
  };

  const filteredBrandApps = useMemo(() => {
    if (!brandModal) return [];
    if (brandFilter === 'all') return brandModal.applications;
    return brandModal.applications.filter((app) => app.status === brandFilter);
  }, [brandModal, brandFilter]);

  const statusLabel: Record<string, string> = {
    draft: 'Taslak',
    published: 'Yayında',
    cancelled: 'İptal',
    completed: 'Tamamlandı',
  };

  if (loading) return <Loading />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">{events.length} etkinlik</p>
        <Button onClick={openCreate} className="inline-flex items-center gap-2">
          <Plus className="w-4 h-4" /> Yeni Etkinlik
        </Button>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-900">
        <p className="font-medium">Pop-up marka başvuruları</p>
        <p className="mt-1 text-blue-800/90">
          Pop-up marka etkinliğindeki başvurular <strong>Marka Başvuruları</strong> panelindedir.
          &quot;Kayıtlar&quot; yalnızca ziyaretçi kayıtlarını (<code>event_registrations</code>) gösterir.
          Vitrin onayı (<code>brands</code>) ile pop-up onayı (<code>event_brand_applications</code>) ayrı adımlardır.
        </p>
      </div>

      <div className="space-y-3">
        {events.map((ev) => {
          const isPopupBrandEvent = ev.popup_event_role === 'brand_application';
          const brandCounts = ev.brand_application_counts;
          return (
            <div key={ev.id} className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-medium text-gray-900">{ev.title}</p>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                    {statusLabel[ev.status] || ev.status}
                  </span>
                  {ev.popup_event_role && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-red-50 text-red-600">
                      {isPopupBrandEvent ? 'Pop-up Marka' : 'Pop-up Ziyaretçi'}
                    </span>
                  )}
                  {ev.featured && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">Öne çıkan</span>
                  )}
                </div>
                <p className="text-sm text-gray-500 mt-1 flex items-center gap-3 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(ev.start_date).toLocaleDateString('tr-TR')}
                  </span>
                  {ev.location && <span>{ev.location}</span>}
                  {isPopupBrandEvent && brandCounts ? (
                    <span className="inline-flex items-center gap-1">
                      <Store className="w-3.5 h-3.5" />
                      {brandCounts.approved} onaylı · {brandCounts.pending} bekleyen · {brandCounts.total} toplam marka
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {ev.registration_count ?? 0} ziyaretçi kaydı
                    </span>
                  )}
                </p>
              </div>
              <div className="flex gap-2 flex-shrink-0 flex-wrap">
                {isPopupBrandEvent ? (
                  <Button size="sm" variant="outline" onClick={() => openBrandApplications(ev)}>
                    <Store className="w-3.5 h-3.5 mr-1" />
                    Marka Başvuruları
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => openRegistrations(ev)}>
                    Kayıtlar
                  </Button>
                )}
                {!isPopupBrandEvent && ev.public_registration_open && (
                  <Button size="sm" variant="ghost" onClick={() => openRegistrations(ev)}>
                    Ziyaretçi Kayıtları
                  </Button>
                )}
                {brandCounts && brandCounts.total > 0 && !isPopupBrandEvent && (
                  <Button size="sm" variant="outline" onClick={() => openBrandApplications(ev)}>
                    Marka Başvuruları ({brandCounts.total})
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={() => openEdit(ev)}>
                  <Edit className="w-3.5 h-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await eventService.updateEvent(ev.id, {
                      status: ev.status === 'published' ? 'draft' : 'published',
                    });
                    load();
                  }}
                >
                  {ev.status === 'published' ? 'Yayından Kaldır' : 'Yayınla'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => deleteEvent(ev)} className="text-red-600">
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 my-8 max-h-[90vh] overflow-y-auto">
            <h3 className="font-display text-xl font-bold mb-4">
              {editingId ? 'Etkinliği Düzenle' : 'Yeni Etkinlik'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="text-xs text-gray-500">Başlık *</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-gray-500">Açıklama</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-500">Başlangıç *</label>
                <input type="datetime-local" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-500">Bitiş</label>
                <input type="datetime-local" value={form.end_date || ''} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-500">Konum</label>
                <input value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-500">Mekan</label>
                <input value={form.venue || ''} onChange={(e) => setForm({ ...form, venue: e.target.value })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-500">Durum</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as AdayEvent['status'] })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm">
                  <option value="draft">Taslak</option>
                  <option value="published">Yayında</option>
                  <option value="cancelled">İptal</option>
                  <option value="completed">Tamamlandı</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500">Kontenjan</label>
                <input type="number" value={form.max_attendees ?? ''} onChange={(e) => setForm({ ...form, max_attendees: e.target.value ? Number(e.target.value) : null })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-500">Marka kontenjanı</label>
                <input type="number" value={form.max_brand_slots ?? ''} onChange={(e) => setForm({ ...form, max_brand_slots: e.target.value ? Number(e.target.value) : null })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-xs text-gray-500">Ücret (TL)</label>
                <input type="number" value={form.price ?? ''} onChange={(e) => setForm({ ...form, price: e.target.value ? Number(e.target.value) : null })} className="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs text-gray-500">Kapak Görseli</label>
                <input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} className="w-full mt-1 text-sm" />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.public_registration_open} onChange={(e) => setForm({ ...form, public_registration_open: e.target.checked })} />
                Halka açık kayıt (ziyaretçi)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.brand_applications_open} onChange={(e) => setForm({ ...form, brand_applications_open: e.target.checked })} />
                Marka başvuruları açık (pop-up)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
                Öne çıkan
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!form.requires_receipt} onChange={(e) => setForm({ ...form, requires_receipt: e.target.checked })} />
                Dekont gerekli
              </label>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setShowForm(false)}>İptal</Button>
              <Button onClick={saveEvent} disabled={saving}>{saving ? 'Kaydediliyor...' : 'Kaydet'}</Button>
            </div>
          </div>
        </div>
      )}

      {regModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b">
              <h3 className="font-bold">{regModal.event.title} — Ziyaretçi Kayıtları</h3>
              <p className="text-sm text-gray-500">{regModal.registrations.length} kayıt</p>
            </div>
            <div className="overflow-y-auto flex-1 p-4 space-y-2">
              {regModal.registrations.length === 0 ? (
                <p className="text-sm text-gray-500">Henüz ziyaretçi kaydı yok.</p>
              ) : (
                regModal.registrations.map((r) => (
                  <div key={r.id} className="flex items-center justify-between border rounded-lg p-3 text-sm">
                    <div>
                      <p className="font-medium">{r.name}</p>
                      <p className="text-gray-500">{r.email} {r.phone && `· ${r.phone}`}</p>
                    </div>
                    <select
                      value={r.status}
                      onChange={(e) => updateRegStatus(r.id, e.target.value as EventRegistrationStatus)}
                      className="px-2 py-1 border rounded text-xs"
                    >
                      <option value="registered">Kayıtlı</option>
                      <option value="waitlist">Bekleme</option>
                      <option value="cancelled">İptal</option>
                      <option value="attended">Katıldı</option>
                    </select>
                  </div>
                ))
              )}
            </div>
            <div className="p-4 border-t flex justify-end">
              <Button variant="outline" onClick={() => setRegModal(null)}>Kapat</Button>
            </div>
          </div>
        </div>
      )}

      {brandModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b">
              <h3 className="font-bold">{brandModal.event.title} — Pop-up Marka Başvuruları</h3>
              <p className="text-sm text-gray-500 mt-1">
                {brandModal.applications.filter((a) => a.status === 'approved').length} onaylı ·{' '}
                {brandModal.applications.filter((a) => a.status === 'pending').length} bekleyen ·{' '}
                {brandModal.applications.length} toplam
              </p>
              <div className="flex gap-2 mt-3 flex-wrap">
                {(['all', 'pending', 'approved', 'rejected'] as BrandAppFilter[]).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setBrandFilter(filter)}
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      brandFilter === filter ? 'bg-aday-blue text-white' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {filter === 'all' ? 'Tümü' : brandStatusLabel[filter]}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-4 space-y-3">
              {filteredBrandApps.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  {brandModal.applications.length === 0
                    ? 'Henüz pop-up marka başvurusu yok. Marka sahipleri /pop-up-basvur üzerinden başvurabilir.'
                    : 'Bu filtrede başvuru yok.'}
                </p>
              ) : (
                filteredBrandApps.map((app) => (
                  <div key={app.id} className="border rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      {app.brand?.logo_url ? (
                        <img src={app.brand.logo_url} alt="" className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                          <Store className="w-5 h-5 text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-gray-900">{app.brand?.name || 'Marka'}</p>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${brandStatusClass[app.status]}`}>
                            {brandStatusLabel[app.status]}
                          </span>
                          {app.brand?.status && (
                            <span className="text-xs text-gray-400">Vitrin: {app.brand.status}</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 mt-0.5">
                          {app.applicant_name || 'Başvuran'} · {app.applicant_email || '—'}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Başvuru: {new Date(app.created_at).toLocaleString('tr-TR')}
                        </p>
                        {app.booth_notes && (
                          <p className="text-sm text-gray-600 mt-2 bg-gray-50 rounded-lg px-3 py-2">
                            Stand notu: {app.booth_notes}
                          </p>
                        )}
                        {app.admin_notes && (
                          <p className="text-sm text-red-700 mt-2 bg-red-50 rounded-lg px-3 py-2">
                            Admin notu: {app.admin_notes}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-2 flex-shrink-0">
                        {app.brand?.slug && (
                          <Link
                            to={`/markalar/${app.brand.slug}`}
                            className="inline-flex items-center gap-1 text-xs text-aday-blue hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" /> Marka sayfası
                          </Link>
                        )}
                        {app.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => updateBrandAppStatus(app, 'approved')}
                              isLoading={brandActionLoading === app.id}
                              leftIcon={<CheckCircle className="w-3.5 h-3.5" />}
                              className="bg-emerald-600 hover:bg-emerald-700"
                            >
                              Onayla
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateBrandAppStatus(app, 'rejected')}
                              isLoading={brandActionLoading === app.id}
                              leftIcon={<XCircle className="w-3.5 h-3.5" />}
                              className="text-red-600"
                            >
                              Reddet
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="p-4 border-t flex justify-end">
              <Button variant="outline" onClick={() => setBrandModal(null)}>Kapat</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventManagement;
