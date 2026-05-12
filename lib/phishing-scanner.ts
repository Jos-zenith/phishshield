// VICT - Virtual Intelligence Cyber Trainer
// Advanced Phishing Detection Engine with Entropy Scoring & Multimodal Analysis

export type RiskLevel = 'safe' | 'suspicious' | 'dangerous';
export type ScamChannel = 'url' | 'sms' | 'whatsapp' | 'upi' | 'ocr' | 'unknown';
export type ScamArchetype =
  | 'eb-office'
  | 'govt-scheme'
  | 'upi-collect'
  | 'bank-clone'
  | 'lottery'
  | 'account-freeze'
  | 'whatsapp-forward';

export interface EntropyAnalysis {
  overallEntropy: number;
  subdomainEntropy: number;
  pathEntropy: number;
  deviationFromBaseline: number;
  riskIndicator: 'low' | 'medium' | 'high' | 'critical';
  explanation: string;
}

export interface DialectAnalysis {
  hasTanglish: boolean;
  confidence: number;
  tokens: string[];
  normalizedText: string;
}

export interface CommunityThreatAlert {
  zone: string;
  campaign: string;
  severity: 'watch' | 'active' | 'outbreak';
  affectedPincodes: string[];
  reportsLast24h: number;
}

export interface RegionalThreatCluster {
  district: string;
  state: string;
  activeCampaign: string;
  riskScore: number;
  reports24h: number;
  sampleBait: string;
  channel: Extract<ScamChannel, 'sms' | 'whatsapp' | 'upi'>;
}

export interface ScanResult {
  riskLevel: RiskLevel;
  score: number; // 0-100
  flags: string[];
  recommendations: string[];
  details: {
    channel: ScamChannel;
    hasHttps: boolean;
    domainAge: string;
    suspiciousKeywords: string[];
    urlPatterns: string[];
    typosquatting: boolean;
    entropyScore: number;
    entropyAnalysis: EntropyAnalysis | null;
    threatIntelMatch: boolean;
    archetypes: ScamArchetype[];
    dialectAnalysis: DialectAnalysis | null;
    communityAlert: CommunityThreatAlert | null;
    visualCloneTarget: string | null;
  };
  // For Privacy Fog active learning
  redFlags: string[];
}

// Shannon Entropy Engine - Mathematical randomness analysis
// Formula: H = -Σ P(xi) log₂ P(xi)
// Phishing URLs often have high entropy due to random character sequences

// Baseline entropy values for legitimate domains (for comparison)
const ENTROPY_BASELINES: Record<string, number> = {
  'google': 2.25,
  'facebook': 2.75,
  'amazon': 2.32,
  'microsoft': 2.75,
  'apple': 1.92,
  'paypal': 2.25,
  'netflix': 2.58,
};

// Calculate Shannon Entropy - core mathematical function
export function calculateEntropy(str: string): number {
  const len = str.length;
  if (len === 0) return 0;
  
  const frequencies: Record<string, number> = {};
  for (const char of str) {
    frequencies[char] = (frequencies[char] || 0) + 1;
  }
  
  let entropy = 0;
  for (const char in frequencies) {
    const p = frequencies[char] / len;
    entropy -= p * Math.log2(p);
  }
  
  return Math.round(entropy * 100) / 100;
}

// Advanced URL preprocessing for entropy analysis
// Strips protocol, TLD, and focuses on subdomain + path (where phishers hide randomness)
export function preprocessUrlForEntropy(url: string): { 
  subdomain: string; 
  domain: string; 
  path: string; 
  fullAnalysis: string;
} {
  try {
    const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
    const hostname = urlObj.hostname.replace(/^www\./, '');
    const parts = hostname.split('.');
    
    // Extract subdomain (if exists), main domain, and path
    let subdomain = '';
    let domain = hostname;
    
    if (parts.length > 2) {
      // Has subdomain(s)
      subdomain = parts.slice(0, -2).join('.');
      domain = parts.slice(-2, -1)[0]; // Main domain without TLD
    } else if (parts.length === 2) {
      domain = parts[0]; // Main domain without TLD
    }
    
    // Path analysis (excluding query params for cleaner analysis)
    const path = urlObj.pathname.replace(/\//g, '');
    
    // Combine subdomain + domain name + path for full analysis
    const fullAnalysis = `${subdomain}${domain}${path}`.toLowerCase();
    
    return { subdomain, domain, path, fullAnalysis };
  } catch {
    return { subdomain: '', domain: url, path: '', fullAnalysis: url };
  }
}

// Enhanced entropy analysis with baseline comparison
export function analyzeUrlEntropy(url: string): {
  overallEntropy: number;
  subdomainEntropy: number;
  pathEntropy: number;
  deviationFromBaseline: number;
  riskIndicator: 'low' | 'medium' | 'high' | 'critical';
  explanation: string;
} {
  const { subdomain, domain, path, fullAnalysis } = preprocessUrlForEntropy(url);
  
  const overallEntropy = calculateEntropy(fullAnalysis);
  const subdomainEntropy = subdomain ? calculateEntropy(subdomain) : 0;
  const pathEntropy = path ? calculateEntropy(path) : 0;
  
  // Compare to baseline (average legitimate domain entropy ~2.5)
  const baselineEntropy = ENTROPY_BASELINES[domain.toLowerCase()] || 2.5;
  const deviationFromBaseline = overallEntropy - baselineEntropy;
  
  // Determine risk level based on thresholds from strategy doc
  let riskIndicator: 'low' | 'medium' | 'high' | 'critical';
  let explanation: string;
  
  if (overallEntropy < 3.5) {
    riskIndicator = 'low';
    explanation = 'Human-readable domain with normal character distribution';
  } else if (overallEntropy < 4.0) {
    riskIndicator = 'medium';
    explanation = 'Slightly elevated randomness - verify domain carefully';
  } else if (overallEntropy < 4.5) {
    riskIndicator = 'high';
    explanation = 'Statistically suspicious - likely auto-generated domain';
  } else {
    riskIndicator = 'critical';
    explanation = 'Extremely high randomness - strong indicator of phishing';
  }
  
  // Subdomain entropy is particularly suspicious if high
  if (subdomainEntropy > 3.5) {
    riskIndicator = riskIndicator === 'low' ? 'medium' : 
                    riskIndicator === 'medium' ? 'high' : 'critical';
    explanation += ' (suspicious subdomain pattern detected)';
  }
  
  return {
    overallEntropy,
    subdomainEntropy,
    pathEntropy,
    deviationFromBaseline,
    riskIndicator,
    explanation
  };
}

// Crowdsourced Threat Intelligence Registry (simulated)
// In production, this would be a real-time database of reported threats
const VICT_THREAT_REGISTRY = new Set([
  'sbi-kyc-update.tk',
  'amaz0n-prizes.xyz',
  'faceb00k-login.com',
  'paypa1-secure.ml',
  'netfl1x-verify.cf',
  'googel-login.ga',
  'micros0ft-support.gq',
  'hdfc-netbank-update.online',
  'icici-kyc-verify.site',
  'paytm-cashback-claim.xyz',
]);

// Check if URL is in VICT Threat Registry
export function checkThreatRegistry(domain: string): boolean {
  const cleanDomain = domain.toLowerCase().replace(/^www\./, '');
  return VICT_THREAT_REGISTRY.has(cleanDomain);
}

// Add URL to threat registry (crowdsourced reporting)
export function reportToRegistry(url: string): void {
  try {
    const domain = extractDomain(url).toLowerCase().replace(/^www\./, '');
    VICT_THREAT_REGISTRY.add(domain);
  } catch {
    // Invalid URL, skip
  }
}

// Common legitimate domains to check for typosquatting
const LEGITIMATE_DOMAINS = [
  'google.com', 'facebook.com', 'amazon.com', 'apple.com', 'microsoft.com',
  'paypal.com', 'netflix.com', 'instagram.com', 'twitter.com', 'linkedin.com',
  'bank', 'paytm', 'phonepe', 'gpay', 'whatsapp', 'telegram'
];

// Suspicious keywords often found in phishing
const SUSPICIOUS_KEYWORDS = [
  'verify', 'suspend', 'urgent', 'immediately', 'blocked', 'expired',
  'winner', 'prize', 'lottery', 'claim', 'reward', 'free', 'bonus',
  'account', 'password', 'login', 'security', 'update', 'confirm',
  'otp', 'pin', 'cvv', 'ssn', 'kyc', 'bank', 'transfer', 'payment',
  'limited time', 'act now', 'click here', 'dear customer', 'dear user'
];

const TANGILSH_TOKENS = [
  'ungal', 'unga', 'udanadi', 'udane', 'seiya', 'seyyavum', 'illai endral', 'seiyapadum',
  'current cut', 'eb bill', 'min variyam', 'otp sollunga', 'share pannunga', 'link click pannunga',
  'kandipa', 'ippo', 'iniku', 'naalai', 'magalir urimai thogai', 'pudhumai penn', 'amma scheme',
  'aadhar update', 'pan link', 'bank account block', 'freeze aagidum', 'varumanam', 'scholarship register'
];

const EB_ARCHETYPE_WORDS = ['eb', 'electricity', 'current cut', 'power cut', 'bill update', 'tneb'];
const GOVT_SCHEME_WORDS = ['magalir urimai thogai', 'pudhumai penn', 'scheme', 'subsidy', 'scholarship', 'registration'];
const UPI_COLLECT_WORDS = ['upi', 'collect request', 'approve', 'gpay', 'phonepe', 'paytm', 'autopay', 'mandate'];
const BANK_CLONE_WORDS = ['sbi', 'iob', 'tmb', 'canara', 'hdfc', 'icici', 'netbanking', 'kyc'];

const REGIONAL_BANKS: Array<{ bank: string; match: string[]; legitDomains: string[] }> = [
  { bank: 'SBI', match: ['sbi', 'statebank'], legitDomains: ['sbi.co.in', 'onlinesbi.sbi'] },
  { bank: 'IOB', match: ['iob', 'indian overseas'], legitDomains: ['iob.in'] },
  { bank: 'TMB', match: ['tmb', 'tamilnad mercantile'], legitDomains: ['tmbnet.in', 'tmb.in'] },
  { bank: 'Canara Bank', match: ['canara'], legitDomains: ['canarabank.com'] },
  { bank: 'Indian Bank', match: ['indianbank'], legitDomains: ['indianbank.in'] },
];

const SOUTH_INDIA_THREAT_PULSE: RegionalThreatCluster[] = [
  {
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    activeCampaign: 'Free Petrol WhatsApp Forward',
    riskScore: 92,
    reports24h: 57,
    sampleBait: 'Free petrol voucher claim pannunga - limited slots',
    channel: 'whatsapp'
  },
  {
    district: 'Chennai',
    state: 'Tamil Nadu',
    activeCampaign: 'EB Bill Current Cut Threat',
    riskScore: 88,
    reports24h: 41,
    sampleBait: 'Ungal EB bill update seiya illai endral current cut seiyapadum',
    channel: 'sms'
  },
  {
    district: 'Madurai',
    state: 'Tamil Nadu',
    activeCampaign: 'UPI Collect Auto-Approve Trap',
    riskScore: 84,
    reports24h: 33,
    sampleBait: 'Refund receive panna UPI collect request approve pannunga',
    channel: 'upi'
  },
  {
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    activeCampaign: 'Fake Scholarship Registration',
    riskScore: 79,
    reports24h: 26,
    sampleBait: 'Student scheme final slot - register now with OTP',
    channel: 'whatsapp'
  },
  {
    district: 'Hyderabad',
    state: 'Telangana',
    activeCampaign: 'KYC Freeze Bank Clone',
    riskScore: 77,
    reports24h: 24,
    sampleBait: 'KYC pending - account freeze avoid cheyyandi',
    channel: 'sms'
  }
];

export function getRegionalThreatPulse(): RegionalThreatCluster[] {
  return [...SOUTH_INDIA_THREAT_PULSE].sort((a, b) => b.riskScore - a.riskScore);
}

// Fetch live threat pulse from Supabase community reports (for dashboard)
export async function getRegionalThreatPulseFromSupabase() {
  if (process.env.NEXT_PUBLIC_SUPABASE_SCHEMA_READY !== "true") {
    return getRegionalThreatPulse();
  }

  try {
    // Dynamically import Supabase client (browser-safe)
    const { createClient } = await import("@/utils/supabase/client");
    const supabase = createClient();
    
    // Fetch aggregated threat data from the last 24 hours
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    
    const { data: reports, error } = await supabase
      .from("threat_reports")
      .select("district, state, campaign, channel, risk_score, created_at")
      .gte("created_at", oneDayAgo)
      .order("risk_score", { ascending: false })
      .limit(50);
    
    if (error || !reports) {
      console.warn("Failed to fetch live threat pulse, using fallback:", error);
      return getRegionalThreatPulse();
    }
    
    // Aggregate reports by district/state/campaign
    const aggregated: Record<string, { cluster: RegionalThreatCluster; count: number }> = {};
    
    reports.forEach((report: any) => {
      const key = `${report.district}-${report.state}`;
      
      if (!aggregated[key]) {
        aggregated[key] = {
          cluster: {
            district: report.district,
            state: report.state,
            activeCampaign: report.campaign || 'Unknown Campaign',
            riskScore: report.risk_score || 50,
            reports24h: 0,
            sampleBait: 'Community-reported threat',
            channel: report.channel || 'whatsapp'
          },
          count: 0
        };
      }
      
      aggregated[key].count += 1;
      aggregated[key].cluster.reports24h = aggregated[key].count;
      // Update risk score as average
      aggregated[key].cluster.riskScore = Math.round(
        (aggregated[key].cluster.riskScore + report.risk_score) / 2
      );
    });
    
    // Convert to array and sort by risk score
    const threatPulse = Object.values(aggregated)
      .map(item => item.cluster)
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, 10); // Top 10 threats
    
    return threatPulse.length > 0 ? threatPulse : getRegionalThreatPulse();
  } catch (error) {
    console.warn("Error fetching live threat pulse:", error);
    return getRegionalThreatPulse();
  }
}

// Common phishing URL patterns
const SUSPICIOUS_PATTERNS = [
  /\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/, // IP address in URL
  /@/, // @ symbol in URL
  /-{2,}/, // Multiple dashes
  /\.tk$|\.ml$|\.ga$|\.cf$|\.gq$/, // Free domains often used in phishing
  /\.(xyz|top|club|online|site|info|click)$/i, // Suspicious TLDs
  /secure[.-]|login[.-]|verify[.-]|update[.-]/i, // Suspicious subdomains
  /[0-9]{5,}/, // Long numbers in URL
  /\.(php|asp)\?/i, // Query strings with scripts
];

// Typosquatting patterns (character substitutions)
const TYPO_SUBSTITUTIONS: Record<string, string[]> = {
  'o': ['0', 'oo'],
  'l': ['1', 'i', 'll'],
  'i': ['1', 'l', 'ii'],
  'e': ['3', 'ee'],
  'a': ['4', '@', 'aa'],
  's': ['5', '$', 'ss'],
  'g': ['9', 'gg'],
};

function checkTyposquatting(domain: string): { isTypo: boolean; similar: string | null } {
  const cleanDomain = domain.toLowerCase().split('.')[0];
  
  for (const legit of LEGITIMATE_DOMAINS) {
    const legitName = legit.split('.')[0];
    
    // Check for simple character additions/removals
    if (Math.abs(cleanDomain.length - legitName.length) <= 2) {
      let differences = 0;
      const maxLen = Math.max(cleanDomain.length, legitName.length);
      for (let i = 0; i < maxLen; i++) {
        if (cleanDomain[i] !== legitName[i]) differences++;
      }
      if (differences <= 2 && differences > 0) {
        return { isTypo: true, similar: legit };
      }
    }
    
    // Check for character substitutions
    let substituted = cleanDomain;
    for (const [char, subs] of Object.entries(TYPO_SUBSTITUTIONS)) {
      for (const sub of subs) {
        substituted = substituted.replace(new RegExp(sub, 'g'), char);
      }
    }
    if (substituted === legitName && substituted !== cleanDomain) {
      return { isTypo: true, similar: legit };
    }
  }
  
  return { isTypo: false, similar: null };
}

function normalizeTanglish(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,!?():;\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function analyzeTanglishDialect(text: string): DialectAnalysis {
  const normalizedText = normalizeTanglish(text);
  const tokens = TANGILSH_TOKENS.filter(token => normalizedText.includes(token));
  const confidence = Math.min(tokens.length / 8, 1);

  return {
    hasTanglish: tokens.length >= 2,
    confidence,
    tokens,
    normalizedText,
  };
}

function inferMessageChannel(text: string): ScamChannel {
  const normalized = text.toLowerCase();

  if (normalized.includes('whatsapp') || normalized.includes('wa.me') || normalized.includes('forward this')) {
    return 'whatsapp';
  }
  if (normalized.includes('upi') || normalized.includes('gpay') || normalized.includes('phonepe') || normalized.includes('paytm')) {
    return 'upi';
  }
  if (normalized.includes('ocr') || normalized.includes('screenshot') || normalized.includes('image')) {
    return 'ocr';
  }
  if (normalized.includes('sms') || normalized.includes('message')) {
    return 'sms';
  }

  return 'unknown';
}

function detectScamArchetypes(text: string): ScamArchetype[] {
  const normalized = text.toLowerCase();
  const archetypes = new Set<ScamArchetype>();

  if (EB_ARCHETYPE_WORDS.some(word => normalized.includes(word))) archetypes.add('eb-office');
  if (GOVT_SCHEME_WORDS.some(word => normalized.includes(word))) archetypes.add('govt-scheme');
  if (UPI_COLLECT_WORDS.some(word => normalized.includes(word))) archetypes.add('upi-collect');
  if (BANK_CLONE_WORDS.some(word => normalized.includes(word))) archetypes.add('bank-clone');
  if (['winner', 'lottery', 'prize', 'gift', 'free petrol', 'cashback'].some(word => normalized.includes(word))) archetypes.add('lottery');
  if (['blocked', 'freeze', 'suspended', 'terminated', 'current cut'].some(word => normalized.includes(word))) archetypes.add('account-freeze');
  if (['forward this', 'share with', 'group invite', 'whatsapp'].some(word => normalized.includes(word))) archetypes.add('whatsapp-forward');

  return Array.from(archetypes);
}

function getCommunityAlert(archetypes: ScamArchetype[]): CommunityThreatAlert | null {
  if (archetypes.length === 0) return null;

  if (archetypes.includes('eb-office')) {
    return {
      zone: 'Chennai + North TN',
      campaign: 'EB Current Cut SMS Wave',
      severity: 'outbreak',
      affectedPincodes: ['600001', '600040', '600083'],
      reportsLast24h: 41,
    };
  }

  if (archetypes.includes('upi-collect')) {
    return {
      zone: 'Madurai + Trichy Belt',
      campaign: 'UPI Collect Approval Scam',
      severity: 'active',
      affectedPincodes: ['625001', '620001', '620018'],
      reportsLast24h: 33,
    };
  }

  if (archetypes.includes('lottery') || archetypes.includes('whatsapp-forward')) {
    return {
      zone: 'Coimbatore + Erode',
      campaign: 'Free Petrol WhatsApp Campaign',
      severity: 'active',
      affectedPincodes: ['641001', '641018', '638001'],
      reportsLast24h: 57,
    };
  }

  return {
    zone: 'South India',
    campaign: 'Regional Multi-Channel Scam Activity',
    severity: 'watch',
    affectedPincodes: ['560001', '500001', '695001'],
    reportsLast24h: 22,
  };
}

function detectVisualCloneTarget(url: string, domain: string): string | null {
  const normalizedUrl = url.toLowerCase();
  const normalizedDomain = domain.toLowerCase().replace(/^www\./, '');

  for (const bank of REGIONAL_BANKS) {
    const hasBankReference = bank.match.some(token => normalizedUrl.includes(token));
    const isLegitDomain = bank.legitDomains.some(legit => normalizedDomain.includes(legit));

    if (hasBankReference && !isLegitDomain) {
      return bank.bank;
    }
  }

  return null;
}

function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
    return urlObj.hostname;
  } catch {
    return url.split('/')[0];
  }
}

type ScanRequestType = 'url' | 'message' | 'ocr';

async function callScanApi(input: string, scanType: ScanRequestType): Promise<ScanResult> {
  const response = await fetch('/api/scan', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ input, scanType }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || 'Scan API request failed');
  }

  return (await response.json()) as ScanResult;
}

export async function scanUrl(url: string): Promise<ScanResult> {
  return callScanApi(url, 'url');
}

export async function scanMessage(message: string): Promise<ScanResult> {
  return callScanApi(message, 'message');
}
