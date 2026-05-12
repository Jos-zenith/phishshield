import { NextRequest, NextResponse } from "next/server";
import { createServiceClient, hashPhone, normalizePhone } from "@/lib/institution-api";

type LookupBody = {
  phone?: string;
};

type ApiKeyRecord = {
  id: string;
  institution_name: string;
  tier: "basic" | "premium";
  rate_limit_per_min: number | null;
  is_active: boolean;
};

type ScoreRecord = {
  score: number;
  rating: string | null;
  accuracy_rate: number | null;
  simulations_completed: number | null;
  scans_completed: number | null;
  threats_reported: number | null;
  share_with_institutions: boolean | null;
  computed_at: string | null;
};

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(apiKeyId: string, limitPerMin: number): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(apiKeyId);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(apiKeyId, { count: 1, resetAt: now + 60_000 });
    return true;
  }

  if (entry.count >= limitPerMin) {
    return false;
  }

  entry.count += 1;
  return true;
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get("x-api-key");

  if (!apiKey) {
    return NextResponse.json({ error: "Missing X-API-Key header" }, { status: 401 });
  }

  const supabase = createServiceClient();

  const { data: keyRecord, error: keyError } = await supabase
    .from("institution_api_keys")
    .select("id,institution_name,tier,rate_limit_per_min,is_active")
    .eq("api_key", apiKey)
    .maybeSingle<ApiKeyRecord>();

  if (keyError || !keyRecord?.is_active) {
    return NextResponse.json({ error: "Invalid or inactive API key" }, { status: 401 });
  }

  const rateLimitPerMin = Number(keyRecord.rate_limit_per_min || 100);
  if (!checkRateLimit(keyRecord.id, rateLimitPerMin)) {
    return NextResponse.json(
      { error: "Rate limit exceeded", retry_after_seconds: 60 },
      { status: 429 },
    );
  }

  const body = (await req.json().catch(() => null)) as LookupBody | null;
  const phone = body?.phone?.trim();

  if (!phone) {
    return NextResponse.json(
      { error: "Request body must contain { phone: string }" },
      { status: 400 },
    );
  }

  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    return NextResponse.json({ error: "Phone number is invalid" }, { status: 400 });
  }

  const phoneHash = hashPhone(normalizedPhone);

  const { data: scoreRecord } = await supabase
    .from("cyber_credit_scores")
    .select(
      "score,rating,accuracy_rate,simulations_completed,scans_completed,threats_reported,share_with_institutions,computed_at",
    )
    .eq("phone_hash", phoneHash)
    .maybeSingle<ScoreRecord>();

  const resultReturned = !scoreRecord
    ? "not_found"
    : !scoreRecord.share_with_institutions
      ? "no_consent"
      : "found";

  const [logResult, keyUpdateResult] = await Promise.allSettled([
    supabase.from("institution_query_log").insert({
      api_key_id: keyRecord.id,
      queried_phone_hash: phoneHash,
      result_returned: resultReturned,
    }),
    supabase
      .from("institution_api_keys")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", keyRecord.id),
  ]);

  if (logResult.status === "rejected") {
    console.warn("Failed to write institution query log:", logResult.reason);
  }

  if (keyUpdateResult.status === "rejected") {
    console.warn("Failed to update institution last_used_at:", keyUpdateResult.reason);
  }

  if (!scoreRecord) {
    return NextResponse.json({ found: false, reason: "user_not_registered" }, { status: 200 });
  }

  if (!scoreRecord.share_with_institutions) {
    return NextResponse.json({ found: false, reason: "user_consent_not_given" }, { status: 200 });
  }

  const response: Record<string, unknown> = {
    found: true,
    score: scoreRecord.score,
    rating: scoreRecord.rating,
    computed_at: scoreRecord.computed_at,
    data_source: "VICT — Virtual Intelligence Cyber Trainer",
  };

  if (keyRecord.tier === "premium") {
    response.breakdown = {
      accuracy_rate: scoreRecord.accuracy_rate,
      simulations_completed: scoreRecord.simulations_completed,
      scans_completed: scoreRecord.scans_completed,
      threats_reported: scoreRecord.threats_reported,
    };
  }

  return NextResponse.json(response, { status: 200 });
}
