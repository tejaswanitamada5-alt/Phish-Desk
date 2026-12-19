export type ReportCategory =
  | 'Internship'
  | 'Tuition & Fee'
  | 'Scholarship'
  | 'Account & IT'
  | 'Other';

export type ReportChannel =
  | 'Email'
  | 'SMS / Text'
  | 'WhatsApp / Chat'
  | 'Social Media'
  | 'Poster / QR';

export type Verdict = 'pending' | 'safe' | 'suspicious' | 'scam';

export type ReportStatus =
  | 'submitted'
  | 'under_review'
  | 'verified_safe'
  | 'flagged_suspicious'
  | 'confirmed_scam';

export type RuleSeverity = 'high' | 'medium' | 'low';

export interface WarningSign {
  id: string;
  title: string;
  severity: RuleSeverity;
  explanation: string;
  matches: string[];
  points: number;
}

export interface RuleAnalysisResult {
  score: number; // 0-100 heuristic score
  level: 'low' | 'elevated' | 'high';
  signs: WarningSign[];
}

export interface AiAnalysisExplanation {
  signal: string;
  detail: string;
}

export interface AiAnalysisResult {
  suggestedVerdict: 'safe' | 'suspicious' | 'scam';
  confidence: 'low' | 'medium' | 'high';
  summary: string;
  tactics: string[];
  explanations: AiAnalysisExplanation[];
  recommendedActions: string[];
  analyzedAt?: string;
}

export interface ScamReport {
  id: string; // e.g., PD-2026-0412
  title: string;
  category: ReportCategory;
  channel: ReportChannel;
  sender: string;
  rawLink: string;
  normalizedLink: string;
  domain: string;
  message: string;
  reporterName: string;
  reporterEmail: string;
  anonymous: boolean;
  screenshotDataUrl?: string;
  screenshotName?: string;
  submittedAt: string; // ISO string
  updatedAt: string; // ISO string
  status: ReportStatus;
  verdict: Verdict;
  reviewerNote: string;
  publicAdvisory: string;
  reviewedBy?: string;
  sightings: number; // Number of students confirming they saw this message
  ruleAnalysis: RuleAnalysisResult;
  aiAnalysis?: AiAnalysisResult;
}

export interface LinkCluster {
  normalizedLink: string;
  domain: string;
  displayDefanged: string;
  reports: ScamReport[];
  reportCount: number;
  totalSightings: number;
  categories: ReportCategory[];
  earliestAt: string;
  latestAt: string;
  collectiveVerdict: Verdict;
  maxRiskScore: number;
}

export interface QuizQuestion {
  id: string;
  category: ReportCategory;
  channel: ReportChannel;
  sender: string;
  subject?: string;
  message: string;
  link?: string;
  correctAnswer: 'safe' | 'scam';
  primaryRedFlag: string;
  redFlagOptions: string[];
  explanation: string;
}

export interface QuizResult {
  score: number;
  total: number;
  completedAt: string;
}

export type AppView =
  | 'alerts'
  | 'report'
  | 'track'
  | 'clusters'
  | 'review'
  | 'trends'
  | 'quiz';

export type WorkspaceRole = 'student' | 'reviewer';
