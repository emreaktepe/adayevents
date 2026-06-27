import React from 'react';
import { GalleryHorizontal, Image, LayoutGrid, List } from 'lucide-react';
import type { ArchiveViewMode } from '../../types/bilgiArchive';

const VIEW_MODES: {
  id: ArchiveViewMode;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'carousel', label: 'Yıllık kaydırma', shortLabel: 'Kaydır', icon: GalleryHorizontal },
  { id: 'mosaic', label: 'Mozaik karo', shortLabel: 'Mozaik', icon: LayoutGrid },
  { id: 'list', label: 'Liste', shortLabel: 'Liste', icon: List },
  { id: 'gallery', label: 'Büyük galeri', shortLabel: 'Galeri', icon: Image },
];

interface ArchiveViewModeSwitchProps {
  value: ArchiveViewMode;
  onChange: (mode: ArchiveViewMode) => void;
  variant?: 'inline' | 'sidebar';
}

const ArchiveViewModeSwitch: React.FC<ArchiveViewModeSwitchProps> = ({
  value,
  onChange,
  variant = 'inline',
}) => {
  if (variant === 'sidebar') {
    return (
      <div className="space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">
          Görünüm
        </p>
        <div className="flex flex-col gap-1">
          {VIEW_MODES.map(({ id, label, icon: Icon }) => {
            const active = value === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange(id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  active
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'text-stone-600 hover:bg-white hover:text-primary-600'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="font-medium">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-wrap gap-1 rounded-lg border border-stone-200 bg-white p-1 shadow-sm">
      {VIEW_MODES.map(({ id, label, shortLabel, icon: Icon }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            title={label}
            onClick={() => onChange(id)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
              active
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-stone-600 hover:bg-stone-50 hover:text-primary-600'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
};

export default ArchiveViewModeSwitch;
