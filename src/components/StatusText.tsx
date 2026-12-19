import { AlertTriangle, Clock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { RuleSeverity, Verdict } from '../types';
import { verdictLabel } from '../utils/format';

export function VerdictText({ verdict }: { verdict: Verdict }) {
  switch (verdict) {
    case 'scam':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] whitespace-nowrap shrink-0">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {verdictLabel(verdict)}
        </span>
      );
    case 'suspicious':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] whitespace-nowrap shrink-0">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {verdictLabel(verdict)}
        </span>
      );
    case 'safe':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] whitespace-nowrap shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {verdictLabel(verdict)}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {verdictLabel(verdict)}
        </span>
      );
  }
}

export function SeverityText({ severity }: { severity: RuleSeverity }) {
  if (severity === 'high') {
    return (
      <span className="text-xs font-semibold text-[#B91C1C] whitespace-nowrap shrink-0">
        High risk
      </span>
    );
  }
  if (severity === 'medium') {
    return (
      <span className="text-xs font-semibold text-[#B45309] whitespace-nowrap shrink-0">
        Medium risk
      </span>
    );
  }
  return (
    <span className="text-xs font-semibold text-[#475569] whitespace-nowrap shrink-0">
      Low risk
    </span>
  );
}

export function RiskLevelText({ level, score }: { level: 'low' | 'elevated' | 'high'; score: number }) {
  const color =
    level === 'high'
      ? 'text-[#B91C1C]'
      : level === 'elevated'
        ? 'text-[#B45309]'
        : 'text-[#15803D]';
  const label = level === 'high' ? 'High Risk' : level === 'elevated' ? 'Elevated Risk' : 'Low Risk';
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${color}`}>
      {label} ({score}/100)
    </span>
  );
}
