import React from 'react';
import { BookOpen, LayoutGrid } from 'lucide-react';
import type { DirectoryViewMode } from '../../types/alumniDirectory';

const VIEW_MODES: {
  id: DirectoryViewMode;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'library', label: 'Kütüphane görünümü', shortLabel: 'Kütüphane', icon: BookOpen },
  { id: 'standard', label: 'Standart görünüm', shortLabel: 'Standart', icon: LayoutGrid },
];

interface DirectoryViewModeSwitchProps {
  value: DirectoryViewMode;
  onChange: (mode: DirectoryViewMode) => void;
  variant?: 'inline' | 'sidebar';
}

const DirectoryViewModeSwitch: React.FC<DirectoryViewModeSwitchProps> = ({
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

export default DirectoryViewModeSwitch;
