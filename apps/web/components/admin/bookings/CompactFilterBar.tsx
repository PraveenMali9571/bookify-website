'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, RotateCcw, Search, X } from 'lucide-react';

export interface CompactFilterOption {
  value: string;
  label: string;
}

export interface CompactFilterDef {
  id: string;
  label: string;
  value: string;
  defaultValue?: string;
  icon: React.ReactNode;
  options: CompactFilterOption[];
  onChange: (value: string) => void;
}

export function countActiveFilters(
  filters: Array<{ value: string; defaultValue?: string }>
): number {
  let count = 0;
  for (const f of filters) {
    const def = f.defaultValue ?? '';
    if (f.value !== def) count++;
  }
  return count;
}

interface CompactFilterBarProps {
  searchValue: string;
  searchPlaceholder: string;
  onSearchChange: (val: string) => void;
  filters: CompactFilterDef[];
  onResetAll: () => void;
  onRefresh?: () => void;
  rightActions?: React.ReactNode;
  className?: string;
}

export function CompactFilterBar({
  searchValue,
  searchPlaceholder,
  onSearchChange,
  filters,
  onResetAll,
  onRefresh,
  rightActions,
  className = '',
}: CompactFilterBarProps) {
  const [searchExpanded, setSearchExpanded] = useState<boolean>(Boolean(searchValue));
  const [openPopoverId, setOpenPopoverId] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const activeFilterCount = countActiveFilters(filters);
  const hasAnyActive = activeFilterCount > 0 || Boolean(searchValue.trim());

  // Keep search expanded if searchValue becomes non-empty externally
  useEffect(() => {
    if (searchValue.trim() && !searchExpanded) {
      setSearchExpanded(true);
    }
  }, [searchValue, searchExpanded]);

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!openPopoverId) return;
    const onMouseDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenPopoverId(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpenPopoverId(null);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openPopoverId]);

  const handleToggleSearch = () => {
    setOpenPopoverId(null);
    setSearchExpanded((prev) => {
      const next = !prev;
      if (next) {
        requestAnimationFrame(() => searchInputRef.current?.focus());
      }
      return next;
    });
  };

  return (
    <div
      ref={barRef}
      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-amber-200/90 px-2.5 py-2 shadow-xs ${className}`}
    >
      {/* Left: Search Icon + Icon-Triggered Filters (+ inline Search Input on sm+) */}
      <div className="flex flex-wrap items-center gap-1.5 min-w-0 sm:flex-1">
        {/* Search Icon Toggle */}
        <button
          type="button"
          onClick={handleToggleSearch}
          aria-label="Toggle search"
          aria-expanded={searchExpanded}
          title={searchValue ? `Search: ${searchValue}` : 'Search'}
          className={`min-h-[36px] min-w-[36px] px-2 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors shrink-0 ${
            searchValue.trim() || searchExpanded
              ? 'bg-bookify-cream border-bookify-maroon text-bookify-maroon'
              : 'bg-white border-amber-200 text-bookify-brown hover:bg-amber-50'
          }`}
        >
          <Search className="w-3.5 h-3.5 shrink-0" />
          {searchValue.trim() && !searchExpanded && (
            <span className="w-1.5 h-1.5 rounded-full bg-bookify-maroon" />
          )}
        </button>

        {searchExpanded && (
          <div className="hidden sm:flex relative items-center min-w-[200px] flex-1 max-w-xs">
            <input
              ref={searchInputRef}
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="w-full h-[36px] pl-2.5 pr-7 rounded-lg border border-amber-300 bg-bookify-cream-light/50 text-xs text-bookify-brown placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-bookify-maroon/40"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-1.5 p-1 rounded text-stone-400 hover:text-bookify-maroon"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Icon-Triggered Filter Popovers */}
        {filters.map((filter) => {
          const isActive = filter.value !== (filter.defaultValue ?? '');
          const isOpen = openPopoverId === filter.id;
          const activeOpt = filter.options.find((o) => o.value === filter.value);

          return (
            <div key={filter.id} className="relative">
              <button
                type="button"
                onClick={() => setOpenPopoverId(isOpen ? null : filter.id)}
                aria-label={`${filter.label}${isActive && activeOpt ? `: ${activeOpt.label}` : ''}`}
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                title={`${filter.label}${isActive && activeOpt ? `: ${activeOpt.label}` : ''}`}
                className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? 'bg-bookify-maroon text-white border-bookify-maroon shadow-xs'
                    : isOpen
                    ? 'bg-amber-50 border-bookify-gold text-bookify-maroon'
                    : 'bg-white border-amber-200 text-bookify-brown hover:bg-amber-50'
                }`}
              >
                <span className="shrink-0 [&>svg]:w-3.5 [&>svg]:h-3.5">{filter.icon}</span>
                <span className="hidden sm:inline truncate max-w-[110px]">
                  {isActive && activeOpt ? activeOpt.label : filter.label}
                </span>
                {isActive && (
                  <span className="sm:hidden w-1.5 h-1.5 rounded-full bg-bookify-gold" />
                )}
              </button>

              {isOpen && (
                <div
                  role="listbox"
                  aria-label={filter.label}
                  className="absolute left-0 top-full mt-1.5 z-40 min-w-[200px] max-w-[260px] rounded-xl bg-white border border-amber-200 shadow-xl p-1.5 space-y-0.5"
                >
                  <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-stone-400 border-b border-amber-100 mb-1">
                    {filter.label}
                  </div>
                  {filter.options.map((opt) => {
                    const selected = filter.value === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          filter.onChange(opt.value);
                          setOpenPopoverId(null);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-bookify-cream font-bold text-bookify-maroon'
                            : 'text-bookify-brown hover:bg-amber-50'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        {selected && (
                          <span className="w-1.5 h-1.5 rounded-full bg-bookify-maroon shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Reset Filters Button */}
        {hasAnyActive && (
          <button
            type="button"
            onClick={() => {
              setOpenPopoverId(null);
              onResetAll();
            }}
            aria-label="Reset all filters"
            title="Reset all filters"
            className="min-h-[36px] px-2 rounded-lg border border-amber-200 bg-bookify-cream-light text-xs font-bold text-bookify-maroon hover:bg-amber-100 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Reset</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-bookify-maroon text-white text-[10px] font-mono">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Right: Refresh + Extra Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        {rightActions}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh"
            title="Refresh"
            className="min-h-[36px] min-w-[36px] px-2 rounded-lg border border-amber-200 bg-white text-bookify-brown hover:bg-amber-50 inline-flex items-center justify-center"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Mobile Expanded Search Row (full width below toolbar row, zero overlap) */}
      {searchExpanded && (
        <div className="sm:hidden w-full relative flex items-center pt-0.5">
          <input
            type="text"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            autoFocus
            className="w-full h-[36px] pl-3 pr-8 rounded-lg border border-amber-300 bg-bookify-cream-light/50 text-xs text-bookify-brown placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-bookify-maroon/40"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-1.5 p-1 rounded text-stone-400 hover:text-bookify-maroon"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
