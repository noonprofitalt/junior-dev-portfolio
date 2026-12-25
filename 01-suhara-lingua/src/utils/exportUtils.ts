import type { LeadSubmission } from '../lib/supabase';
import { normalizeLeadSource } from './trafficTracker';

/**
 * Flattens multi-line strings, collapses redundant whitespace,
 * and strips leading/trailing commas so table rows in Excel and Google Sheets
 * never stretch vertically or break across multiple rows.
 */
export function cleanText(raw?: string | null, fallback = '—'): string {
  if (!raw) return fallback;
  const flattened = String(raw)
    .replace(/[\r\n]+/g, ', ')
    .replace(/\s+,/g, ',')
    .replace(/,\s*,+/g, ', ')
    .replace(/\s+/g, ' ')
    .replace(/^[, ]+|[, ]+$/g, '')
    .trim();
  return flattened || fallback;
}

/**
 * Cleans multi-line addresses into a neat single-line format.
 */
export function cleanAddress(raw?: string | null): string {
  return cleanText(raw, '—');
}

/**
 * Formats phone numbers with standard spacing (e.g. "07X XXX XXXX")
 * so Excel preserves leading zeros without dropping them or misinterpreting them as raw numbers.
 * Also neutralizes international prefixes so Excel never interprets them as formulas (+).
 */
export function formatPhone(raw?: string | null): string {
  if (!raw) return '—';
  let cleaned = String(raw).replace(/LK::/gi, '').replace(/[^\d+]/g, '').trim();

  // Normalize common Sri Lankan phone prefixes to standard local 0
  if (cleaned.startsWith('0094')) {
    cleaned = '0' + cleaned.slice(4);
  } else if (cleaned.startsWith('+94')) {
    cleaned = '0' + cleaned.slice(3);
  } else if (cleaned.startsWith('94') && cleaned.length === 11 && cleaned[2] === '7') {
    cleaned = '0' + cleaned.slice(2);
  } else if (cleaned.startsWith('+107')) {
    cleaned = '07' + cleaned.slice(4);
  }

  // Format standard Sri Lanka 10-digit phone: 07XXXXXXXX or 0XXXXXXXXX -> 0XX XXX XXXX
  if (/^0[1-9]\d{8}$/.test(cleaned)) {
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6)}`;
  }

  // Format 9-digit phone missing leading 0 (e.g. 771234567 -> 077 123 4567)
  if (/^[1-9]\d{8}$/.test(cleaned) && cleaned.startsWith('7')) {
    return `0${cleaned.slice(0, 2)} ${cleaned.slice(2, 5)} ${cleaned.slice(5)}`;
  }

  // International phone: format as (+CC) ... to prevent Excel formula execution on leading +
  if (cleaned.startsWith('+')) {
    const digits = cleaned.slice(1);
    if (digits.length >= 7) {
      return `(+${digits.slice(0, 3)}) ${digits.slice(3)}`;
    }
  }

  return cleanText(raw, '—');
}

/**
 * Cleans district text (e.g. "Colombo / කොළඹ" -> "Colombo")
 */
export function cleanDistrict(raw?: string | null): string {
  if (!raw) return '—';
  const parts = String(raw).split('/');
  return cleanText(parts[0].trim() || String(raw).trim(), '—');
}

/**
 * Formats dates into clear, professional format (e.g. "26 Sep 2026")
 */
export function formatDate(raw?: string | null): string {
  if (!raw) return '—';
  try {
    const d = new Date(raw);
    if (isNaN(d.getTime())) return cleanText(raw, '—');
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return '—';
  }
}

/**
 * Formats date and time for scheduled interviews (e.g. "30 Sep 2026, 10:30 AM")
 */
export function formatDateTime(raw?: string | null): string {
  if (!raw) return '—';
  try {
    const d = new Date(raw);
    if (isNaN(d.getTime())) return cleanText(raw, '—');
    const datePart = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const timePart = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    return `${datePart}, ${timePart}`;
  } catch {
    return '—';
  }
}

/**
 * Properly escapes fields according to RFC 4180 CSV standard
 * and prevents CSV formula injection (=, +, -, @).
 */
export function escapeCSV(val: unknown): string {
  if (val === null || val === undefined) return '""';
  let str = String(val).trim();
  if (str === '') return '""';
  // Neutralize potential CSV formula triggers
  if (/^[=+\-@]/.test(str)) {
    str = "'" + str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export const exportLeadsToCSV = (leads: LeadSubmission[]) => {
  if (leads.length === 0) return;

  // Clean, professional, and orderly non-techy headers
  const headers = [
    'Reference Number (Ref #)',
    'Candidate Name',
    'Gender',
    'Age',
    'Contact Number',
    'WhatsApp Number',
    'Email Address',
    'District',
    'Residential Address',
    'Job Category',
    'Target Countries',
    'Education Level',
    'Passport Status',
    'Work Experience',
    'Lead Source',
    'Marketing Campaign',
    'Application Status',
    'Interview Schedule',
    'Application Date'
  ];

  const rows = leads.map(l => {
    const norm = normalizeLeadSource(l);
    const fullName = cleanText(`${(l.first_name || '').trim()} ${(l.last_name || '').trim()}`, '—');
    const targetCountries = cleanText(
      l.preferred_countries && l.preferred_countries.length > 0
        ? l.preferred_countries.join(', ')
        : (l.target_country ? l.target_country.replace(/;\s*/g, ', ') : ''),
      'Open to All'
    );
    const displaySource = norm.platform === 'Other' && norm.platformName ? norm.platformName : norm.platform;

    return [
      escapeCSV(l.id),
      escapeCSV(fullName),
      escapeCSV(cleanText(l.gender, '—')),
      escapeCSV(l.age ? String(l.age) : '—'),
      escapeCSV(formatPhone(l.phone)),
      escapeCSV(formatPhone(l.whatsapp || l.phone)),
      escapeCSV(cleanText(l.email, '—')),
      escapeCSV(cleanDistrict(l.city || l.district)),
      escapeCSV(cleanAddress(l.address)),
      escapeCSV(cleanText(l.job_category, 'General Application')),
      escapeCSV(targetCountries),
      escapeCSV(cleanText(l.education, 'Not Specified')),
      escapeCSV(l.has_passport ? 'Passport Ready' : 'No Passport'),
      escapeCSV(l.has_experience ? 'Experienced' : 'First-time Applicant'),
      escapeCSV(displaySource),
      escapeCSV(cleanText(l.utm_campaign, '—')),
      escapeCSV(cleanText(l.status, 'New')),
      escapeCSV(l.interview_date ? formatDateTime(l.interview_date) : '—'),
      escapeCSV(formatDate(l.created_at))
    ];
  });

  const csvContent = [
    headers.map(h => escapeCSV(h)).join(','),
    ...rows.map(row => row.join(','))
  ].join('\r\n');

  // Prepend UTF-8 BOM so Excel opens Sinhala, Tamil, and special characters cleanly without garbling
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Suhara_Candidates_Report_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
