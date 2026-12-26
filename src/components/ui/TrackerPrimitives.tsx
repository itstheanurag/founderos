import type { ReactNode } from 'react';
import { ChevronDown, Download, RotateCcw, Search } from 'lucide-react';

export interface StatItem {
  label: string;
  value: string;
  detail: string;
  tone?: 'default' | 'blue' | 'green' | 'red' | 'amber';
}

const STAT_TONE: Record<NonNullable<StatItem['tone']>, string> = {
  default: 'text-[#0f172a]',
  blue: 'text-[#1d4ed8]',
  green: 'text-[#047857]',
  red: 'text-[#be123c]',
  amber: 'text-[#b45309]',
};

export function StatsBar({ items }: { items: StatItem[] }) {
  return (
    <div className="sheet grid grid-cols-2 overflow-hidden sm:grid-cols-4">
      {items.map((item, idx) => (
        <div
          key={item.label}
          className={`px-5 py-4 ${
            idx > 0 ? 'sm:border-l sm:border-[#e2e8f0]' : ''
          } ${idx % 2 === 1 ? 'border-l border-[#e2e8f0]' : ''} ${
            idx >= 2 ? 'border-t border-[#e2e8f0] sm:border-t-0' : ''
          }`}
        >
          <div className="text-xs font-medium text-[#64748b]">{item.label}</div>
          <div
            className={`font-display tabular-nums mt-1 text-[28px] font-bold leading-tight ${
              STAT_TONE[item.tone ?? 'default']
            }`}
          >
            {item.value}
          </div>
          <div className="mt-0.5 text-xs text-[#64748b]">{item.detail}</div>
        </div>
      ))}
    </div>
  );
}

interface FilterBarProps {
  query: string;
  onQueryChange: (val: string) => void;
  placeholder: string;
  controls: ReactNode;
  toggles?: ReactNode;
  sortControl: ReactNode;
  showing: number;
  total: number;
  hasActiveFilters: boolean;
  onReset: () => void;
  onExport: () => void;
}

export function FilterBar({
  query,
  onQueryChange,
  placeholder,
  controls,
  toggles,
  sortControl,
  showing,
  total,
  hasActiveFilters,
  onReset,
  onExport,
}: FilterBarProps) {
  return (
    <div className="sheet space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="ctrl-search min-w-[220px] flex-1">
          <Search className="h-4 w-4 shrink-0 text-[#64748b]" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={placeholder}
            className="w-full bg-transparent text-[13px] text-[#0f172a] placeholder:text-[#64748b] focus:outline-none"
          />
        </label>
        {controls}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e8f0] pt-3">
        <div className="flex flex-wrap items-center gap-4">
          {toggles}
          <span className="tabular-nums text-xs font-medium text-[#64748b]">
            Showing {showing.toLocaleString()} of {total.toLocaleString()}
          </span>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {sortControl}
          <button type="button" onClick={onExport} className="btn">
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}

export function PaginationFooter({
  remaining,
  onLoadMore,
  embedded = false,
}: {
  remaining: number;
  onLoadMore: () => void;
  embedded?: boolean;
}) {
  if (remaining <= 0) return null;
  return (
    <div
      className={
        embedded
          ? 'border-t border-[#e2e8f0] bg-[#f8f9fb] px-5 py-3.5 text-center'
          : 'pt-2 text-center'
      }
    >
      <button type="button" onClick={onLoadMore} className="btn">
        <ChevronDown className="h-4 w-4" />
        Load more ({remaining.toLocaleString()} remaining)
      </button>
    </div>
  );
}
