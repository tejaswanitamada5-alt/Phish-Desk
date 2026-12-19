import { QuizResult, ScamReport } from '../types';
import { INITIAL_REPORTS } from '../data/seedData';
import { analyzeMessageRules } from './scamRules';
import { normalizeUrl } from './urlNormalize';

const REPORTS_KEY = 'phish_desk_reports_v1';
const QUIZ_BEST_KEY = 'phish_desk_quiz_best_v1';
const SIGHTED_KEY = 'phish_desk_sighted_ids_v1';

function sanitizeStoredReport(raw: unknown): ScamReport | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<ScamReport>;
  if (typeof r.id !== 'string' || typeof r.title !== 'string' || typeof r.message !== 'string') {
    return null;
  }
  const rawLink = typeof r.rawLink === 'string' ? r.rawLink : '';
  const sender = typeof r.sender === 'string' ? r.sender : '';
  const { normalizedLink, domain } = normalizeUrl(rawLink);
  const ruleAnalysis =
    r.ruleAnalysis &&
    typeof r.ruleAnalysis.score === 'number' &&
    Array.isArray(r.ruleAnalysis.signs)
      ? r.ruleAnalysis
      : analyzeMessageRules(r.message, rawLink, sender);

  const verdict =
    r.verdict === 'scam' || r.verdict === 'suspicious' || r.verdict === 'safe' || r.verdict === 'pending'
      ? r.verdict
      : 'pending';

  return {
    id: r.id,
    title: r.title,
    category: r.category ?? 'Other',
    channel: r.channel ?? 'Email',
    sender,
    rawLink,
    normalizedLink: typeof r.normalizedLink === 'string' ? r.normalizedLink : normalizedLink,
    domain: typeof r.domain === 'string' ? r.domain : domain,
    message: r.message,
    reporterName: typeof r.reporterName === 'string' ? r.reporterName : 'Anonymous Student',
    reporterEmail: typeof r.reporterEmail === 'string' ? r.reporterEmail : '',
    anonymous: Boolean(r.anonymous),
    screenshotDataUrl: typeof r.screenshotDataUrl === 'string' ? r.screenshotDataUrl : undefined,
    screenshotName: typeof r.screenshotName === 'string' ? r.screenshotName : undefined,
    submittedAt: typeof r.submittedAt === 'string' ? r.submittedAt : new Date().toISOString(),
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString(),
    status: r.status ?? 'submitted',
    verdict,
    reviewerNote: typeof r.reviewerNote === 'string' ? r.reviewerNote : '',
    publicAdvisory: typeof r.publicAdvisory === 'string' ? r.publicAdvisory : '',
    reviewedBy: typeof r.reviewedBy === 'string' ? r.reviewedBy : undefined,
    sightings: typeof r.sightings === 'number' && Number.isFinite(r.sightings) ? r.sightings : 1,
    ruleAnalysis,
    aiAnalysis: r.aiAnalysis,
  };
}

export function loadReports(): ScamReport[] {
  try {
    const raw = localStorage.getItem(REPORTS_KEY);
    if (!raw) {
      localStorage.setItem(REPORTS_KEY, JSON.stringify(INITIAL_REPORTS));
      return INITIAL_REPORTS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = parsed
        .map(sanitizeStoredReport)
        .filter((item): item is ScamReport => item !== null);
      if (cleaned.length > 0) return cleaned;
    }
    localStorage.setItem(REPORTS_KEY, JSON.stringify(INITIAL_REPORTS));
    return INITIAL_REPORTS;
  } catch {
    return INITIAL_REPORTS;
  }
}

export function saveReports(reports: ScamReport[]): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Browser storage is full. Try removing older large screenshots before saving.',
    };
  }
}

export function resetDemoReports(): ScamReport[] {
  try {
    localStorage.setItem(REPORTS_KEY, JSON.stringify(INITIAL_REPORTS));
    localStorage.removeItem(SIGHTED_KEY);
  } catch {
    // Ignore storage errors on reset
  }
  return INITIAL_REPORTS;
}

export function loadSightedIds(): string[] {
  try {
    const raw = localStorage.getItem(SIGHTED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function saveSightedIds(ids: string[]): void {
  try {
    localStorage.setItem(SIGHTED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadBestQuiz(): QuizResult | null {
  try {
    const raw = localStorage.getItem(QUIZ_BEST_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as QuizResult;
  } catch {
    return null;
  }
}

export function saveBestQuiz(result: QuizResult): QuizResult {
  const existing = loadBestQuiz();
  if (!existing || result.score >= existing.score) {
    try {
      localStorage.setItem(QUIZ_BEST_KEY, JSON.stringify(result));
    } catch {
      // Ignore storage errors
    }
    return result;
  }
  return existing;
}
