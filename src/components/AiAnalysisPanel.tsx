import { Loader2, RefreshCw } from 'lucide-react';
import { AiAnalysisResult } from '../types';
import { VerdictText } from './StatusText';

interface AiAnalysisPanelProps {
  analysis?: AiAnalysisResult;
  loading: boolean;
  error: string | null;
  onRun: () => void;
  canRun: boolean;
  compact?: boolean;
}

export function AiAnalysisPanel({
  analysis,
  loading,
  error,
  onRun,
  canRun,
  compact = false,
}: AiAnalysisPanelProps) {
  return (
    <div className={`border border-[#E2E6EC] rounded-xl bg-white ${compact ? 'p-4' : 'p-5'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">AI-Assisted Analysis</h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Evaluates message wording, URL structure, and attached screenshots without visiting links.
          </p>
        </div>
        <button
          type="button"
          onClick={onRun}
          disabled={loading || !canRun}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#CBD2DC] bg-white text-[#0F172A] hover:bg-[#F1F3F6] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              Analyzing...
            </>
          ) : analysis ? (
            <>
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Re-run Analysis
            </>
          ) : (
            'Analyze with AI'
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]"
        >
          {error}
        </div>
      )}

      {!loading && !analysis && !error && (
        <p className="text-xs text-[#64748B] pt-2 border-t border-[#E2E6EC]">
          {canRun
            ? 'Run an on-demand second opinion to compare against the rule-based warning signs.'
            : 'Add a message, link, or screenshot first to run AI analysis.'}
        </p>
      )}

      {analysis && (
        <div className="mt-3 pt-3 border-t border-[#E2E6EC] space-y-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="text-[#64748B]">Suggested verdict:</span>
            <VerdictText verdict={analysis.suggestedVerdict} />
            <span className="text-[#CBD2DC]" aria-hidden="true">·</span>
            <span className="text-[#475569] capitalize">
              {analysis.confidence} confidence
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[#0F172A]">{analysis.summary}</p>

          {analysis.tactics.length > 0 && (
            <div className="text-xs text-[#475569]">
              <span className="font-semibold text-[#0F172A] mr-2">Observed tactics:</span>
              {analysis.tactics.join(' · ')}
            </div>
          )}

          {analysis.explanations.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0F172A]">Key findings</p>
              <ul className="space-y-2">
                {analysis.explanations.map((item, idx) => (
                  <li
                    key={`${item.signal}-${idx}`}
                    className="text-xs leading-relaxed text-[#334155] pb-2 border-b border-[#F1F3F6] last:border-b-0 last:pb-0"
                  >
                    <span className="font-semibold text-[#0F172A]">{item.signal}: </span>
                    {item.detail}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {analysis.recommendedActions.length > 0 && (
            <div className="pt-2 border-t border-[#F1F3F6]">
              <p className="text-xs font-semibold text-[#0F172A] mb-1.5">Recommended next steps</p>
              <ul className="list-disc pl-4 space-y-1 text-xs text-[#334155]">
                {analysis.recommendedActions.map((act, idx) => (
                  <li key={idx}>{act}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
