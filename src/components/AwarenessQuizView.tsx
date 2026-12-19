import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { QUIZ_QUESTIONS } from '../data/seedData';
import { QuizResult } from '../types';

interface AwarenessQuizViewProps {
  bestResult: QuizResult | null;
  onFinishQuiz: (result: QuizResult) => void;
  onGoToReport: () => void;
}

const QUIZ_BANNER = '/src/assets/images/scam_quiz_study_1797655790093.jpg';

function rotatedOptions(options: string[], seedIndex: number): string[] {
  if (options.length <= 1) return options;
  const shift = (seedIndex * 2 + 1) % options.length;
  return [...options.slice(shift), ...options.slice(0, shift)];
}

export function AwarenessQuizView({
  bestResult,
  onFinishQuiz,
  onGoToReport,
}: AwarenessQuizViewProps) {
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedVerdict, setSelectedVerdict] = useState<'safe' | 'scam' | null>(null);
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [imageError, setImageError] = useState(false);

  const q = QUIZ_QUESTIONS[currentIndex];
  const displayOptions = useMemo(
    () => rotatedOptions(q.redFlagOptions, currentIndex),
    [q.redFlagOptions, currentIndex]
  );
  const isCorrect =
    selectedVerdict === q.correctAnswer && selectedReason === q.primaryRedFlag;

  const handleCheck = () => {
    if (!selectedVerdict || !selectedReason || answered) return;
    setAnswered(true);
    if (selectedVerdict === q.correctAnswer && selectedReason === q.primaryRedFlag) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < QUIZ_QUESTIONS.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedVerdict(null);
      setSelectedReason(null);
      setAnswered(false);
    } else {
      const finalScore = score;
      onFinishQuiz({
        score: finalScore,
        total: QUIZ_QUESTIONS.length,
        completedAt: new Date().toISOString(),
      });
      setFinished(true);
    }
  };

  const handleRestart = () => {
    setStarted(true);
    setCurrentIndex(0);
    setSelectedVerdict(null);
    setSelectedReason(null);
    setAnswered(false);
    setScore(0);
    setFinished(false);
  };

  if (!started) {
    return (
      <div className="max-w-3xl mx-auto bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="relative h-52 bg-[#E2E6EC] overflow-hidden">
          {!imageError ? (
            <img
              src={QUIZ_BANNER}
              alt="Minimalist student study table with smartphone and notebook"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#0F172A] to-[#334155]" />
          )}
        </div>
        <div className="p-6 md:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">
              Campus Scam Awareness Quiz
            </h1>
            {bestResult && (
              <span className="text-xs font-medium text-[#475569] tabular-nums">
                Best score: {bestResult.score}/{bestResult.total}
              </span>
            )}
          </div>
          <p className="text-sm text-[#475569] leading-relaxed">
            Practice spotting fake internship offers, urgent tuition holds, advance-fee scholarships, IT password traps, and malicious QR stickers. Six realistic scenarios take about three minutes.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setStarted(true)}
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#0F172A] text-white hover:bg-[#1E293B] transition-colors whitespace-nowrap"
            >
              Start Quiz
            </button>
            <button
              type="button"
              onClick={onGoToReport}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[#CBD2DC] text-[#334155] hover:bg-[#F1F3F6] transition-colors whitespace-nowrap"
            >
              Report a Real Message
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (finished) {
    const pct = Math.round((score / QUIZ_QUESTIONS.length) * 100);
    return (
      <div className="max-w-2xl mx-auto bg-white border border-[#E2E6EC] rounded-xl p-6 md:p-8 text-center space-y-5">
        <p className="text-xs font-semibold text-[#64748B]">Quiz complete</p>
        <h1 className="font-display text-3xl font-bold text-[#0F172A] tabular-nums">
          {score} / {QUIZ_QUESTIONS.length} ({pct}%)
        </h1>
        <p className="text-sm text-[#475569] max-w-md mx-auto leading-relaxed">
          {pct === 100
            ? 'Sharp eye. You spotted every campus scam pattern and its main red flag.'
            : pct >= 66
              ? 'Solid instincts. Remember to double-check sender domains and never pay deposits for offers.'
              : 'Good practice run. Re-check the explanations for lookalike domains, shortened links, and urgent threats.'}
        </p>
        {bestResult && (
          <p className="text-xs text-[#64748B] tabular-nums">
            Personal best saved in this browser: {bestResult.score}/{bestResult.total}
          </p>
        )}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#0F172A] text-white hover:bg-[#1E293B] whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Retake Quiz
          </button>
          <button
            type="button"
            onClick={onGoToReport}
            className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[#CBD2DC] text-[#334155] hover:bg-[#F1F3F6] whitespace-nowrap"
          >
            Report a Suspicious Message
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between text-xs text-[#64748B]">
        <span className="font-medium text-[#0F172A] tabular-nums">
          Scenario {currentIndex + 1} of {QUIZ_QUESTIONS.length}
        </span>
        <span className="tabular-nums">Score: {score}</span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-[#E2E6EC] overflow-hidden">
        <div
          className="h-full bg-[#1D4ED8] transition-all duration-200"
          style={{ width: `${((currentIndex + (answered ? 1 : 0)) / QUIZ_QUESTIONS.length) * 100}%` }}
        />
      </div>

      <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 md:p-7 space-y-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#64748B]">
            <span>{q.category}</span>
            <span aria-hidden="true">·</span>
            <span>{q.channel}</span>
            <span aria-hidden="true">·</span>
            <span>From: {q.sender}</span>
          </div>

          <div className="rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] p-4 space-y-2">
            {q.subject && (
              <p className="text-sm font-semibold text-[#0F172A]">{q.subject}</p>
            )}
            <p className="text-sm leading-relaxed text-[#1E293B]">{q.message}</p>
            {q.link && (
              <p className="pt-1 text-xs">
                <span className="text-[#64748B] mr-1.5">Link:</span>
                <code className="font-mono text-[#0F172A] break-all">{q.link}</code>
              </p>
            )}
          </div>
        </div>

        {/* Step 1: Safe or Scam */}
        <div>
          <p className="text-xs font-semibold text-[#0F172A] mb-2">
            1. Is this message safe or a scam?
          </p>
          <div className="grid grid-cols-2 gap-3">
            {(['safe', 'scam'] as const).map((choice) => {
              const active = selectedVerdict === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  disabled={answered}
                  onClick={() => setSelectedVerdict(choice)}
                  className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors ${
                    active
                      ? 'border-[#1D4ED8] bg-[#EEF2FF] text-[#1D4ED8]'
                      : 'border-[#CBD2DC] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
                  } disabled:cursor-default`}
                >
                  {choice === 'safe' ? 'Legitimate / Safe' : 'Suspicious / Scam'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Primary signal */}
        <div>
          <p className="text-xs font-semibold text-[#0F172A] mb-2">
            2. Which clue matters most?
          </p>
          <div className="space-y-2">
            {displayOptions.map((opt) => {
              const active = selectedReason === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={answered}
                  onClick={() => setSelectedReason(opt)}
                  className={`w-full text-left px-4 py-2.5 text-sm rounded-lg border transition-colors ${
                    active
                      ? 'border-[#1D4ED8] bg-[#EEF2FF] text-[#0F172A] font-medium'
                      : 'border-[#E2E6EC] bg-white text-[#334155] hover:bg-[#F8FAFC]'
                  } disabled:cursor-default`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {answered && (
          <div
            className={`p-4 rounded-lg border text-sm leading-relaxed ${
              isCorrect
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#7F1D1D]'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold mb-1">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Correct
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Not quite — Answer: {q.correctAnswer === 'scam' ? 'Suspicious / Scam' : 'Legitimate / Safe'}
                </>
              )}
            </div>
            <p className="text-xs leading-relaxed mt-1">
              <strong>Key clue:</strong> {q.primaryRedFlag}. {q.explanation}
            </p>
          </div>
        )}

        <div className="flex justify-end pt-2">
          {!answered ? (
            <button
              type="button"
              disabled={!selectedVerdict || !selectedReason}
              onClick={handleCheck}
              className="px-5 py-2 text-sm font-medium rounded-lg bg-[#0F172A] text-white hover:bg-[#1E293B] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              Check Answer
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2 text-sm font-medium rounded-lg bg-[#1D4ED8] text-white hover:bg-[#1E40AF] whitespace-nowrap"
            >
              {currentIndex + 1 < QUIZ_QUESTIONS.length ? 'Next Scenario' : 'See Final Score'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
