import React, { useState } from 'react';
import { Trash2, ZoomIn } from 'lucide-react';
import type { BilgiliBrandGalleryItem } from '../../types/bilgiliBrand';
import { BRAND_GALLERY_MAX } from '../../types/bilgiliBrand';
import BrandGalleryLightbox from './BrandGalleryLightbox';

interface BrandGalleryGridProps {
  items: BilgiliBrandGalleryItem[];
  editable?: boolean;
  onDelete?: (imageId: string) => void;
  deletingId?: string | null;
  emptyMessage?: string;
}

const BrandGalleryGrid: React.FC<BrandGalleryGridProps> = ({
  items,
  editable = false,
  onDelete,
  deletingId = null,
  emptyMessage = 'Bu marka henüz galeri fotoğrafı eklememiş.',
}) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center text-sm text-gray-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {items.map((item, idx) => (
          <div key={item.id} className="group relative aspect-square overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
            <img
              src={item.image_url}
              alt={item.caption || 'Marka galerisi'}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            {!editable && (
              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-opacity group-hover:bg-black/30 group-hover:opacity-100"
                aria-label="Büyüt"
              >
                <ZoomIn className="h-6 w-6 text-white" />
              </button>
            )}
            {editable && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                disabled={deletingId === item.id}
                className="absolute top-2 right-2 rounded-lg bg-white/95 p-1.5 text-red-600 shadow-sm transition-colors hover:bg-red-50 disabled:opacity-50"
                aria-label="Fotoğrafı sil"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      {editable && (
        <p className="mt-3 text-xs text-gray-500">
          {items.length} / {BRAND_GALLERY_MAX} fotoğraf
        </p>
      )}

      {lightboxIndex !== null && (
        <BrandGalleryLightbox
          items={items}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
        />
      )}
    </>
  );
};

export default BrandGalleryGrid;
