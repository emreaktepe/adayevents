import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, PenLine, Plus, Store, Tag } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { brandService } from '../../services/brandService';
import { engagementService } from '../../services/engagementService';
import type { BrandPublic } from '../../types/brand';
import BrandCard from '../../components/brands/BrandCard';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';

const MemberPanel: React.FC = () => {
  const { profile, supabaseUser } = useAuthStore();
  const [favoriteBrands, setFavoriteBrands] = useState<BrandPublic[]>([]);
  const [myBrands, setMyBrands] = useState<Awaited<ReturnType<typeof brandService.getMyBrands>>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const userId = (supabaseUser as { id?: string })?.id;
      if (!userId || !profile?.id) return;
      try {
        const [allBrands, mine, favIds] = await Promise.all([
          brandService.getApprovedBrands(),
          brandService.getMyBrands(userId),
          engagementService.getFavorites(profile.id),
        ]);
        setMyBrands(mine);
        setFavoriteBrands(allBrands.filter((b) => favIds.includes(b.id)));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [profile?.id, supabaseUser]);

  if (loading) return <Loading />;

  return (
    <div className="bg-aday-cream min-h-screen">
      <div className="container-responsive py-10">
        <h1 className="font-display text-3xl font-bold text-aday-ink">
          Merhaba, {profile?.full_name?.split(' ')[0] || 'Üye'} 👋
        </h1>
        <p className="text-gray-600 mt-1">A DAY Events topluluğuna hoş geldin.</p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
          <Link to="/marka-basvur" className="bg-white border border-aday-ink/10 rounded-2xl p-5 hover:shadow-sticker-sm transition-shadow">
            <Plus className="w-6 h-6 text-aday-blue mb-2" />
            <h3 className="font-display font-bold">Marka Başvurusu</h3>
            <p className="text-sm text-gray-500 mt-1">Markanı vitrine ekle</p>
          </Link>
          <Link to="/blog/yaz" className="bg-white border border-aday-ink/10 rounded-2xl p-5 hover:shadow-sticker-sm transition-shadow">
            <PenLine className="w-6 h-6 text-aday-blue mb-2" />
            <h3 className="font-display font-bold">Blog Yaz</h3>
            <p className="text-sm text-gray-500 mt-1">Deneyimini paylaş</p>
          </Link>
          <Link to="/markalarim" className="bg-white border border-aday-ink/10 rounded-2xl p-5 hover:shadow-sticker-sm transition-shadow">
            <Store className="w-6 h-6 text-aday-red mb-2" />
            <h3 className="font-display font-bold">Markalarım</h3>
            <p className="text-sm text-gray-500 mt-1">{myBrands.length} marka</p>
          </Link>
          <Link to="/markalar" className="bg-white border border-aday-ink/10 rounded-2xl p-5 hover:shadow-sticker-sm transition-shadow">
            <Tag className="w-6 h-6 text-aday-yellow mb-2" />
            <h3 className="font-display font-bold">Kampanyalar</h3>
            <p className="text-sm text-gray-500 mt-1">Marka vitrinini keşfet</p>
          </Link>
        </div>

        {myBrands.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-xl font-bold mb-4">Markalarım</h2>
            <div className="space-y-2">
              {myBrands.map((b) => (
                <div key={b.id} className="flex items-center justify-between bg-white border border-aday-ink/10 rounded-xl px-4 py-3">
                  <div>
                    <p className="font-medium">{b.name}</p>
                    <p className="text-xs text-gray-500 capitalize">{b.status.replace('_', ' ')}</p>
                  </div>
                  {b.status === 'approved' ? (
                    <Link to="/markalarim"><Button size="sm" variant="outline">Yönet</Button></Link>
                  ) : (
                    <span className="text-xs text-amber-600">Onay bekliyor</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {favoriteBrands.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-xl font-bold mb-4 flex items-center gap-2">
              <Heart className="w-5 h-5 text-aday-red" /> Favorilerim
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {favoriteBrands.map((b) => (
                <BrandCard key={b.id} brand={b} compact />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default MemberPanel;
