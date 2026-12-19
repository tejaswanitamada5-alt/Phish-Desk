import { useEffect, useMemo, useState } from 'react';
import { Menu, Shield } from 'lucide-react';
import { AlertBoardView } from './components/AlertBoardView';
import { AwarenessQuizView } from './components/AwarenessQuizView';
import { LinkClustersView } from './components/LinkClustersView';
import { ReportFormView } from './components/ReportFormView';
import { ReviewerQueueView } from './components/ReviewerQueueView';
import { Sidebar } from './components/Sidebar';
import { TrackReportView } from './components/TrackReportView';
import { TrendsDashboardView } from './components/TrendsDashboardView';
import {
  AiAnalysisResult,
  AppView,
  QuizResult,
  ReportCategory,
  ReportChannel,
  ScamReport,
  Verdict,
  WorkspaceRole,
} from './types';
import { buildLinkClusters } from './utils/clustering';
import { generateTrackingId, statusFromVerdict } from './utils/format';
import { analyzeMessageRules } from './utils/scamRules';
import {
  loadBestQuiz,
  loadReports,
  loadSightedIds,
  resetDemoReports,
  saveBestQuiz,
  saveReports,
  saveSightedIds,
} from './utils/storage';
import { normalizeUrl } from './utils/urlNormalize';

const VIEW_LABELS: Record<AppView, string> = {
  alerts: 'Alert Board',
  report: 'Report Message',
  track: 'Track Status',
  clusters: 'Link Groups',
  review: 'Review Queue',
  trends: 'Trend Dashboard',
  quiz: 'Awareness Quiz',
};

export default function App() {
  const [reports, setReports] = useState<ScamReport[]>(() => loadReports());
  const [sightedIds, setSightedIds] = useState<string[]>(() => loadSightedIds());
  const [bestQuiz, setBestQuiz] = useState<QuizResult | null>(() => loadBestQuiz());
  const [activeView, setActiveView] = useState<AppView>('alerts');
  const [role, setRole] = useState<WorkspaceRole>('student');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [highlightedCluster, setHighlightedCluster] = useState<string | null>(null);
  const [focusedReportId, setFocusedReportId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const clusters = useMemo(() => buildLinkClusters(reports), [reports]);
  const pendingCount = useMemo(
    () => reports.filter((r) => r.verdict === 'pending').length,
    [reports]
  );
  const confirmedCount = useMemo(
    () => reports.filter((r) => r.verdict === 'scam').length,
    [reports]
  );

  const persistReports = (next: ScamReport[]) => {
    setReports(next);
    const res = saveReports(next);
    if (!res.ok && res.error) {
      showToast(res.error);
    }
  };

  const handleSubmitReport = (draft: {
    title: string;
    category: ReportCategory;
    channel: ReportChannel;
    sender: string;
    rawLink: string;
    message: string;
    reporterName: string;
    reporterEmail: string;
    anonymous: boolean;
    screenshotDataUrl?: string;
    screenshotName?: string;
    aiAnalysis?: AiAnalysisResult;
  }): ScamReport => {
    const now = new Date().toISOString();
    const { normalizedLink, domain } = normalizeUrl(draft.rawLink);
    const ruleAnalysis = analyzeMessageRules(draft.message, draft.rawLink, draft.sender);
    const newReport: ScamReport = {
      id: generateTrackingId(reports.length),
      title: draft.title,
      category: draft.category,
      channel: draft.channel,
      sender: draft.sender,
      rawLink: draft.rawLink,
      normalizedLink,
      domain,
      message: draft.message,
      reporterName: draft.reporterName,
      reporterEmail: draft.reporterEmail,
      anonymous: draft.anonymous,
      screenshotDataUrl: draft.screenshotDataUrl,
      screenshotName: draft.screenshotName,
      submittedAt: now,
      updatedAt: now,
      status: 'submitted',
      verdict: 'pending',
      reviewerNote: '',
      publicAdvisory: '',
      sightings: 1,
      ruleAnalysis,
      aiAnalysis: draft.aiAnalysis,
    };

    const next = [newReport, ...reports];
    persistReports(next);
    showToast(`Report ${newReport.id} submitted to review queue.`);
    return newReport;
  };

  const handleToggleSighted = (reportId: string) => {
    const already = sightedIds.includes(reportId);
    const nextSighted = already
      ? sightedIds.filter((id) => id !== reportId)
      : [...sightedIds, reportId];
    setSightedIds(nextSighted);
    saveSightedIds(nextSighted);

    const nextReports = reports.map((r) =>
      r.id === reportId
        ? { ...r, sightings: Math.max(0, r.sightings + (already ? -1 : 1)) }
        : r
    );
    persistReports(nextReports);
  };

  const handleIssueVerdict = ({
    reportId,
    verdict,
    reviewerNote,
    publicAdvisory,
    applyToCluster,
  }: {
    reportId: string;
    verdict: Exclude<Verdict, 'pending'>;
    reviewerNote: string;
    publicAdvisory: string;
    applyToCluster: boolean;
  }) => {
    const target = reports.find((r) => r.id === reportId);
    if (!target) return;
    const now = new Date().toISOString();
    const status = statusFromVerdict(verdict);

    let updatedCount = 0;
    const nextReports = reports.map((r) => {
      const sameTarget = r.id === reportId;
      const sameGroup =
        applyToCluster &&
        target.normalizedLink &&
        r.normalizedLink === target.normalizedLink;
      if (!sameTarget && !sameGroup) return r;
      updatedCount += 1;
      return {
        ...r,
        verdict,
        status,
        updatedAt: now,
        reviewedBy: 'Maya Chen, Campus Security Desk',
        reviewerNote: reviewerNote || r.reviewerNote,
        publicAdvisory:
          verdict === 'scam'
            ? publicAdvisory || r.publicAdvisory || 'Do not interact with this sender or link. Verify through official campus channels.'
            : publicAdvisory,
      };
    });

    persistReports(nextReports);
    const verdictWord =
      verdict === 'scam'
        ? 'Confirmed Scam (published to Alert Board)'
        : verdict === 'suspicious'
          ? 'Flagged Suspicious'
          : 'Verified Safe';
    showToast(
      updatedCount > 1
        ? `Updated ${updatedCount} grouped reports to ${verdictWord}.`
        : `Updated ${reportId} to ${verdictWord}.`
    );
  };

  const handleApplyClusterVerdict = (
    normalizedLink: string,
    verdict: Exclude<Verdict, 'pending'>
  ) => {
    const now = new Date().toISOString();
    const status = statusFromVerdict(verdict);
    let count = 0;
    const next = reports.map((r) => {
      if (r.normalizedLink !== normalizedLink) return r;
      count += 1;
      return {
        ...r,
        verdict,
        status,
        updatedAt: now,
        reviewedBy: 'Maya Chen, Campus Security Desk',
        reviewerNote: r.reviewerNote || 'Batch verdict applied to grouped reports sharing this link.',
        publicAdvisory:
          verdict === 'scam'
            ? r.publicAdvisory || 'Confirmed phishing link reported multiple times. Do not click or share.'
            : r.publicAdvisory,
      };
    });
    persistReports(next);
    showToast(`Applied ${verdict} verdict to ${count} grouped reports.`);
  };

  const handleSaveAiAnalysis = (reportId: string, analysis: AiAnalysisResult) => {
    const next = reports.map((r) =>
      r.id === reportId ? { ...r, aiAnalysis: analysis } : r
    );
    persistReports(next);
    showToast('AI analysis attached to report.');
  };

  const handleFinishQuiz = (result: QuizResult) => {
    const best = saveBestQuiz(result);
    setBestQuiz(best);
  };

  const handleResetDemo = () => {
    const fresh = resetDemoReports();
    setReports(fresh);
    setSightedIds([]);
    setFocusedReportId(null);
    setHighlightedCluster(null);
    showToast('Sample campus reports restored.');
  };

  const handleInspectCluster = (normalizedLink: string) => {
    setHighlightedCluster(normalizedLink);
    setActiveView('clusters');
  };

  const handleOpenReportInQueue = (reportId: string) => {
    setFocusedReportId(reportId);
    setActiveView('review');
  };

  const handleTrackReport = (reportId: string) => {
    setFocusedReportId(reportId);
    setActiveView('track');
  };

  return (
    <div className="min-h-screen flex bg-[#F6F7F9] text-[#0F172A]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        role={role}
        onChangeRole={(nextRole) => {
          setRole(nextRole);
          showToast(
            nextRole === 'reviewer'
              ? 'Switched to Reviewer mode.'
              : 'Switched to Student mode.'
          );
        }}
        pendingCount={pendingCount}
        confirmedCount={confirmedCount}
        clusterCount={clusters.filter((c) => c.reportCount > 1).length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean single-line Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E2E6EC] px-4 md:px-8 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#334155] hover:bg-[#F1F3F6]"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="lg:hidden flex items-center gap-1.5 font-display font-bold text-[#0F172A] whitespace-nowrap">
                <Shield className="w-4 h-4" aria-hidden="true" />
                Phish Desk
              </span>
              <span className="hidden lg:inline text-[#64748B] whitespace-nowrap">Phish Desk</span>
              <span className="text-[#CBD2DC]" aria-hidden="true">/</span>
              <span className="font-semibold text-[#0F172A] truncate whitespace-nowrap">
                {VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeView !== 'report' && (
              <button
                type="button"
                onClick={() => setActiveView('report')}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#0F172A] text-white hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0"
              >
                Report Message
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 px-4 py-6 md:px-8 md:py-8 max-w-[1320px] w-full mx-auto">
          {activeView === 'alerts' && (
            <AlertBoardView
              reports={reports}
              clusters={clusters}
              sightedIds={sightedIds}
              onToggleSighted={handleToggleSighted}
              onStartReport={() => setActiveView('report')}
              onInspectCluster={handleInspectCluster}
              onOpenQuiz={() => setActiveView('quiz')}
            />
          )}

          {activeView === 'report' && (
            <ReportFormView
              existingClusters={clusters}
              onSubmitReport={handleSubmitReport}
              onTrackReport={handleTrackReport}
              onInspectCluster={handleInspectCluster}
            />
          )}

          {activeView === 'track' && (
            <TrackReportView
              reports={reports}
              clusters={clusters}
              initialSelectedId={focusedReportId}
            />
          )}

          {activeView === 'clusters' && (
            <LinkClustersView
              clusters={clusters}
              highlightedLink={highlightedCluster}
              role={role}
              onClearHighlight={() => setHighlightedCluster(null)}
              onApplyClusterVerdict={handleApplyClusterVerdict}
              onOpenReportInQueue={handleOpenReportInQueue}
            />
          )}

          {activeView === 'review' && (
            <ReviewerQueueView
              reports={reports}
              clusters={clusters}
              role={role}
              onSwitchToReviewer={() => {
                setRole('reviewer');
                showToast('Switched to Reviewer mode.');
              }}
              initialSelectedId={focusedReportId}
              onIssueVerdict={handleIssueVerdict}
              onSaveAiAnalysis={handleSaveAiAnalysis}
              onInspectCluster={handleInspectCluster}
            />
          )}

          {activeView === 'trends' && (
            <TrendsDashboardView
              reports={reports}
              clusters={clusters}
              onResetDemoData={handleResetDemo}
            />
          )}

          {activeView === 'quiz' && (
            <AwarenessQuizView
              bestResult={bestQuiz}
              onFinishQuiz={handleFinishQuiz}
              onGoToReport={() => setActiveView('report')}
            />
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="px-4 md:px-8 py-5 border-t border-[#E2E6EC] text-xs text-[#64748B] flex flex-wrap items-center justify-between gap-2">
          <span>Phish Desk — Campus Scam Reporting & Awareness Platform</span>
          <span>Reports and quiz progress are stored locally in your browser.</span>
        </footer>
      </div>

      {/* Subtle transient feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
