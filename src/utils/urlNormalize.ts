const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'ref',
  'source',
  'mc_cid',
  'mc_eid',
]);

/**
 * Extracts the first HTTP/HTTPS or bare domain URL from text if the user didn't paste one separately.
 */
export function extractFirstUrl(text: string): string {
  const match = text.match(/https?:\/\/[^\s<>"')]+|www\.[^\s<>"')]+/i);
  if (!match) return '';
  return match[0].replace(/[.,;!?]+$/, '');
}

/**
 * Extracts all URLs from a text block for rule inspection.
 */
export function extractAllUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s<>"')]+|www\.[^\s<>"')]+/gi) ?? [];
  return Array.from(new Set(matches.map((m) => m.replace(/[.,;!?]+$/, ''))));
}

/**
 * Normalizes a submitted link so duplicate reports pointing to the same destination group cleanly.
 * Never throws on malformed user-pasted URLs.
 */
export function normalizeUrl(raw: string): { normalizedLink: string; domain: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { normalizedLink: '', domain: '' };
  }

  // Strip common defanged syntax users might paste (hxxps, [.])
  const cleaned = trimmed
    .replace(/^hxxps?:\/\//i, (m) => m.toLowerCase().replace('hxxp', 'http'))
    .replace(/\[\.\]/g, '.');

  if (/\s/.test(cleaned) || !cleaned.includes('.')) {
    return { normalizedLink: '', domain: '' };
  }

  const candidate = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;

  try {
    const parsed = new URL(candidate);
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { normalizedLink: '', domain: '' };
    }
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let pathname = parsed.pathname.toLowerCase().replace(/\/+$/, '');
    if (pathname === '/') pathname = '';

    const params = new URLSearchParams();
    parsed.searchParams.forEach((value, key) => {
      const k = key.toLowerCase();
      if (!TRACKING_PARAMS.has(k)) {
        params.append(k, value);
      }
    });
    params.sort();
    const query = params.toString();

    return {
      normalizedLink: `${hostname}${pathname}${query ? `?${query}` : ''}`,
      domain: hostname,
    };
  } catch {
    const fallback = cleaned
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/\/+$/, '')
      .trim();
    const domainPart = (fallback.split(/[/?#]/)[0] || '').trim();
    if (!domainPart.includes('.')) {
      return { normalizedLink: '', domain: '' };
    }
    return { normalizedLink: fallback, domain: domainPart };
  }
}

/**
 * Defangs a URL for safe plain-text display so students cannot accidentally click a phishing link.
 */
export function defangUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  return trimmed
    .replace(/^https:\/\//i, 'hxxps://')
    .replace(/^http:\/\//i, 'hxxp://')
    .replace(/\./g, '[.]');
}
