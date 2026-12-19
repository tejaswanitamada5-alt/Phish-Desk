import { LinkCluster, ReportCategory, ScamReport, Verdict } from '../types';
import { defangUrl } from './urlNormalize';

function resolveCollectiveVerdict(reports: ScamReport[]): Verdict {
  if (reports.some((r) => r.verdict === 'scam')) return 'scam';
  if (reports.some((r) => r.verdict === 'suspicious')) return 'suspicious';
  if (reports.length > 0 && reports.every((r) => r.verdict === 'safe')) return 'safe';
  return 'pending';
}

export function buildLinkClusters(reports: ScamReport[]): LinkCluster[] {
  const map = new Map<string, ScamReport[]>();

  for (const report of reports) {
    if (!report.normalizedLink) continue;
    const existing = map.get(report.normalizedLink) ?? [];
    existing.push(report);
    map.set(report.normalizedLink, existing);
  }

  const clusters: LinkCluster[] = [];

  for (const [normalizedLink, group] of map.entries()) {
    const sorted = [...group].sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
    const categories = Array.from(new Set(sorted.map((r) => r.category))) as ReportCategory[];
    const totalSightings = sorted.reduce((sum, r) => sum + r.sightings, 0);
    const earliestAt = sorted[sorted.length - 1].submittedAt;
    const latestAt = sorted[0].submittedAt;
    const maxRiskScore = Math.max(...sorted.map((r) => r.ruleAnalysis.score));

    clusters.push({
      normalizedLink,
      domain: sorted[0].domain,
      displayDefanged: defangUrl(`https://${normalizedLink}`),
      reports: sorted,
      reportCount: sorted.length,
      totalSightings,
      categories,
      earliestAt,
      latestAt,
      collectiveVerdict: resolveCollectiveVerdict(sorted),
      maxRiskScore,
    });
  }

  clusters.sort((a, b) => {
    if (b.reportCount !== a.reportCount) return b.reportCount - a.reportCount;
    return new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime();
  });

  return clusters;
}
