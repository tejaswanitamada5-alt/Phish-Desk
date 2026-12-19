import { QuizResult, ScamReport } from '../types';
import { INITIAL_REPORTS } from '../data/seedData';

const REPORTS_KEY = 'phish_desk_reports_v1';
const QUIZ_BEST_KEY = 'phish_desk_quiz_best_v1';
const SIGHTED_KEY = 'phish_desk_sighted_ids_v1';

export function loadReports(): ScamReport[] {
  try {
    const raw = localStorage.getItem(REPORTS_KEY);
    if (!raw) {
      localStorage.setItem(REPORTS_KEY, JSON.stringify(INITIAL_REPORTS));
      return INITIAL_REPORTS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as ScamReport[];
    }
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
