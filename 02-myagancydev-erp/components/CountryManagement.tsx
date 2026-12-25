import React, { useState, useEffect } from 'react';
import { CountryService, RegionMap } from '../services/countryService';
import { Globe, Plus, Trash2, CheckCircle2, AlertCircle, Map } from 'lucide-react';

const CountryManagement: React.FC = () => {
    const [regions, setRegions] = useState<RegionMap>(() => CountryService.getRegions());
    const [newRegionName, setNewRegionName] = useState('');
    const [newCountries, setNewCountries] = useState<Record<string, string>>({});
    const [status, setStatus] = useState<{ message: string; type: 'success' | 'error' | null }>({ message: '', type: null });

    useEffect(() => {
        const handleUpdate = () => {
            setRegions(CountryService.getRegions());
        };

        window.addEventListener('countries_updated', handleUpdate);
        return () => window.removeEventListener('countries_updated', handleUpdate);
    }, []);

    const showStatus = (message: string, type: 'success' | 'error') => {
        setStatus({ message, type });
        setTimeout(() => setStatus({ message: '', type: null }), 3000);
    };

    const handleAddRegion = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = newRegionName.trim();
        if (!trimmed) return;

        if (CountryService.addRegion(trimmed)) {
            setNewRegionName('');
            showStatus(`Successfully added region "${trimmed}".`, 'success');
        } else {
            showStatus(`Region "${trimmed}" already exists.`, 'error');
        }
    };

    const handleRemoveRegion = (regionName: string) => {
        if (window.confirm(`Are you sure you want to remove the entire "${regionName}" category? This will remove all countries inside it.`)) {
            if (CountryService.removeRegion(regionName)) {
                showStatus(`Removed region "${regionName}".`, 'success');
            }
        }
    };

    const handleAddCountry = (e: React.FormEvent, regionName: string) => {
        e.preventDefault();
        const countryName = (newCountries[regionName] || '').trim();
        if (!countryName) return;

        if (CountryService.addCountryToRegion(regionName, { name: countryName, flag: '🌍' })) {
            setNewCountries(prev => ({ ...prev, [regionName]: '' }));
            showStatus(`Added ${countryName} to ${regionName}.`, 'success');
        } else {
            showStatus(`Failed to add ${countryName}. It might already exist.`, 'error');
        }
    };

    const handleRemoveCountry = (regionName: string, countryName: string) => {
        if (window.confirm(`Are you sure you want to remove ${countryName}?`)) {
            if (CountryService.removeCountryFromRegion(regionName, countryName)) {
                showStatus(`Removed ${countryName}.`, 'success');
            }
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-6 animate-in fade-in slide-in-from-right-4 duration-300">
            <h3 className="text-lg font-bold text-slate-800 mb-6 border-b border-slate-100 pb-4 flex items-center gap-2">
                <Globe className="text-blue-600" size={20} />
                Country Categories & Management
            </h3>

            {status.type && (
                <div className={`mb-6 p-3 rounded-lg text-sm font-medium flex items-center gap-2 animate-in fade-in ${status.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                    {status.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                    {status.message}
                </div>
            )}

            {/* Add Region Section */}
            <div className="mb-8 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <h4 className="font-bold text-slate-800 mb-2">Create New Category</h4>
                <p className="text-sm text-slate-500 mb-4">
                    Add a new regional category (e.g., North America, Africa) to organize countries.
                </p>

                <form onSubmit={handleAddRegion} className="flex gap-3 max-w-md">
                    <input
                        type="text"
                        value={newRegionName}
                        onChange={(e) => setNewRegionName(e.target.value)}
                        placeholder="e.g., North America"
                        className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <button
                        type="submit"
                        disabled={!newRegionName.trim()}
                        className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-all active:scale-95 btn-touch"
                    >
                        <Plus size={18} />
                        Add Category
                    </button>
                </form>
            </div>

            {/* Existing Regions */}
            <div className="space-y-6">
                {Object.entries(regions).map(([regionName, countries]) => (
                    <div key={regionName} className="border border-slate-200 rounded-xl overflow-hidden">
                        <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
                            <h4 className="font-bold text-slate-800 flex items-center gap-2">
                                <Map className="text-slate-500" size={18} />
                                {regionName} <span className="text-sm font-normal text-slate-500">({countries.length})</span>
                            </h4>
                            <button
                                onClick={() => handleRemoveRegion(regionName)}
                                className="text-sm text-red-600 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-md transition-colors flex items-center gap-1"
                            >
                                <Trash2 size={14} /> Remove Category
                            </button>
                        </div>

                        <div className="p-4">
                            <form onSubmit={(e) => handleAddCountry(e, regionName)} className="flex gap-2 max-w-sm mb-4">
                                <input
                                    type="text"
                                    value={newCountries[regionName] || ''}
                                    onChange={(e) => setNewCountries(prev => ({ ...prev, [regionName]: e.target.value }))}
                                    placeholder={`Add country to ${regionName}...`}
                                    className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                                <button
                                    type="submit"
                                    disabled={!(newCountries[regionName] || '').trim()}
                                    className="px-5 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-all active:scale-95 btn-touch"
                                >
                                    Add
                                </button>
                            </form>

                            {countries.length === 0 ? (
                                <p className="text-sm text-slate-400 italic">No countries in this category.</p>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    {countries.map(country => (
                                        <div key={country.name} className="flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 bg-white border border-slate-200 rounded-full text-sm shadow-sm group">
                                            <span>{country.flag}</span>
                                            <span className="font-medium text-slate-700">{country.name}</span>
                                            <button
                                                onClick={() => handleRemoveCountry(regionName, country.name)}
                                                className="p-1 text-slate-400 group-hover:text-red-500 rounded-full hover:bg-red-50 transition-colors ml-1"
                                                title={`Remove ${country.name}`}
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                ))}

                {Object.keys(regions).length === 0 && (
                    <div className="text-center py-8 text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                        No categories found. Create one above to get started.
                    </div>
                )}
            </div>
        </div>
    );
};

export default CountryManagement;
