import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, Search, Store, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { digitalMarketService } from '../../services/digitalMarketService';
import { brandService } from '../../services/brandService';
import type { BrandPublic } from '../../types/brand';
import type { DigitalMarketBoothWithBrand, DigitalMarketConfig } from '../../types/digitalMarket';
import Button from '../ui/Button';

const ACCENT_PRESETS: { label: string; value: string | null }[] = [
  { label: 'Kategori (varsayılan)', value: null },
  { label: 'Mavi', value: '#1B4FD8' },
  { label: 'Kırmızı', value: '#E5242A' },
  { label: 'Sarı', value: '#F5C518' },
  { label: 'Pembe', value: '#F22F8C' },
];

const DigitalMarketManagement: React.FC = () => {
  const { supabaseUser } = useAuthStore();
  const adminId = (supabaseUser as { id?: string })?.id || '';

  const [config, setConfig] = useState<DigitalMarketConfig | null>(null);
  const [booths, setBooths] = useState<DigitalMarketBoothWithBrand[]>([]);
  const [approvedBrands, setApprovedBrands] = useState<BrandPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [cfg, boothList, brands] = await Promise.all([
        digitalMarketService.getConfig(),
        digitalMarketService.listBooths(),
        brandService.getApprovedBrands(true),
      ]);
      setConfig(cfg);
      setBooths(boothList);
      setApprovedBrands(brands);
    } catch (err) {
      console.error(err);
      toast.error('Dijital pazar verileri yüklenemedi. Migration çalıştırıldı mı?');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const usedBrandIds = useMemo(() => new Set(booths.map((b) => b.brand_id)), [booths]);
  const availableBrands = useMemo(
    () =>
      approvedBrands
        .filter((b) => !usedBrandIds.has(b.id))
        .filter((b) => b.name.toLowerCase().includes(search.trim().toLowerCase())),
    [approvedBrands, usedBrandIds, search]
  );

  const saveConfig = async () => {
    if (!config) return;
    setSavingConfig(true);
    try {
      await digitalMarketService.updateConfig(
        { title: config.title, subtitle: config.subtitle, is_live: config.is_live },
        adminId
      );
      toast.success('Pazar ayarları kaydedildi.');
    } catch {
      toast.error('Kaydedilemedi.');
    } finally {
      setSavingConfig(false);
    }
  };

  const toggleLive = async (next: boolean) => {
    if (!config) return;
    setConfig({ ...config, is_live: next });
    try {
      await digitalMarketService.updateConfig({ is_live: next }, adminId);
      toast.success(next ? 'Pazar canlı yayında!' : 'Pazar yayından kaldırıldı.');
    } catch {
      toast.error('Güncellenemedi.');
      setConfig({ ...config, is_live: !next });
    }
  };

  const addBooth = async (brand: BrandPublic) => {
    try {
      const created = await digitalMarketService.addBooth(brand.id);
      setBooths((prev) => [...prev, { ...created, brand }]);
      toast.success(`${brand.name} stant olarak eklendi.`);
    } catch {
      toast.error('Stant eklenemedi.');
    }
  };

  const removeBooth = async (booth: DigitalMarketBoothWithBrand) => {
    if (!window.confirm(`${booth.brand.name} stant olarak kaldırılsın mı?`)) return;
    const prev = booths;
    setBooths((b) => b.filter((x) => x.id !== booth.id));
    try {
      await digitalMarketService.removeBooth(booth.id);
    } catch {
      toast.error('Kaldırılamadı.');
      setBooths(prev);
    }
  };

  const toggleActive = async (booth: DigitalMarketBoothWithBrand) => {
    const next = !booth.is_active;
    setBooths((prev) => prev.map((b) => (b.id === booth.id ? { ...b, is_active: next } : b)));
    try {
      await digitalMarketService.setBoothActive(booth.id, next);
    } catch {
      toast.error('Güncellenemedi.');
      setBooths((prev) => prev.map((b) => (b.id === booth.id ? { ...b, is_active: booth.is_active } : b)));
    }
  };

  const setAccent = async (booth: DigitalMarketBoothWithBrand, accent: string | null) => {
    setBooths((prev) => prev.map((b) => (b.id === booth.id ? { ...b, accent_color: accent } : b)));
    try {
      await digitalMarketService.setBoothAccent(booth.id, accent);
    } catch {
      toast.error('Renk güncellenemedi.');
      setBooths((prev) => prev.map((b) => (b.id === booth.id ? { ...b, accent_color: booth.accent_color } : b)));
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= booths.length) return;
    const reordered = [...booths];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setBooths(reordered);
    try {
      await digitalMarketService.saveOrder(reordered.map((b) => b.id));
    } catch {
      toast.error('Sıralama kaydedilemedi.');
      load();
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex justify-center text-gray-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Genel ayarlar */}
      {config && (
        <section className="bg-white rounded-xl border p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-bold text-gray-900">Pazar Ayarları</h2>
              <p className="text-sm text-gray-500 mt-1">
                Başlık, alt başlık ve canlı yayın durumunu yönetin.
              </p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer flex-shrink-0">
              <span className="text-sm font-medium text-gray-700">Canlı yayın</span>
              <button
                type="button"
                onClick={() => toggleLive(!config.is_live)}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  config.is_live ? 'bg-green-500' : 'bg-gray-300'
                }`}
                aria-pressed={config.is_live}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    config.is_live ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </label>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label className="text-sm text-gray-600">Başlık</label>
              <input
                value={config.title}
                onChange={(e) => setConfig({ ...config, title: e.target.value })}
                className="w-full mt-1 px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="text-sm text-gray-600">Alt başlık</label>
              <input
                value={config.subtitle || ''}
                onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
                className="w-full mt-1 px-3 py-2 border rounded-lg"
              />
            </div>
            <Button onClick={saveConfig} disabled={savingConfig}>
              {savingConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Kaydet
            </Button>
          </div>
        </section>
      )}

      {/* Stant ekle */}
      <section className="bg-white rounded-xl border p-6">
        <h2 className="font-bold text-gray-900 mb-1">Stant Ekle</h2>
        <p className="text-sm text-gray-500 mb-4">Onaylı markalar arasından seçerek sokağa stant ekleyin.</p>
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Marka ara..."
            className="w-full pl-9 pr-3 py-2 border rounded-lg"
          />
        </div>
        {availableBrands.length === 0 ? (
          <p className="text-sm text-gray-400 py-3 text-center">Eklenecek uygun marka bulunamadı.</p>
        ) : (
          <div className="max-h-64 overflow-y-auto divide-y">
            {availableBrands.map((brand) => (
              <div key={brand.id} className="flex items-center gap-3 py-2">
                <div className="w-9 h-9 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center flex-shrink-0">
                  {brand.logo_url ? (
                    <img src={brand.logo_url} alt={brand.name} className="w-full h-full object-cover" />
                  ) : (
                    <Store className="w-4 h-4 text-gray-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 truncate">{brand.name}</p>
                  <p className="text-xs text-gray-500">{brandService.getCategoryLabel(brand.category)}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => addBooth(brand)}>
                  <Plus className="w-4 h-4" />
                  Ekle
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sokaktaki stantlar */}
      <section className="bg-white rounded-xl border p-6">
        <h2 className="font-bold text-gray-900 mb-1">Sokaktaki Stantlar ({booths.length})</h2>
        <p className="text-sm text-gray-500 mb-4">
          Sıralayın, tente rengini seçin, aktif/pasif yapın veya kaldırın.
        </p>
        {booths.length === 0 ? (
          <p className="text-sm text-gray-400 py-6 text-center">Henüz stant yok. Yukarıdan marka ekleyin.</p>
        ) : (
          <div className="space-y-3">
            {booths.map((booth, i) => (
              <div
                key={booth.id}
                className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 ${
                  booth.is_active ? 'border-gray-200' : 'border-gray-200 bg-gray-50 opacity-70'
                }`}
              >
                <div className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    className="text-gray-400 hover:text-gray-700 disabled:opacity-30"
                    aria-label="Yukarı taşı"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === booths.length - 1}
                    className="text-gray-400 hover:text-gray-700 disabled:opacity-30"
                    aria-label="Aşağı taşı"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>

                <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center flex-shrink-0">
                  {booth.brand.logo_url ? (
                    <img src={booth.brand.logo_url} alt={booth.brand.name} className="w-full h-full object-cover" />
                  ) : (
                    <Store className="w-4 h-4 text-gray-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 truncate">{booth.brand.name}</p>
                  <p className="text-xs text-gray-500">{brandService.getCategoryLabel(booth.brand.category)}</p>
                </div>

                {/* Tente rengi */}
                <div className="flex items-center gap-1.5">
                  {ACCENT_PRESETS.map((preset) => {
                    const selected = (booth.accent_color || null) === preset.value;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setAccent(booth, preset.value)}
                        title={preset.label}
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                          selected ? 'border-aday-ink' : 'border-transparent'
                        }`}
                        style={
                          preset.value
                            ? { backgroundColor: preset.value }
                            : { backgroundImage: 'linear-gradient(135deg,#1B4FD8,#E5242A,#F5C518,#F22F8C)' }
                        }
                      >
                        {!preset.value && <span className="text-[8px] font-bold text-white">A</span>}
                      </button>
                    );
                  })}
                </div>

                {/* Aktif toggle */}
                <button
                  type="button"
                  onClick={() => toggleActive(booth)}
                  className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                    booth.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {booth.is_active ? 'Aktif' : 'Pasif'}
                </button>

                <button
                  type="button"
                  onClick={() => removeBooth(booth)}
                  className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                  aria-label="Kaldır"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default DigitalMarketManagement;
