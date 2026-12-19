import { QuizQuestion, ScamReport } from '../types';
import { analyzeMessageRules } from '../utils/scamRules';
import { normalizeUrl } from '../utils/urlNormalize';

function daysAgoIso(days: number, hoursOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - hoursOffset);
  return d.toISOString();
}

function makeSeed(
  partial: Omit<ScamReport, 'normalizedLink' | 'domain' | 'ruleAnalysis'>
): ScamReport {
  const { normalizedLink, domain } = normalizeUrl(partial.rawLink);
  const ruleAnalysis = analyzeMessageRules(partial.message, partial.rawLink, partial.sender);
  return {
    ...partial,
    normalizedLink,
    domain,
    ruleAnalysis,
  };
}

export const INITIAL_REPORTS: ScamReport[] = [
  makeSeed({
    id: 'PD-2026-0101',
    title: 'Fake remote data-entry internship ($650/week)',
    category: 'Internship',
    channel: 'Email',
    sender: 'campus-talent.hr@gmail.com',
    rawLink: 'https://student-remote-payroll.xyz/onboarding?utm_source=mail',
    message:
      'Dear Student, congratulations! You were selected without applying for our remote Data Assistant Internship paying $650/week. Work only 6 hours a week, no interview required. Please purchase your home office starter kit using a refundable security deposit via Zelle and message our HR manager on Telegram to complete onboarding within 24 hours: https://student-remote-payroll.xyz/onboarding?utm_source=mail',
    reporterName: 'Anonymous Student',
    reporterEmail: '',
    anonymous: true,
    submittedAt: daysAgoIso(1, 3),
    updatedAt: daysAgoIso(1, 1),
    status: 'confirmed_scam',
    verdict: 'scam',
    reviewerNote:
      'Matches known fake-check and upfront equipment-deposit internship pattern targeting sophomores and juniors.',
    publicAdvisory:
      'Do not send deposits or move interviews to Telegram. Verified campus employers post through the Career Center portal and never recruit from @gmail.com.',
    reviewedBy: 'Maya Chen, Campus Security Desk',
    sightings: 29,
  }),
  makeSeed({
    id: 'PD-2026-0102',
    title: 'Duplicate internship offer using same onboarding link',
    category: 'Internship',
    channel: 'WhatsApp / Chat',
    sender: '+1 (555) 014-8821',
    rawLink: 'http://www.student-remote-payroll.xyz/onboarding/?ref=wa',
    message:
      'Hi! Urgent notice for CS & Business majors: guaranteed internship at $600/week. No experience needed. Fill out your bank account and direct deposit update at http://www.student-remote-payroll.xyz/onboarding/?ref=wa before tonight expires!',
    reporterName: 'Devon Patel',
    reporterEmail: 'd.patel@campus.example',
    anonymous: false,
    submittedAt: daysAgoIso(2, 5),
    updatedAt: daysAgoIso(1, 1),
    status: 'confirmed_scam',
    verdict: 'scam',
    reviewerNote: 'Grouped with PD-2026-0101 — identical normalized destination link.',
    publicAdvisory:
      'Same fraudulent onboarding domain circulating via WhatsApp class groups. Block the sender and report.',
    reviewedBy: 'Maya Chen, Campus Security Desk',
    sightings: 14,
  }),
  makeSeed({
    id: 'PD-2026-0103',
    title: 'Fake tuition hold alert requesting immediate payment',
    category: 'Tuition & Fee',
    channel: 'SMS / Text',
    sender: 'Bursar-Alert <sms-9041>',
    rawLink: 'https://campus-tuition-verify-portal.top/pay',
    message:
      'FINAL NOTICE: Your Spring tuition balance failed to clear. You will be dropped from classes within 2 hours unless you submit a verification fee at https://campus-tuition-verify-portal.top/pay. Log in immediately with your student password!!',
    reporterName: 'Hannah Brooks',
    reporterEmail: 'h.brooks@campus.example',
    anonymous: false,
    submittedAt: daysAgoIso(3, 2),
    updatedAt: daysAgoIso(2, 4),
    status: 'confirmed_scam',
    verdict: 'scam',
    reviewerNote: 'Confirmed credential-harvesting clone of the official student billing portal.',
    publicAdvisory:
      'Always check tuition balances by typing your official university portal URL directly. The Bursar office never threatens to drop classes by SMS within 2 hours.',
    reviewedBy: 'Maya Chen, Campus Security Desk',
    sightings: 42,
  }),
  makeSeed({
    id: 'PD-2026-0104',
    title: 'SMS repeating tuition verification link',
    category: 'Tuition & Fee',
    channel: 'SMS / Text',
    sender: '+1 (555) 019-2214',
    rawLink: 'https://campus-tuition-verify-portal.top/pay?utm_medium=sms',
    message:
      'URGENT NOTICE: Account suspended today only. Confirm your login and debit card to avoid late fee: https://campus-tuition-verify-portal.top/pay?utm_medium=sms',
    reporterName: 'Anonymous Student',
    reporterEmail: '',
    anonymous: true,
    submittedAt: daysAgoIso(2, 9),
    updatedAt: daysAgoIso(2, 4),
    status: 'confirmed_scam',
    verdict: 'scam',
    reviewerNote: 'Clustered under campus-tuition-verify-portal.top phishing campaign.',
    publicAdvisory:
      'Ignore this text and change your campus password immediately if you entered credentials.',
    reviewedBy: 'Maya Chen, Campus Security Desk',
    sightings: 19,
  }),
  makeSeed({
    id: 'PD-2026-0105',
    title: 'Unclaimed $4,200 Merit Scholarship email',
    category: 'Scholarship',
    channel: 'Email',
    sender: 'awards-committee-office@outlook.com',
    rawLink: 'https://bit.ly/claim-merit-2026',
    message:
      'Dear Applicant, you have instant approval for a $4,200 National Merit Relief Grant! Pay a small $45 processing fee to release your stipend and submit your SSN and bank routing number at https://bit.ly/claim-merit-2026. Last chance — expires today!!',
    reporterName: 'Carlos Rivera',
    reporterEmail: 'c.rivera@campus.example',
    anonymous: false,
    submittedAt: daysAgoIso(4, 1),
    updatedAt: daysAgoIso(3, 6),
    status: 'confirmed_scam',
    verdict: 'scam',
    reviewerNote: 'Advance-fee scholarship scam using masked short URL and personal Outlook account.',
    publicAdvisory:
      'Scholarships never charge a processing fee or request SSN via shortened links. Confirm awards inside Financial Aid self-service.',
    reviewedBy: 'Maya Chen, Campus Security Desk',
    sightings: 36,
  }),
  makeSeed({
    id: 'PD-2026-0106',
    title: 'MFA reset phishing link posing as IT Helpdesk',
    category: 'Account & IT',
    channel: 'Email',
    sender: 'it-helpdesk-notices@yahoo.com',
    rawLink: 'https://edu-sso-login-secure.click/mfa',
    message:
      'Dear User, mandatory update for campus Microsoft 365. Your account will be deactivated within 6 hours. Re-enter your password and share your 2FA code at https://edu-sso-login-secure.click/mfa to keep email access.',
    reporterName: 'Priya Nair',
    reporterEmail: 'p.nair@campus.example',
    anonymous: false,
    submittedAt: daysAgoIso(5, 4),
    updatedAt: daysAgoIso(4, 2),
    status: 'confirmed_scam',
    verdict: 'scam',
    reviewerNote: 'Credential harvesting page mimicking campus SSO. Blocked on campus DNS.',
    publicAdvisory:
      'IT Helpdesk will never ask you to share a 2FA/OTP code or sign in on a .click domain.',
    reviewedBy: 'Maya Chen, Campus Security Desk',
    sightings: 51,
  }),
  makeSeed({
    id: 'PD-2026-0107',
    title: 'Third report of student-remote-payroll.xyz link',
    category: 'Internship',
    channel: 'Social Media',
    sender: '@campus_jobs_fast',
    rawLink: 'https://student-remote-payroll.xyz/onboarding',
    message:
      'Easy remote pay for students! $550/week doing personal assistant errands from your dorm. DM us on Telegram or sign up right away at https://student-remote-payroll.xyz/onboarding',
    reporterName: 'Anonymous Student',
    reporterEmail: '',
    anonymous: true,
    submittedAt: daysAgoIso(0, 5),
    updatedAt: daysAgoIso(0, 4),
    status: 'under_review',
    verdict: 'pending',
    reviewerNote: '',
    publicAdvisory: '',
    sightings: 6,
  }),
  makeSeed({
    id: 'PD-2026-0108',
    title: 'Poster QR code offering free lab software license',
    category: 'Account & IT',
    channel: 'Poster / QR',
    sender: 'Hallway bulletin board flyer',
    rawLink: 'http://campus-software-claim.work/free',
    message:
      'Flyer in Engineering Hall says scan QR code for free MATLAB & Adobe renewal before account locked. Link goes to http://campus-software-claim.work/free asking for university login and recovery phone.',
    reporterName: 'Jordan Lee',
    reporterEmail: 'j.lee@campus.example',
    anonymous: false,
    submittedAt: daysAgoIso(1, 8),
    updatedAt: daysAgoIso(1, 2),
    status: 'flagged_suspicious',
    verdict: 'suspicious',
    reviewerNote: 'Investigating flyer placement with Facilities. Domain uses insecure HTTP and non-edu TLD.',
    publicAdvisory:
      'Avoid scanning unverified QR stickers on campus flyers. Download licensed tools only from the official IT software catalog.',
    reviewedBy: 'Maya Chen, Campus Security Desk',
    sightings: 9,
  }),
  makeSeed({
    id: 'PD-2026-0109',
    title: 'External scholarship newsletter link using bit.ly',
    category: 'Scholarship',
    channel: 'Email',
    sender: 'student-digest@proton.me',
    rawLink: 'https://tinyurl.com/fall-grant-list',
    message:
      'Attention all students, here is a list of open external scholarships due soon. Apply via https://tinyurl.com/fall-grant-list. No fee listed but sender address looks unfamiliar.',
    reporterName: 'Samira Ali',
    reporterEmail: 's.ali@campus.example',
    anonymous: false,
    submittedAt: daysAgoIso(6, 3),
    updatedAt: daysAgoIso(5, 8),
    status: 'flagged_suspicious',
    verdict: 'suspicious',
    reviewerNote: 'Unverified external curator using shortened link; no payment demand observed yet.',
    publicAdvisory: '',
    reviewedBy: 'Maya Chen, Campus Security Desk',
    sightings: 4,
  }),
  makeSeed({
    id: 'PD-2026-0110',
    title: 'Spring Career Fair RSVP reminder from Career Center',
    category: 'Internship',
    channel: 'Email',
    sender: 'careers@westlake.edu',
    rawLink: 'https://careers.westlake.edu/spring-fair-rsvp',
    message:
      'Hi Maya, reminder that the Spring Engineering & Design Career Fair takes place Thursday from 11 AM to 3 PM in the Student Union Ballroom. Register with your student profile on our official site https://careers.westlake.edu/spring-fair-rsvp to view participating employers.',
    reporterName: 'Noah Kim',
    reporterEmail: 'n.kim@campus.example',
    anonymous: false,
    submittedAt: daysAgoIso(7, 2),
    updatedAt: daysAgoIso(6, 5),
    status: 'verified_safe',
    verdict: 'safe',
    reviewerNote: 'Confirmed authentic reminder sent by Career Services from the verified .edu domain.',
    publicAdvisory: '',
    reviewedBy: 'Maya Chen, Campus Security Desk',
    sightings: 2,
  }),
  makeSeed({
    id: 'PD-2026-0111',
    title: 'Library overdue textbook fee payment text',
    category: 'Tuition & Fee',
    channel: 'SMS / Text',
    sender: '+1 (555) 017-6642',
    rawLink: 'https://library-fine-pay.xyz/settle',
    message:
      'Dear Student, you have an urgent $18 overdue fee. Pay via credit card within 12 hours at https://library-fine-pay.xyz/settle or your transcript will be locked.',
    reporterName: 'Anonymous Student',
    reporterEmail: '',
    anonymous: true,
    submittedAt: daysAgoIso(0, 2),
    updatedAt: daysAgoIso(0, 2),
    status: 'submitted',
    verdict: 'pending',
    reviewerNote: '',
    publicAdvisory: '',
    sightings: 3,
  }),
  makeSeed({
    id: 'PD-2026-0112',
    title: 'Summer fellowship stipends WhatsApp invite',
    category: 'Scholarship',
    channel: 'WhatsApp / Chat',
    sender: '+1 (555) 011-3905',
    rawLink: 'https://bit.ly/claim-merit-2026',
    message:
      'Friends! Someone forwarded this guaranteed scholarship approval link. Just pay the verification deposit to unlock the check: https://bit.ly/claim-merit-2026',
    reporterName: 'Elena Gomez',
    reporterEmail: 'e.gomez@campus.example',
    anonymous: false,
    submittedAt: daysAgoIso(8, 6),
    updatedAt: daysAgoIso(7, 1),
    status: 'confirmed_scam',
    verdict: 'scam',
    reviewerNote: 'Same shortened link as PD-2026-0105. Spread via student group chats.',
    publicAdvisory:
      'Do not click or forward this shortened grant link. Warn group chat admins to remove the message.',
    reviewedBy: 'Maya Chen, Campus Security Desk',
    sightings: 12,
  }),
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    category: 'Internship',
    channel: 'Email',
    sender: 'talent-team-westlake@gmail.com',
    subject: 'Remote Research Assistant — Immediate Start ($600/week)',
    message:
      'Dear Student, we reviewed your profile and you are selected with NO interview required. Work 5 hrs/week from home for $600/week. Reply via Telegram @hr_alex_desk and pay a refundable $150 laptop deposit by Zelle today.',
    link: 'hxxps://student-remote-payroll[.]xyz/start',
    correctAnswer: 'scam',
    primaryRedFlag: 'Upfront deposit via Zelle + personal Gmail + off-platform chat',
    redFlagOptions: [
      'Upfront deposit via Zelle + personal Gmail + off-platform chat',
      'Mentions working from home',
      'Sent during a weekday afternoon',
    ],
    explanation:
      'Legitimate internships never hire without an interview, push you onto Telegram, or ask for a refundable equipment deposit through Zelle or gift cards.',
  },
  {
    id: 'q2',
    category: 'Tuition & Fee',
    channel: 'SMS / Text',
    sender: '+1 (555) 019-2214',
    message:
      'FINAL NOTICE: Spring tuition failed. Classes will be dropped within 2 hours unless you verify your payment card now.',
    link: 'hxxps://campus-tuition-verify-portal[.]top/pay',
    correctAnswer: 'scam',
    primaryRedFlag: 'Extreme urgency paired with a lookalike .top domain',
    redFlagOptions: [
      'Extreme urgency paired with a lookalike .top domain',
      'Uses SMS to remind students about deadlines',
      'Mentions the Spring semester',
    ],
    explanation:
      'Universities do not drop enrolled classes within two hours over a text message or use hyphenated .top domains. Always open your official billing portal directly.',
  },
  {
    id: 'q3',
    category: 'Internship',
    channel: 'Email',
    sender: 'careers@westlake.edu',
    subject: 'Reminder: Engineering Career Fair Check-In',
    message:
      'Hi Jordan, thank you for RSVPing for Thursday’s Career Fair (11 AM – 3 PM, Student Union). Bring your student ID for check-in. You can browse participating employers on the official Career Center portal anytime.',
    link: 'https://careers.westlake.edu/events/spring-fair',
    correctAnswer: 'safe',
    primaryRedFlag: 'No red flags — verified .edu domain, personalized, no sensitive request',
    redFlagOptions: [
      'No red flags — verified .edu domain, personalized, no sensitive request',
      'Lists specific hours for the event',
      'Asks students to bring a campus ID card to an in-person event',
    ],
    explanation:
      'This message comes from the official .edu domain, greets the student by name, asks for no passwords or payments, and links to a matching campus subdomain.',
  },
  {
    id: 'q4',
    category: 'Scholarship',
    channel: 'WhatsApp / Chat',
    sender: 'Unknown number',
    message:
      'Congrats! Instant approval for the $4,500 Student Relief Grant. Just submit a $40 processing fee and upload your SSN to unlock the check before midnight.',
    link: 'hxxps://bit[.]ly/relief-grant-claim',
    correctAnswer: 'scam',
    primaryRedFlag: 'Charges a processing fee and asks for SSN via a shortened link',
    redFlagOptions: [
      'Charges a processing fee and asks for SSN via a shortened link',
      'Mentions a dollar amount for the award',
      'Has a midnight application deadline',
    ],
    explanation:
      'Real scholarships and grants are free to apply for and never ask you to send a processing fee or enter your Social Security Number through a masked bit.ly link.',
  },
  {
    id: 'q5',
    category: 'Account & IT',
    channel: 'Email',
    sender: 'helpdesk-security@outlook.com',
    subject: 'Action Required: Email Account Suspension',
    message:
      'Dear User, mandatory MFA upgrade. Your campus inbox will be deleted in 6 hours. Click below, re-enter your password, and read back the 6-digit OTP code sent to your phone.',
    link: 'hxxps://edu-sso-login-secure[.]click/reset',
    correctAnswer: 'scam',
    primaryRedFlag: 'Requests password and OTP code on a non-university .click site',
    redFlagOptions: [
      'Requests password and OTP code on a non-university .click site',
      'Mentions multi-factor authentication (MFA)',
      'Refers to the student email inbox',
    ],
    explanation:
      'IT support will never ask you to share a one-time verification code (OTP) or sign in via an external @outlook.com email pointing to a .click domain.',
  },
  {
    id: 'q6',
    category: 'Account & IT',
    channel: 'Poster / QR',
    sender: 'Hallway flyer sticker',
    message:
      'A glossy sticker pasted over a library poster says: “Free Software Renewal! Scan QR to keep your campus license active” and opens an unencrypted http:// site asking for your campus login.',
    link: 'hxxp://campus-software-claim[.]work/free',
    correctAnswer: 'scam',
    primaryRedFlag: 'Sticker pasted over a flyer leading to an unencrypted HTTP login page',
    redFlagOptions: [
      'Sticker pasted over a flyer leading to an unencrypted HTTP login page',
      'Located inside the campus library',
      'Offers student software licenses',
    ],
    explanation:
      'QR phishing (“quishing”) uses stickers placed over legitimate flyers to steal passwords on lookalike HTTP pages. Always navigate to the IT software catalog directly.',
  },
];
