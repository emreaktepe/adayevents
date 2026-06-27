import React, { useState } from 'react';
import { ZoomIn } from 'lucide-react';
import type { BilgiArchiveItem } from '../../types/bilgiArchive';
import ArchiveLightbox from './ArchiveLightbox';

interface ArchiveGalleryGridProps {
  items: BilgiArchiveItem[];
  variant?: 'profile' | 'showroom';
  emptyMessage?: string;
}

const ArchiveGalleryGrid: React.FC<ArchiveGalleryGridProps> = ({
  items,
  variant = 'profile',
  emptyMessage = 'Henüz paylaşılmış arşiv fotoğrafı yok.',
}) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 py-16 text-center text-sm text-gray-500">
        {emptyMessage}
      </div>
    );
  }

  const gridClass =
    variant === 'showroom'
      ? 'columns-2 sm:columns-3 lg:columns-4 gap-4 space-y-4'
      : 'grid grid-cols-2 sm:grid-cols-3 gap-3';

  return (
    <>
      <div className={gridClass}>
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setLightboxIndex(idx)}
            className={`group relative overflow-hidden rounded-xl border border-gray-100 bg-gray-50 text-left transition-shadow hover:shadow-lg ${
              variant === 'showroom' ? 'mb-4 break-inside-avoid' : 'aspect-square'
            }`}
          >
            <img
              src={item.image_url}
              alt={item.caption || item.contributor_name}
              className={`w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
                variant === 'showroom' ? 'h-auto' : 'h-full'
              }`}
            />
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100">
              <div className="p-3 text-white">
                <p className="text-sm font-medium">{item.contributor_name}</p>
                {item.graduation_year && (
                  <p className="text-xs text-white/80">{item.graduation_year} mezunu</p>
                )}
              </div>
              <div className="absolute top-3 right-3 rounded-full bg-white/20 p-1.5">
                <ZoomIn className="h-4 w-4 text-white" />
              </div>
            </div>
          </button>
        ))}
      </div>

      {lightboxIndex !== null && (
        <ArchiveLightbox
          items={items}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
        />
      )}
    </>
  );
};

export default ArchiveGalleryGrid;
