import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, Search } from 'lucide-react';
import { LinkCluster, ScamReport } from '../types';
import { formatShortDate, statusLabel } from '../utils/format';
import { defangUrl } from '../utils/urlNormalize';
import { RiskLevelText, SeverityText, VerdictText } from './StatusText';

interface TrackReportViewProps {
  reports: ScamReport[];
  clusters: LinkCluster[];
  initialSelectedId: string | null;
}

function getTimelineStage(report: ScamReport): number {
  if (report.verdict !== 'pending') return 4;
  if (report.status === 'under_review') return 3;
  return 2; // Rule check completes immediately upon submission
}

export function TrackReportView({
  reports,
  clusters,
  initialSelectedId,
}: TrackReportViewProps) {
  const [queryText, setQueryText] = useState(initialSelectedId || '');
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId || reports[0]?.id || ''
  );

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      setQueryText(initialSelectedId);
    }
  }, [initialSelectedId]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const sorted = [...reports].sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
    if (!q) return sorted;
    return sorted.filter(
      (r) =>
        r.id.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.domain.toLowerCase().includes(q)
    );
  }, [reports, queryText]);

  const activeReport =
    reports.find((r) => r.id === selectedId) || filtered[0] || null;

  const clusterForActive = useMemo(() => {
    if (!activeReport?.normalizedLink) return undefined;
    return clusters.find((c) => c.normalizedLink === activeReport.normalizedLink);
  }, [activeReport, clusters]);

  const stage = activeReport ? getTimelineStage(activeReport) : 0;
  const steps = [
    { num: 1, label: 'Submitted' },
    { num: 2, label: 'Rule Check Done' },
    { num: 3, label: 'Under Review' },
    { num: 4, label: 'Verdict Issued' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          Track Report Status
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Look up any submission by tracking ID to follow review progress, warning signs, and reviewer notes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Search & Report List */}
        <div className="lg:col-span-5 bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E2E6EC]">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Enter Tracking ID (e.g., PD-2026-0107)"
                aria-label="Search by tracking ID"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] text-[#0F172A] placeholder:text-[#64748B] focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="p-6 text-xs text-[#64748B] text-center">
              No reports matched “{queryText}”.
            </p>
          ) : (
            <ul className="divide-y divide-[#E2E6EC] max-h-[560px] overflow-y-auto">
              {filtered.map((rep) => {
                const isSelected = activeReport?.id === rep.id;
                return (
                  <li key={rep.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(rep.id)}
                      className={`w-full text-left px-4 py-3.5 transition-colors ${
                        isSelected ? 'bg-[#EEF2FF]' : 'hover:bg-[#FAFBFD]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                          {rep.id}
                        </span>
                        <VerdictText verdict={rep.verdict} />
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#0F172A] truncate">
                        {rep.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        {rep.category} · {formatShortDate(rep.submittedAt)}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Selected Report Status Details */}
        <div className="lg:col-span-7 bg-white border border-[#E2E6EC] rounded-xl p-5 md:p-6">
          {!activeReport ? (
            <p className="text-sm text-[#64748B] text-center py-10">
              Select a report on the left to inspect its status timeline.
            </p>
          ) : (
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B]">
                  <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                    {activeReport.id}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeReport.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeReport.channel}</span>
                  <span aria-hidden="true">·</span>
                  <span>Submitted {formatShortDate(activeReport.submittedAt)}</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-[#0F172A]">
                  {activeReport.title}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="text-[#475569]">
                    Status: <strong className="text-[#0F172A]">{statusLabel(activeReport.status)}</strong>
                  </span>
                  <VerdictText verdict={activeReport.verdict} />
                  <RiskLevelText
                    level={activeReport.ruleAnalysis.level}
                    score={activeReport.ruleAnalysis.score}
                  />
                </div>
              </div>

              {/* 4-Step Progress Tracker */}
              <div className="py-4 border-y border-[#E2E6EC]">
                <ol className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {steps.map((s) => {
                    const done = stage >= s.num;
                    return (
                      <li key={s.num} className="flex items-center gap-2">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#CBD2DC] shrink-0" aria-hidden="true" />
                        )}
                        <span
                          className={`text-xs font-medium ${
                            done ? 'text-[#0F172A]' : 'text-[#64748B]'
                          }`}
                        >
                          {s.label}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Reviewer Decision */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#0F172A]">Reviewer Notes</h3>
                <p className="text-sm text-[#334155] leading-relaxed">
                  {activeReport.reviewerNote ||
                    'This report is in the queue. A campus reviewer will verify the message and update its status shortly.'}
                </p>
                {activeReport.publicAdvisory && (
                  <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E6EC] rounded-lg p-3 leading-relaxed">
                    <strong className="text-[#0F172A]">Public advisory: </strong>
                    {activeReport.publicAdvisory}
                  </p>
                )}
              </div>

              {activeReport.rawLink && (
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-[#0F172A]">Neutralized link</p>
                  <code className="font-mono text-[#B91C1C] bg-[#FEF2F2] px-2 py-1 rounded inline-block break-all">
                    {defangUrl(activeReport.rawLink)}
                  </code>
                  {clusterForActive && clusterForActive.reportCount > 1 && (
                    <p className="text-[#64748B] pt-0.5 tabular-nums">
                      Grouped with {clusterForActive.reportCount - 1} other{' '}
                      {clusterForActive.reportCount - 1 === 1 ? 'report' : 'reports'} sharing this same link.
                    </p>
                  )}
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold text-[#0F172A] mb-1.5">Submitted message</h3>
                <p className="text-xs leading-relaxed text-[#334155] bg-[#F8FAFC] border border-[#E2E6EC] rounded-lg p-3.5 whitespace-pre-wrap">
                  {activeReport.message}
                </p>
              </div>

              {activeReport.screenshotDataUrl && (
                <div>
                  <h3 className="text-xs font-semibold text-[#0F172A] mb-1.5">Screenshot evidence</h3>
                  <img
                    src={activeReport.screenshotDataUrl}
                    alt={`Uploaded screenshot for ${activeReport.id}`}
                    referrerPolicy="no-referrer"
                    className="max-h-60 rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] object-contain"
                  />
                </div>
              )}

              {activeReport.ruleAnalysis.signs.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#0F172A] mb-2">
                    Detected warning signs ({activeReport.ruleAnalysis.signs.length})
                  </h3>
                  <ul className="divide-y divide-[#F1F3F6]">
                    {activeReport.ruleAnalysis.signs.map((sign) => (
                      <li key={sign.id} className="py-2 first:pt-0 flex items-baseline justify-between gap-3">
                        <span className="text-xs text-[#334155]">{sign.title}</span>
                        <SeverityText severity={sign.severity} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeReport.aiAnalysis && (
                <div className="pt-4 border-t border-[#E2E6EC] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#0F172A]">AI-Assisted Analysis</h3>
                    <VerdictText verdict={activeReport.aiAnalysis.suggestedVerdict} />
                  </div>
                  <p className="text-xs leading-relaxed text-[#334155]">
                    {activeReport.aiAnalysis.summary}
                  </p>
                  {activeReport.aiAnalysis.tactics.length > 0 && (
                    <p className="text-xs text-[#64748B]">
                      <strong className="text-[#0F172A]">Tactics:</strong>{' '}
                      {activeReport.aiAnalysis.tactics.join(' · ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
