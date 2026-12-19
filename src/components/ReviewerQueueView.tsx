import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Link2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  AiAnalysisResult,
  LinkCluster,
  ScamReport,
  Verdict,
  WorkspaceRole,
} from '../types';
import { formatRelativeDate, formatShortDate } from '../utils/format';
import { defangUrl } from '../utils/urlNormalize';
import { AiAnalysisPanel } from './AiAnalysisPanel';
import { RiskLevelText, SeverityText, VerdictText } from './StatusText';

interface ReviewerQueueViewProps {
  reports: ScamReport[];
  clusters: LinkCluster[];
  role: WorkspaceRole;
  onSwitchToReviewer: () => void;
  initialSelectedId: string | null;
  onIssueVerdict: (params: {
    reportId: string;
    verdict: Exclude<Verdict, 'pending'>;
    reviewerNote: string;
    publicAdvisory: string;
    applyToCluster: boolean;
  }) => void;
  onSaveAiAnalysis: (reportId: string, analysis: AiAnalysisResult) => void;
  onInspectCluster: (normalizedLink: string) => void;
}

const REVIEWER_AVATAR = '/src/assets/images/reviewer_avatar_1797655789816.jpg';

const FILTERS: Array<{ id: 'all' | Verdict; label: string }> = [
  { id: 'pending', label: 'Pending' },
  { id: 'all', label: 'All Reports' },
  { id: 'scam', label: 'Scam' },
  { id: 'suspicious', label: 'Suspicious' },
  { id: 'safe', label: 'Safe' },
];

export function ReviewerQueueView({
  reports,
  clusters,
  role,
  onSwitchToReviewer,
  initialSelectedId,
  onIssueVerdict,
  onSaveAiAnalysis,
  onInspectCluster,
}: ReviewerQueueViewProps) {
  const [filter, setFilter] = useState<'all' | Verdict>(
    initialSelectedId ? 'all' : 'pending'
  );
  const [selectedId, setSelectedId] = useState<string>(initialSelectedId || '');
  const [noteDraft, setNoteDraft] = useState('');
  const [advisoryDraft, setAdvisoryDraft] = useState('');
  const [applyToCluster, setApplyToCluster] = useState(true);
  const [avatarError, setAvatarError] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const filteredReports = useMemo(() => {
    const sorted = [...reports].sort((a, b) => {
      if (a.verdict === 'pending' && b.verdict !== 'pending') return -1;
      if (a.verdict !== 'pending' && b.verdict === 'pending') return 1;
      return b.ruleAnalysis.score - a.ruleAnalysis.score;
    });
    if (filter === 'all') return sorted;
    return sorted.filter((r) => r.verdict === filter);
  }, [reports, filter]);

  const activeReport = useMemo(() => {
    if (selectedId) {
      const match = filteredReports.find((r) => r.id === selectedId) || reports.find((r) => r.id === selectedId);
      if (match) return match;
    }
    return filteredReports[0] || null;
  }, [selectedId, filteredReports, reports]);

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      setFilter('all');
    }
  }, [initialSelectedId]);

  useEffect(() => {
    setNoteDraft(activeReport?.reviewerNote || '');
    setAdvisoryDraft(activeReport?.publicAdvisory || '');
    setAiError(null);
  }, [activeReport?.id]);

  const clusterForActive = useMemo(() => {
    if (!activeReport?.normalizedLink) return undefined;
    return clusters.find((c) => c.normalizedLink === activeReport.normalizedLink);
  }, [activeReport, clusters]);

  const handleRunAi = async () => {
    if (!activeReport) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: activeReport.message,
          link: activeReport.rawLink,
          sender: activeReport.sender,
          category: activeReport.category,
          channel: activeReport.channel,
          screenshotDataUrl: activeReport.screenshotDataUrl,
        }),
      });
      const data = (await resp.json()) as {
        analysis?: AiAnalysisResult;
        analyzedAt?: string;
        error?: string;
      };
      if (!resp.ok || !data.analysis) {
        setAiError(data.error || 'Unable to run AI analysis right now.');
        return;
      }
      onSaveAiAnalysis(activeReport.id, { ...data.analysis, analyzedAt: data.analyzedAt });
    } catch {
      setAiError('Network error while contacting the analysis service.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleVerdict = (verdict: Exclude<Verdict, 'pending'>) => {
    if (!activeReport) return;
    onIssueVerdict({
      reportId: activeReport.id,
      verdict,
      reviewerNote: noteDraft.trim(),
      publicAdvisory: advisoryDraft.trim(),
      applyToCluster: Boolean(
        applyToCluster && clusterForActive && clusterForActive.reportCount > 1
      ),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header with reviewer profile */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Reviewer Triage Queue
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Inspect student submissions, verify rule-based and AI cues, and issue Safe, Suspicious, or Scam verdicts.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!avatarError ? (
            <img
              src={REVIEWER_AVATAR}
              alt="Maya Chen, Campus Security Analyst"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-10 h-10 rounded-full object-cover border border-[#E2E6EC]"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-semibold">
              MC
            </div>
          )}
          <div className="text-xs leading-snug">
            <p className="font-semibold text-[#0F172A]">Maya Chen</p>
            <p className="text-[#64748B]">Campus Security Desk</p>
          </div>
        </div>
      </div>

      {role !== 'reviewer' && (
        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#334155]">
            You are currently browsing in <strong>Student</strong> mode. Switch to Reviewer mode to issue verdicts and publish scam alerts.
          </p>
          <button
            type="button"
            onClick={onSwitchToReviewer}
            className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#0F172A] text-white hover:bg-[#1E293B] whitespace-nowrap"
          >
            Enable Reviewer Mode
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div
        className="inline-flex items-center gap-1 p-1 bg-[#F1F3F6] rounded-lg overflow-x-auto max-w-full"
        role="group"
        aria-label="Filter queue by verdict"
      >
        {FILTERS.map((f) => {
          const count =
            f.id === 'all'
              ? reports.length
              : reports.filter((r) => r.verdict === f.id).length;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
                filter === f.id
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {f.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Master-Detail Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-4 bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
          {filteredReports.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[#0F172A]">Queue is clear</p>
              <p className="text-xs text-[#64748B] mt-1">
                No reports currently have this status.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E6EC] max-h-[680px] overflow-y-auto">
              {filteredReports.map((rep) => {
                const selected = activeReport?.id === rep.id;
                return (
                  <li key={rep.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(rep.id)}
                      className={`w-full text-left p-4 transition-colors ${
                        selected ? 'bg-[#EEF2FF]' : 'hover:bg-[#FAFBFD]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                          {rep.id}
                        </span>
                        <span className="text-[#64748B]">{formatRelativeDate(rep.submittedAt)}</span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#0F172A] line-clamp-1">
                        {rep.title}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <VerdictText verdict={rep.verdict} />
                        <RiskLevelText
                          level={rep.ruleAnalysis.level}
                          score={rep.ruleAnalysis.score}
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="xl:col-span-8 space-y-5">
          {!activeReport ? (
            <div className="bg-white border border-[#E2E6EC] rounded-xl p-10 text-center text-sm text-[#64748B]">
              Select a report from the queue to inspect evidence and issue a verdict.
            </div>
          ) : (
            <>
              <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 md:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B]">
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
                  </div>
                  <VerdictText verdict={activeReport.verdict} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-3 border-t border-[#E2E6EC]">
                  <div>
                    <span className="text-[#64748B]">Sender: </span>
                    <span className="text-[#0F172A] font-medium">
                      {activeReport.sender || 'Not provided'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B]">Reporter: </span>
                    <span className="text-[#0F172A] font-medium">
                      {activeReport.anonymous ? 'Anonymous Student' : activeReport.reporterName}
                    </span>
                  </div>
                </div>

                {activeReport.rawLink && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#F8FAFC] border border-[#E2E6EC] rounded-lg px-3.5 py-2.5">
                    <div className="min-w-0">
                      <span className="text-[#64748B] mr-2">Neutralized link:</span>
                      <code className="font-mono text-[#B91C1C] break-all">
                        {defangUrl(activeReport.rawLink)}
                      </code>
                    </div>
                    {clusterForActive && clusterForActive.reportCount > 1 && (
                      <button
                        type="button"
                        onClick={() => onInspectCluster(clusterForActive.normalizedLink)}
                        className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
                      >
                        <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {clusterForActive.reportCount} grouped reports
                      </button>
                    )}
                  </div>
                )}

                <div>
                  <h3 className="text-xs font-semibold text-[#0F172A] mb-1.5">Submitted message</h3>
                  <p className="text-sm leading-relaxed text-[#1E293B] bg-[#F8FAFC] border border-[#E2E6EC] rounded-lg p-4 whitespace-pre-wrap">
                    {activeReport.message}
                  </p>
                </div>

                {activeReport.screenshotDataUrl && (
                  <div>
                    <h3 className="text-xs font-semibold text-[#0F172A] mb-1.5">Uploaded screenshot</h3>
                    <img
                      src={activeReport.screenshotDataUrl}
                      alt={`Screenshot for ${activeReport.id}`}
                      referrerPolicy="no-referrer"
                      className="max-h-72 rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] object-contain"
                    />
                  </div>
                )}

                {/* Rule-based findings */}
                <div className="pt-4 border-t border-[#E2E6EC]">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-semibold text-[#0F172A]">
                      Rule-based warning signs ({activeReport.ruleAnalysis.signs.length})
                    </h3>
                    <RiskLevelText
                      level={activeReport.ruleAnalysis.level}
                      score={activeReport.ruleAnalysis.score}
                    />
                  </div>
                  {activeReport.ruleAnalysis.signs.length === 0 ? (
                    <p className="text-xs text-[#64748B]">No automated rule flags triggered.</p>
                  ) : (
                    <ul className="divide-y divide-[#F1F3F6]">
                      {activeReport.ruleAnalysis.signs.map((sign) => (
                        <li key={sign.id} className="py-2.5 first:pt-0">
                          <div className="flex items-baseline justify-between gap-2">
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
                  )}
                </div>

                {/* Verdict Controls */}
                <div className="pt-5 border-t border-[#E2E6EC] space-y-4">
                  <h3 className="text-sm font-semibold text-[#0F172A]">Issue Reviewer Verdict</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reviewer-note" className="block text-xs font-medium text-[#475569] mb-1">
                        Internal / tracking note
                      </label>
                      <textarea
                        id="reviewer-note"
                        rows={3}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        disabled={role !== 'reviewer'}
                        placeholder="Summarize why this message is safe, suspicious, or a confirmed scam..."
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] disabled:bg-[#F8FAFC] disabled:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="public-advisory" className="block text-xs font-medium text-[#475569] mb-1">
                        Public alert board advisory (shown when marked Scam)
                      </label>
                      <textarea
                        id="public-advisory"
                        rows={3}
                        value={advisoryDraft}
                        onChange={(e) => setAdvisoryDraft(e.target.value)}
                        disabled={role !== 'reviewer'}
                        placeholder="Tell students what to avoid or how to verify safely..."
                        className="w-full px-3 py-2 text-xs rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] disabled:bg-[#F8FAFC] disabled:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>

                  {clusterForActive && clusterForActive.reportCount > 1 && (
                    <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyToCluster}
                        onChange={(e) => setApplyToCluster(e.target.checked)}
                        disabled={role !== 'reviewer'}
                        className="w-4 h-4 rounded border-[#CBD2DC] accent-[#0F172A]"
                      />
                      Apply this verdict to all {clusterForActive.reportCount} reports sharing this normalized link
                    </label>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={role !== 'reviewer'}
                      onClick={() => handleVerdict('scam')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                      Confirm Scam & Alert
                    </button>
                    <button
                      type="button"
                      disabled={role !== 'reviewer'}
                      onClick={() => handleVerdict('suspicious')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-[#F59E0B] bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      Mark Suspicious
                    </button>
                    <button
                      type="button"
                      disabled={role !== 'reviewer'}
                      onClick={() => handleVerdict('safe')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-[#16A34A] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Verify Safe
                    </button>
                  </div>
                </div>
              </div>

              <AiAnalysisPanel
                analysis={activeReport.aiAnalysis}
                loading={aiLoading}
                error={aiError}
                onRun={() => void handleRunAi()}
                canRun={Boolean(
                  activeReport.message || activeReport.rawLink || activeReport.screenshotDataUrl
                )}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
