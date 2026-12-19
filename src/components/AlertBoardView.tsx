import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  Link2,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { LinkCluster, ReportCategory, ScamReport } from '../types';
import { formatRelativeDate, formatShortDate } from '../utils/format';
import { defangUrl } from '../utils/urlNormalize';
import { RiskLevelText, SeverityText, VerdictText } from './StatusText';

interface AlertBoardViewProps {
  reports: ScamReport[];
  clusters: LinkCluster[];
  sightedIds: string[];
  onToggleSighted: (reportId: string) => void;
  onStartReport: () => void;
  onInspectCluster: (normalizedLink: string) => void;
  onOpenQuiz: () => void;
}

const CATEGORIES: Array<'All' | ReportCategory> = [
  'All',
  'Internship',
  'Tuition & Fee',
  'Scholarship',
  'Account & IT',
  'Other',
];

const HERO_BANNER = '/src/assets/images/campus_desk_banner_1797655789387.jpg';

export function AlertBoardView({
  reports,
  clusters,
  sightedIds,
  onToggleSighted,
  onStartReport,
  onInspectCluster,
  onOpenQuiz,
}: AlertBoardViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | ReportCategory>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState(false);

  const confirmedScams = useMemo(
    () =>
      reports
        .filter((r) => r.verdict === 'scam')
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [reports]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return confirmedScams.filter((r) => {
      if (category !== 'All' && r.category !== category) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.message.toLowerCase().includes(q) ||
        r.domain.toLowerCase().includes(q) ||
        r.sender.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
      );
    });
  }, [confirmedScams, category, search]);

  const clusterLookup = useMemo(() => {
    const map = new Map<string, LinkCluster>();
    for (const c of clusters) map.set(c.normalizedLink, c);
    return map;
  }, [clusters]);

  const totalSightings = useMemo(
    () => confirmedScams.reduce((sum, r) => sum + r.sightings, 0),
    [confirmedScams]
  );
  const pendingCount = useMemo(
    () => reports.filter((r) => r.verdict === 'pending').length,
    [reports]
  );
  const duplicateClusters = useMemo(
    () => clusters.filter((c) => c.reportCount > 1).length,
    [clusters]
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
      return;
    } catch {
      // Fallback for sandboxed iframes where Clipboard API is blocked
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (copied) {
        setCopiedId(id);
        window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
      }
    } catch {
      // Ignore copy failure gracefully
    }
  };

  return (
    <div className="space-y-6">
      {/* Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-xl border border-[#E2E6EC] bg-[#0F172A]">
        {!bannerError ? (
          <img
            src={HERO_BANNER}
            alt="Modern university library atrium and study desk"
            referrerPolicy="no-referrer"
            onError={() => setBannerError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        ) : (
          <div
            className="absolute inset-0 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#334155]"
            aria-hidden="true"
          />
        )}
        <div
          className="relative bg-gradient-to-r from-[#0F172A]/95 via-[#0F172A]/82 to-[#0F172A]/45 px-6 py-8 md:px-10 md:py-11"
        >
          <div className="max-w-2xl">
            <h1 className="font-display text-2xl md:text-4xl font-bold tracking-tight text-white leading-tight">
              Public Campus Scam Alert Board
            </h1>
            <p className="mt-3 text-sm md:text-[15px] leading-relaxed text-[#E2E8F0] max-w-xl">
              Confirmed fake internships, tuition holds, and scholarship scams reported by students and reviewed before broadcast. All suspicious links are neutralized as plain text so they cannot be opened accidentally.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartReport}
                className="px-4 py-2.5 text-sm font-medium rounded-lg bg-white text-[#0F172A] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
              >
                Report Suspicious Message
              </button>
              <button
                type="button"
                onClick={onOpenQuiz}
                className="px-4 py-2.5 text-sm font-medium rounded-lg border border-white/30 text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                Take Awareness Quiz
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-column KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Alert summary">
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-[#64748B]">Confirmed Scams</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {confirmedScams.length}
          </p>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-[#64748B]">Student Sightings</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {totalSightings}
          </p>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-[#64748B]">Duplicate Link Groups</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {duplicateClusters}
          </p>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-[#64748B]">Awaiting Review</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {pendingCount}
          </p>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="p-4 md:p-5 border-b border-[#E2E6EC] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search alerts by keyword, sender, domain, or ID..."
              aria-label="Search confirmed scam alerts"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] text-[#0F172A] placeholder:text-[#64748B] focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-[#F1F3F6] rounded-lg overflow-x-auto"
            role="group"
            aria-label="Filter by category"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  category === cat
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Alert rows */}
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <ShieldAlert className="w-8 h-8 text-[#94A3B8] mx-auto mb-3" aria-hidden="true" />
            <p className="text-sm font-medium text-[#0F172A]">No matching scam alerts</p>
            <p className="text-xs text-[#64748B] mt-1">
              Try clearing your filters or submit a new suspicious message for review.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E2E6EC]">
            {filtered.map((report) => {
              const expanded = expandedId === report.id;
              const cluster = report.normalizedLink
                ? clusterLookup.get(report.normalizedLink)
                : undefined;
              const defanged = report.rawLink ? defangUrl(report.rawLink) : '';
              const hasSighted = sightedIds.includes(report.id);

              return (
                <li key={report.id} className="transition-colors hover:bg-[#FAFBFD]">
                  <div className="p-5 md:px-6">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {/* Quiet inline metadata line (no pills) */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B]">
                          <VerdictText verdict={report.verdict} />
                          <span aria-hidden="true">·</span>
                          <span>{report.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{report.channel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{report.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>Updated {formatRelativeDate(report.updatedAt)}</span>
                        </div>

                        <h2 className="mt-2 text-[16px] font-semibold text-[#0F172A] leading-snug">
                          {report.title}
                        </h2>

                        {report.publicAdvisory && (
                          <p className="mt-1.5 text-sm text-[#334155] leading-relaxed max-w-3xl">
                            {report.publicAdvisory}
                          </p>
                        )}

                        {defanged && (
                          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                            <span className="text-[#64748B]">Neutralized link:</span>
                            <code className="font-mono text-[#B91C1C] bg-[#FEF2F2] px-2 py-0.5 rounded break-all">
                              {defanged}
                            </code>
                            <button
                              type="button"
                              onClick={() => handleCopy(report.id, defanged)}
                              className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0F172A] whitespace-nowrap"
                            >
                              {copiedId === report.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  Copy safe text
                                </>
                              )}
                            </button>
                            {cluster && cluster.reportCount > 1 && (
                              <button
                                type="button"
                                onClick={() => onInspectCluster(cluster.normalizedLink)}
                                className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                              >
                                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                                {cluster.reportCount} grouped reports
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0 pt-1 md:pt-0">
                        <button
                          type="button"
                          onClick={() => onToggleSighted(report.id)}
                          aria-pressed={hasSighted}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                            hasSighted
                              ? 'border-[#1D4ED8] bg-[#EEF2FF] text-[#1D4ED8]'
                              : 'border-[#E2E6EC] bg-white text-[#334155] hover:bg-[#F1F3F6]'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          {hasSighted ? 'Reported seen' : 'I saw this'} · {report.sightings}
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : report.id)}
                          aria-expanded={expanded}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E6EC] bg-white text-[#334155] hover:bg-[#F1F3F6] transition-colors whitespace-nowrap shrink-0"
                        >
                          {expanded ? (
                            <>
                              Hide details
                              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </>
                          ) : (
                            <>
                              Warning signs
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Expanded details */}
                    {expanded && (
                      <div className="mt-5 pt-5 border-t border-[#E2E6EC] grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <div>
                            <p className="text-xs font-semibold text-[#0F172A] mb-1">
                              Reported message excerpt
                            </p>
                            <p className="text-xs leading-relaxed text-[#334155] bg-[#F8FAFC] border border-[#E2E6EC] rounded-lg p-3.5 whitespace-pre-wrap">
                              {report.message}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B]">
                            <span>
                              <strong className="font-medium text-[#0F172A]">Sender:</strong>{' '}
                              {report.sender || 'Not provided'}
                            </span>
                            <span>
                              <strong className="font-medium text-[#0F172A]">Reported:</strong>{' '}
                              {formatShortDate(report.submittedAt)}
                            </span>
                            {report.reviewedBy && (
                              <span>
                                <strong className="font-medium text-[#0F172A]">Reviewer:</strong>{' '}
                                {report.reviewedBy}
                              </span>
                            )}
                          </div>
                          {report.screenshotDataUrl && (
                            <div>
                              <p className="text-xs font-semibold text-[#0F172A] mb-1.5">
                                Attached screenshot
                              </p>
                              <img
                                src={report.screenshotDataUrl}
                                alt={`Screenshot for report ${report.id}`}
                                referrerPolicy="no-referrer"
                                className="max-h-64 rounded-lg border border-[#E2E6EC] object-contain bg-[#F8FAFC]"
                              />
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-semibold text-[#0F172A]">
                              Rule-based warning signs ({report.ruleAnalysis.signs.length})
                            </p>
                            <RiskLevelText
                              level={report.ruleAnalysis.level}
                              score={report.ruleAnalysis.score}
                            />
                          </div>
                          <ul className="divide-y divide-[#F1F3F6]">
                            {report.ruleAnalysis.signs.map((sign) => (
                              <li key={sign.id} className="py-2.5 first:pt-0">
                                <div className="flex items-baseline justify-between gap-3">
                                  <span className="text-xs font-semibold text-[#0F172A]">
                                    {sign.title}
                                  </span>
                                  <SeverityText severity={sign.severity} />
                                </div>
                                <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                                  {sign.explanation}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
