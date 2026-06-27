import React, { useMemo, useState } from 'react';
import { BookOpen, ZoomIn } from 'lucide-react';
import type { ArchiveViewMode, BilgiArchiveItem } from '../../types/bilgiArchive';
import type { ArchiveShowroomFilters } from '../../utils/archiveShowroomGroups';
import { buildShowroomGroups } from '../../utils/archiveShowroomGroups';
import ArchiveLightbox from './ArchiveLightbox';

interface ArchiveYearbookShowroomProps {
  items: BilgiArchiveItem[];
  filters: ArchiveShowroomFilters;
  viewMode: ArchiveViewMode;
  emptyMessage?: string;
}

function itemMeta(item: BilgiArchiveItem): string {
  return [item.faculty, item.department, item.graduation_year ? `${item.graduation_year} mezunu` : null]
    .filter(Boolean)
    .join(' · ');
}

function GroupHeader({
  group,
  groupIdx,
  totalGroups,
  viewMode,
}: {
  group: ReturnType<typeof buildShowroomGroups>[0];
  groupIdx: number;
  totalGroups: number;
  viewMode: ArchiveViewMode;
}) {
  const scrollHint =
    viewMode === 'carousel' ? ' · kaydırarak gezin' : viewMode === 'mosaic' ? ' · karo görünüm' : '';

  return (
    <div className="mb-5 flex items-end gap-4 border-b border-stone-200/80 pb-4">
      {group.year !== null && (
        <span
          className="font-serif text-5xl font-light leading-none text-primary-600/20 sm:text-6xl"
          aria-hidden
        >
          {group.year}
        </span>
      )}
      <div className="mb-1 min-w-0 flex-1">
        {totalGroups > 1 && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-primary-600">
            Bölüm {groupIdx + 1}
          </p>
        )}
        <h2 className="font-serif text-xl text-stone-800 sm:text-2xl">{group.label}</h2>
        <p className="mt-0.5 text-xs text-stone-400">
          {group.subtitle || `${group.items.length} anı${scrollHint}`}
        </p>
      </div>
    </div>
  );
}

interface ViewProps {
  items: BilgiArchiveItem[];
  flatItems: BilgiArchiveItem[];
  onOpen: (index: number) => void;
}

function CarouselView({ items, flatItems, onOpen }: ViewProps) {
  return (
    <div className="flex min-h-[380px] gap-6 overflow-x-auto overscroll-x-contain pb-4 snap-x snap-mandatory scroll-smooth sm:min-h-[420px] lg:gap-8">
      {items.map((item) => {
        const globalIdx = flatItems.findIndex((f) => f.id === item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpen(globalIdx >= 0 ? globalIdx : 0)}
            className="group w-[min(88vw,560px)] shrink-0 snap-center text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
          >
            <div className="flex h-full flex-col overflow-hidden rounded-sm bg-white p-3 shadow-md ring-1 ring-stone-200/80 transition-shadow group-hover:shadow-xl group-hover:ring-primary-200">
              <div className="relative h-[240px] w-full shrink-0 overflow-hidden bg-stone-100 sm:h-[320px] lg:h-[360px]">
                <img
                  src={item.image_url}
                  alt={item.caption || item.contributor_name}
                  loading="lazy"
                  className="block h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute top-3 right-3 rounded-full bg-white/95 p-2 opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                  <ZoomIn className="h-4 w-4 text-primary-600" />
                </div>
              </div>
              <div className="mt-3 shrink-0 border-t border-stone-100 pt-3">
                <p className="font-serif text-sm font-medium text-stone-800 line-clamp-1">{item.contributor_name}</p>
                <p className="text-[11px] text-stone-500">{itemMeta(item)}</p>
                {item.caption && (
                  <p className="mt-1 text-xs italic text-stone-400 line-clamp-2">{item.caption}</p>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function MosaicView({ items, flatItems, onOpen }: ViewProps) {
  return (
    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 sm:gap-2 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
      {items.map((item) => {
        const globalIdx = flatItems.findIndex((f) => f.id === item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpen(globalIdx >= 0 ? globalIdx : 0)}
            className="group relative aspect-square overflow-hidden rounded-md bg-stone-100 ring-1 ring-stone-200/80 transition-all hover:ring-primary-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
            title={item.contributor_name}
          >
            <img
              src={item.image_url}
              alt={item.caption || item.contributor_name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-stone-900/80 to-transparent p-1.5 opacity-0 transition-opacity group-hover:opacity-100">
              <p className="truncate text-[10px] font-medium text-white">{item.contributor_name}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function ListView({ items, flatItems, onOpen }: ViewProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-stone-200 bg-white divide-y divide-stone-100">
      {items.map((item) => {
        const globalIdx = flatItems.findIndex((f) => f.id === item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpen(globalIdx >= 0 ? globalIdx : 0)}
            className="group flex w-full gap-4 p-3 text-left transition-colors hover:bg-primary-50/50 focus:outline-none focus-visible:bg-primary-50 sm:gap-5 sm:p-4"
          >
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-stone-100 ring-1 ring-stone-200 sm:h-20 sm:w-28">
              <img
                src={item.image_url}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1 py-0.5">
              <p className="font-serif text-sm font-medium text-stone-900 group-hover:text-primary-700">
                {item.contributor_name}
              </p>
              <p className="mt-0.5 text-xs text-stone-500">{itemMeta(item)}</p>
              {item.caption && (
                <p className="mt-1 text-xs text-stone-400 line-clamp-2">{item.caption}</p>
              )}
            </div>
            <ZoomIn className="mt-1 h-4 w-4 shrink-0 text-stone-300 group-hover:text-primary-600" />
          </button>
        );
      })}
    </div>
  );
}

function GalleryView({ items, flatItems, onOpen }: ViewProps) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-2">
      {items.map((item, idx) => {
        const globalIdx = flatItems.findIndex((f) => f.id === item.id);
        const tall = idx % 3 === 0;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onOpen(globalIdx >= 0 ? globalIdx : 0)}
            className="group w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2"
          >
            <div className="overflow-hidden rounded-lg bg-white shadow-md ring-1 ring-stone-200/80 transition-shadow group-hover:shadow-xl group-hover:ring-primary-200">
              <div
                className={`relative w-full overflow-hidden bg-stone-100 ${
                  tall ? 'h-[320px] sm:h-[420px] lg:h-[480px]' : 'h-[260px] sm:h-[320px] lg:h-[360px]'
                }`}
              >
                <img
                  src={item.image_url}
                  alt={item.caption || item.contributor_name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-stone-900/60 via-transparent to-transparent opacity-80" />
                <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
                  <p className="font-serif text-lg font-medium text-white sm:text-xl">{item.contributor_name}</p>
                  <p className="mt-1 text-sm text-white/80">{itemMeta(item)}</p>
                  {item.caption && (
                    <p className="mt-2 text-sm italic text-white/70 line-clamp-2">{item.caption}</p>
                  )}
                </div>
                <div className="absolute top-4 right-4 rounded-full bg-white/90 p-2.5 opacity-0 shadow transition-opacity group-hover:opacity-100">
                  <ZoomIn className="h-5 w-5 text-primary-600" />
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

const ArchiveYearbookShowroom: React.FC<ArchiveYearbookShowroomProps> = ({
  items,
  filters,
  viewMode,
  emptyMessage = 'Henüz vitrinde sergilenen görsel yok.',
}) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const groups = useMemo(() => buildShowroomGroups(items, filters), [items, filters]);
  const flatItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  const openLightbox = (index: number) => setLightboxIndex(index);

  const renderView = (groupItems: BilgiArchiveItem[]) => {
    const props: ViewProps = { items: groupItems, flatItems, onOpen: openLightbox };
    switch (viewMode) {
      case 'mosaic':
        return <MosaicView {...props} />;
      case 'list':
        return <ListView {...props} />;
      case 'gallery':
        return <GalleryView {...props} />;
      case 'carousel':
      default:
        return <CarouselView {...props} />;
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-20 text-center">
        <BookOpen className="mb-4 h-10 w-10 text-stone-300" />
        <p className="max-w-md text-sm text-stone-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-14 lg:space-y-16">
        {groups.map((group, groupIdx) => (
          <section key={group.key}>
            <GroupHeader
              group={group}
              groupIdx={groupIdx}
              totalGroups={groups.length}
              viewMode={viewMode}
            />
            {renderView(group.items)}
          </section>
        ))}
      </div>

      {lightboxIndex !== null && (
        <ArchiveLightbox
          items={flatItems}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
        />
      )}
    </>
  );
};

export default ArchiveYearbookShowroom;
export type { ArchiveShowroomFilters };
