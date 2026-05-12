import { NextRequest, NextResponse } from "next/server";
import twilio from "twilio";
import { scanMessage, scanUrl } from "@/lib/phishing-scanner";
import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";

// Validate Twilio signature
function validateTwilioSignature(
  request: NextRequest,
  url: string
): boolean {
  const signature = request.headers.get("x-twilio-signature") || "";
  const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;

  if (!twilioAuthToken) {
    console.error("TWILIO_AUTH_TOKEN not configured");
    return false;
  }

  return twilio.validateRequest(twilioAuthToken, signature, url);
}

export async function POST(request: NextRequest) {
  try {
    // Get request body (Twilio sends FormData)
    const formData = await request.formData();
    const from = formData.get("From")?.toString() || "";
    const body = formData.get("Body")?.toString() || "";
    const messageId = formData.get("MessageSid")?.toString() || "";

    console.log(`[WhatsApp] Received message from ${from}: ${body}`);

    // Validate Twilio signature for security
    const url = request.url;
    if (!validateTwilioSignature(request, url)) {
      console.warn("Invalid Twilio signature");
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Message format can be:
    // - A URL/link to scan
    // - A message text containing suspicious phrases
    // - A command like "!scan <url>"

    let scanInput = body.trim();
    let scanType: "url" | "text" | "auto" = "auto";

    // Parse commands
    if (body.startsWith("!scan")) {
      scanInput = body.replace("!scan", "").trim();
      scanType = "url";
    } else if (body.startsWith("!check")) {
      scanInput = body.replace("!check", "").trim();
      scanType = "text";
    }

    // Detect if input is likely a URL
    if (
      scanInput.startsWith("http") ||
      scanInput.includes(".com") ||
      scanInput.includes(".in")
    ) {
      scanType = "url";
    }

    // Perform scan
    let result;
    if (scanType === "url") {
      result = await scanUrl(scanInput);
    } else {
      result = await scanMessage(scanInput);
    }

    // Store report in Supabase for community threat intelligence
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);

    const riskLevel = result.score >= 70 ? "dangerous" : result.score >= 40 ? "suspicious" : "safe";

    // Extract district/state from phone number if possible (optional enhancement)
    const district = "General";
    const state = "India";

    const { error: insertError } = await supabase.from("threat_reports").insert({
      user_phone: from,
      message_content: scanInput,
      risk_level: riskLevel,
      risk_score: result.score,
      channel: scanType === "url" ? "whatsapp" : "sms",
      district,
      state,
      campaign: result.details.archetypes[0] || "Unknown",
      full_result: JSON.stringify(result),
    });

    if (insertError) {
      console.warn("Threat report insert skipped:", insertError.message);
    }

    // Build response message
    let responseText = "";

    if (result.score >= 70) {
      responseText =
        "🚨 *DANGEROUS THREAT DETECTED*\n\n" +
        `Risk Level: ${result.riskLevel.toUpperCase()}\n` +
        `Risk Score: ${result.score}/100\n\n`;

      if (result.flags.length > 0) {
        responseText += "*Why it's dangerous:*\n";
        result.flags.slice(0, 3).forEach((flag) => {
          responseText += `❌ ${flag}\n`;
        });
      }

      responseText += "\n⚠️ *DO NOT click this link or open any files.*\n";
      responseText += "📞 If you've already clicked: Change passwords immediately.\n";
    } else if (result.score >= 40) {
      responseText =
        "⚠️ *SUSPICIOUS - USE CAUTION*\n\n" +
        `Risk Level: ${result.riskLevel.toUpperCase()}\n` +
        `Risk Score: ${result.score}/100\n\n`;

      if (result.flags.length > 0) {
        responseText += "*Suspicious indicators:*\n";
        result.flags.slice(0, 2).forEach((flag) => {
          responseText += `❓ ${flag}\n`;
        });
      }

      responseText += "\n🔍 Verify the sender before clicking or sharing information.\n";
    } else {
      responseText =
        "✅ *APPEARS SAFE*\n\n" +
        `Risk Level: ${result.riskLevel.toUpperCase()}\n` +
        `Risk Score: ${result.score}/100\n\n` +
        "This looks like a legitimate message, but always stay cautious!\n";
    }

    // Add recommendations
    responseText += "\n*Recommendations:*\n";
    result.recommendations.slice(0, 2).forEach((rec) => {
      responseText += `• ${rec}\n`;
    });

    responseText += "\n📱 Report spam: Forward to VICT with *!report*\n";
    responseText += "🔐 Need help? Reply *!help*\n";

    // Send response via Twilio
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_WHATSAPP_NUMBER;

    if (!accountSid || !authToken || !fromNumber) {
      console.error("Missing Twilio configuration");
      return NextResponse.json(
        { error: "WhatsApp service not configured" },
        { status: 500 }
      );
    }

    const client = twilio(accountSid, authToken);

    await client.messages.create({
      from: `whatsapp:${fromNumber}`,
      to: from,
      body: responseText,
    });

    console.log(`[WhatsApp] Sent response to ${from}`);

    // Return success response
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// GET endpoint for webhook verification
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const challenge = searchParams.get("hub.challenge");

  if (!challenge) {
    return NextResponse.json(
      { error: "No challenge provided" },
      { status: 400 }
    );
  }

  // For Meta Business API webhooks - respond with challenge
  return NextResponse.json({ hub: { challenge } }, { status: 200 });
}
