/**
 * Suhara Advanced Traffic & Ad Attribution Tracking Engine
 * Provides comprehensive tracking for Paid Media (Meta/Facebook, TikTok, Google Ads, Instagram),
 * organic channels, UTM parameters, ad click IDs (fbclid, gclid, ttclid), and multi-touch persistence.
 */

export interface TrafficAttribution {
  traffic_source: string;       // e.g. 'Facebook Ads', 'TikTok Ads', 'Google Ads', 'WhatsApp', 'Direct'
  utm_source: string | null;     // e.g. 'fb', 'facebook', 'tiktok', 'google', 'whatsapp'
  utm_medium: string | null;     // e.g. 'paid', 'cpc', 'paid_social', 'organic', 'referral'
  utm_campaign: string | null;   // e.g. '120250875755110171', 'romania_drivers'
  utm_content?: string | null;   // ad creative / ad ID
  utm_term?: string | null;      // search term / target audience
  click_id?: string | null;      // fbclid, gclid, ttclid
  click_platform?: string | null;// 'Facebook' | 'Google' | 'TikTok'
  referrer?: string | null;      // document.referrer domain
  landing_page?: string | null;  // initial URL path
  captured_at: string;           // ISO timestamp
  is_paid: boolean;              // true if paid ad confirmed
}

export interface NormalizedSourceInfo {
  platform: 'Facebook' | 'TikTok' | 'Instagram' | 'Google' | 'WhatsApp' | 'YouTube' | 'Direct' | 'Other';
  platformName: string;
  displayName: string;
  isPaid: boolean;
  campaign?: string | null;
  medium?: string | null;
  sourceCode?: string | null;
  badgeStyle: string;
  dotColor: string;
  textColor: string;
  bgColor: string;
}

const STORAGE_KEY = 'suhara_ad_attribution_v2';
const FIRST_TOUCH_KEY = 'suhara_first_touch_v2';

/**
 * Parses query parameters, ad click IDs, and referrer to determine traffic source and UTM tags.
 * Persists attribution across page refreshes and multi-step interactions.
 */
export function detectAndPersistAttribution(): TrafficAttribution {
  if (typeof window === 'undefined') {
    return {
      traffic_source: 'Direct',
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      captured_at: new Date().toISOString(),
      is_paid: false
    };
  }

  try {
    const search = window.location.search;
    const params = new URLSearchParams(search);
    const referrer = document.referrer ? document.referrer.toLowerCase() : '';
    const pathname = window.location.pathname;

    // 1. Extract Click IDs (Deterministic proof of Paid Ads)
    const fbclid = params.get('fbclid') || '';
    const gclid = params.get('gclid') || params.get('wbraid') || params.get('gbraid') || '';
    const ttclid = params.get('ttclid') || '';
    const msclkid = params.get('msclkid') || '';
    const igshid = params.get('igshid') || '';

    // 2. Extract UTM parameters with fallback aliases
    const utmSourceRaw = (
      params.get('utm_source') || 
      params.get('source') || 
      params.get('ref') || 
      params.get('src') || 
      params.get('channel') || 
      ''
    ).trim();

    const utmMediumRaw = (
      params.get('utm_medium') || 
      params.get('medium') || 
      ''
    ).trim();

    const utmCampaignRaw = (
      params.get('utm_campaign') || 
      params.get('campaign') || 
      params.get('utm_id') || 
      params.get('campaign_id') || 
      ''
    ).trim();

    const utmContent = params.get('utm_content') || params.get('ad_id') || params.get('content') || null;
    const utmTerm = params.get('utm_term') || params.get('term') || params.get('keyword') || null;

    const hasNewParameters = !!(
      fbclid || gclid || ttclid || msclkid || igshid ||
      utmSourceRaw || utmMediumRaw || utmCampaignRaw
    );

    // If no parameters in current URL, check stored attribution from earlier in the session
    if (!hasNewParameters) {
      const stored = sessionStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.traffic_source) {
            return parsed;
          }
        } catch {
          // ignore corrupted storage
        }
      }
    }

    // 3. Classify Platform and Paid vs Organic
    let platform = 'Direct';
    let utmSource = utmSourceRaw || null;
    let utmMedium = utmMediumRaw || null;
    const utmCampaign = utmCampaignRaw || null;
    let clickId: string | null = null;
    let clickPlatform: string | null = null;
    let isPaid = false;

    // Check Click IDs first
    if (fbclid) {
      platform = 'Facebook';
      clickId = fbclid;
      clickPlatform = 'Facebook';
      isPaid = true;
      if (!utmSource) utmSource = 'fb';
      if (!utmMedium) utmMedium = 'paid';
    } else if (ttclid) {
      platform = 'TikTok';
      clickId = ttclid;
      clickPlatform = 'TikTok';
      isPaid = true;
      if (!utmSource) utmSource = 'tiktok';
      if (!utmMedium) utmMedium = 'paid';
    } else if (gclid) {
      platform = 'Google';
      clickId = gclid;
      clickPlatform = 'Google';
      isPaid = true;
      if (!utmSource) utmSource = 'google';
      if (!utmMedium) utmMedium = 'cpc';
    } else if (msclkid) {
      platform = 'Bing';
      clickId = msclkid;
      clickPlatform = 'Microsoft';
      isPaid = true;
      if (!utmSource) utmSource = 'bing';
      if (!utmMedium) utmMedium = 'cpc';
    }

    // Check UTM Medium for paid signals
    if (utmMedium) {
      const medLower = utmMedium.toLowerCase();
      if (/paid|cpc|paid_social|ad|ads|ppc|cpm|sponsored/.test(medLower)) {
        isPaid = true;
      }
    }

    // Check Campaign for active paid campaign format (e.g. Meta 18-digit IDs or explicit ad names)
    if (utmCampaign && (isPaid || /ad|camp|promo|lead|driver|care|nurse|hotel|mig|\d{10,}/i.test(utmCampaign))) {
      isPaid = true;
    }

    // Classify by UTM Source if platform not already resolved by click ID
    if (platform === 'Direct' && utmSourceRaw) {
      const src = utmSourceRaw.toLowerCase();
      if (src.includes('facebook') || src.includes('meta') || src === 'fb' || src.startsWith('fb_') || src.startsWith('fb-')) {
        platform = 'Facebook';
        if (!utmMedium && isPaid) utmMedium = 'paid';
      } else if (src.includes('tiktok') || src === 'tt' || src.startsWith('tt_') || src.startsWith('tt-')) {
        platform = 'TikTok';
        if (!utmMedium && isPaid) utmMedium = 'paid';
      } else if (src.includes('instagram') || src === 'ig' || src.startsWith('ig_') || src.startsWith('ig-')) {
        platform = 'Instagram';
        if (!utmMedium && isPaid) utmMedium = 'paid';
      } else if (src.includes('google') || src.includes('gads') || src.includes('adwords')) {
        platform = 'Google';
        if (!utmMedium && isPaid) utmMedium = 'cpc';
      } else if (src.includes('whatsapp') || src === 'wa' || src.startsWith('wa_') || src.startsWith('wa-')) {
        platform = 'WhatsApp';
      } else if (src.includes('youtube') || src === 'yt' || src.startsWith('yt_') || src.startsWith('yt-')) {
        platform = 'YouTube';
      } else if (src.includes('ikman')) {
        platform = 'Ikman.lk';
      } else if (src.includes('topjobs')) {
        platform = 'TopJobs.lk';
      } else {
        platform = utmSourceRaw;
      }
    }

    // Classify by Referrer if still Direct and no UTM parameters
    if (platform === 'Direct' && referrer) {
      if (referrer.includes('facebook.com') || referrer.includes('fb.com') || referrer.includes('facebook.katana')) {
        platform = 'Facebook';
        utmSource = utmSource || 'facebook';
        utmMedium = utmMedium || (isPaid ? 'paid' : 'referral');
      } else if (referrer.includes('instagram.com') || referrer.includes('instagram.android')) {
        platform = 'Instagram';
        utmSource = utmSource || 'instagram';
        utmMedium = utmMedium || (isPaid ? 'paid' : 'referral');
      } else if (referrer.includes('tiktok.com') || referrer.includes('musically') || referrer.includes('byteoversea')) {
        platform = 'TikTok';
        utmSource = utmSource || 'tiktok';
        utmMedium = utmMedium || (isPaid ? 'paid' : 'referral');
      } else if (referrer.includes('google.')) {
        platform = 'Google';
        utmSource = utmSource || 'google';
        utmMedium = utmMedium || (isPaid ? 'cpc' : 'organic');
      } else if (referrer.includes('whatsapp.com') || referrer.includes('api.whatsapp.com')) {
        platform = 'WhatsApp';
        utmSource = utmSource || 'whatsapp';
        utmMedium = utmMedium || 'messaging';
      } else if (referrer.includes('youtube.com') || referrer.includes('youtu.be')) {
        platform = 'YouTube';
        utmSource = utmSource || 'youtube';
        utmMedium = utmMedium || (isPaid ? 'paid' : 'referral');
      } else if (referrer.includes('ikman.lk')) {
        platform = 'Ikman.lk';
        utmSource = utmSource || 'ikman';
      } else if (referrer.includes('topjobs.lk')) {
        platform = 'TopJobs.lk';
        utmSource = utmSource || 'topjobs';
      }
    }

    // Determine finalized Traffic Source label
    let trafficSource = platform;
    if (isPaid && !trafficSource.toLowerCase().includes('ad')) {
      trafficSource = `${platform} Ads`;
    }

    const attribution: TrafficAttribution = {
      traffic_source: trafficSource,
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
      utm_content: utmContent,
      utm_term: utmTerm,
      click_id: clickId,
      click_platform: clickPlatform,
      referrer: referrer || null,
      landing_page: pathname,
      captured_at: new Date().toISOString(),
      is_paid: isPaid,
    };

    // Save to sessionStorage and localStorage for multi-touch persistence
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(attribution));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(attribution));
      if (!localStorage.getItem(FIRST_TOUCH_KEY)) {
        localStorage.setItem(FIRST_TOUCH_KEY, JSON.stringify(attribution));
      }
    } catch {
      // ignore quota errors
    }

    return attribution;
  } catch (err) {
    console.warn('Traffic attribution detection warning:', err);
    return {
      traffic_source: 'Direct',
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      captured_at: new Date().toISOString(),
      is_paid: false
    };
  }
}

/**
 * Normalizes any lead record (legacy or modern) into a standardized,
 * categorized source profile with verified platform, display label, and styling.
 */
export function normalizeLeadSource(lead: {
  traffic_source?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
}): NormalizedSourceInfo {
  const rawSource = (lead.traffic_source || '').trim();
  const rawUtmSrc = (lead.utm_source || '').trim().toLowerCase();
  const rawMedium = (lead.utm_medium || '').trim().toLowerCase();
  const campaign = (lead.utm_campaign || '').trim();

  // 1. Detect if this lead came from Paid Advertising
  const isPaid = (
    rawSource.toLowerCase().includes('ad') ||
    rawMedium === 'paid' ||
    rawMedium === 'cpc' ||
    rawMedium === 'paid_social' ||
    rawMedium === 'cpm' ||
    rawMedium === 'ppc' ||
    // Real-world Meta campaign ID match (e.g. 120250875755110171)
    (!!campaign && /^\d{10,}$/.test(campaign)) ||
    (rawUtmSrc === 'fb' && !!campaign)
  );

  // 2. Identify the canonical platform
  const s = rawSource.toLowerCase();
  const u = rawUtmSrc;

  if (s.includes('facebook') || s.includes('meta') || s === 'fb' || s.startsWith('fb_') || s.startsWith('fb-') || u === 'fb' || u.includes('facebook') || u.includes('meta')) {
    return {
      platform: 'Facebook',
      platformName: 'Facebook',
      displayName: isPaid ? 'Facebook Ads' : 'Facebook',
      isPaid,
      campaign: campaign || null,
      medium: rawMedium || null,
      sourceCode: lead.utm_source || null,
      badgeStyle: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
      dotColor: 'bg-blue-600',
      textColor: 'text-blue-700',
      bgColor: 'bg-blue-50'
    };
  }

  if (s.includes('tiktok') || s === 'tt' || s.startsWith('tt_') || s.startsWith('tt-') || u.includes('tiktok') || u === 'tt') {
    return {
      platform: 'TikTok',
      platformName: 'TikTok',
      displayName: isPaid ? 'TikTok Ads' : 'TikTok',
      isPaid,
      campaign: campaign || null,
      medium: rawMedium || null,
      sourceCode: lead.utm_source || null,
      badgeStyle: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100',
      dotColor: 'bg-rose-600',
      textColor: 'text-rose-800',
      bgColor: 'bg-rose-50'
    };
  }

  if (s.includes('instagram') || s === 'ig' || s.startsWith('ig_') || s.startsWith('ig-') || u.includes('instagram') || u === 'ig') {
    return {
      platform: 'Instagram',
      platformName: 'Instagram',
      displayName: isPaid ? 'Instagram Ads' : 'Instagram',
      isPaid,
      campaign: campaign || null,
      medium: rawMedium || null,
      sourceCode: lead.utm_source || null,
      badgeStyle: 'bg-pink-50 text-pink-700 border-pink-200 hover:bg-pink-100',
      dotColor: 'bg-pink-600',
      textColor: 'text-pink-700',
      bgColor: 'bg-pink-50'
    };
  }

  if (s.includes('google') || s.includes('adwords') || u.includes('google') || u.includes('gads')) {
    return {
      platform: 'Google',
      platformName: 'Google',
      displayName: isPaid ? 'Google Ads' : 'Google Search',
      isPaid,
      campaign: campaign || null,
      medium: rawMedium || null,
      sourceCode: lead.utm_source || null,
      badgeStyle: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100',
      dotColor: 'bg-amber-600',
      textColor: 'text-amber-800',
      bgColor: 'bg-amber-50'
    };
  }

  if (s.includes('whatsapp') || s === 'wa' || s.startsWith('wa_') || s.startsWith('wa-') || u.includes('whatsapp') || u === 'wa') {
    return {
      platform: 'WhatsApp',
      platformName: 'WhatsApp',
      displayName: 'WhatsApp',
      isPaid: false,
      campaign: campaign || null,
      medium: rawMedium || null,
      sourceCode: lead.utm_source || null,
      badgeStyle: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
      dotColor: 'bg-emerald-600',
      textColor: 'text-emerald-800',
      bgColor: 'bg-emerald-50'
    };
  }

  if (s.includes('youtube') || s === 'yt' || s.startsWith('yt_') || s.startsWith('yt-') || u.includes('youtube') || u === 'yt') {
    return {
      platform: 'YouTube',
      platformName: 'YouTube',
      displayName: isPaid ? 'YouTube Ads' : 'YouTube',
      isPaid,
      campaign: campaign || null,
      medium: rawMedium || null,
      sourceCode: lead.utm_source || null,
      badgeStyle: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100',
      dotColor: 'bg-red-600',
      textColor: 'text-red-700',
      bgColor: 'bg-red-50'
    };
  }

  if (s.includes('direct') || (!rawSource && !rawUtmSrc)) {
    return {
      platform: 'Direct',
      platformName: 'Direct',
      displayName: 'Direct Entry',
      isPaid: false,
      campaign: campaign || null,
      medium: rawMedium || null,
      sourceCode: null,
      badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200',
      dotColor: 'bg-slate-400',
      textColor: 'text-slate-700',
      bgColor: 'bg-slate-100'
    };
  }

  // Any custom or unrecognized source
  const customName = rawSource || rawUtmSrc || 'Other';
  return {
    platform: 'Other',
    platformName: customName,
    displayName: isPaid ? `${customName} (Ad)` : customName,
    isPaid,
    campaign: campaign || null,
    medium: rawMedium || null,
    sourceCode: lead.utm_source || null,
    badgeStyle: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100',
    dotColor: 'bg-purple-600',
    textColor: 'text-purple-700',
    bgColor: 'bg-purple-50'
  };
}
