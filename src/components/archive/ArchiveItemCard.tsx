import React from 'react';
import {
  ARCHIVE_STATUS_COLORS,
  ARCHIVE_STATUS_LABELS,
  BilgiArchiveItem,
} from '../../types/bilgiArchive';
import { Check, Eye, Trash2, X } from 'lucide-react';

interface ArchiveItemCardProps {
  item: BilgiArchiveItem;
  onInspect: (item: BilgiArchiveItem) => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  onDelete?: (id: string) => void;
  actionLoading?: string | null;
}

const ArchiveItemCard: React.FC<ArchiveItemCardProps> = ({
  item,
  onInspect,
  onApprove,
  onReject,
  onDelete,
  actionLoading,
}) => {
  const isPending = item.status === 'pending_review';

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="relative aspect-[4/3] cursor-pointer" onClick={() => onInspect(item)}>
        <img
          src={item.image_url}
          alt={item.caption || item.contributor_name}
          className="h-full w-full object-cover"
        />
        <span
          className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-xs font-medium ${
            ARCHIVE_STATUS_COLORS[item.status]
          }`}
        >
          {ARCHIVE_STATUS_LABELS[item.status]}
        </span>
        {item.source === 'admin' && (
          <span className="absolute top-2 right-2 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-800">
            Admin
          </span>
        )}
      </div>
      <div className="p-4 space-y-2">
        <div>
          <p className="font-medium text-gray-900">{item.contributor_name}</p>
          <p className="text-xs text-gray-500">
            {[item.faculty, item.department, item.graduation_year ? `${item.graduation_year} mezunu` : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        {item.tags && item.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        {item.caption && (
          <p className="text-sm text-gray-600 line-clamp-2">{item.caption}</p>
        )}
        {item.consent_for_project && (
          <span className="inline-block rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-700">
            Arşiv onayı verildi
          </span>
        )}
        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            onClick={() => onInspect(item)}
            className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <Eye className="h-3.5 w-3.5" />
            İncele
          </button>
          {isPending && onApprove && (
            <button
              type="button"
              onClick={() => onApprove(item.id)}
              disabled={actionLoading === item.id}
              className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              Onayla
            </button>
          )}
          {isPending && onReject && (
            <button
              type="button"
              onClick={() => onReject(item.id)}
              disabled={actionLoading === item.id}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" />
              Reddet
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              disabled={actionLoading === item.id}
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Sil
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArchiveItemCard;
