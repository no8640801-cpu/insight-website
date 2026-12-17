import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getBookingBase } from "@/lib/expert-api";
import { CREDIT_COSTS, InsufficientCreditsError, NO_CREDITS_RESPONSE, refundCredits, spendCredits } from "@/lib/credits";

export const maxDuration = 60;

const CHAT_WEBHOOK_ID = "c83fc3db-883e-47d1-9176-71ee2534b20d";

function getChatUrl() {
  const explicit = process.env.N8N_CHATBOT_WEBHOOK_URL?.trim();

  if (explicit) return explicit;

  const base = getBookingBase();

  return base
    ? `${base.replace(/\/$/, "")}/webhook/${CHAT_WEBHOOK_ID}/chat`
    : null;
}

/**
 * GET: Check whether the current customer is authenticated.
 */
export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json(
        { signedIn: false },
        { status: 401 }
      );
    }

    return NextResponse.json({ signedIn: true });

  } catch (error) {
    console.error("Chat authentication error:", error);

    return NextResponse.json(
      { signedIn: false },
      { status: 401 }
    );
  }
}

/**
 * POST: Send authenticated messages to n8n.
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    // 1. Get current Supabase session
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    const accessToken = session?.access_token;

    // 2. Temporary authentication diagnostics
    console.log("CHAT AUTH CHECK:", {
      hasSession: !!session,
      hasAccessToken: !!accessToken,
      userId: session?.user?.id ?? null,
      sessionError: sessionError?.message ?? null,
    });

    if (sessionError || !accessToken) {
      return NextResponse.json(
        { error: "Please sign in to chat with the assistant." },
        { status: 401 }
      );
    }

    // 3. Verify user using Supabase Auth
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(accessToken);

    if (userError || !user) {
      console.error("CHAT USER VERIFICATION FAILED:", {
        error: userError?.message ?? "User not found",
      });

      return NextResponse.json(
        { error: "Your session is invalid or expired. Please sign in again." },
        { status: 401 }
      );
    }

    // 4. Validate incoming message
    let body: any;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const message =
      typeof body?.message === "string"
        ? body.message.trim()
        : "";

    if (!message) {
      return NextResponse.json(
        { error: "Message is empty." },
        { status: 400 }
      );
    }

    if (message.length > 2000) {
      return NextResponse.json(
        { error: "Your message is too long." },
        { status: 400 }
      );
    }

    // 5. Get n8n Production URL
    const url = getChatUrl();

    if (!url) {
      console.error("N8N CHAT URL IS MISSING");

      return NextResponse.json(
        { error: "The assistant is not configured yet." },
        { status: 500 }
      );
    }

    // 5b. Charge credits for this message (refunded if the assistant fails)
    try {
      await spendCredits(supabase, CREDIT_COSTS.ai_assistant, "ai_assistant");
    } catch (creditError) {
      if (creditError instanceof InsufficientCreditsError) {
        return NextResponse.json(
          { ...NO_CREDITS_RESPONSE, required: CREDIT_COSTS.ai_assistant },
          { status: 402 }
        );
      }
      throw creditError;
    }

    // 6. Prepare request headers
    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };

    const n8nUser = process.env.N8N_CHATBOT_USER?.trim();
    const n8nPassword = process.env.N8N_CHATBOT_PASSWORD?.trim();

    if (n8nUser && n8nPassword) {
      headers.Authorization =
        `Basic ${Buffer.from(
          `${n8nUser}:${n8nPassword}`
        ).toString("base64")}`;
    }

    // 7. Send message + authentication metadata to n8n
    const n8nPayload = {
      action: "sendMessage",
      sessionId: user.id,
      chatInput: message,

      metadata: {
        accessToken: accessToken,
        userId: user.id,
        email: user.email ?? "",
      },
    };

    console.log("CHAT N8N REQUEST CHECK:", {
      hasAccessToken: !!n8nPayload.metadata.accessToken,
      hasUserId: !!n8nPayload.metadata.userId,
      hasEmail: !!n8nPayload.metadata.email,
    });

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(n8nPayload),
      cache: "no-store",
      signal: AbortSignal.timeout(55000),
    });

    // 8. Handle n8n errors
    if (!response.ok) {
      const errorText = await response.text();

      console.error("N8N RESPONSE ERROR:", {
        status: response.status,
        body: errorText.slice(0, 500),
      });

      await refundCredits(user.id, CREDIT_COSTS.ai_assistant);

      return NextResponse.json(
        { error: "The assistant could not process your message." },
        { status: 502 }
      );
    }

    // 9. Read assistant response
    const raw = await response.json();

    const data = Array.isArray(raw)
      ? raw[0]
      : raw;

    const reply =
      data?.output ??
      data?.text ??
      data?.message;

    if (
      typeof reply !== "string" ||
      !reply.trim()
    ) {
      console.error("INVALID N8N RESPONSE FORMAT");
      await refundCredits(user.id, CREDIT_COSTS.ai_assistant);

      return NextResponse.json(
        { error: "The assistant returned an empty reply." },
        { status: 502 }
      );
    }

    // 10. Return response to website
    return NextResponse.json({
      reply: reply.trim(),
    });

  } catch (error) {
    console.error("CHATBOT API ERROR:", error);

    return NextResponse.json(
      { error: "The assistant is unavailable right now. Please try again." },
      { status: 502 }
    );
  }
}
