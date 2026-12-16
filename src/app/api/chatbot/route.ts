import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

function getChatUrl() {
  const url = process.env.N8N_CHATBOT_WEBHOOK_URL?.trim();

  if (!url) return null;

  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:") return null;

    return parsed.toString();
  } catch {
    return null;
  }
}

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

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    // Authenticate using the server-side Supabase session
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Please sign in to chat with the assistant." },
        { status: 401 }
      );
    }

    // Retrieve the session token for n8n verification
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      return NextResponse.json(
        { error: "Your session is unavailable. Please sign in again." },
        { status: 401 }
      );
    }

    const accessToken = session.access_token;

    // Validate message
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const message =
      typeof body === "object" &&
      body !== null &&
      "message" in body &&
      typeof body.message === "string"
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

    const url = getChatUrl();

    if (!url) {
      console.error("Invalid or missing N8N_CHATBOT_WEBHOOK_URL");

      return NextResponse.json(
        { error: "The assistant is not configured yet." },
        { status: 500 }
      );
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    const n8nUser = process.env.N8N_CHATBOT_USER?.trim();
    const n8nPassword = process.env.N8N_CHATBOT_PASSWORD?.trim();

    if (n8nUser && n8nPassword) {
      const credentials = Buffer.from(`${n8nUser}:${n8nPassword}`).toString(
        "base64"
      );
      headers.Authorization = `Basic ${credentials}`;
    }

    const payload = {
      action: "sendMessage",
      sessionId: user.id,
      chatInput: message,
      metadata: {
        accessToken,
        userId: user.id,
        email: user.email ?? "",
      },
    };

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(55000),
    });

    if (!response.ok) {
      const errorText = await response.text();

      console.error("n8n error:", {
        status: response.status,
        body: errorText.slice(0, 500),
      });

      return NextResponse.json(
        { error: "The assistant could not process your message." },
        { status: 502 }
      );
    }

    const raw = await response.json();

    const data = Array.isArray(raw) ? raw[0] : raw;

    const reply = data?.output ?? data?.text ?? data?.message;

    if (typeof reply !== "string" || !reply.trim()) {
      console.error("Unexpected n8n response format");

      return NextResponse.json(
        { error: "The assistant returned an invalid reply." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      reply: reply.trim(),
    });
  } catch (error) {
    console.error("Chatbot API error:", error);

    return NextResponse.json(
      { error: "The assistant is unavailable right now. Please try again." },
      { status: 502 }
    );
  }
}
