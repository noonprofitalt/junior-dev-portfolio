import React, { useState, useEffect, useMemo } from 'react';
import { X, ChevronDown, MapPin, Plus } from 'lucide-react';
import { CountryService, RegionMap } from '../../services/countryService';

interface PreferredCountriesSelectorProps {
    selectedCountries: string[];
    onChange: (countries: string[]) => void;
    onCountryTemplateApplied?: (country: string) => void;
    label?: string;
    required?: boolean;
    maxSelection?: number;
    allowedRegions?: string[]; // Filter by specific regions, or all if undefined
}

const PreferredCountriesSelector: React.FC<PreferredCountriesSelectorProps> = ({
    selectedCountries,
    onChange,
    onCountryTemplateApplied,
    label = 'Preferred Countries',
    required = false,
    maxSelection,
    allowedRegions
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [regions, setRegions] = useState<RegionMap>(() => CountryService.getRegions());

    useEffect(() => {
        const handleUpdate = () => setRegions(CountryService.getRegions());
        window.addEventListener('countries_updated', handleUpdate);
        return () => window.removeEventListener('countries_updated', handleUpdate);
    }, []);

    // Flatten all countries for easy lookup
    const allCountries = useMemo(() => {
        return Object.values(regions).flat();
    }, [regions]);

    // Filter regions based on search AND allowed regions
    const filteredRegions = useMemo(() => {
        const result: RegionMap = {};
        for (const [regionName, countries] of Object.entries(regions)) {
            if (allowedRegions && !allowedRegions.includes(regionName)) continue;

            const matching = countries.filter(
                c => !selectedCountries.includes(c.name) &&
                     c.name.toLowerCase().includes(searchTerm.toLowerCase())
            );

            if (matching.length > 0) {
                result[regionName] = matching;
            }
        }
        return result;
    }, [regions, allowedRegions, selectedCountries, searchTerm]);

    const handleSelect = (countryName: string) => {
        if (maxSelection && selectedCountries.length >= maxSelection) {
            alert(`You can select a maximum of ${maxSelection} countries`);
            return;
        }

        if (!selectedCountries.includes(countryName)) {
            onChange([...selectedCountries, countryName]);
            if (onCountryTemplateApplied) {
                onCountryTemplateApplied(countryName);
            }
            setSearchTerm('');
            setIsOpen(false);
        }
    };

    const handleRemove = (countryName: string) => {
        onChange(selectedCountries.filter(c => c !== countryName));
    };

    const getCountryData = (name: string) => {
        return allCountries.find(c => c.name === name) || { name, flag: '🌍' };
    };

    // Keep some badge color logic for visual variety based on region if known
    const getBadgeColor = (countryName: string): string => {
        for (const [region, countries] of Object.entries(regions)) {
            if (countries.some(c => c.name === countryName)) {
                // Return a hash-based color class to ensure custom regions also get colored beautifully
                const colors = [
                    'bg-amber-100 text-amber-700 border-amber-200',
                    'bg-blue-100 text-blue-700 border-blue-200',
                    'bg-purple-100 text-purple-700 border-purple-200',
                    'bg-teal-100 text-teal-700 border-teal-200',
                    'bg-rose-100 text-rose-700 border-rose-200',
                    'bg-indigo-100 text-indigo-700 border-indigo-200',
                    'bg-emerald-100 text-emerald-700 border-emerald-200',
                    'bg-orange-100 text-orange-700 border-orange-200'
                ];
                let hash = 0;
                for (let i = 0; i < region.length; i++) hash += region.charCodeAt(i);
                return colors[hash % colors.length];
            }
        }
        return 'bg-slate-100 text-slate-700 border-slate-200';
    };

    return (
        <div className="space-y-3">
            {label && (
                <label className="block text-sm font-medium text-slate-700">
                    {label} {required && <span className="text-red-500">*</span>}
                </label>
            )}

            <div className="relative">
                {/* Selected Countries Display */}
                <div 
                    onClick={() => setIsOpen(!isOpen)}
                    className={`min-h-[46px] p-2 bg-white border ${isOpen ? 'border-blue-500 ring-2 ring-blue-50' : 'border-slate-300'} rounded-lg cursor-text flex flex-wrap gap-2 transition-all relative z-10`}
                >
                    {selectedCountries.length === 0 ? (
                        <div className="text-slate-400 py-1 pl-2 flex items-center gap-2">
                            <MapPin size={16} /> Select preferred countries...
                        </div>
                    ) : (
                        selectedCountries.map(country => {
                            const data = getCountryData(country);
                            return (
                                <span 
                                    key={country} 
                                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border animate-in fade-in zoom-in duration-200 ${getBadgeColor(country)}`}
                                >
                                    <span>{data.flag}</span>
                                    {country}
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleRemove(country);
                                        }}
                                        className="p-0.5 hover:bg-black/10 rounded-full transition-colors ml-1"
                                    >
                                        <X size={14} />
                                    </button>
                                </span>
                            );
                        })
                    )}
                    
                    <button 
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(!isOpen);
                        }}
                    >
                        <ChevronDown size={18} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                </div>

                {/* Dropdown Menu */}
                {isOpen && (
                    <>
                        <div 
                            className="fixed inset-0 z-10"
                            onClick={() => setIsOpen(false)}
                        />
                        <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl z-20 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                            <div className="p-2 border-b border-slate-100 bg-slate-50">
                                <input
                                    type="text"
                                    autoFocus
                                    placeholder="Search countries..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            </div>

                            <div className="max-h-64 overflow-y-auto p-2">
                                {Object.keys(filteredRegions).length === 0 ? (
                                    <div className="p-4 text-center text-sm text-slate-500">
                                        No countries found covering this region.
                                    </div>
                                ) : (
                                    Object.entries(filteredRegions).map(([region, countries]) => (
                                        <div key={region} className="mb-2 last:mb-0">
                                            {(!allowedRegions || allowedRegions.length > 1) && (
                                                <div className="px-3 py-1 text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 sticky top-0 bg-white/95 backdrop-blur-sm z-10">
                                                    {region}
                                                </div>
                                            )}
                                            
                                            <div className="space-y-1">
                                                {countries.map(country => (
                                                    <button
                                                        key={country.name}
                                                        type="button"
                                                        onClick={() => handleSelect(country.name)}
                                                        className="w-full text-left px-3 py-2 hover:bg-slate-50 rounded-lg text-sm text-slate-700 flex items-center justify-between group transition-colors"
                                                    >
                                                        <span className="flex items-center gap-2">
                                                            <span className="text-base">{country.flag}</span>
                                                            <span className="font-medium">{country.name}</span>
                                                        </span>
                                                        <Plus size={16} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </>
                )}
            </div>
            
            {maxSelection && selectedCountries.length > 0 && (
                <div className="text-right text-xs text-slate-500 font-medium">
                    {selectedCountries.length} / {maxSelection} selected
                </div>
            )}
        </div>
    );
};

export default PreferredCountriesSelector;
