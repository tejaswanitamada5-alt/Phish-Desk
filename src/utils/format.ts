import { ReportStatus, Verdict } from '../types';

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unknown date';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatShortDate(iso);
}

export function verdictLabel(verdict: Verdict): string {
  switch (verdict) {
    case 'scam':
      return 'Confirmed Scam';
    case 'suspicious':
      return 'Suspicious';
    case 'safe':
      return 'Verified Safe';
    default:
      return 'Pending Review';
  }
}

export function statusLabel(status: ReportStatus): string {
  switch (status) {
    case 'submitted':
      return 'Submitted';
    case 'under_review':
      return 'Under Review';
    case 'verified_safe':
      return 'Verified Safe';
    case 'flagged_suspicious':
      return 'Flagged Suspicious';
    case 'confirmed_scam':
      return 'Confirmed Scam';
  }
}

export function statusFromVerdict(verdict: Verdict): ReportStatus {
  switch (verdict) {
    case 'scam':
      return 'confirmed_scam';
    case 'suspicious':
      return 'flagged_suspicious';
    case 'safe':
      return 'verified_safe';
    default:
      return 'under_review';
  }
}

export function generateTrackingId(existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = String(existingCount + 41).padStart(4, '0');
  const rand = Math.floor(10 + Math.random() * 89);
  return `PD-${year}-${seq}${rand}`;
}
