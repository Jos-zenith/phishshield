import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/institution-api";

type SyncBody = {
  phone_hash?: string;
  score?: number;
  rating?: string;
  accuracy_rate?: number;
  simulations_completed?: number;
  scans_completed?: number;
  threats_reported?: number;
  user_id?: string;
};

function clampScore(value: number): number {
  return Math.min(Math.max(Math.round(value), 300), 850);
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as SyncBody | null;
  const phoneHash = body?.phone_hash?.trim();

  if (!phoneHash) {
    return NextResponse.json({ error: "Missing phone_hash" }, { status: 400 });
  }

  const score = typeof body?.score === "number" ? clampScore(body.score) : 500;
  try {
    const supabase = createServiceClient();

    const { data: existing } = await supabase
      .from("cyber_credit_scores")
      .select("share_with_institutions")
      .eq("phone_hash", phoneHash)
      .maybeSingle<{ share_with_institutions: boolean | null }>();

    const timestamp = new Date().toISOString();
    const payload = {
      user_id: body?.user_id || null,
      phone_hash: phoneHash,
      score,
      rating: body?.rating || null,
      accuracy_rate: typeof body?.accuracy_rate === "number" ? body.accuracy_rate : null,
      simulations_completed:
        typeof body?.simulations_completed === "number" ? body.simulations_completed : null,
      scans_completed: typeof body?.scans_completed === "number" ? body.scans_completed : null,
      threats_reported: typeof body?.threats_reported === "number" ? body.threats_reported : null,
      share_with_institutions: existing?.share_with_institutions ?? false,
      updated_at: timestamp,
      computed_at: timestamp,
    };

    const { error } = await supabase.from("cyber_credit_scores").upsert(payload, {
      onConflict: "phone_hash",
    });

    if (error) {
      console.warn("Score sync skipped:", error.message);
      return NextResponse.json({ success: true, degraded: true }, { status: 200 });
    }
  } catch (error) {
    console.warn("Score sync unavailable:", error);
    return NextResponse.json({ success: true, degraded: true }, { status: 200 });
  }

  return NextResponse.json({ success: true }, { status: 200 });
}
