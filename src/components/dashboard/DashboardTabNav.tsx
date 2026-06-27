import React from 'react';

export type DashboardTabItem = {
  id: string | number;
  label: string;
  icon?: React.ElementType;
};

interface DashboardTabNavProps {
  tabs: DashboardTabItem[];
  activeId: string | number;
  onChange: (id: string | number) => void;
  variant: 'role' | 'section';
  trailing?: React.ReactNode;
  showIcons?: boolean;
}

const DashboardTabNav: React.FC<DashboardTabNavProps> = ({
  tabs,
  activeId,
  onChange,
  variant,
  trailing,
  showIcons = false,
}) => {
  if (variant === 'role') {
    return (
      <nav className="flex flex-wrap gap-1.5 py-2.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeId === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {showIcons && Icon && <Icon className="w-4 h-4" />}
              {tab.label}
            </button>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <nav className="flex gap-0 overflow-x-auto [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((tab) => {
          const active = activeId === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`shrink-0 border-b-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors touch-manipulation ${
                active
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-500 hover:border-gray-200 hover:text-gray-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
      {trailing && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 pb-1 sm:justify-end">
          {trailing}
        </div>
      )}
    </div>
  );
};

export default DashboardTabNav;
