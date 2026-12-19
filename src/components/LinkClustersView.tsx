import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Link2 } from 'lucide-react';
import { LinkCluster, Verdict, WorkspaceRole } from '../types';
import { formatShortDate } from '../utils/format';
import { RiskLevelText, VerdictText } from './StatusText';

interface LinkClustersViewProps {
  clusters: LinkCluster[];
  highlightedLink: string | null;
  role: WorkspaceRole;
  onClearHighlight: () => void;
  onApplyClusterVerdict: (normalizedLink: string, verdict: Exclude<Verdict, 'pending'>) => void;
  onOpenReportInQueue: (reportId: string) => void;
}

export function LinkClustersView({
  clusters,
  highlightedLink,
  role,
  onClearHighlight,
  onApplyClusterVerdict,
  onOpenReportInQueue,
}: LinkClustersViewProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'duplicates'>('all');
  const [expandedLink, setExpandedLink] = useState<string | null>(highlightedLink);

  useEffect(() => {
    if (highlightedLink) {
      setExpandedLink(highlightedLink);
      setFilterMode('all');
    }
  }, [highlightedLink]);

  const visible =
    filterMode === 'duplicates'
      ? clusters.filter((c) => c.reportCount > 1)
      : clusters;

  const duplicateCount = clusters.filter((c) => c.reportCount > 1).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Grouped Link Clusters
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Reports pointing to the same destination are automatically normalized (stripping tracking tags, <code className="font-mono text-xs">www.</code>, and protocols) so repeat campaigns stand out immediately.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-[#F1F3F6] rounded-lg self-start shrink-0"
          role="group"
          aria-label="Filter link clusters"
        >
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
              filterMode === 'all'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            All Links ({clusters.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('duplicates')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
              filterMode === 'duplicates'
                ? 'bg-white text-[#0F172A] shadow-xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            Duplicate Only ({duplicateCount})
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-6 py-12 text-center">
          <Link2 className="w-8 h-8 text-[#94A3B8] mx-auto mb-3" aria-hidden="true" />
          <p className="text-sm font-medium text-[#0F172A]">No link clusters match this filter</p>
          <p className="text-xs text-[#64748B] mt-1">
            Switch to All Links or submit additional reports containing URLs.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden divide-y divide-[#E2E6EC]">
          {visible.map((cluster) => {
            const expanded = expandedLink === cluster.normalizedLink;
            const isHighlighted = highlightedLink === cluster.normalizedLink;

            return (
              <div
                key={cluster.normalizedLink}
                className={isHighlighted ? 'bg-[#F8FAFF]' : 'bg-white'}
              >
                <div className="p-5 md:px-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B]">
                      <VerdictText verdict={cluster.collectiveVerdict} />
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#0F172A] tabular-nums">
                        {cluster.reportCount} {cluster.reportCount === 1 ? 'report' : 'reports'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{cluster.totalSightings} sightings</span>
                      <span aria-hidden="true">·</span>
                      <span>{cluster.categories.join(', ')}</span>
                      <span aria-hidden="true">·</span>
                      <span>Latest {formatShortDate(cluster.latestAt)}</span>
                    </div>

                    <p className="mt-2 font-mono text-sm font-medium text-[#0F172A] break-all">
                      {cluster.displayDefanged}
                    </p>
                    <div className="mt-1.5 flex items-center gap-3 text-xs text-[#64748B]">
                      <span>Domain: {cluster.domain}</span>
                      <span aria-hidden="true">·</span>
                      <RiskLevelText
                        level={
                          cluster.maxRiskScore >= 50
                            ? 'high'
                            : cluster.maxRiskScore >= 20
                              ? 'elevated'
                              : 'low'
                        }
                        score={cluster.maxRiskScore}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {role === 'reviewer' && (
                      <div className="flex items-center gap-1 pr-2 mr-1 border-r border-[#E2E6EC]">
                        <button
                          type="button"
                          onClick={() => onApplyClusterVerdict(cluster.normalizedLink, 'scam')}
                          className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] whitespace-nowrap"
                        >
                          Mark Scam
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyClusterVerdict(cluster.normalizedLink, 'suspicious')}
                          className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7] whitespace-nowrap"
                        >
                          Suspicious
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyClusterVerdict(cluster.normalizedLink, 'safe')}
                          className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7] whitespace-nowrap"
                        >
                          Safe
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (isHighlighted) onClearHighlight();
                        setExpandedLink(expanded ? null : cluster.normalizedLink);
                      }}
                      aria-expanded={expanded}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E2E6EC] text-[#334155] hover:bg-[#F1F3F6] whitespace-nowrap"
                    >
                      {expanded ? (
                        <>
                          Hide reports
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </>
                      ) : (
                        <>
                          Show reports
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="px-5 md:px-6 pb-5">
                    <div className="border-t border-[#E2E6EC] pt-3 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="text-[#64748B] border-b border-[#E2E6EC]">
                            <th className="py-2 pr-4 font-medium">Tracking ID</th>
                            <th className="py-2 pr-4 font-medium">Title</th>
                            <th className="py-2 pr-4 font-medium">Channel</th>
                            <th className="py-2 pr-4 font-medium">Submitted</th>
                            <th className="py-2 pr-4 font-medium">Verdict</th>
                            <th className="py-2 font-medium text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F3F6]">
                          {cluster.reports.map((rep) => (
                            <tr key={rep.id} className="hover:bg-[#FAFBFD]">
                              <td className="py-2.5 pr-4 font-mono tabular-nums text-[#0F172A] whitespace-nowrap">
                                {rep.id}
                              </td>
                              <td className="py-2.5 pr-4 text-[#0F172A] max-w-xs truncate">
                                {rep.title}
                              </td>
                              <td className="py-2.5 pr-4 text-[#475569] whitespace-nowrap">
                                {rep.channel}
                              </td>
                              <td className="py-2.5 pr-4 text-[#475569] whitespace-nowrap">
                                {formatShortDate(rep.submittedAt)}
                              </td>
                              <td className="py-2.5 pr-4 whitespace-nowrap">
                                <VerdictText verdict={rep.verdict} />
                              </td>
                              <td className="py-2.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => onOpenReportInQueue(rep.id)}
                                  className="font-medium text-[#1D4ED8] hover:underline"
                                >
                                  Inspect
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
