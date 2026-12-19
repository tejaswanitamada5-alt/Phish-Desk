import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Link2,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AiAnalysisResult,
  LinkCluster,
  ReportCategory,
  ReportChannel,
  ScamReport,
} from '../types';
import { compressScreenshot } from '../utils/imageCompress';
import { analyzeMessageRules } from '../utils/scamRules';
import { defangUrl, extractFirstUrl, normalizeUrl } from '../utils/urlNormalize';
import { AiAnalysisPanel } from './AiAnalysisPanel';
import { RiskLevelText, SeverityText, VerdictText } from './StatusText';

interface ReportFormViewProps {
  existingClusters: LinkCluster[];
  onSubmitReport: (draft: {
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
  }) => ScamReport;
  onTrackReport: (id: string) => void;
  onInspectCluster: (normalizedLink: string) => void;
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

export function ReportFormView({
  existingClusters,
  onSubmitReport,
  onTrackReport,
  onInspectCluster,
}: ReportFormViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ReportCategory>('Internship');
  const [channel, setChannel] = useState<ReportChannel>('Email');
  const [sender, setSender] = useState('');
  const [rawLink, setRawLink] = useState('');
  const [message, setMessage] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [reporterName, setReporterName] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | undefined>();
  const [screenshotName, setScreenshotName] = useState<string | undefined>();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const [aiAnalysis, setAiAnalysis] = useState<AiAnalysisResult | undefined>();
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [submittedReport, setSubmittedReport] = useState<ScamReport | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const effectiveLink = rawLink.trim() || extractFirstUrl(message);
  const { normalizedLink } = useMemo(() => normalizeUrl(effectiveLink), [effectiveLink]);

  const matchingCluster = useMemo(() => {
    if (!normalizedLink) return undefined;
    return existingClusters.find((c) => c.normalizedLink === normalizedLink);
  }, [existingClusters, normalizedLink]);

  const liveRuleAnalysis = useMemo(
    () => analyzeMessageRules(message, effectiveLink, sender),
    [message, effectiveLink, sender]
  );

  const canRunAi = Boolean(message.trim() || effectiveLink || screenshotDataUrl);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    try {
      const compressed = await compressScreenshot(file);
      setScreenshotDataUrl(compressed);
      setScreenshotName(file.name);
      setAiAnalysis(undefined);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to attach screenshot.');
    }
  };

  const handleRunAi = async () => {
    if (!canRunAi) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          link: effectiveLink,
          sender,
          category,
          channel,
          screenshotDataUrl,
        }),
      });
      const data = (await resp.json()) as {
        analysis?: AiAnalysisResult;
        analyzedAt?: string;
        error?: string;
      };
      if (!resp.ok || !data.analysis) {
        setAiError(data.error || 'Could not complete AI analysis. Please try again.');
        return;
      }
      setAiAnalysis({ ...data.analysis, analyzedAt: data.analyzedAt });
    } catch {
      setAiError('Network error while contacting the analysis service. Please try again.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!message.trim() && !rawLink.trim() && !screenshotDataUrl) {
      setFormError('Please paste the suspicious message, enter a link, or upload a screenshot.');
      return;
    }

    const finalTitle =
      title.trim() ||
      (category === 'Internship'
        ? 'Suspicious internship message'
        : category === 'Tuition & Fee'
          ? 'Suspicious fee or billing notice'
          : category === 'Scholarship'
            ? 'Suspicious scholarship offer'
            : category === 'Account & IT'
              ? 'Suspicious account or IT alert'
              : 'Suspicious campus message');

    const created = onSubmitReport({
      title: finalTitle,
      category,
      channel,
      sender: sender.trim(),
      rawLink: effectiveLink,
      message: message.trim() || '(Screenshot submitted without pasted text)',
      reporterName: anonymous ? 'Anonymous Student' : reporterName.trim() || 'Student Reporter',
      reporterEmail: anonymous ? '' : reporterEmail.trim(),
      anonymous,
      screenshotDataUrl,
      screenshotName,
      aiAnalysis,
    });
    setSubmittedReport(created);
  };

  const handleReset = () => {
    setTitle('');
    setSender('');
    setRawLink('');
    setMessage('');
    setScreenshotDataUrl(undefined);
    setScreenshotName(undefined);
    setAiAnalysis(undefined);
    setAiError(null);
    setUploadError(null);
    setFormError(null);
    setSubmittedReport(null);
  };

  if (submittedReport) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-[#E2E6EC] rounded-xl p-6 md:p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <h1 className="font-display text-xl font-bold text-[#0F172A]">
              Report submitted for review
            </h1>
            <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
              Your submission has been logged, scanned with our rule-based checks, and placed in the campus review queue. Save your tracking ID to check progress anytime.
            </p>

            <div className="mt-5 p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#64748B]">Tracking ID</p>
                <p className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums">
                  {submittedReport.id}
                </p>
              </div>
              <RiskLevelText
                level={submittedReport.ruleAnalysis.level}
                score={submittedReport.ruleAnalysis.score}
              />
            </div>

            {submittedReport.normalizedLink && (
              <p className="mt-4 text-xs text-[#475569]">
                Normalized link stored safely as{' '}
                <code className="font-mono text-[#0F172A]">
                  {defangUrl(`https://${submittedReport.normalizedLink}`)}
                </code>
                . Any reports with the same link are automatically grouped together.
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onTrackReport(submittedReport.id)}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-[#0F172A] text-white hover:bg-[#1E293B] transition-colors whitespace-nowrap"
              >
                Track This Report
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] hover:bg-[#F1F3F6] transition-colors whitespace-nowrap"
              >
                Submit Another
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          Report a suspicious message or link
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Paste the text, link, or upload a screenshot. Warning signs update live as you type, and matching links are grouped automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Submission Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 bg-white border border-[#E2E6EC] rounded-xl p-5 md:p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="report-category" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Category
              </label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ReportCategory)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-channel" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Where did you receive it?
              </label>
              <select
                id="report-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as ReportChannel)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              >
                {CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="report-title" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Short summary (optional)
            </label>
            <input
              id="report-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="e.g., Remote assistant email asking for laptop deposit"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="report-sender" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Sender email, handle, or phone
              </label>
              <input
                id="report-sender"
                type="text"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                maxLength={200}
                placeholder="e.g., hr-desk@gmail.com"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="report-link" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Suspicious URL (optional)
              </label>
              <input
                id="report-link"
                type="text"
                value={rawLink}
                onChange={(e) => setRawLink(e.target.value)}
                maxLength={500}
                placeholder="https://example-portal.xyz/login"
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] placeholder:text-[#64748B] placeholder:font-sans focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          {matchingCluster && (
            <div className="p-3.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-[#92400E]">
                <Link2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    This link matches {matchingCluster.reportCount}{' '}
                    {matchingCluster.reportCount === 1 ? 'existing report' : 'existing reports'}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span>Current status:</span>
                    <VerdictText verdict={matchingCluster.collectiveVerdict} />
                    <span>· Your report will automatically join this group.</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onInspectCluster(matchingCluster.normalizedLink)}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
              >
                View group
              </button>
            </div>
          )}

          <div>
            <label htmlFor="report-message" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Message content
            </label>
            <textarea
              id="report-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={6}
              maxLength={4000}
              placeholder="Paste the exact email, text message, or chat message here (remove your own passwords or personal ID numbers before submitting)."
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none leading-relaxed"
            />
            <p className="mt-1 text-right text-[11px] text-[#64748B] tabular-nums">
              {message.length} / 4000
            </p>
          </div>

          {/* Screenshot upload */}
          <div>
            <span className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Screenshot upload (optional)
            </span>
            {screenshotDataUrl ? (
              <div className="p-3 rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={screenshotDataUrl}
                    alt="Uploaded screenshot preview"
                    className="w-16 h-16 rounded object-cover border border-[#E2E6EC] bg-white shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#0F172A] truncate">
                      {screenshotName || 'screenshot.jpg'}
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      Compressed and ready to include with rule & AI review.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setScreenshotDataUrl(undefined);
                    setScreenshotName(undefined);
                    setAiAnalysis(undefined);
                    setAiError(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  aria-label="Remove screenshot"
                  className="p-2 rounded-lg text-[#64748B] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  void handleFile(e.dataTransfer.files?.[0]);
                }}
                className={`rounded-lg border border-dashed p-5 text-center transition-colors ${
                  dragging
                    ? 'border-[#1D4ED8] bg-[#EEF2FF]'
                    : 'border-[#CBD2DC] bg-[#F8FAFC] hover:bg-[#F1F3F6]'
                }`}
              >
                <Upload className="w-5 h-5 text-[#64748B] mx-auto mb-2" aria-hidden="true" />
                <p className="text-xs text-[#334155]">
                  Drag and drop a screenshot, or{' '}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-semibold text-[#1D4ED8] hover:underline"
                  >
                    choose a file
                  </button>
                </p>
                <p className="text-[11px] text-[#64748B] mt-1">PNG, JPEG, or WebP up to 8 MB</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleFile(e.target.files?.[0])}
                  className="hidden"
                />
              </div>
            )}
            {uploadError && (
              <p className="mt-1.5 text-xs text-[#B91C1C]" role="alert">
                {uploadError}
              </p>
            )}
          </div>

          {/* Anonymous toggle */}
          <div className="pt-4 border-t border-[#E2E6EC] space-y-3">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="w-4 h-4 rounded border-[#CBD2DC] accent-[#0F172A]"
              />
              <span className="text-sm text-[#0F172A]">Submit anonymously</span>
            </label>

            {!anonymous && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label htmlFor="reporter-name" className="block text-xs font-medium text-[#475569] mb-1">
                    Your name
                  </label>
                  <input
                    id="reporter-name"
                    type="text"
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reporter-email" className="block text-xs font-medium text-[#475569] mb-1">
                    Campus email
                  </label>
                  <input
                    id="reporter-email"
                    type="email"
                    value={reporterEmail}
                    onChange={(e) => setReporterEmail(e.target.value)}
                    placeholder="Optional for follow-up"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {formError && (
            <div role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
              {formError}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-[#CBD2DC] text-[#334155] hover:bg-[#F1F3F6] transition-colors whitespace-nowrap"
            >
              Clear Form
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium rounded-lg bg-[#0F172A] text-white hover:bg-[#1E293B] transition-colors whitespace-nowrap"
            >
              Submit Report
            </button>
          </div>
        </form>

        {/* Live Inspector Column */}
        <div className="xl:col-span-5 space-y-5">
          <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="text-sm font-semibold text-[#0F172A]">Rule-Based Warning Signs</h2>
              {(message.trim() || effectiveLink || sender.trim()) && (
                <RiskLevelText
                  level={liveRuleAnalysis.level}
                  score={liveRuleAnalysis.score}
                />
              )}
            </div>

            {!message.trim() && !effectiveLink && !sender.trim() ? (
              <p className="text-xs leading-relaxed text-[#64748B]">
                Start pasting a message, link, or sender address to see automatic red-flag checks covering payment requests, urgency traps, lookalike domains, free email impersonation, and shortened URLs.
              </p>
            ) : liveRuleAnalysis.signs.length === 0 ? (
              <div className="flex items-start gap-2.5 text-xs text-[#15803D] pt-1">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">
                  No rule-based warning signs triggered yet. That does not guarantee a message is safe—always verify unexpected requests through an official campus portal.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#F1F3F6]">
                {liveRuleAnalysis.signs.map((sign) => (
                  <li key={sign.id} className="py-3 first:pt-1 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                        <AlertTriangle
                          className={`w-3.5 h-3.5 shrink-0 ${
                            sign.severity === 'high'
                              ? 'text-[#B91C1C]'
                              : sign.severity === 'medium'
                                ? 'text-[#B45309]'
                                : 'text-[#64748B]'
                          }`}
                          aria-hidden="true"
                        />
                        {sign.title}
                      </span>
                      <SeverityText severity={sign.severity} />
                    </div>
                    <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                      {sign.explanation}
                    </p>
                    {sign.matches.length > 0 && (
                      <p className="mt-1.5 text-[11px] font-mono text-[#334155]">
                        Matched: {sign.matches.slice(0, 3).join(', ')}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <AiAnalysisPanel
            analysis={aiAnalysis}
            loading={aiLoading}
            error={aiError}
            onRun={() => void handleRunAi()}
            canRun={canRunAi}
          />
        </div>
      </div>
    </div>
  );
}
