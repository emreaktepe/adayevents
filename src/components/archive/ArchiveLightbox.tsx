import React from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { BilgiArchiveItem } from '../../types/bilgiArchive';

interface ArchiveLightboxProps {
  items: BilgiArchiveItem[];
  index: number;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

const ArchiveLightbox: React.FC<ArchiveLightboxProps> = ({
  items,
  index,
  onClose,
  onNavigate,
}) => {
  const item = items[index];
  if (!item) return null;

  const hasPrev = index > 0;
  const hasNext = index < items.length - 1;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
        aria-label="Kapat"
      >
        <X className="h-5 w-5" />
      </button>

      {hasPrev && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(index - 1);
          }}
          className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-primary-600/90 p-2.5 text-white shadow-lg hover:bg-primary-700"
          aria-label="Önceki"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}

      {hasNext && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onNavigate(index + 1);
          }}
          className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-primary-600/90 p-2.5 text-white shadow-lg hover:bg-primary-700"
          aria-label="Sonraki"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      )}

      <div
        className="flex max-h-[90vh] max-w-5xl flex-col items-center gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={item.image_url}
          alt={item.caption || item.contributor_name}
          className="max-h-[75vh] max-w-full rounded-lg object-contain shadow-2xl"
        />
        <div className="text-center text-white">
          <p className="text-lg font-medium">{item.contributor_name}</p>
          <p className="text-sm text-white/70">
            {[item.faculty, item.graduation_year ? `${item.graduation_year} mezunu` : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {item.caption && (
            <p className="mt-2 max-w-lg text-sm text-white/80">{item.caption}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArchiveLightbox;
