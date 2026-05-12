import { NextResponse } from "next/server";
import type { RiskLevel, ScanResult, ScamArchetype, ScamChannel } from "@/lib/phishing-scanner";

type ScanRequest = {
  input?: string;
  scanType?: "url" | "message" | "ocr";
};

type AnthropicAnalysis = {
  riskLevel?: RiskLevel;
  score?: number;
  flags?: string[];
  redFlags?: string[];
  recommendations?: string[];
  archetypes?: ScamArchetype[];
  dialectAnalysis?: {
    hasTanglish?: boolean;
    tokens?: string[];
  };
};

function safeJsonParse(value: string): AnthropicAnalysis | null {
  try {
    return JSON.parse(value) as AnthropicAnalysis;
  } catch {
    const start = value.indexOf("{");
    const end = value.lastIndexOf("}");

    if (start >= 0 && end > start) {
      try {
        return JSON.parse(value.slice(start, end + 1)) as AnthropicAnalysis;
      } catch {
        return null;
      }
    }

    return null;
  }
}

function encodeVirusTotalUrlId(url: string): string {
  const base64 = Buffer.from(url, "utf8").toString("base64");
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function normalizeUrlForMatch(value: string): string | null {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    return `${parsed.protocol}//${parsed.hostname}${parsed.pathname}`.replace(/\/$/, "").toLowerCase();
  } catch {
    return trimmed.toLowerCase().replace(/\/$/, "");
  }
}

function extractPhishTankUrls(payload: unknown, rawText: string): string[] {
  if (Array.isArray(payload)) {
    return payload
      .map((entry) => {
        if (typeof entry === "string") {
          return entry;
        }

        if (entry && typeof entry === "object") {
          const record = entry as Record<string, unknown>;
          return (
            (typeof record.url === "string" && record.url) ||
            (typeof record.phish_url === "string" && record.phish_url) ||
            (typeof record.link === "string" && record.link) ||
            ""
          );
        }

        return "";
      })
      .filter(Boolean);
  }

  if (payload && typeof payload === "object") {
    const record = payload as Record<string, unknown>;
    const results = Array.isArray(record.results) ? record.results : null;

    if (results) {
      return results
        .map((entry) => {
          if (typeof entry === "string") {
            return entry;
          }

          if (entry && typeof entry === "object") {
            const item = entry as Record<string, unknown>;
            return (
              (typeof item.url === "string" && item.url) ||
              (typeof item.phish_url === "string" && item.phish_url) ||
              (typeof item.link === "string" && item.link) ||
              ""
            );
          }

          return "";
        })
        .filter(Boolean);
    }
  }

  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.flatMap((line) => {
    const csvParts = line.split(",").map((part) => part.trim());

    if (csvParts.length > 1) {
      const urlCandidate = csvParts.find((part) => /^https?:\/\//i.test(part) || part.includes("."));
      return urlCandidate ? [urlCandidate.replace(/^"|"$/g, "")] : [];
    }

    return /^https?:\/\//i.test(line) ? [line.replace(/^"|"$/g, "")] : [];
  });
}

async function fetchVirusTotalLookup(url: string) {
  const apiKey = process.env.VT_API_KEY;

  if (!apiKey) {
    return null;
  }

  const urlId = encodeVirusTotalUrlId(url);
  const response = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
    headers: {
      "x-apikey": apiKey,
    },
  });

  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  const stats = data?.data?.attributes?.last_analysis_stats;
  const malicious = Number(stats?.malicious || 0);
  const suspicious = Number(stats?.suspicious || 0);

  return {
    source: "virustotal",
    malicious,
    suspicious,
    flagged: malicious > 0 || suspicious > 0,
  };
}

async function fetchPhishTankLookup(url: string) {
  const feedUrl = process.env.PHISHTANK_FEED_URL;

  if (!feedUrl) {
    return null;
  }

  const response = await fetch(feedUrl);

  if (!response.ok) {
    return null;
  }

  const rawText = await response.text();
  let data: unknown = null;

  try {
    data = JSON.parse(rawText);
  } catch {
    data = null;
  }

  const normalizedUrl = normalizeUrlForMatch(url);
  const feedUrls = extractPhishTankUrls(data, rawText)
    .map(normalizeUrlForMatch)
    .filter((candidate): candidate is string => Boolean(candidate));

  const match = normalizedUrl ? feedUrls.includes(normalizedUrl) : false;

  return {
    source: "phishtank",
    flagged: Boolean(match),
  };
}

async function fetchAnthropicAnalysis(input: string, scanType: ScamChannel) {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return null;
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system:
        "You are a cybersecurity expert. Analyze the given URL or message for phishing/scam indicators. Return JSON: { riskLevel: 'safe'|'suspicious'|'dangerous', score: 0-100, flags: string[], redFlags: string[], recommendations: string[], archetypes: string[], dialectAnalysis: { hasTanglish: bool, tokens: string[] } }",
      messages: [
        {
          role: "user",
          content: `Analyze this for scams targeting Indian users, especially Tanglish patterns:\n\n${scanType === "url" ? `URL: ${input}` : input}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    return null;
  }

  const payload = await response.json();
  const text = payload?.content?.[0]?.text;

  if (typeof text !== "string") {
    return null;
  }

  return safeJsonParse(text);
}

function coerceRiskLevel(value: unknown): RiskLevel {
  if (value === "safe" || value === "suspicious" || value === "dangerous") {
    return value;
  }

  return "suspicious";
}

function buildFallbackResult(input: string, scanType: ScamChannel): ScanResult {
  const isUrl = scanType === "url";

  return {
    riskLevel: isUrl ? "safe" : "suspicious",
    score: isUrl ? 72 : 68,
    flags: ["AI analysis unavailable, using fallback scan"],
    recommendations: [
      "Configure ANTHROPIC_API_KEY to enable semantic phishing analysis",
      isUrl ? "Verify the destination domain before continuing" : "Treat unknown requests for credentials or money as suspicious",
    ],
    details: {
      channel: scanType,
      hasHttps: isUrl ? input.trim().toLowerCase().startsWith("https://") : false,
      domainAge: "Unknown",
      suspiciousKeywords: [],
      urlPatterns: [],
      typosquatting: false,
      entropyScore: 0,
      entropyAnalysis: null,
      threatIntelMatch: false,
      archetypes: [],
      dialectAnalysis: null,
      communityAlert: null,
      visualCloneTarget: null,
    },
    redFlags: ["Fallback response without live API analysis"],
  };
}

export async function POST(req: Request) {
  const body = (await req.json()) as ScanRequest;
  const input = body.input?.trim();
  const scanType = body.scanType || "message";
  const resultChannel: ScamChannel = scanType === "url" ? "url" : "sms";

  if (!input) {
    return NextResponse.json({ error: "Missing input" }, { status: 400 });
  }

  const [anthropicAnalysis, virusTotalResult, phishTankResult] = await Promise.all([
    fetchAnthropicAnalysis(input, scanType),
    scanType === "url" ? fetchVirusTotalLookup(input) : Promise.resolve(null),
    scanType === "url" ? fetchPhishTankLookup(input) : Promise.resolve(null),
  ]);

  if (!anthropicAnalysis) {
    return NextResponse.json(buildFallbackResult(input, scanType));
  }

  const threatIntelMatch = Boolean(virusTotalResult?.flagged || phishTankResult?.flagged);
  const score = Math.max(
    0,
    Math.min(
      100,
      typeof anthropicAnalysis.score === "number"
        ? anthropicAnalysis.score - (threatIntelMatch ? 10 : 0)
        : threatIntelMatch
          ? 40
          : 70,
    ),
  );

  const result: ScanResult = {
    riskLevel: coerceRiskLevel(anthropicAnalysis.riskLevel),
    score,
    flags: anthropicAnalysis.flags || [],
    recommendations: anthropicAnalysis.recommendations || [],
    details: {
      channel: resultChannel,
      hasHttps: scanType === "url" ? input.toLowerCase().startsWith("https://") : false,
      domainAge: threatIntelMatch ? "Threat feed hit" : "Unknown",
      suspiciousKeywords: [],
      urlPatterns: [],
      typosquatting: false,
      entropyScore: 0,
      entropyAnalysis: null,
      threatIntelMatch,
      archetypes: anthropicAnalysis.archetypes || [],
      dialectAnalysis: anthropicAnalysis.dialectAnalysis
        ? {
            hasTanglish: Boolean(anthropicAnalysis.dialectAnalysis.hasTanglish),
            confidence: anthropicAnalysis.dialectAnalysis.hasTanglish ? 1 : 0,
            tokens: anthropicAnalysis.dialectAnalysis.tokens || [],
            normalizedText: input.toLowerCase(),
          }
        : null,
      communityAlert: null,
      visualCloneTarget: null,
    },
    redFlags: anthropicAnalysis.redFlags || [],
  };

  return NextResponse.json(result);
}