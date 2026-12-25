import type { LeadSubmission } from '../lib/supabase';

/**
 * Normalizes and extracts numerical reference ID from user queries.
 * Supports:
 * - "596"
 * - "#596"
 * - "ref: #596", "Ref: #596", "REF: #596"
 * - "ref:596", "ref:#596"
 * - "ref #596", "Ref #596"
 * - "ref 596", "Ref 596"
 * - "ref596"
 * - "id: 596", "id #596", "id 596"
 * - "application #596", "app #596"
 */
export function extractRefNumber(query: string): string | null {
  if (!query) return null;
  const trimmed = query.trim();

  // Pure digits: e.g. "596"
  if (/^\d+$/.test(trimmed)) {
    return trimmed;
  }

  // Hash prefix: e.g. "#596"
  const hashMatch = trimmed.match(/^#(\d+)$/);
  if (hashMatch) return hashMatch[1];

  // Ref / ID / App prefixes with optional colons, hashes, spaces
  const refMatch = trimmed.match(/^(?:ref|id|application|app)\s*[:.]?\s*#?\s*(\d+)$/i);
  if (refMatch) return refMatch[1];

  // Embedded Ref # pattern: e.g. "Ref: #596" or "reference #596"
  const embeddedMatch = trimmed.match(/(?:ref|reference|id)\s*[:.]?\s*#?\s*(\d+)/i);
  if (embeddedMatch) return embeddedMatch[1];

  return null;
}

/**
 * Formats a lead ID into a standard reference string: "Ref: #596"
 */
export function formatRefId(id: string | number | undefined | null): string {
  if (id === undefined || id === null || id === '') return 'Ref: #—';
  return `Ref: #${id}`;
}

/**
 * Checks whether a candidate matches a search query across:
 * 1. Reference number (all permutations & variations)
 * 2. Full Name / First Name / Last Name
 * 3. Phone & WhatsApp numbers (ignoring spaces, dashes, parentheses, + prefix)
 * 4. Email address
 * 5. NIC (National Identity Card)
 * 6. Job Category / Trade
 * 7. City / District / Address
 * 8. Status
 * 9. Preferred countries / Target country
 */
export function matchesCandidateQuery(lead: LeadSubmission, rawQuery: string): boolean {
  if (!rawQuery) return true;
  const q = rawQuery.toLowerCase().trim();
  const idStr = String(lead.id || '');

  // 1. Ref Number checks
  const extractedRef = extractRefNumber(rawQuery);
  if (extractedRef) {
    if (idStr === extractedRef || idStr.includes(extractedRef)) {
      return true;
    }
  }

  // Exact & substring variations of Ref formatting
  if (idStr === q) return true;
  if (`#${idStr}` === q || `#${idStr}`.includes(q)) return true;
  if (`ref: #${idStr}`.toLowerCase().includes(q)) return true;
  if (`ref #${idStr}`.toLowerCase().includes(q)) return true;
  if (`ref ${idStr}`.toLowerCase().includes(q)) return true;
  if (`ref:${idStr}`.toLowerCase().includes(q)) return true;
  if (`ref#${idStr}`.toLowerCase().includes(q)) return true;
  if (idStr.includes(q)) return true;

  // 2. Candidate Name
  const fullName = `${lead.first_name || ''} ${lead.last_name || ''}`.toLowerCase();
  if (fullName.includes(q)) return true;
  if ((lead.first_name || '').toLowerCase().includes(q)) return true;
  if ((lead.last_name || '').toLowerCase().includes(q)) return true;

  // 3. Phone & WhatsApp numbers (neutralize spaces, +, dashes)
  const cleanQueryPhone = q.replace(/[\s+\-()]/g, '');
  const cleanPhone = (lead.phone || '').replace(/[\s+\-()]/g, '');
  const cleanWA = (lead.whatsapp || '').replace(/[\s+\-()]/g, '');
  if (cleanPhone && cleanQueryPhone && cleanPhone.includes(cleanQueryPhone)) return true;
  if (cleanWA && cleanQueryPhone && cleanWA.includes(cleanQueryPhone)) return true;
  if ((lead.phone || '').includes(q)) return true;
  if ((lead.whatsapp || '').includes(q)) return true;

  // 4. Email
  if ((lead.email || '').toLowerCase().includes(q)) return true;

  // 5. NIC
  if ((lead.nic || '').toLowerCase().includes(q)) return true;

  // 6. Job Category / Role
  if ((lead.job_category || '').toLowerCase().includes(q)) return true;

  // 7. City / District / Address
  if ((lead.city || '').toLowerCase().includes(q)) return true;
  if ((lead.district || '').toLowerCase().includes(q)) return true;
  if ((lead.address || '').toLowerCase().includes(q)) return true;

  // 8. Status
  if ((lead.status || '').toLowerCase().includes(q)) return true;

  // 9. Countries
  if (lead.preferred_countries && lead.preferred_countries.some(c => c.toLowerCase().includes(q))) return true;
  if ((lead.target_country || '').toLowerCase().includes(q)) return true;

  return false;
}

/**
 * Calculates a match relevance score to rank exact Ref matches and closer hits at the top.
 */
export function getCandidateMatchScore(lead: LeadSubmission, rawQuery: string): number {
  if (!rawQuery) return 0;
  const q = rawQuery.toLowerCase().trim();
  const idStr = String(lead.id || '');
  const extractedRef = extractRefNumber(rawQuery);

  // Exact Ref number match -> Highest Priority
  if (extractedRef && idStr === extractedRef) return 100;
  if (idStr === q || `#${idStr}` === q || `ref: #${idStr}`.toLowerCase() === q) return 100;

  // Ref starts with or contains
  if (extractedRef && idStr.startsWith(extractedRef)) return 90;
  if (idStr.startsWith(q)) return 85;
  if (idStr.includes(q)) return 80;

  // Exact Name match
  const fullName = `${lead.first_name || ''} ${lead.last_name || ''}`.toLowerCase();
  if (fullName === q) return 75;
  if (fullName.startsWith(q)) return 70;
  if (fullName.includes(q)) return 60;

  // Phone / WhatsApp exact or start
  const cleanQueryPhone = q.replace(/[\s+\-()]/g, '');
  const cleanPhone = (lead.phone || '').replace(/[\s+\-()]/g, '');
  if (cleanQueryPhone && cleanPhone === cleanQueryPhone) return 55;
  if (cleanQueryPhone && cleanPhone.includes(cleanQueryPhone)) return 50;

  return 10;
}
