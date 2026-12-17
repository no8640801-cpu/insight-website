import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getBookingBase } from "@/lib/expert-api";
import { CREDIT_COSTS, InsufficientCreditsError, NO_CREDITS_RESPONSE, refundCredits, spendCredits } from "@/lib/credits";

export const maxDuration = 120;

function getAdvisorUrl() {
  const explicit = process.env.N8N_DATA_ADVISOR_WEBHOOK_URL?.trim();
  if (explicit) return explicit;
  const base = process.env.N8N_BOOKING_BASE_URL?.trim() || getBookingBase();
  return base ? `${base}/webhook/costumer_analysis` : null;
}

function getHeaderValue() {
  const name = process.env.N8N_DATA_ADVISOR_HEADER_NAME?.trim() || "x-insight-secret";
  const value = process.env.N8N_DATA_ADVISOR_HEADER_VALUE?.trim() || process.env.N8N_WEBHOOK_SECRET?.trim();
  return value ? { name, value } : null;
}

function firstValue(data: Record<string, unknown>) {
  if (Array.isArray(data)) return firstValue((data[0] || {}) as Record<string, unknown>);
  return data;
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user ? NextResponse.json({ signedIn: true }) : NextResponse.json({ signedIn: false }, { status: 401 });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to use Data Advisor." }, { status: 401 });

  const url = getAdvisorUrl();
  if (!url) return NextResponse.json({ error: "Data Advisor is not configured yet." }, { status: 500 });

  const contentType = request.headers.get("content-type") || "";
  const outgoing = new FormData();
  let message = "";
  let sessionId = "";
  let datasetKey = "";
  let jobId = crypto.randomUUID();

  if (contentType.includes("multipart/form-data")) {
    const incoming = await request.formData();
    message = String(incoming.get("message") || "").trim();
    sessionId = String(incoming.get("session_id") || "").trim();
    jobId = String(incoming.get("job_id") || jobId).trim();
    datasetKey = String(incoming.get("dataset_key") || "").trim();
    for (const value of incoming.getAll("data")) {
      if (value instanceof File) outgoing.append("data", value, value.name);
    }
  } else {
    try {
      const body = await request.json();
      message = typeof body.message === "string" ? body.message.trim() : "";
      sessionId = typeof body.session_id === "string" ? body.session_id : "";
      jobId = typeof body.job_id === "string" ? body.job_id : jobId;
      datasetKey = typeof body.dataset_key === "string" ? body.dataset_key.trim() : "";
    } catch {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
  }

  if (!message) return NextResponse.json({ error: "Write a question or attach a file first." }, { status: 400 });
  if (message.length > 6000) return NextResponse.json({ error: "Your message is too long. Please shorten it." }, { status: 400 });

  outgoing.set("user_id", user.id);
  outgoing.set("job_id", jobId);
  outgoing.set("sessionId", sessionId || user.id);
  outgoing.set("chatInput", message);
  outgoing.set("instructions", message);
  outgoing.set("action", "sendMessage");
  if (datasetKey) outgoing.set("dataset_key", datasetKey);
  outgoing.set("metadata", JSON.stringify({ userId: user.id, email: user.email || "" }));

  try {
    await spendCredits(supabase, CREDIT_COSTS.data_advisor, "data_advisor", jobId);
  } catch (creditError) {
    if (creditError instanceof InsufficientCreditsError) {
      return NextResponse.json({ ...NO_CREDITS_RESPONSE, required: CREDIT_COSTS.data_advisor }, { status: 402 });
    }
    console.error("Data Advisor credit error:", creditError);
    return NextResponse.json({ error: "Could not check your credits. Please try again." }, { status: 500 });
  }

  const auth = getHeaderValue();
  const headers: HeadersInit = auth ? { [auth.name]: auth.value } : {};

  try {
    const response = await fetch(url, { method: "POST", headers, body: outgoing, cache: "no-store", signal: AbortSignal.timeout(110000) });
    const responseText = await response.text();
    let raw: unknown = {};
    if (responseText.trim()) {
      try {
        raw = JSON.parse(responseText);
      } catch {
        raw = { reply: responseText.trim() };
      }
    }
    if (!response.ok) throw new Error(`Data Advisor returned HTTP ${response.status}.`);
    const data = firstValue(raw as Record<string, unknown>);
    const normalized = data && typeof data === "object" ? data as Record<string, unknown> : { reply: String(data || "") };
    if (typeof normalized.error === "string" && normalized.error.trim()) {
      throw new Error("Data Advisor returned an upstream error.");
    }
    return NextResponse.json({ ...normalized, session_id: sessionId || user.id, job_id: jobId });
  } catch (error) {
    console.error("Data Advisor error:", error);
    await refundCredits(user.id, CREDIT_COSTS.data_advisor, jobId);
    return NextResponse.json({ error: "Data Advisor is unavailable right now. Please try again." }, { status: 502 });
  }
}
 