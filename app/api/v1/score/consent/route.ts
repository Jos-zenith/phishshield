import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/institution-api";

type ConsentBody = {
  phone_hash?: string;
  share_with_institutions?: boolean;
};

export async function PATCH(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as ConsentBody | null;
  const phoneHash = body?.phone_hash?.trim();

  if (!phoneHash) {
    return NextResponse.json({ error: "Missing phone_hash" }, { status: 400 });
  }

  if (typeof body?.share_with_institutions !== "boolean") {
    return NextResponse.json(
      { error: "Missing share_with_institutions boolean" },
      { status: 400 },
    );
  }

  try {
    const supabase = createServiceClient();
    const { data: existing, error: lookupError } = await supabase
      .from("cyber_credit_scores")
      .select("phone_hash")
      .eq("phone_hash", phoneHash)
      .maybeSingle<{ phone_hash: string }>();

    if (lookupError) {
      console.warn("Consent lookup skipped:", lookupError.message);
      return NextResponse.json({ success: true, degraded: true }, { status: 200 });
    }

    if (!existing) {
      return NextResponse.json({ success: true, degraded: true }, { status: 200 });
    }

    const { error } = await supabase
      .from("cyber_credit_scores")
      .update({
        share_with_institutions: body.share_with_institutions,
        updated_at: new Date().toISOString(),
      })
      .eq("phone_hash", phoneHash);

    if (error) {
      console.warn("Consent update skipped:", error.message);
      return NextResponse.json({ success: true, degraded: true }, { status: 200 });
    }
  } catch (error) {
    console.warn("Consent update unavailable:", error);
    return NextResponse.json({ success: true, degraded: true }, { status: 200 });
  }

  return NextResponse.json({ success: true }, { status: 200 });
}
