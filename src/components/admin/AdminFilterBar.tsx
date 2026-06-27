import React, { useMemo, useState } from 'react';
import { Search, ChevronDown, ChevronUp, X, SlidersHorizontal } from 'lucide-react';
import Button from '../ui/Button';

export interface FilterSelectOption {
  value: string;
  label: string;
}

export interface AdminFilterField {
  key: string;
  label: string;
  type?: 'select' | 'text' | 'date';
  options?: FilterSelectOption[];
  placeholder?: string;
  /** Üst satırda göster (sık kullanılan filtreler) */
  primary?: boolean;
  defaultValue?: string;
}

export interface AdminFilterBarProps {
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  showSearch?: boolean;
  fields: AdminFilterField[];
  values: Record<string, string | number | undefined>;
  onFieldChange: (key: string, value: string) => void;
  onClearAll?: () => void;
  /** countApproximate: sayfalama uyarısı (ör. client-side filtre) */
  countWarning?: string;
}

function isActiveValue(value: string | number | undefined, defaultValue = 'all'): boolean {
  if (value === undefined || value === null || value === '') return false;
  return String(value) !== defaultValue;
}

const AdminFilterBar: React.FC<AdminFilterBarProps> = ({
  searchPlaceholder = 'Ara...',
  searchValue = '',
  onSearchChange,
  showSearch = true,
  fields,
  values,
  onFieldChange,
  onClearAll,
  countWarning,
}) => {
  const [expanded, setExpanded] = useState(false);

  const primaryFields = useMemo(() => fields.filter((f) => f.primary), [fields]);
  const secondaryFields = useMemo(() => fields.filter((f) => !f.primary), [fields]);

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; value: string }[] = [];

    fields.forEach((field) => {
      const raw = values[field.key];
      const def = field.defaultValue ?? 'all';
      if (!isActiveValue(raw, def)) return;

      const optionLabel =
        field.options?.find((o) => o.value === String(raw))?.label ?? String(raw);

      chips.push({
        key: field.key,
        label: field.label,
        value: optionLabel,
      });
    });

    return chips;
  }, [fields, values]);

  const hasActiveFilters = activeChips.length > 0 || (showSearch && searchValue.trim().length > 0);

  const renderField = (field: AdminFilterField) => {
    const value = values[field.key] ?? field.defaultValue ?? 'all';

    if (field.type === 'date') {
      return (
        <div key={field.key} className="flex flex-col gap-1 min-w-[140px]">
          <label className="text-xs text-gray-500">{field.label}</label>
          <input
            type="date"
            value={String(value === 'all' ? '' : value)}
            onChange={(e) => onFieldChange(field.key, e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      );
    }

    if (field.type === 'text') {
      return (
        <div key={field.key} className="flex flex-col gap-1 min-w-[140px] flex-1">
          <label className="text-xs text-gray-500">{field.label}</label>
          <input
            type="text"
            placeholder={field.placeholder}
            value={String(value === 'all' ? '' : value)}
            onChange={(e) => onFieldChange(field.key, e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      );
    }

    return (
      <div key={field.key} className="flex flex-col gap-1 min-w-[140px]">
        <label className="text-xs text-gray-500">{field.label}</label>
        <select
          value={String(value)}
          onChange={(e) => onFieldChange(field.key, e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
        >
          {(field.options || [{ value: 'all', label: 'Tümü' }]).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border p-4 sm:p-6 space-y-3">
      <div className="flex flex-col lg:flex-row gap-3">
        {showSearch && onSearchChange && (
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full text-sm"
            />
          </div>
        )}

        <div className="flex flex-wrap gap-2 items-end">
          {primaryFields.map(renderField)}

          {secondaryFields.length > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setExpanded((v) => !v)}
              leftIcon={
                expanded ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )
              }
              className="text-sm py-2.5 whitespace-nowrap"
            >
              <SlidersHorizontal className="h-4 w-4 mr-1 inline lg:hidden" />
              {expanded ? 'Daha az filtre' : 'Daha fazla filtre'}
            </Button>
          )}

          {hasActiveFilters && onClearAll && (
            <Button
              type="button"
              variant="ghost"
              onClick={onClearAll}
              className="text-sm py-2.5 text-gray-600"
            >
              Filtreleri temizle
            </Button>
          )}
        </div>
      </div>

      {expanded && secondaryFields.length > 0 && (
        <div className="flex flex-wrap gap-3 pt-2 border-t border-gray-100">
          {secondaryFields.map(renderField)}
        </div>
      )}

      {(activeChips.length > 0 || countWarning) && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {activeChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 text-xs border border-blue-100"
            >
              <span className="font-medium">{chip.label}:</span>
              <span>{chip.value}</span>
              <button
                type="button"
                onClick={() =>
                  onFieldChange(
                    chip.key,
                    fields.find((f) => f.key === chip.key)?.defaultValue ?? 'all'
                  )
                }
                className="ml-0.5 hover:text-blue-950"
                aria-label={`${chip.label} filtresini kaldır`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {countWarning && (
            <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-1">
              {countWarning}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminFilterBar;
