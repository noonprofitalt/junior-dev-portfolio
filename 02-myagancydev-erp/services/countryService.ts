// Country service - manages regions and countries for the application

export interface RegionCountry {
    name: string;
    flag: string;
}

export type RegionMap = Record<string, RegionCountry[]>;

export class CountryService {
    private static STORAGE_KEY = 'myagancydev_regions';

    static getDefaultRegions(): RegionMap {
        return {
            'Europe': [
                { name: 'Romania', flag: '🇷🇴' },
                { name: 'Croatia', flag: '🇭🇷' },
                { name: 'Malta', flag: '🇲🇹' },
                { name: 'Poland', flag: '🇵🇱' },
                { name: 'Cyprus', flag: '🇨🇾' },
                { name: 'Turkey', flag: '🇹🇷' },
                { name: 'Serbia', flag: '🇷🇸' },
                { name: 'United Kingdom', flag: '🇬🇧' },
                { name: 'Germany', flag: '🇩🇪' },
                { name: 'France', flag: '🇫🇷' },
                { name: 'Italy', flag: '🇮🇹' },
                { name: 'Spain', flag: '🇪🇸' },
                { name: 'Netherlands', flag: '🇳🇱' }
            ],
            'Middle East': [
                { name: 'United Arab Emirates', flag: '🇦🇪' },
                { name: 'Israel', flag: '🇮🇱' },
                { name: 'Saudi Arabia', flag: '🇸🇦' },
                { name: 'Kuwait', flag: '🇰🇼' },
                { name: 'Qatar', flag: '🇶🇦' },
                { name: 'Bahrain', flag: '🇧🇭' },
                { name: 'Jordan', flag: '🇯🇴' },
                { name: 'Oman', flag: '🇴🇲' }
            ],
            'East Asia': [
                { name: 'Japan', flag: '🇯🇵' },
                { name: 'South Korea', flag: '🇰🇷' },
                { name: 'China', flag: '🇨🇳' },
                { name: 'Taiwan', flag: '🇹🇼' }
            ],
            'Southeast Asia': [
                { name: 'Malaysia', flag: '🇲🇾' },
                { name: 'Singapore', flag: '🇸🇬' },
                { name: 'Indonesia', flag: '🇮🇩' },
                { name: 'Thailand', flag: '🇹🇭' },
                { name: 'Philippines', flag: '🇵🇭' },
                { name: 'Vietnam', flag: '🇻🇳' }
            ],
            'South Asia': [
                { name: 'India', flag: '🇮🇳' },
                { name: 'Sri Lanka', flag: '🇱🇰' },
                { name: 'Maldives', flag: '🇲🇻' },
                { name: 'Bangladesh', flag: '🇧🇩' },
                { name: 'Nepal', flag: '🇳🇵' }
            ],
            'Oceania': [
                { name: 'Australia', flag: '🇦🇺' },
                { name: 'New Zealand', flag: '🇳🇿' }
            ],
            'Americas': [
                { name: 'United States', flag: '🇺🇸' },
                { name: 'Canada', flag: '🇨🇦' },
                { name: 'Brazil', flag: '🇧🇷' },
                { name: 'Mexico', flag: '🇲🇽' }
            ],
            'Africa': [
                { name: 'South Africa', flag: '🇿🇦' },
                { name: 'Kenya', flag: '🇰🇪' },
                { name: 'Nigeria', flag: '🇳🇬' },
                { name: 'Egypt', flag: '🇪🇬' },
                { name: 'Morocco', flag: '🇲🇦' },
                { name: 'Seychelles', flag: '🇸🇨' },
                { name: 'Mauritius', flag: '🇲🇺' }
            ]
        };
    }

    static getRegions(): RegionMap {
        try {
            const data = localStorage.getItem(this.STORAGE_KEY);
            if (data) {
                const parsed = JSON.parse(data);
                if (Object.keys(parsed).length < 8) {
                    // Force update to new default regions if using old cache
                    this.saveRegions(this.getDefaultRegions());
                    return this.getDefaultRegions();
                }
                return parsed;
            }
            return this.getDefaultRegions();
        } catch {
            return this.getDefaultRegions();
        }
    }

    static saveRegions(regions: RegionMap): void {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(regions));
        window.dispatchEvent(new CustomEvent('countries_updated'));
    }

    static getAllCountries(): string[] {
        const regions = this.getRegions();
        const countries: string[] = [];
        for (const r of Object.values(regions)) {
            countries.push(...r.map(c => c.name));
        }
        return Array.from(new Set(countries));
    }

    static addRegion(regionName: string): boolean {
        const regions = this.getRegions();
        const trimmed = regionName.trim();
        if (!trimmed || regions[trimmed]) return false;
        
        regions[trimmed] = [];
        this.saveRegions(regions);
        return true;
    }

    static removeRegion(regionName: string): boolean {
        const regions = this.getRegions();
        if (!regions[regionName]) return false;
        
        delete regions[regionName];
        this.saveRegions(regions);
        return true;
    }

    static addCountryToRegion(regionName: string, country: RegionCountry): boolean {
        const regions = this.getRegions();
        if (!regions[regionName]) return false;

        const trimmed = country.name.trim();
        if (!trimmed) return false;

        // Check if exists anywhere globally to avoid duplicates
        const allCountries = this.getAllCountries();
        if (allCountries.some(c => c.toLowerCase() === trimmed.toLowerCase())) return false;

        regions[regionName].push({ ...country, name: trimmed, flag: country.flag || '🌍' });
        this.saveRegions(regions);
        return true;
    }

    static removeCountryFromRegion(regionName: string, countryName: string): boolean {
        const regions = this.getRegions();
        if (!regions[regionName]) return false;

        const initialLength = regions[regionName].length;
        regions[regionName] = regions[regionName].filter(c => c.name !== countryName);
        
        if (regions[regionName].length !== initialLength) {
            this.saveRegions(regions);
            return true;
        }
        return false;
    }

    static getCustomCountries(): string[] {
        return [];
    }
}
