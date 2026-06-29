import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Edit3,
  ExternalLink,
  Eye,
  ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { brandService } from '../../services/brandService';
import { eventService } from '../../services/eventService';
import type { Brand, BrandCampaign, BrandProduct, BrandSalesChannel, BrandStatus } from '../../types/brand';
import type { AdayEvent, EventBrandApplication } from '../../types/event';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import BrandEditModal from '../../components/brands/BrandEditModal';
import {
  CampaignModal,
  ChannelModal,
  DeleteConfirmModal,
  EventApplyModal,
  ProductModal,
  type CampaignFormData,
  type ChannelFormData,
  type ProductFormData,
} from '../../components/brands/BrandOwnerModals';
import toast from 'react-hot-toast';

type Section = 'profile' | 'products' | 'campaigns' | 'channels' | 'events';

const STATUS_LABELS: Record<BrandStatus, string> = {
  draft: 'Taslak',
  pending_review: 'İnceleniyor',
  approved: 'Onaylı',
  rejected: 'Reddedildi',
  suspended: 'Askıya Alındı',
};

const STATUS_COLORS: Record<BrandStatus, string> = {
  draft: 'bg-gray-100 text-gray-700',
  pending_review: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
  suspended: 'bg-gray-200 text-gray-700',
};

const BrandOwnerPanel: React.FC = () => {
  const { supabaseUser } = useAuthStore();
  const userId = (supabaseUser as { id?: string })?.id;
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');
  const [products, setProducts] = useState<BrandProduct[]>([]);
  const [campaigns, setCampaigns] = useState<BrandCampaign[]>([]);
  const [channels, setChannels] = useState<BrandSalesChannel[]>([]);
  const [events, setEvents] = useState<AdayEvent[]>([]);
  const [applications, setApplications] = useState<EventBrandApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<Section>('profile');

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [channelModalOpen, setChannelModalOpen] = useState(false);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const [editingProduct, setEditingProduct] = useState<BrandProduct | null>(null);
  const [editingCampaign, setEditingCampaign] = useState<BrandCampaign | null>(null);
  const [editingChannel, setEditingChannel] = useState<BrandSalesChannel | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<AdayEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);

  const selectedBrand = brands.find((b) => b.id === selectedBrandId);
  const isApproved = selectedBrand?.status === 'approved';

  useEffect(() => {
    if (!userId) return;
    Promise.all([
      brandService.getMyBrands(userId),
      eventService.getPublishedEvents(),
      eventService.getMyBrandApplications(userId),
    ])
      .then(([b, e, a]) => {
        setBrands(b);
        if (b.length) setSelectedBrandId(b[0].id);
        setEvents(e.filter((ev) => ev.brand_applications_open));
        setApplications(a);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    if (!selectedBrandId || !isApproved) return;
    Promise.all([
      brandService.getProducts(selectedBrandId),
      brandService.getCampaigns(selectedBrandId, true),
      brandService.getSalesChannels(selectedBrandId),
    ]).then(([p, c, ch]) => {
      setProducts(p);
      setCampaigns(c);
      setChannels(ch);
    });
  }, [selectedBrandId, isApproved]);

  const handleBrandSaved = (updated: Brand) => {
    setBrands((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    toast.success('Marka bilgileri güncellendi');
  };

  const openProductModal = (product?: BrandProduct) => {
    setEditingProduct(product || null);
    setProductModalOpen(true);
  };

  const openCampaignModal = (campaign?: BrandCampaign) => {
    setEditingCampaign(campaign || null);
    setCampaignModalOpen(true);
  };

  const openChannelModal = (channel?: BrandSalesChannel) => {
    setEditingChannel(channel || null);
    setChannelModalOpen(true);
  };

  const openEventModal = (event: AdayEvent) => {
    setSelectedEvent(event);
    setEventModalOpen(true);
  };

  const openDeleteModal = (id: string, title: string) => {
    setDeleteTarget({ id, title });
    setDeleteModalOpen(true);
  };

  const saveProduct = async (data: ProductFormData) => {
    if (!selectedBrandId || !userId) return;
    let image_url: string | null | undefined = editingProduct?.image_url ?? null;
    if (data.removeImage) {
      image_url = null;
    } else if (data.imageFile) {
      image_url = await brandService.uploadProductImage(selectedBrandId, userId, data.imageFile);
    }
    const payload = {
      id: editingProduct?.id,
      title: data.title.trim(),
      price_display: data.price_display.trim() || undefined,
      description: data.description.trim() || undefined,
      sales_url: data.sales_url.trim() || undefined,
      image_url,
      is_active: true,
      sort_order: editingProduct?.sort_order ?? products.length,
    };
    const p = await brandService.upsertProduct(selectedBrandId, payload);
    setProducts((prev) =>
      editingProduct ? prev.map((x) => (x.id === p.id ? p : x)) : [...prev, p]
    );
    toast.success(editingProduct ? 'Ürün güncellendi' : 'Ürün eklendi');
  };

  const saveCampaign = async (data: CampaignFormData) => {
    if (!selectedBrandId) return;
    const payload = {
      id: editingCampaign?.id,
      title: data.title.trim(),
      discount_code: data.discount_code.trim() || undefined,
      description: data.description.trim() || undefined,
      valid_until: data.valid_until || undefined,
      status: 'active' as const,
      visibility: 'members_only' as const,
    };
    const c = await brandService.upsertCampaign(selectedBrandId, payload);
    setCampaigns((prev) =>
      editingCampaign ? prev.map((x) => (x.id === c.id ? c : x)) : [...prev, c]
    );
    toast.success(editingCampaign ? 'Kampanya güncellendi' : 'Kampanya eklendi');
  };

  const saveChannel = async (data: ChannelFormData) => {
    if (!selectedBrandId) return;
    const payload = {
      id: editingChannel?.id,
      label: data.label.trim(),
      url: data.url.trim(),
      sort_order: editingChannel?.sort_order ?? channels.length,
    };
    const ch = await brandService.upsertSalesChannel(selectedBrandId, payload);
    setChannels((prev) =>
      editingChannel ? prev.map((x) => (x.id === ch.id ? ch : x)) : [...prev, ch]
    );
    toast.success(editingChannel ? 'Kanal güncellendi' : 'Satış kanalı eklendi');
  };

  const applyToEvent = async (boothNotes: string) => {
    if (!userId || !selectedBrandId || !selectedEvent) return;
    try {
      const app = await eventService.applyBrandToEvent(
        selectedEvent.id,
        selectedBrandId,
        userId,
        boothNotes
      );
      setApplications((prev) => [app, ...prev]);
      toast.success('Etkinlik başvurusu gönderildi');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Başvuru gönderilemedi');
      throw err;
    }
  };

  const confirmDeleteProduct = async () => {
    if (!selectedBrandId || !deleteTarget) return;
    await brandService.deleteProduct(deleteTarget.id, selectedBrandId);
    setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    toast.success('Ürün silindi');
  };

  const tabs: { id: Section; label: string; requiresApproved?: boolean }[] = [
    { id: 'profile', label: 'Marka Bilgileri' },
    { id: 'products', label: 'Ürünler', requiresApproved: true },
    { id: 'campaigns', label: 'Kampanyalar', requiresApproved: true },
    { id: 'channels', label: 'Satış Kanalları', requiresApproved: true },
    { id: 'events', label: 'Etkinlik Başvurusu', requiresApproved: true },
  ];

  if (loading) return <Loading />;

  if (brands.length === 0) {
    return (
      <div className="min-h-screen bg-aday-cream flex items-center justify-center">
        <div className="text-center max-w-md">
          <p className="text-gray-600 mb-4">Henüz marka başvurunuz bulunmuyor.</p>
          <Link to="/marka-basvur"><Button>Marka Başvurusu Yap</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-aday-cream min-h-screen">
      <div className="container-responsive py-8">
        <Link to="/panel" className="flex items-center gap-1 text-sm text-aday-blue hover:underline mb-6">
          <ArrowLeft className="w-4 h-4" /> Panele Dön
        </Link>
        <h1 className="font-display text-2xl font-bold text-aday-ink">Marka Yönetimi</h1>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <select
            value={selectedBrandId}
            onChange={(e) => setSelectedBrandId(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl border border-aday-ink/10 bg-white text-aday-ink focus:outline-none focus:ring-2 focus:ring-aday-blue/30"
          >
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({STATUS_LABELS[b.status]})
              </option>
            ))}
          </select>
          {selectedBrand && (
            <span className={`inline-flex self-start px-2.5 py-1 rounded-lg text-xs font-medium ${STATUS_COLORS[selectedBrand.status]}`}>
              {STATUS_LABELS[selectedBrand.status]}
            </span>
          )}
        </div>

        <div className="flex gap-2 mt-6 overflow-x-auto border-b border-aday-ink/10 pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSection(tab.id)}
              disabled={tab.requiresApproved && !isApproved}
              className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                section === tab.id ? 'bg-aday-blue text-white' : 'text-gray-600 hover:bg-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Marka Bilgileri */}
        {section === 'profile' && selectedBrand && (
          <div className="mt-6 space-y-4">
            <div className="bg-white border border-aday-ink/10 rounded-2xl overflow-hidden">
              <div className="relative h-40 bg-gradient-to-br from-aday-blue to-indigo-600">
                {selectedBrand.cover_image_url ? (
                  <img
                    src={selectedBrand.cover_image_url}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-white/60">
                    <ImageIcon className="w-10 h-10" />
                  </div>
                )}
                <div className="absolute -bottom-8 left-6">
                  <div className="w-16 h-16 rounded-xl border-4 border-white bg-white shadow-md overflow-hidden flex items-center justify-center">
                    {selectedBrand.logo_url ? (
                      <img src={selectedBrand.logo_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xl font-bold text-aday-blue">
                        {selectedBrand.name.charAt(0)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="pt-10 px-6 pb-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-aday-ink">{selectedBrand.name}</h2>
                    {selectedBrand.tagline && (
                      <p className="text-sm text-gray-500 mt-1">{selectedBrand.tagline}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-2">
                      {brandService.getCategoryLabel(selectedBrand.category)}
                      {selectedBrand.view_count > 0 && ` · ${selectedBrand.view_count} görüntülenme`}
                    </p>
                    {(!selectedBrand.logo_url || !selectedBrand.cover_image_url) && (
                      <p className="mt-3 text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                        Logo veya kapak görseli eksik — vitrinde gradient placeholder görünüyor. Düzenle butonundan yükleyin.
                      </p>
                    )}
                    {selectedBrand.status === 'rejected' && selectedBrand.rejection_reason && (
                      <p className="mt-3 text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                        Red gerekçesi: {selectedBrand.rejection_reason}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {selectedBrand.status === 'approved' && (
                      <Link
                        to={`/markalar/${selectedBrand.slug}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-aday-ink/10 text-sm text-aday-ink hover:bg-aday-cream transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        Vitrinde Gör
                      </Link>
                    )}
                    {selectedBrand.status !== 'suspended' && (
                      <Button
                        size="sm"
                        leftIcon={<Edit3 className="w-4 h-4" />}
                        onClick={() => setEditModalOpen(true)}
                      >
                        Markayı Düzenle
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-white border border-aday-ink/10 rounded-xl p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">Açıklama</p>
                <p className="text-sm text-aday-ink/80 line-clamp-4">
                  {selectedBrand.description || '—'}
                </p>
              </div>
              <div className="bg-white border border-aday-ink/10 rounded-xl p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Bağlantılar</p>
                {selectedBrand.website_url && (
                  <a href={selectedBrand.website_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-sm text-aday-blue hover:underline">
                    <ExternalLink className="w-3.5 h-3.5" /> Web sitesi
                  </a>
                )}
                {selectedBrand.instagram && (
                  <p className="text-sm text-gray-600">Instagram: {selectedBrand.instagram}</p>
                )}
                {!selectedBrand.website_url && !selectedBrand.instagram && (
                  <p className="text-sm text-gray-400">Henüz eklenmemiş</p>
                )}
              </div>
            </div>
          </div>
        )}

        {!isApproved && section !== 'profile' && (
          <div className="mt-6 text-center py-12 bg-white rounded-2xl border border-dashed border-aday-ink/15">
            <p className="text-gray-500 text-sm">
              Bu bölüm yalnızca onaylı markalar için kullanılabilir.
            </p>
            <button
              onClick={() => setSection('profile')}
              className="text-aday-blue text-sm font-medium mt-2 hover:underline"
            >
              Marka bilgilerine dön
            </button>
          </div>
        )}

        {isApproved && section === 'products' && (
          <div className="mt-6">
            <Button size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => openProductModal()} className="mb-4">
              Ürün Ekle
            </Button>
            {products.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-aday-ink/15">
                <p className="text-gray-500 text-sm">Henüz ürün eklenmemiş.</p>
                <button onClick={() => openProductModal()} className="text-aday-blue text-sm font-medium mt-2 hover:underline">
                  İlk ürününüzü ekleyin
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {products.map((p) => (
                  <div key={p.id} className="flex items-center justify-between bg-white border border-aday-ink/10 rounded-xl px-4 py-3 hover:shadow-sticker-sm transition-shadow">
                    <div className="flex items-center gap-3 min-w-0">
                      {p.image_url ? (
                        <img src={p.image_url} alt="" className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-aday-cream flex items-center justify-center flex-shrink-0">
                          <ImageIcon className="w-5 h-5 text-gray-300" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-aday-ink">{p.title}</p>
                        {p.price_display && <p className="text-sm text-aday-blue">{p.price_display}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 ml-3 flex-shrink-0">
                      <button onClick={() => openProductModal(p)} className="p-2 rounded-lg text-gray-400 hover:text-aday-blue hover:bg-aday-cream" aria-label="Düzenle">
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button onClick={() => openDeleteModal(p.id, p.title)} className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50" aria-label="Sil">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {isApproved && section === 'campaigns' && (
          <div className="mt-6">
            <Button size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => openCampaignModal()} className="mb-4">
              Kampanya Ekle
            </Button>
            {campaigns.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-aday-ink/15">
                <p className="text-gray-500 text-sm">Henüz kampanya eklenmemiş.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {campaigns.map((c) => (
                  <div key={c.id} className="flex items-center justify-between bg-white border border-aday-ink/10 rounded-xl px-4 py-3">
                    <div>
                      <p className="font-medium text-aday-ink">{c.title}</p>
                      {c.discount_code && (
                        <code className="text-sm text-aday-blue font-mono bg-aday-cream px-2 py-0.5 rounded-md mt-1 inline-block">
                          {c.discount_code}
                        </code>
                      )}
                    </div>
                    <button onClick={() => openCampaignModal(c)} className="p-2 rounded-lg text-gray-400 hover:text-aday-blue hover:bg-aday-cream" aria-label="Düzenle">
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {isApproved && section === 'channels' && (
          <div className="mt-6">
            <Button size="sm" leftIcon={<Plus className="w-4 h-4" />} onClick={() => openChannelModal()} className="mb-4">
              Kanal Ekle
            </Button>
            {channels.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-aday-ink/15">
                <p className="text-gray-500 text-sm">Henüz satış kanalı eklenmemiş.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {channels.map((ch) => (
                  <div key={ch.id} className="flex items-center justify-between bg-white border border-aday-ink/10 rounded-xl px-4 py-3">
                    <span className="font-medium text-aday-ink">{ch.label}</span>
                    <div className="flex items-center gap-1">
                      <a href={ch.url} target="_blank" rel="noopener noreferrer" className="text-aday-blue text-sm px-2 hover:underline">Aç</a>
                      <button onClick={() => openChannelModal(ch)} className="p-2 rounded-lg text-gray-400 hover:text-aday-blue hover:bg-aday-cream" aria-label="Düzenle">
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {isApproved && section === 'events' && (
          <div className="mt-6 space-y-4">
            {events.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-aday-ink/15">
                <Calendar className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">Açık etkinlik başvurusu yok.</p>
              </div>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="bg-white border border-aday-ink/10 rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium flex items-center gap-2 text-aday-ink">
                      <Calendar className="w-4 h-4 text-aday-blue" />
                      {ev.title}
                    </p>
                    <p className="text-sm text-gray-500">
                      {new Date(ev.start_date).toLocaleDateString('tr-TR')}
                    </p>
                  </div>
                  <Button size="sm" onClick={() => openEventModal(ev)} rightIcon={<ArrowRight className="w-4 h-4" />}>
                    Başvur
                  </Button>
                </div>
              ))
            )}
            {applications.length > 0 && (
              <div className="mt-6">
                <h3 className="font-display font-bold mb-3 text-aday-ink">Başvurularım</h3>
                {applications.map((a) => (
                  <div key={a.id} className="text-sm bg-white border border-aday-ink/10 rounded-xl px-4 py-3 mb-2 flex items-center justify-between">
                    <span>{(a.event as AdayEvent)?.title || 'Etkinlik'}</span>
                    <span className="capitalize text-gray-500 text-xs bg-aday-cream px-2 py-1 rounded-lg">{a.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {selectedBrand && userId && (
        <BrandEditModal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          brand={selectedBrand}
          userId={userId}
          onSaved={handleBrandSaved}
        />
      )}

      <ProductModal isOpen={productModalOpen} onClose={() => setProductModalOpen(false)} onSubmit={saveProduct} initial={editingProduct} />
      <CampaignModal isOpen={campaignModalOpen} onClose={() => setCampaignModalOpen(false)} onSubmit={saveCampaign} initial={editingCampaign} />
      <ChannelModal isOpen={channelModalOpen} onClose={() => setChannelModalOpen(false)} onSubmit={saveChannel} initial={editingChannel} />
      <EventApplyModal isOpen={eventModalOpen} onClose={() => setEventModalOpen(false)} event={selectedEvent} brandName={selectedBrand?.name || 'Marka'} onSubmit={applyToEvent} />
      <DeleteConfirmModal isOpen={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Ürünü Sil" message={`"${deleteTarget?.title}" ürününü silmek istediğinize emin misiniz?`} onConfirm={confirmDeleteProduct} />
    </div>
  );
};

export default BrandOwnerPanel;
