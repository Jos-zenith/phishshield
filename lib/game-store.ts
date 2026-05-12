// VICT - Virtual Intelligence Cyber Trainer
// Advanced Gamification System with Cyber-Credit Score

export interface UserStats {
  points: number;
  level: number;
  streak: number;
  scansCompleted: number;
  simulationsCompleted: number;
  correctAnswers: number;
  badges: Badge[];
  // ADVANCED: Cyber-Credit Score System
  cyberCreditScore: number; // 300-850 scale (like credit score)
  threatsReported: number;
  accuracyRate: number; // Percentage of correct identifications
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt?: Date;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  points: number;
  level: number;
  badges: number;
}

export interface Simulation {
  id: string;
  type: 'sms' | 'email' | 'website' | 'call';
  title: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  points: number;
  content: string;
  isScam: boolean;
  explanation: string;
  redFlags: string[];
}

// Available badges
export const BADGES: Badge[] = [
  { id: 'first-scan', name: 'First Scan', description: 'Complete your first URL scan', icon: 'Search' },
  { id: 'phishing-spotter', name: 'Phishing Spotter', description: 'Identify 5 phishing attempts', icon: 'Eye' },
  { id: 'scam-hunter', name: 'Scam Hunter', description: 'Correctly identify 10 scam messages', icon: 'Target' },
  { id: 'otp-guardian', name: 'OTP Guardian', description: 'Complete OTP safety simulation', icon: 'Shield' },
  { id: 'streak-warrior', name: 'Streak Warrior', description: 'Maintain a 7-day streak', icon: 'Flame' },
  { id: 'cyber-defender', name: 'Cyber Defender', description: 'Reach Level 5', icon: 'Award' },
  { id: 'perfect-score', name: 'Perfect Score', description: 'Get 100% on an advanced simulation', icon: 'Star' },
  { id: 'educator', name: 'Educator', description: 'Complete all tutorial levels', icon: 'GraduationCap' },
];

// Simulation scenarios
export const SIMULATIONS: Simulation[] = [
  {
    id: 'sim-1',
    type: 'sms',
    title: 'EB Current-Cut SMS',
    difficulty: 'beginner',
    points: 50,
    content: 'Ungal EB bill update seiya illai endral current cut seiyapadum. Immediate payment pannunga: http://tneb-bill-fastpay.top',
    isScam: true,
    explanation: 'This is a fear-based utility scam. Electricity boards do not send random payment links with shutdown threats.',
    redFlags: ['Current-cut fear pressure', 'Tanglish urgency language', 'Unofficial domain', 'Push to pay immediately']
  },
  {
    id: 'sim-2',
    type: 'sms',
    title: 'Magalir Scheme Registration',
    difficulty: 'beginner',
    points: 50,
    content: 'Magalir Urimai Thogai final approval pending. Beneficiary lock avoid panna OTP share pannunga now. Link: tn-scheme-fastverify.site',
    isScam: true,
    explanation: 'This is a fake welfare enrollment scam. Government departments never ask beneficiaries to share OTP over message links.',
    redFlags: ['Uses real scheme name to gain trust', 'Asks for OTP', 'Threatens account lock', 'Fake registration link']
  },
  {
    id: 'sim-3',
    type: 'website',
    title: 'Regional Bank Clone Page',
    difficulty: 'intermediate',
    points: 75,
    content: 'URL: https://iob-secure-kyc-update.top/login\n\nPage shows Indian Overseas Bank logo and asks for CIF, password, ATM PIN, and OTP.',
    isScam: true,
    explanation: 'This is a visual clone scam. Attackers copy logos and forms to look authentic while hosting on fake domains.',
    redFlags: ['Brand logo on unofficial domain', 'Requests ATM PIN and OTP', 'KYC urgency framing', 'Too many sensitive fields']
  },
  {
    id: 'sim-4',
    type: 'sms',
    title: 'Legitimate Bank Debit Alert',
    difficulty: 'intermediate',
    points: 75,
    content: 'Canara Bank Alert: Rs. 2,450 spent on UPI at Smart Bazaar on 02-Mar-2026. If not you, call official helpline on card back.',
    isScam: false,
    explanation: 'This resembles a standard transaction alert: no link, no OTP request, and asks to use official support channel.',
    redFlags: []
  },
  {
    id: 'sim-5',
    type: 'sms',
    title: 'UPI Refund Collect Trap',
    difficulty: 'intermediate',
    points: 75,
    content: 'Refund Rs. 1,999 pending. Receive immediately by approving UPI collect request sent to your app. Udanadi approve pannunga.',
    isScam: true,
    explanation: 'This is a classic UPI social-engineering trap. Approving a collect request sends money out, it does not receive money.',
    redFlags: ['Claims refund but asks to approve collect', 'UPI push action pressure', 'Tanglish urgency cue', 'No official merchant reference']
  },
  {
    id: 'sim-6',
    type: 'call',
    title: 'Fake Bank KYC Voice Call',
    difficulty: 'advanced',
    points: 100,
    content: 'Caller says: "I am from TMB cyber cell. Your account freeze aagidum in 30 minutes unless you confirm card details and OTP now."',
    isScam: true,
    explanation: 'Banks do not call asking for OTP/card details. This is fear-driven impersonation aimed at instant credential theft.',
    redFlags: ['Fake authority claim', 'Freeze threat countdown', 'Requests OTP/card data', 'Pressure to act without verification']
  },
  {
    id: 'sim-7',
    type: 'sms',
    title: 'Pudhumai Penn Scholarship Phish',
    difficulty: 'advanced',
    points: 100,
    content: 'Pudhumai Penn phase-2 scholarship shortlisted. Final confirmation requires Rs. 499 processing fee + Aadhaar OTP at tn-penn-benefit.online',
    isScam: true,
    explanation: 'This combines fee fraud + OTP theft using a trusted public scheme name. Legitimate scholarships do not ask private payment fees over random domains.',
    redFlags: ['Uses official-sounding scheme name', 'Demands upfront fee', 'Requests Aadhaar OTP', 'Unofficial website domain']
  },
  {
    id: 'sim-8',
    type: 'sms',
    title: 'Legitimate Delivery OTP',
    difficulty: 'advanced',
    points: 100,
    content: 'Your parcel from Flipkart is arriving today. Share this OTP 662194 ONLY with delivery agent at doorstep. Do not share with anyone else.',
    isScam: false,
    explanation: 'This can be legitimate because it does not ask for links, payments, or account login details. OTP is limited to delivery handoff.',
    redFlags: []
  },
];

// Level thresholds
export const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2100, 2800, 3600, 4500, 5500];

export function calculateLevel(points: number): number {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (points >= LEVEL_THRESHOLDS[i]) {
      return i + 1;
    }
  }
  return 1;
}

export function getNextLevelProgress(points: number): { current: number; next: number; progress: number } {
  const level = calculateLevel(points);
  const current = LEVEL_THRESHOLDS[level - 1] || 0;
  const next = LEVEL_THRESHOLDS[level] || LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
  const progress = ((points - current) / (next - current)) * 100;
  return { current, next, progress: Math.min(progress, 100) };
}

export function getLevelTitle(level: number): string {
  const titles = [
    'Cyber Novice',
    'Scam Spotter',
    'Digital Detective',
    'Phishing Fighter',
    'Cyber Guardian',
    'Security Sentinel',
    'Threat Hunter',
    'Cyber Warrior',
    'Master Defender',
    'Cyber Champion',
    'VICT Legend'
  ];
  return titles[Math.min(level - 1, titles.length - 1)];
}

// Mock leaderboard data
export const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, name: 'CyberNinja_2026', points: 5420, level: 10, badges: 8 },
  { rank: 2, name: 'SecureShield', points: 4850, level: 9, badges: 7 },
  { rank: 3, name: 'PhishDestroyer', points: 4200, level: 8, badges: 7 },
  { rank: 4, name: 'SafetyFirst', points: 3600, level: 7, badges: 6 },
  { rank: 5, name: 'DigitalGuard', points: 3100, level: 6, badges: 5 },
  { rank: 6, name: 'ScamBuster99', points: 2700, level: 6, badges: 5 },
  { rank: 7, name: 'AlertUser', points: 2200, level: 5, badges: 4 },
  { rank: 8, name: 'WatchfulEye', points: 1800, level: 4, badges: 4 },
  { rank: 9, name: 'CautiousClick', points: 1400, level: 4, badges: 3 },
  { rank: 10, name: 'NewDefender', points: 900, level: 3, badges: 2 },
];

// Initial user stats
export const INITIAL_STATS: UserStats = {
  points: 0,
  level: 1,
  streak: 0,
  scansCompleted: 0,
  simulationsCompleted: 0,
  correctAnswers: 0,
  badges: [],
  cyberCreditScore: 500, // Starting score (neutral)
  threatsReported: 0,
  accuracyRate: 0
};

// Calculate Cyber-Credit Score based on user performance
// Higher accuracy + more simulations = better score
export function calculateCyberCreditScore(stats: UserStats): number {
  const baseScore = 500;
  
  // Accuracy bonus (up to +200)
  const accuracyBonus = Math.min(stats.accuracyRate * 2, 200);
  
  // Experience bonus (up to +100)
  const experienceBonus = Math.min(stats.simulationsCompleted * 5, 100);
  
  // Streak bonus (up to +30)
  const streakBonus = Math.min(stats.streak * 3, 30);
  
  // Community contribution bonus (up to +20)
  const contributionBonus = Math.min(stats.threatsReported * 2, 20);
  
  const totalScore = baseScore + accuracyBonus + experienceBonus + streakBonus + contributionBonus;
  
  return Math.min(Math.max(totalScore, 300), 850);
}

// Get Cyber-Credit rating label
export function getCyberCreditRating(score: number): { label: string; color: string } {
  if (score >= 750) return { label: 'Excellent', color: 'text-safe' };
  if (score >= 650) return { label: 'Good', color: 'text-primary' };
  if (score >= 550) return { label: 'Fair', color: 'text-suspicious' };
  if (score >= 450) return { label: 'Poor', color: 'text-accent' };
  return { label: 'Very Poor', color: 'text-dangerous' };
}
