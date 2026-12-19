import { RuleAnalysisResult, RuleSeverity, WarningSign } from '../types';
import { extractAllUrls } from './urlNormalize';

interface RuleDefinition {
  id: string;
  title: string;
  severity: RuleSeverity;
  points: number;
  explanation: string;
  check: (ctx: RuleContext) => string[];
}

interface RuleContext {
  message: string;
  lowerMessage: string;
  link: string;
  lowerLink: string;
  sender: string;
  lowerSender: string;
  allUrls: string[];
}

const SHORTENERS = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'is.gd',
  'cutt.ly',
  'shorturl.at',
  'ow.ly',
  'tiny.cc',
];

const RISKY_TLDS = [
  '.xyz',
  '.top',
  '.click',
  '.tk',
  '.ml',
  '.ga',
  '.cf',
  '.gq',
  '.zip',
  '.mov',
  '.buzz',
  '.support',
  '.work',
  '.rest',
];

const FREE_EMAIL_DOMAINS = [
  '@gmail.com',
  '@yahoo.com',
  '@outlook.com',
  '@hotmail.com',
  '@proton.me',
  '@protonmail.com',
  '@icloud.com',
  '@aol.com',
  '@mail.com',
];

const INSTITUTIONAL_CLAIMS = [
  'financial aid',
  'bursar',
  'registrar',
  'dean',
  'university',
  'campus',
  'it desk',
  'helpdesk',
  'payroll',
  'hr department',
  'recruiting',
  'recruiter',
  'talent acquisition',
  'scholarship',
  'internship',
  'tuition',
  'career services',
  'grant',
];

const RULES: RuleDefinition[] = [
  {
    id: 'upfront-payment',
    title: 'Upfront fee or unconventional payment',
    severity: 'high',
    points: 30,
    explanation:
      'Legitimate internships, scholarships, and university offices never ask you to pay a registration fee, laptop deposit, gift card, Zelle/Venmo transfer, or crypto payment to accept an offer.',
    check: ({ lowerMessage }) => {
      const patterns = [
        /\b(registration|processing|verification|onboarding|equipment|laptop|security)\s+(fee|deposit|charge|payment)\b/gi,
        /\b(gift\s*card|apple\s*card|steam\s*card|crypto|bitcoin|usdt|zelle|venmo|cash\s*app|wire\s*transfer|western\s*union|upi\s*collect)\b/gi,
        /\b(refundable\s+deposit|pay\s+to\s+unlock|release\s+your\s+(grant|stipend|check))\b/gi,
      ];
      return collectMatches(lowerMessage, patterns);
    },
  },
  {
    id: 'credential-harvest',
    title: 'Requests sensitive credentials or personal data',
    severity: 'high',
    points: 28,
    explanation:
      'Messages asking for passwords, one-time codes (OTP), bank routing numbers, SSN, or copies of ID cards over email or links are a strong sign of phishing or identity theft.',
    check: ({ lowerMessage }) => {
      const patterns = [
        /\b(password|passcode|otp|one[-\s]?time\s+code|2fa\s+code|mfa\s+code|verification\s+code|pin\s+number)\b/gi,
        /\b(ssn|social\s+security|bank\s+account|routing\s+number|cvv|credit\s+card|debit\s+card|tax\s+id|direct\s+deposit\s+update)\b/gi,
        /\b(verify\s+your\s+account|confirm\s+your\s+login|re-?enter\s+your\s+password|log\s*in\s+immediately)\b/gi,
      ];
      return collectMatches(lowerMessage, patterns);
    },
  },
  {
    id: 'urgency-pressure',
    title: 'Urgency or threat of account loss',
    severity: 'medium',
    points: 18,
    explanation:
      'Scammers create artificial deadlines so students act before verifying with the school or company. Deadlines like "within 2 hours" or threats to drop classes are common pressure tactics.',
    check: ({ lowerMessage }) => {
      const patterns = [
        /\b(within\s+\d+\s*(hour|hours|hr|hrs|minutes|mins)|today\s+only|expires\s+(today|tonight|soon)|act\s+now|immediate\s+action)\b/gi,
        /\b(account\s+(will\s+be\s+)?(suspended|deactivated|closed|locked|deleted)|dropped\s+from\s+classes|forfeit\s+your\s+(scholarship|offer|seat))\b/gi,
        /\b(final\s+notice|urgent\s+notice|last\s+chance|mandatory\s+update)\b/gi,
      ];
      return collectMatches(lowerMessage, patterns);
    },
  },
  {
    id: 'free-email-impersonation',
    title: 'Free email address claiming official authority',
    severity: 'high',
    points: 24,
    explanation:
      'University offices and corporate recruiters send from verified domains (like @university.edu or @company.com), not personal Gmail, Yahoo, or Outlook addresses.',
    check: ({ lowerSender, lowerMessage }) => {
      const usesFreeEmail = FREE_EMAIL_DOMAINS.find(
        (d) => lowerSender.includes(d) || lowerMessage.includes(d)
      );
      if (!usesFreeEmail) return [];
      const claimsAuthority = INSTITUTIONAL_CLAIMS.filter((term) =>
        lowerMessage.includes(term) || lowerSender.includes(term.split(' ')[0])
      );
      if (claimsAuthority.length > 0) {
        return [`${usesFreeEmail} (${claimsAuthority[0]})`];
      }
      return [];
    },
  },
  {
    id: 'suspicious-domain',
    title: 'Unusual top-level domain or raw IP link',
    severity: 'high',
    points: 24,
    explanation:
      'Links using raw IP addresses or low-cost domains often associated with throwaway phishing sites (.xyz, .top, .click, .tk, .zip) are rarely used by accredited schools or established employers.',
    check: ({ allUrls }) => {
      const hits: string[] = [];
      for (const raw of allUrls) {
        const lower = raw.toLowerCase();
        if (/https?:\/\/\d{1,3}(\.\d{1,3}){3}/.test(lower)) {
          hits.push(raw);
          continue;
        }
        const host = extractHost(lower);
        const badTld = RISKY_TLDS.find((tld) => host.endsWith(tld));
        if (badTld) hits.push(host);
      }
      return Array.from(new Set(hits));
    },
  },
  {
    id: 'shortened-link',
    title: 'Shortened or masked URL',
    severity: 'medium',
    points: 14,
    explanation:
      'Link shorteners hide the real destination website. Before clicking, confirm where the link goes or verify directly through your official campus portal.',
    check: ({ allUrls }) => {
      const hits: string[] = [];
      for (const raw of allUrls) {
        const host = extractHost(raw.toLowerCase());
        if (SHORTENERS.some((s) => host === s || host.endsWith(`.${s}`))) {
          hits.push(host);
        }
      }
      return Array.from(new Set(hits));
    },
  },
  {
    id: 'lookalike-domain',
    title: 'Possible lookalike or spoofed campus/brand domain',
    severity: 'high',
    points: 22,
    explanation:
      'Attack domains often mimic official portals using extra hyphens and keywords (such as "edu-portal", "student-aid-claim", or "payroll-verify") or swapped characters like "0" for "o".',
    check: ({ allUrls }) => {
      const hits: string[] = [];
      const spoofPatterns = [
        /(edu|campus|student|tuition|bursar|scholarship|grant|aid|payroll|portal|login|verify|sso|okta|micros0ft|g00gle|paypa1)[-.a-z0-9]*(claim|verify|login|portal|secure|refund|update|pay|auth)/i,
        /[a-z0-9]+-[a-z0-9]+-[a-z0-9]+\./i,
      ];
      for (const raw of allUrls) {
        if (/^https?:\/\/[^/\s]+@[^/\s]+/i.test(raw)) {
          hits.push('Embedded @ redirect trick');
          continue;
        }
        const host = extractHost(raw.toLowerCase());
        if (!host || host.endsWith('.edu') || host.endsWith('.gov')) continue;
        if (spoofPatterns.some((p) => p.test(host))) {
          hits.push(host);
        }
      }
      return Array.from(new Set(hits));
    },
  },
  {
    id: 'insecure-http',
    title: 'Unencrypted HTTP link',
    severity: 'low',
    points: 8,
    explanation:
      'Modern university portals and scholarship forms use HTTPS encryption. Plain HTTP links do not protect submitted data in transit.',
    check: ({ allUrls }) => {
      return allUrls.filter((u) => /^http:\/\//i.test(u));
    },
  },
  {
    id: 'too-good-to-be-true',
    title: 'Unrealistic pay or guaranteed selection',
    severity: 'medium',
    points: 18,
    explanation:
      'Offers promising very high weekly pay for minimal work, no interview required, or "guaranteed" scholarship approval are classic hooks for fake-check and advance-fee scams.',
    check: ({ lowerMessage }) => {
      const patterns = [
        /\b(\$\s*[4-9]\d{2}|\$\s*\d,?\d{3})\s*(\/|per\s*)(week|wk|day)\b/gi,
        /\b(no\s+(experience|interview)\s+(needed|required)|guaranteed\s+(internship|job|scholarship|approval)|instant\s+approval|selected\s+without\s+applying)\b/gi,
        /\b(work\s+only\s+\d+\s*(hrs?|hours?)\s*(a|per)\s*week|personal\s+assistant\s+errands|easy\s+remote\s+pay)\b/gi,
      ];
      return collectMatches(lowerMessage, patterns);
    },
  },
  {
    id: 'off-platform-chat',
    title: 'Moves conversation to informal chat app',
    severity: 'medium',
    points: 16,
    explanation:
      'Scammers frequently push students off university email onto Telegram, WhatsApp, or Signal DMs to avoid institutional mail filters and audit trails.',
    check: ({ lowerMessage }) => {
      const patterns = [
        /\b(text|message|contact|dm|reach\s+out|interview)\s+(me\s+|us\s+)?(on|via)\s+(telegram|whatsapp|signal|hangouts|google\s+chat)\b/gi,
        /\b(t\.me\/|wa\.me\/|whatsapp\s+number|telegram\s+handle|telegram\s+@)\b/gi,
      ];
      return collectMatches(lowerMessage, patterns);
    },
  },
  {
    id: 'generic-greeting',
    title: 'Generic, impersonal greeting',
    severity: 'low',
    points: 6,
    explanation:
      'Mass phishing campaigns rarely know your full name, student ID, or major, so they open with vague salutations like "Dear Student" or "Dear Applicant".',
    check: ({ lowerMessage }) => {
      const patterns = [
        /\b(dear\s+(student|applicant|beneficiary|user|valued\s+member|candidate|customer)|attention\s+all\s+students)\b/gi,
      ];
      return collectMatches(lowerMessage, patterns);
    },
  },
  {
    id: 'formatting-pressure',
    title: 'Excessive urgency punctuation or all-caps words',
    severity: 'low',
    points: 6,
    explanation:
      'Heavy exclamation marks and repeated all-caps alert words are used to trigger panic and mimic high-priority notices.',
    check: ({ message }) => {
      const hits: string[] = [];
      if (/!{2,}/.test(message)) hits.push('Multiple exclamation marks (!!)');
      const capsWords = message.match(/\b[A-Z]{5,}\b/g) ?? [];
      const ignore = new Set(['HTTPS', 'EMAIL', 'SCHOLARSHIP', 'INTERNSHIP', 'TUITION', 'STUDENT', 'PORTAL', 'CAMPUS', 'OFFICE', 'REMOTE', 'APPLY']);
      const meaningfulCaps = Array.from(new Set(capsWords.filter((w) => !ignore.has(w))));
      if (meaningfulCaps.length >= 2) {
        hits.push(meaningfulCaps.slice(0, 3).join(', '));
      }
      return hits;
    },
  },
];

function collectMatches(text: string, patterns: RegExp[]): string[] {
  const hits: string[] = [];
  for (const regex of patterns) {
    const found = text.match(regex);
    if (found) {
      for (const f of found) {
        const clean = f.trim();
        if (clean && !hits.includes(clean)) {
          hits.push(clean);
        }
      }
    }
  }
  return hits.slice(0, 4);
}

function extractHost(url: string): string {
  try {
    const u = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    return new URL(u).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function analyzeMessageRules(
  message: string,
  link = '',
  sender = ''
): RuleAnalysisResult {
  const allUrls = Array.from(
    new Set([
      ...(link.trim() ? [link.trim()] : []),
      ...extractAllUrls(message),
    ])
  );

  const ctx: RuleContext = {
    message,
    lowerMessage: message.toLowerCase(),
    link,
    lowerLink: link.toLowerCase(),
    sender,
    lowerSender: sender.toLowerCase(),
    allUrls,
  };

  const signs: WarningSign[] = [];
  let score = 0;

  for (const rule of RULES) {
    const matches = rule.check(ctx);
    if (matches.length > 0) {
      signs.push({
        id: rule.id,
        title: rule.title,
        severity: rule.severity,
        explanation: rule.explanation,
        matches,
        points: rule.points,
      });
      score += rule.points;
    }
  }

  // Sort high severity first
  const order: Record<RuleSeverity, number> = { high: 0, medium: 1, low: 2 };
  signs.sort((a, b) => order[a.severity] - order[b.severity]);

  const clampedScore = Math.min(100, score);
  const level: RuleAnalysisResult['level'] =
    clampedScore >= 50 ? 'high' : clampedScore >= 20 ? 'elevated' : 'low';

  return { score: clampedScore, level, signs };
}
