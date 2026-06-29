import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink, Globe, Heart, Instagram, Tag, ZoomIn } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { brandService } from '../../services/brandService';
import { engagementService } from '../../services/engagementService';
import { useAuthStore } from '../../store/authStore';
import type { Brand, BrandCampaign, BrandProduct, BrandSalesChannel, BrandGalleryItem } from '../../types/brand';
import BrandGalleryGrid from '../../components/brands/BrandGalleryGrid';
import BrandGalleryLightbox from '../../components/brands/BrandGalleryLightbox';
import Loading from '../../components/ui/Loading';
import Button from '../../components/ui/Button';
import toast from 'react-hot-toast';

type Tab = 'about' | 'products' | 'campaigns' | 'channels';

const BrandDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { profile, userRole } = useAuthStore();
  const isMember = profile?.admin_approval_status === 'approved';
  const isAdmin = userRole === 'admin';

  const [brand, setBrand] = useState<Brand | null>(null);
  const [gallery, setGallery] = useState<BrandGalleryItem[]>([]);
  const [products, setProducts] = useState<BrandProduct[]>([]);
  const [campaigns, setCampaigns] = useState<BrandCampaign[]>([]);
  const [channels, setChannels] = useState<BrandSalesChannel[]>([]);
  const [tab, setTab] = useState<Tab>('about');
  const [loading, setLoading] = useState(true);
  const [favorited, setFavorited] = useState(false);
  const [productLightboxIndex, setProductLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!slug) return;
    const load = async () => {
      setLoading(true);
      try {
        const b = await brandService.getBrandBySlug(slug, isAdmin);
        if (!b) { setBrand(null); return; }
        setBrand(b);
        await brandService.incrementViewCount(slug);
        engagementService.track('brand_view', { brandId: b.id, memberId: profile?.id });
        const [g, p, c, ch] = await Promise.all([
          brandService.getGallery(b.id),
          brandService.getProducts(b.id),
          brandService.getCampaigns(b.id, isMember),
          brandService.getSalesChannels(b.id),
        ]);
        setGallery(g);
        setProducts(p);
        setCampaigns(c);
        setChannels(ch);
        if (profile?.id) {
          const favs = await engagementService.getFavorites(profile.id);
          setFavorited(favs.includes(b.id));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [slug, isMember, isAdmin, profile?.id]);

  const handleFavorite = async () => {
    if (!profile?.id || !brand) return toast.error('Favorilemek için giriş yapın.');
    const nowFav = await engagementService.toggleFavorite(profile.id, brand.id);
    setFavorited(nowFav);
    toast.success(nowFav ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı');
  };

  const handleChannelClick = (channel: BrandSalesChannel) => {
    if (brand) engagementService.track('sales_channel_click', { brandId: brand.id, memberId: profile?.id, metadata: { channel_id: channel.id } });
    window.open(channel.url, '_blank', 'noopener');
  };

  const handleCampaignClick = (campaign: BrandCampaign) => {
    if (brand) engagementService.track('campaign_click', { brandId: brand.id, memberId: profile?.id, metadata: { campaign_id: campaign.id } });
  };

  if (loading) return <Loading />;
  if (!brand) return (
    <div className="min-h-screen bg-aday-cream flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-500 mb-4">Marka bulunamadı.</p>
        <Link to="/markalar"><Button variant="outline">Markalara Dön</Button></Link>
      </div>
    </div>
  );

  const tabs: { id: Tab; label: string }[] = [
    { id: 'about', label: 'Hakkında' },
    { id: 'products', label: `Ürünler (${products.length})` },
    { id: 'campaigns', label: `Kampanyalar (${campaigns.length})` },
    { id: 'channels', label: `Satış Kanalları (${channels.length})` },
  ];

  const productGalleryItems: BrandGalleryItem[] = products
    .filter((p) => p.image_url)
    .map((p) => ({
      id: p.id,
      brand_id: p.brand_id,
      image_url: p.image_url!,
      storage_path: '',
      sort_order: p.sort_order,
      caption: p.title,
      created_at: p.created_at,
    }));

  return (
    <div className="bg-aday-cream min-h-screen">
      <div className="relative h-48 md:h-64 bg-aday-blue">
        {brand.cover_image_url && <img src={brand.cover_image_url} alt="" className="w-full h-full object-cover opacity-80" />}
        <div className="absolute inset-0 bg-gradient-to-t from-aday-ink/60 to-transparent" />
        <div className="absolute bottom-0 container-responsive pb-6 flex items-end gap-4">
          <div className="w-20 h-20 md:w-24 md:h-24 rounded-full border-4 border-white bg-white shadow-sticker overflow-hidden flex-shrink-0">
            {brand.logo_url ? (
              <img src={brand.logo_url} alt={brand.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-aday-red">{brand.name.charAt(0)}</div>
            )}
          </div>
          <div className="text-white pb-1">
            <h1 className="font-display text-2xl md:text-3xl font-bold">{brand.name}</h1>
            {brand.tagline && <p className="text-white/80 text-sm mt-0.5">{brand.tagline}</p>}
          </div>
        </div>
      </div>

      <div className="container-responsive py-6">
        <div className="flex items-center justify-between mb-6">
          <Link to="/markalar" className="flex items-center gap-1 text-sm text-aday-blue hover:underline">
            <ArrowLeft className="w-4 h-4" /> Tüm Markalar
          </Link>
          <div className="flex gap-2">
            {isMember && (
              <button onClick={handleFavorite} className={`p-2 rounded-full border ${favorited ? 'border-aday-red text-aday-red bg-red-50' : 'border-aday-ink/10 text-gray-400'}`}>
                <Heart className={`w-5 h-5 ${favorited ? 'fill-current' : ''}`} />
              </button>
            )}
            {brand.website_url && (
              <a href={brand.website_url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full border border-aday-ink/10 text-gray-500 hover:text-aday-blue">
                <Globe className="w-5 h-5" />
              </a>
            )}
            {brand.instagram && (
              <a href={`https://instagram.com/${brand.instagram.replace('@', '')}`} target="_blank" rel="noopener noreferrer" className="p-2 rounded-full border border-aday-ink/10 text-gray-500 hover:text-aday-blue">
                <Instagram className="w-5 h-5" />
              </a>
            )}
          </div>
        </div>

        <div className="flex gap-1 border-b border-aday-ink/10 mb-6 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                tab === t.id ? 'border-aday-blue text-aday-blue' : 'border-transparent text-gray-500 hover:text-aday-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'about' && (
          <div className="space-y-8">
            <div>
              <p className="text-aday-ink/80 leading-relaxed whitespace-pre-wrap">{brand.description}</p>
              {brand.founder_name && brand.show_founder_name !== false && (
                <p className="mt-4 text-sm text-gray-500">Kurucu: {brand.founder_name}</p>
              )}
            </div>
            {gallery.length > 0 && (
              <div>
                <h2 className="font-display font-bold text-lg mb-4">Galeri</h2>
                <BrandGalleryGrid items={gallery} />
              </div>
            )}
          </div>
        )}

        {tab === 'products' && (
          products.length === 0 ? (
            <p className="text-gray-500 text-center py-12">Henüz ürün eklenmemiş.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p) => {
                const imageIndex = productGalleryItems.findIndex((item) => item.id === p.id);
                return (
                <div key={p.id} className="bg-white border border-aday-ink/10 rounded-2xl overflow-hidden">
                  {p.image_url ? (
                    <button
                      type="button"
                      onClick={() => setProductLightboxIndex(imageIndex)}
                      className="group relative block w-full"
                      aria-label={`${p.title} görselini büyüt`}
                    >
                      <img src={p.image_url} alt={p.title} className="w-full h-40 object-cover" />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-opacity group-hover:bg-black/30 group-hover:opacity-100">
                        <ZoomIn className="h-6 w-6 text-white" />
                      </span>
                    </button>
                  ) : (
                    <div className="w-full h-40 bg-aday-cream flex items-center justify-center text-gray-400 text-sm">
                      Görsel yok
                    </div>
                  )}
                  <div className="p-4">
                    <h3 className="font-display font-bold">{p.title}</h3>
                    {p.price_display && <p className="text-aday-blue font-medium mt-1">{p.price_display}</p>}
                    {p.description && <p className="text-sm text-gray-500 mt-1">{p.description}</p>}
                    {p.sales_url && (
                      <a href={p.sales_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm text-aday-blue hover:underline">
                        Satın Al <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
              })}
            </div>
          )
        )}

        {tab === 'campaigns' && (
          !isMember ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-aday-ink/10">
              <Tag className="w-8 h-8 text-aday-yellow mx-auto mb-3" />
              <p className="text-gray-600 mb-4">Kampanyaları görmek için A DAY Events üyesi olun.</p>
              <Link to="/kayit"><Button>Katıl</Button></Link>
            </div>
          ) : campaigns.length === 0 ? (
            <p className="text-gray-500 text-center py-12">Aktif kampanya yok.</p>
          ) : (
            <div className="space-y-4">
              {campaigns.map((c) => (
                <div key={c.id} className="bg-white border border-aday-ink/10 rounded-2xl p-5" onClick={() => handleCampaignClick(c)}>
                  <h3 className="font-display font-bold text-lg">{c.title}</h3>
                  {c.description && <p className="text-gray-600 mt-1">{c.description}</p>}
                  {c.discount_code && (
                    <div className="mt-3 inline-flex items-center gap-2 bg-aday-cream border border-dashed border-aday-blue/30 rounded-lg px-3 py-1.5">
                      <Tag className="w-4 h-4 text-aday-blue" />
                      <code className="font-mono text-aday-blue font-bold">{c.discount_code}</code>
                    </div>
                  )}
                  {c.valid_until && <p className="text-xs text-gray-400 mt-2">Geçerlilik: {new Date(c.valid_until).toLocaleDateString('tr-TR')}</p>}
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'channels' && (
          channels.length === 0 ? (
            <p className="text-gray-500 text-center py-12">Satış kanalı eklenmemiş.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {channels.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => handleChannelClick(ch)}
                  className="flex items-center justify-between bg-white border border-aday-ink/10 rounded-xl px-5 py-4 hover:shadow-sticker-sm transition-shadow text-left"
                >
                  <span className="font-medium">{ch.label}</span>
                  <ExternalLink className="w-4 h-4 text-aday-blue" />
                </button>
              ))}
            </div>
          )
        )}
      </div>

      {productLightboxIndex !== null && productGalleryItems.length > 0 && (
        <BrandGalleryLightbox
          items={productGalleryItems}
          index={productLightboxIndex}
          onClose={() => setProductLightboxIndex(null)}
          onNavigate={setProductLightboxIndex}
        />
      )}
    </div>
  );
};

export default BrandDetailPage;
