export const LEAD_STATUSES = [
  { label: 'New', color: 'blue', description: 'Fresh application to be reviewed' },
  { label: 'Shortlisted', color: 'emerald', description: 'Candidate matches requirements' },
  { label: 'Contacted', color: 'indigo', description: 'Initial contact established' },
  { label: 'Interviewed', color: 'orange', description: 'Assessment completed' },
  { label: 'Pending Docs', color: 'zinc', description: 'Waiting for CV/Passport' },
  { label: 'Hired', color: 'emerald', description: 'Successfully placed' },
  { label: 'Rejected', color: 'red', description: 'Not suitable at this time' }
] as const;

export type LeadStatusLabel = typeof LEAD_STATUSES[number]['label'];

export const getStatusColor = (status: string) => {
  const s = LEAD_STATUSES.find(opt => opt.label === status);
  return s?.color || 'zinc';
};

export interface CountryOption {
  code: string;
  name: string;
  nameSi: string;
  flag: string;
  aliases: string[];
  region: 'Europe' | 'East Asia' | 'Southeast Asia' | 'Middle East';
  isBanner: boolean;
}

export const TARGET_COUNTRIES: CountryOption[] = [
  // Europe
  {
    code: 'RO',
    name: 'Romania',
    nameSi: 'රුමේනියාව',
    flag: '🇷🇴',
    aliases: ['රුමේනියා', 'රොමේනියාව', 'රොමේනියා', 'Romania', 'RO'],
    region: 'Europe',
    isBanner: true
  },
  {
    code: 'HR',
    name: 'Croatia',
    nameSi: 'ක්‍රොඒෂියාව',
    flag: '🇭🇷',
    aliases: ['ක්‍රොඒෂියා', 'ක්රොඒෂියාව', 'ක්රොඒෂියා', 'Croatia', 'HR'],
    region: 'Europe',
    isBanner: true
  },
  {
    code: 'PL',
    name: 'Poland',
    nameSi: 'පෝලන්තය',
    flag: '🇵🇱',
    aliases: ['පෝලන්ත', 'Poland', 'PL'],
    region: 'Europe',
    isBanner: true
  },
  {
    code: 'MT',
    name: 'Malta',
    nameSi: 'මෝල්ටාව',
    flag: '🇲🇹',
    aliases: ['මෝල්ටා', 'Malta', 'MT'],
    region: 'Europe',
    isBanner: true
  },
  {
    code: 'GR',
    name: 'Greece',
    nameSi: 'ග්‍රීසිය',
    flag: '🇬🇷',
    aliases: ['ග්‍රීස්', 'ග්‍රීසිය', 'Greece', 'GR', 'Hellas'],
    region: 'Europe',
    isBanner: true
  },
  {
    code: 'CY',
    name: 'Cyprus',
    nameSi: 'සයිප්‍රසය',
    flag: '🇨🇾',
    aliases: ['සයිප්‍රස්', 'සයිප්‍රසය', 'Cyprus', 'CY'],
    region: 'Europe',
    isBanner: true
  },
  {
    code: 'AL',
    name: 'Albania',
    nameSi: 'ඇල්බේනියාව',
    flag: '🇦🇱',
    aliases: ['ඇල්බේනියා', 'Albania', 'AL'],
    region: 'Europe',
    isBanner: true
  },
  {
    code: 'RS',
    name: 'Serbia',
    nameSi: 'සර්බියාව',
    flag: '🇷🇸',
    aliases: ['සර්බියා', 'Serbia', 'RS'],
    region: 'Europe',
    isBanner: true
  },

  // East Asia
  {
    code: 'JP',
    name: 'Japan',
    nameSi: 'ජපානය',
    flag: '🇯🇵',
    aliases: ['ජපන්', 'ජපානය', 'Japan', 'JP', 'Nihon', 'Nippon'],
    region: 'East Asia',
    isBanner: true
  },

  // Middle East (From Banner Top & Bottom Rows - 8 Countries)
  {
    code: 'AE',
    name: 'Dubai (UAE)',
    nameSi: 'එක්සත් අරාබි එමීර් රාජ්‍යය (ඩුබායි)',
    flag: '🇦🇪',
    aliases: ['එක්සත් අරාබි එමීර් රාජ්‍යය', 'එක්සත් අරාබි එමීර්', 'ඩුබායි', 'UAE', 'Dubai', 'United Arab Emirates', 'AE'],
    region: 'Middle East',
    isBanner: true
  },
  {
    code: 'QA',
    name: 'Qatar',
    nameSi: 'කටාර්',
    flag: '🇶🇦',
    aliases: ['කටාර්', 'කටාර් රාජ්‍යය', 'Qatar', 'QA'],
    region: 'Middle East',
    isBanner: true
  },
  {
    code: 'KW',
    name: 'Kuwait',
    nameSi: 'කුවේට්',
    flag: '🇰🇼',
    aliases: ['කුවේට්', 'කුවේට් රාජ්‍යය', 'Kuwait', 'KW'],
    region: 'Middle East',
    isBanner: true
  },
  {
    code: 'SA',
    name: 'Saudi Arabia',
    nameSi: 'සෞදි අරාබිය',
    flag: '🇸🇦',
    aliases: ['සෞදි අරාබිය', 'සවුදි අරාබිය', 'සෞදි', 'සවුදි', 'Saudi', 'Saudi Arabia', 'KSA', 'SA'],
    region: 'Middle East',
    isBanner: true
  },
  {
    code: 'BH',
    name: 'Bahrain',
    nameSi: 'බහරේන්',
    flag: '🇧🇭',
    aliases: ['බහරේන්', 'බහරේනය', 'Baharain', 'Bahrain', 'BH'],
    region: 'Middle East',
    isBanner: true
  },
  {
    code: 'OM',
    name: 'Oman',
    nameSi: 'ඕමානය',
    flag: '🇴🇲',
    aliases: ['ඕමාන්', 'ඕමානය', 'Oman', 'OM'],
    region: 'Middle East',
    isBanner: true
  },
  {
    code: 'JO',
    name: 'Jordan',
    nameSi: 'ජෝර්දානය',
    flag: '🇯🇴',
    aliases: ['ජෝර්දාන්', 'ජෝර්දානය', 'Jordan', 'JO'],
    region: 'Middle East',
    isBanner: true
  },
  {
    code: 'IL',
    name: 'Israel',
    nameSi: 'ඊශ්‍රායලය',
    flag: '🇮🇱',
    aliases: ['ඊශ්‍රායල්', 'ඊශ්‍රායලය', 'Israel', 'IL'],
    region: 'Middle East',
    isBanner: true
  },

  // Southeast Asia (From Banner Bottom Row - 2 Countries)
  {
    code: 'SG',
    name: 'Singapore',
    nameSi: 'සිංගප්පූරුව',
    flag: '🇸🇬',
    aliases: ['සිංගප්පූරු', 'සිංගප්පූරුව', 'Singapore', 'SG'],
    region: 'Southeast Asia',
    isBanner: true
  },
  {
    code: 'MY',
    name: 'Malaysia',
    nameSi: 'මැලේසියාව',
    flag: '🇲🇾',
    aliases: ['මැලේසියා', 'මැලේසියාව', 'Malayasia', 'Malaysia', 'MY'],
    region: 'Southeast Asia',
    isBanner: true
  }
];

export const COUNTRY_REGIONS = [
  'Europe',
  'East Asia',
  'Southeast Asia',
  'Middle East'
] as const;

export const REGION_LABELS_SI: Record<string, string> = {
  'Europe': 'යුරෝපය',
  'East Asia': 'නැගෙනහිර ආසියාව',
  'Southeast Asia': 'අග්නිදිග ආසියාව',
  'Middle East': 'මැදපෙරදිග'
};

export const BANNER_COUNTRIES = TARGET_COUNTRIES;


