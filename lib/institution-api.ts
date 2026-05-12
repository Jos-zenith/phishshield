import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import crypto from "crypto";

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function hashPhone(phone: string): string {
  return crypto.createHash("sha256").update(normalizePhone(phone)).digest("hex");
}

export function createServiceClient(): SupabaseClient {
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Missing Supabase service environment variables");
  }

  return createClient(supabaseUrl, supabaseServiceKey);
}
