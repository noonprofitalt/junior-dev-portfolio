export interface AgencyConfig {
  name: string;
  shortName?: string;
  license: string;
  phone: string;
  hotline?: string;
  mobile?: string;
  whatsapp: string;
  email: string;
  address: string;
}

export const DEFAULT_AGENCY_CONFIG: AgencyConfig = {
  name: 'Suhara Foreign Employment Agency',
  shortName: 'Suhara Admin',
  license: 'L.L. 2185',
  phone: '037 22 31 333 / 070 700 8000',
  hotline: '037 22 31 333',
  mobile: '070 700 8000',
  whatsapp: '+94 70 770 0015',
  email: 'anu@suharaagency.com',
  address: 'No. 138, 2nd Floor, Colombo Road, Kurunegala 60000, Sri Lanka'
};

const STORAGE_KEY = 'suhara_agency_settings';

export function getAgencyConfig(): AgencyConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // If legacy placeholder data exists in localStorage, migrate to official agency info
      if (
        parsed.address?.includes('Galle Road') ||
        parsed.phone?.includes('11 234 5678') ||
        parsed.whatsapp?.includes('77 123 4567') ||
        parsed.whatsapp?.includes('770000000') ||
        parsed.whatsapp?.includes('707000015') ||
        parsed.email?.includes('admin@suharaagency.lk') ||
        parsed.email?.includes('admin@suharaagency.com')
      ) {
        const upgraded: AgencyConfig = {
          ...DEFAULT_AGENCY_CONFIG,
          ...parsed,
          phone: DEFAULT_AGENCY_CONFIG.phone,
          whatsapp: DEFAULT_AGENCY_CONFIG.whatsapp,
          address: DEFAULT_AGENCY_CONFIG.address,
          email: DEFAULT_AGENCY_CONFIG.email
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(upgraded));
        return upgraded;
      }
      return {
        ...DEFAULT_AGENCY_CONFIG,
        ...parsed
      };
    }
  } catch (e) {
    console.error('Error reading agency config:', e);
  }
  return { ...DEFAULT_AGENCY_CONFIG };
}

export function saveAgencyConfig(config: AgencyConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('suhara_agency_settings_updated', { detail: config }));
  } catch (e) {
    console.error('Error saving agency config:', e);
  }
}

export function getCleanWhatsAppNumber(rawWhatsapp?: string): string {
  const number = rawWhatsapp || getAgencyConfig().whatsapp || '+94 70 770 0015';
  const digits = number.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return '94' + digits.slice(1);
  }
  return digits || '94707700015';
}
