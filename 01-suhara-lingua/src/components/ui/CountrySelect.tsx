import React, { useState, useRef, useEffect, useMemo } from 'react';
import { MapPin, ChevronDown, ChevronUp, X, Check, Search, Plus } from 'lucide-react';
import { TARGET_COUNTRIES, COUNTRY_REGIONS, REGION_LABELS_SI, type CountryOption } from '../../utils/constants';

interface CountrySelectProps {
  value: string[];
  onChange: (selected: string[]) => void;
  maxSelections?: number;
  placeholder?: string;
  className?: string;
}

export const CountrySelect: React.FC<CountrySelectProps> = ({
  value = [],
  onChange,
  maxSelections = 5,
  placeholder = 'Select preferred countries / රටවල් තෝරන්න...',
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    setIsOpen(false);
    setSearchQuery('');
  };

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Close dropdown on click outside or Escape key
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        handleClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const toggleCountry = (countryName: string) => {
    if (value.includes(countryName)) {
      onChange(value.filter(c => c !== countryName));
    } else {
      if (value.length >= maxSelections) {
        return;
      }
      onChange([...value, countryName]);
    }
  };

  const removeCountry = (e: React.MouseEvent, countryName: string) => {
    e.stopPropagation();
    onChange(value.filter(c => c !== countryName));
  };

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  const handleAddCustomFromSearch = () => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    if (value.includes(trimmed)) return;
    if (value.length >= maxSelections) return;
    onChange([...value, trimmed]);
    setSearchQuery('');
  };

  // Filter countries by search query
  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TARGET_COUNTRIES;

    return TARGET_COUNTRIES.filter(country => {
      const matchName = country.name.toLowerCase().includes(q);
      const matchCode = country.code.toLowerCase().includes(q);
      const matchNameSi = country.nameSi?.toLowerCase().includes(q);
      const matchAliases = country.aliases?.some(a => a.toLowerCase().includes(q));
      return matchName || matchCode || matchNameSi || matchAliases;
    });
  }, [searchQuery]);

  // Group filtered countries by region
  const groupedCountries = useMemo(() => {
    const groups: { [key: string]: CountryOption[] } = {};
    for (const region of COUNTRY_REGIONS) {
      const list = filteredCountries.filter(c => c.region === region);
      if (list.length > 0) {
        groups[region] = list;
      }
    }
    return groups;
  }, [filteredCountries]);

  const hasAnyMatch = Object.keys(groupedCountries).length > 0;
  const isExactMatchPreset = TARGET_COUNTRIES.some(
    c => c.name.toLowerCase() === searchQuery.trim().toLowerCase()
  );

  return (
    <div ref={containerRef} className={`relative w-full ${isOpen ? 'z-[60]' : ''} ${className}`}>
      {/* Standard Form Trigger Input Box */}
      <div
        onClick={() => setIsOpen(prev => !prev)}
        className={`w-full min-h-[46px] sm:min-h-[42px] px-3.5 py-2 bg-white rounded-xl border transition-all duration-150 cursor-pointer flex items-center justify-between gap-2 select-none touch-manipulation ${
          isOpen
            ? 'border-blue-500 ring-2 ring-blue-100 shadow-xs'
            : 'border-zinc-200 hover:border-zinc-300'
        }`}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0 overflow-hidden">
          <MapPin className={`w-4 h-4 shrink-0 transition-colors ${value.length > 0 ? 'text-blue-600' : 'text-zinc-400'}`} />
          {value.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-h-16 overflow-y-auto py-0.5 custom-scrollbar">
              {value.map(c => {
                const opt = TARGET_COUNTRIES.find(o => o.name === c);
                return (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200/80 shadow-2xs group"
                  >
                    <span>{opt?.flag || '🌐'} {c}</span>
                    <button
                      type="button"
                      onClick={(e) => removeCountry(e, c)}
                      className="text-blue-400 hover:text-rose-600 p-0.5 rounded transition-colors"
                      title={`Remove ${c}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="text-zinc-400 text-sm font-normal truncate">
              {placeholder}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 ml-1">
          {value.length > 0 && (
            <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
              {value.length}/{maxSelections}
            </span>
          )}
          {value.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-semibold text-zinc-400 hover:text-rose-600 p-1 sm:p-0.5 rounded-md transition-colors cursor-pointer active:scale-90 touch-manipulation"
              title="Clear all / සියල්ල ඉවත් කරන්න"
            >
              <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
          )}
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-blue-600 transition-transform" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-400 transition-transform" />
          )}
        </div>
      </div>

      {/* Dropdown Menu Directly Under Trigger */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-[60] bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
          
          {/* Search Box */}
          <div className="p-2.5 bg-slate-50 border-b border-slate-100 flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search (e.g. Japan, Greece, රුමේනියාව)..."
              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-400 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-slate-600 p-1"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto overscroll-contain bg-white custom-scrollbar py-1 touch-pan-y" style={{ WebkitOverflowScrolling: 'touch' }}>
            {/* Quick Add option if query doesn't match preset */}
            {searchQuery.trim().length > 1 && !isExactMatchPreset && (
              <div
                onClick={handleAddCustomFromSearch}
                className={`mx-2 my-1 px-3 py-2 bg-blue-50/70 hover:bg-blue-100/70 text-blue-900 border border-blue-200 rounded-lg flex items-center justify-between text-xs cursor-pointer transition-colors ${
                  value.length >= maxSelections ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Plus className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">
                    Add &ldquo;<strong>{searchQuery.trim()}</strong>&rdquo; as custom country
                  </span>
                </div>
                <span className="text-[10px] text-blue-600 font-semibold uppercase shrink-0 ml-2">Click to Add</span>
              </div>
            )}

            {hasAnyMatch ? (
              Object.entries(groupedCountries).map(([region, countries]) => (
                <div key={region} className="py-1">
                  {/* Clean Region Header */}
                  <div className="px-4 sm:px-3.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50 sticky top-0 z-10 flex items-center justify-between border-y border-slate-100">
                    <span>
                      {region} <span className="font-normal text-slate-400 text-[11px]">/ {REGION_LABELS_SI[region] || ''}</span>
                    </span>
                    <span className="text-[10px] font-normal text-slate-400">
                      {countries.length} {countries.length === 1 ? 'country' : 'countries'}
                    </span>
                  </div>

                  {/* Country Rows */}
                  <div className="py-0.5">
                    {countries.map(country => {
                      const isSelected = value.includes(country.name);
                      const isMaxReached = !isSelected && value.length >= maxSelections;

                      return (
                        <div
                          key={country.code}
                          onClick={() => toggleCountry(country.name)}
                          className={`group flex items-center justify-between px-4 sm:px-3.5 py-2.5 sm:py-2 text-sm transition-colors select-none cursor-pointer touch-manipulation active:bg-blue-50 ${
                            isSelected
                              ? 'bg-blue-600 text-white font-medium'
                              : isMaxReached
                              ? 'opacity-40 cursor-not-allowed bg-slate-50/50 text-slate-400'
                              : 'hover:bg-blue-50 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-base shrink-0" role="img" aria-label={country.name}>
                              {country.flag}
                            </span>
                            <span
                              className={`font-mono text-[11px] font-bold w-5 shrink-0 ${
                                isSelected
                                  ? 'text-blue-100'
                                  : 'text-slate-400 group-hover:text-blue-600'
                              }`}
                            >
                              {country.code}
                            </span>
                            <span className="truncate">
                              {country.name}
                              {country.nameSi && (
                                <span
                                  className={`text-xs ml-1.5 font-normal ${
                                    isSelected ? 'text-blue-100' : 'text-slate-400'
                                  }`}
                                >
                                  / {country.nameSi}
                                </span>
                              )}
                            </span>
                          </div>

                          {isSelected && (
                            <Check className="w-4 h-4 text-white stroke-[2.5] shrink-0 ml-2" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 text-center text-xs text-slate-400">
                <p>No matching country found.</p>
              </div>
            )}
          </div>

          {/* Footer note */}
          <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Selected: {value.length}/{maxSelections} max</span>
            <button
              type="button"
              onClick={handleClose}
              className="text-blue-600 hover:text-blue-800 font-semibold"
            >
              Done / අවසන්
            </button>
          </div>

        </div>
      )}
    </div>
  );
};

export default CountrySelect;
