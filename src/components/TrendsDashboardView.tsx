import { useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { LinkCluster, ReportCategory, ReportChannel, ScamReport } from '../types';

interface TrendsDashboardViewProps {
  reports: ScamReport[];
  clusters: LinkCluster[];
  onResetDemoData: () => void;
}

const CATEGORIES: ReportCategory[] = [
  'Internship',
  'Tuition & Fee',
  'Scholarship',
  'Account & IT',
  'Other',
];

const CHANNELS: ReportChannel[] = [
  'Email',
  'SMS / Text',
  'WhatsApp / Chat',
  'Social Media',
  'Poster / QR',
];

export function TrendsDashboardView({
  reports,
  clusters,
  onResetDemoData,
}: TrendsDashboardViewProps) {
  const stats = useMemo(() => {
    const confirmed = reports.filter((r) => r.verdict === 'scam').length;
    const suspicious = reports.filter((r) => r.verdict === 'suspicious').length;
    const safe = reports.filter((r) => r.verdict === 'safe').length;
    const pending = reports.filter((r) => r.verdict === 'pending').length;
    const sightings = reports.reduce((sum, r) => sum + r.sightings, 0);
    const avgRisk =
      reports.length > 0
        ? Math.round(reports.reduce((sum, r) => sum + r.ruleAnalysis.score, 0) / reports.length)
        : 0;
    return { confirmed, suspicious, safe, pending, sightings, avgRisk };
  }, [reports]);

  const toLocalDateKey = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // 10-day timeline counts using local calendar dates
  const timeline = useMemo(() => {
    const days: Array<{ key: string; label: string; scam: number; other: number }> = [];
    const now = new Date();
    for (let i = 9; i >= 0; i--) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const key = toLocalDateKey(d);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      days.push({ key, label, scam: 0, other: 0 });
    }
    const indexMap = new Map(days.map((d, idx) => [d.key, idx]));
    for (const r of reports) {
      const parsed = new Date(r.submittedAt);
      if (Number.isNaN(parsed.getTime())) continue;
      const key = toLocalDateKey(parsed);
      const idx = indexMap.get(key);
      if (idx !== undefined) {
        if (r.verdict === 'scam') days[idx].scam += 1;
        else days[idx].other += 1;
      }
    }
    const maxVal = Math.max(1, ...days.map((d) => d.scam + d.other));
    return { days, maxVal };
  }, [reports]);

  const byCategory = useMemo(() => {
    const counts = new Map<ReportCategory, { total: number; scam: number }>();
    for (const c of CATEGORIES) counts.set(c, { total: 0, scam: 0 });
    for (const r of reports) {
      const entry = counts.get(r.category) ?? { total: 0, scam: 0 };
      entry.total += 1;
      if (r.verdict === 'scam') entry.scam += 1;
      counts.set(r.category, entry);
    }
    const rows = CATEGORIES.map((c) => ({
      name: c,
      total: counts.get(c)?.total ?? 0,
      scam: counts.get(c)?.scam ?? 0,
    })).sort((a, b) => b.total - a.total);
    const maxTotal = Math.max(1, ...rows.map((r) => r.total));
    return { rows, maxTotal };
  }, [reports]);

  const byChannel = useMemo(() => {
    const counts = new Map<ReportChannel, number>();
    for (const ch of CHANNELS) counts.set(ch, 0);
    for (const r of reports) {
      counts.set(r.channel, (counts.get(r.channel) ?? 0) + 1);
    }
    const rows = CHANNELS.map((ch) => ({
      name: ch,
      count: counts.get(ch) ?? 0,
    })).sort((a, b) => b.count - a.count);
    const maxCount = Math.max(1, ...rows.map((r) => r.count));
    return { rows, maxCount };
  }, [reports]);

  const topSigns = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of reports) {
      for (const s of r.ruleAnalysis.signs) {
        map.set(s.title, (map.get(s.title) ?? 0) + 1);
      }
    }
    const rows = Array.from(map.entries())
      .map(([title, count]) => ({ title, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    const maxCount = Math.max(1, ...rows.map((r) => r.count));
    return { rows, maxCount };
  }, [reports]);

  const duplicateLinks = clusters.filter((c) => c.reportCount > 1).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Campus Scam Trend Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Live breakdown of submitted reports, repeated warning signs, delivery channels, and verdict outcomes.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDemoData}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#CBD2DC] bg-white text-[#334155] hover:bg-[#F1F3F6] whitespace-nowrap self-start"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Sample Data
        </button>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Trend metrics">
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-[#64748B]">Total Reports</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {reports.length}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {stats.sightings} total student sightings
          </p>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-[#64748B]">Confirmed Scam Rate</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#B91C1C] tabular-nums">
            {reports.length > 0 ? Math.round((stats.confirmed / reports.length) * 100) : 0}%
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {stats.confirmed} scam · {stats.suspicious} suspicious · {stats.safe} safe
          </p>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-[#64748B]">Repeated Link Campaigns</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {duplicateLinks}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            Across {clusters.length} unique URLs
          </p>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-5 py-4">
          <p className="text-xs font-medium text-[#64748B]">Average Rule Risk Score</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {stats.avgRisk}/100
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {stats.pending} pending review
          </p>
        </div>
      </section>

      {/* 10-Day Bar Chart */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Report Volume (Last 10 Days)
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Daily submissions grouped by confirmed scams versus other reports.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#B91C1C]" aria-hidden="true" />
              Confirmed Scam
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#1D4ED8]" aria-hidden="true" />
              Other / Pending
            </span>
          </div>
        </div>

        <div className="grid grid-cols-10 gap-2 sm:gap-3 items-end h-44 pt-4 border-b border-[#E2E6EC]">
          {timeline.days.map((d) => {
            const total = d.scam + d.other;
            const totalPct = Math.round((total / timeline.maxVal) * 100);
            const scamPct = total > 0 ? Math.round((d.scam / total) * 100) : 0;
            return (
              <div key={d.key} className="flex flex-col items-center justify-end h-full gap-1.5">
                <span className="text-[11px] font-mono tabular-nums text-[#475569]">
                  {total > 0 ? total : ''}
                </span>
                <div
                  className="w-full max-w-[36px] rounded-t-sm overflow-hidden flex flex-col justify-end bg-[#F1F3F6]"
                  style={{ height: total > 0 ? `${Math.max(12, Math.round(totalPct * 0.84))}%` : '2px' }}
                  title={`${d.label}: ${d.scam} confirmed scams, ${d.other} other`}
                >
                  {d.other > 0 && (
                    <div
                      className="w-full bg-[#1D4ED8]"
                      style={{ height: `${100 - scamPct}%` }}
                    />
                  )}
                  {d.scam > 0 && (
                    <div
                      className="w-full bg-[#B91C1C]"
                      style={{ height: `${scamPct}%` }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-10 gap-2 sm:gap-3 mt-2">
          {timeline.days.map((d) => (
            <span
              key={`${d.key}-lbl`}
              className="text-[10px] sm:text-[11px] text-[#64748B] text-center truncate"
            >
              {d.label}
            </span>
          ))}
        </div>
      </section>

      {/* Secondary Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E2E6EC] rounded-xl p-5 md:p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">Reports by Category</h2>
          <ul className="space-y-3.5">
            {byCategory.rows.map((row) => (
              <li key={row.name}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-[#0F172A]">{row.name}</span>
                  <span className="font-mono tabular-nums text-[#475569]">
                    {row.total} total · {row.scam} scam
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#F1F3F6] overflow-hidden flex">
                  <div
                    className="h-full bg-[#B91C1C]"
                    style={{ width: `${(row.scam / byCategory.maxTotal) * 100}%` }}
                  />
                  <div
                    className="h-full bg-[#94A3B8]"
                    style={{
                      width: `${((row.total - row.scam) / byCategory.maxTotal) * 100}%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-[#E2E6EC] rounded-xl p-5 md:p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">Reports by Delivery Channel</h2>
          <ul className="space-y-3.5">
            {byChannel.rows.map((row) => (
              <li key={row.name}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-[#0F172A]">{row.name}</span>
                  <span className="font-mono tabular-nums text-[#475569]">
                    {row.count}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#F1F3F6] overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] rounded-full"
                    style={{ width: `${(row.count / byChannel.maxCount) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Top Triggered Rule Signs */}
      <section className="bg-white border border-[#E2E6EC] rounded-xl p-5 md:p-6">
        <h2 className="text-sm font-semibold text-[#0F172A] mb-4">
          Most Frequently Triggered Warning Signs
        </h2>
        {topSigns.rows.length === 0 ? (
          <p className="text-xs text-[#64748B]">No warning signs recorded yet.</p>
        ) : (
          <ul className="space-y-3">
            {topSigns.rows.map((row) => (
              <li key={row.title} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <span className="sm:col-span-5 text-xs font-medium text-[#334155]">
                  {row.title}
                </span>
                <div className="sm:col-span-6 h-2.5 rounded-full bg-[#F1F3F6] overflow-hidden">
                  <div
                    className="h-full bg-[#0F172A] rounded-full"
                    style={{ width: `${(row.count / topSigns.maxCount) * 100}%` }}
                  />
                </div>
                <span className="sm:col-span-1 text-right text-xs font-mono tabular-nums text-[#475569]">
                  {row.count}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
