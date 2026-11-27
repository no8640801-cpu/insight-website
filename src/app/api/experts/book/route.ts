import { NextResponse } from "next/server";
import { SERVICES, getActiveExpert } from "@/lib/expert-directory";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  BOOKING_WINDOW_DAYS,
  HOUR_MS,
  SLOT_TIMES,
  cairoWallToDate,
  isDateString,
  weekdayOf,
} from "@/lib/expert-time";
import {
  authorizeProUser,
  getBookingBase,
  notConfigured,
} from "@/lib/expert-api";

// n8n checks the calendar, creates the event and sends the emails
export const maxDuration = 60;

function parseJsonText(text: string): unknown {
  let cleaned = text.trim().replace(/^\uFEFF/, "");
  const fenced = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) cleaned = fenced[1];

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        // The text was not valid JSON; report a stable, non-sensitive code.
      }
    }
    throw new Error("N8N_INVALID_JSON");
  }
}

function parseBookingWorkflowResult(payload: unknown): Record<string, unknown> {
  let value: unknown = payload;

  // Last Node / AI Agent responses can be nested in an item array, a `json`
  // property, or string-valued output/data/body wrappers.
  for (let depth = 0; depth < 8; depth += 1) {
    if (Array.isArray(value)) {
      value = value[0];
      continue;
    }

    if (typeof value === "string") {
      value = parseJsonText(value);
      continue;
    }

    if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      if (typeof record.status === "string") return record;
      const wrapper = ["output", "json", "body", "data", "result", "response"]
        .find((key) => record[key] !== undefined);
      if (wrapper) {
        value = record[wrapper];
        continue;
      }
    }

    break;
  }

  throw new Error("N8N_INVALID_RESULT");
}

export async function POST(request: Request) {
  const auth = await authorizeProUser();
  if (!auth.ok) return auth.response;
  const { supabase, user } = auth;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const expertSlug = typeof body.expert === "string" ? body.expert : "";
  const { expert } = await getActiveExpert(supabase, expertSlug);
  const date = body.date;
  const time = String(body.time || "");
  const service = String(body.service || "");

  if (!expert || !expert.bookable) {
    return NextResponse.json(
      { error: "This expert is not available for booking." },
      { status: 400 }
    );
  }

  if (
    !isDateString(date) ||
    !(SLOT_TIMES as readonly string[]).includes(time) ||
    !(SERVICES as readonly string[]).includes(service)
  ) {
    return NextResponse.json(
      { error: "Please choose a valid date, time and service." },
      { status: 400 }
    );
  }

  const weekday = weekdayOf(date);
  if (weekday === 5 || weekday === 6) {
    return NextResponse.json(
      { error: "Experts are not available on Fridays and Saturdays." },
      { status: 400 }
    );
  }

  const start = cairoWallToDate(date, time);
  const end = new Date(start.getTime() + HOUR_MS);
  const now = Date.now();

  if (start.getTime() < now + HOUR_MS) {
    return NextResponse.json(
      { error: "Meetings must be booked at least 1 hour in advance." },
      { status: 400 }
    );
  }

  if (start.getTime() > now + (BOOKING_WINDOW_DAYS + 1) * 24 * HOUR_MS) {
    return NextResponse.json(
      { error: `You can book up to ${BOOKING_WINDOW_DAYS} days ahead.` },
      { status: 400 }
    );
  }

  // Optional: link the meeting to one of the customer's own analyses
  let jobId: string | null = null;
  if (body.jobId && service === "Analysis Review") {
    const { data: job } = await supabase
      .from("analysis_jobs")
      .select("id")
      .eq("id", String(body.jobId))
      .eq("user_id", user.id)
      .maybeSingle();

    if (!job) {
      return NextResponse.json(
        { error: "The selected analysis was not found." },
        { status: 400 }
      );
    }
    jobId = job.id;
  }

  // The customer cannot be in two meetings at the same time
  const { data: overlapping } = await supabase
    .from("expert_bookings")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "booked")
    .lt("start_at", end.toISOString())
    .gt("end_at", start.toISOString())
    .limit(1);

  if (overlapping && overlapping.length > 0) {
    return NextResponse.json(
      { error: "You already have a meeting booked at this time." },
      { status: 409 }
    );
  }

  const base = getBookingBase();
  if (!base) return notConfigured();

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch {
    return NextResponse.json(
      { error: "Expert booking setup is incomplete. Configure the server-side Supabase service key first." },
      { status: 503 }
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const customerName =
    profile?.full_name || user.email?.split("@")[0] || "Customer";

  let workflowBooked = false;
  try {
    const response = await fetch(new URL("/webhook/booking", base), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: customerName,
        email: user.email,
        service,
        staff: expert.workflowName,
        date,
        time,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(50000),
    });

    if (!response.ok) {
      throw new Error(`N8N_HTTP_${response.status}`);
    }

    const result = parseBookingWorkflowResult(await response.text());

    if (result.status === "unavailable") {
      return NextResponse.json(
        {
          error:
            typeof result.message === "string"
              ? result.message
              : "This time is no longer available. Please choose another one.",
        },
        { status: 409 }
      );
    }

    if (result.status !== "booked") {
      return NextResponse.json(
        {
          error:
            typeof result.message === "string"
              ? result.message
              : "The booking could not be completed.",
        },
        { status: 400 }
      );
    }

    workflowBooked = true;
    const eventId =
      typeof result.event_id === "string" && result.event_id.length > 0
        ? result.event_id
        : null;

    const { data: saved, error: saveError } = await adminClient
      .from("expert_bookings")
      .insert({
        user_id: user.id,
        expert_slug: expert.slug,
        expert_name: expert.name,
        service,
        job_id: jobId,
        event_id: eventId,
        start_at: start.toISOString(),
        end_at: end.toISOString(),
        status: "booked",
      })
      .select("id")
      .single();

    if (saveError) {
      // The meeting exists in the calendar and the customer got the email
      console.error("Could not save expert booking:", saveError);
    }

    return NextResponse.json({
      booked: true,
      id: saved?.id ?? null,
      start_at: start.toISOString(),
      can_cancel_in_app: Boolean(eventId && saved),
    });
  } catch (error) {
    console.error("Expert booking error:", error);

    if (workflowBooked) {
      // n8n already created the calendar event and sent confirmation. Treat it
      // as booked to avoid encouraging a retry that could create a duplicate.
      return NextResponse.json({
        booked: true,
        id: null,
        start_at: start.toISOString(),
        can_cancel_in_app: false,
      });
    }

    const errorName = error instanceof Error ? error.name : "";
    const errorMessage = error instanceof Error ? error.message : "";
    const httpStatus = /^N8N_HTTP_(\d{3})$/.exec(errorMessage)?.[1];
    const diagnostic =
      errorName === "TimeoutError" || errorName === "AbortError"
        ? "The booking workflow timed out. Check My Bookings and your email before retrying, because n8n may still be processing the request."
        : httpStatus
          ? `The n8n booking endpoint returned HTTP ${httpStatus}. Check its production webhook configuration and the n8n execution details.`
          : errorMessage === "N8N_INVALID_JSON"
            ? "n8n responded, but its response was not valid JSON. Check the final output of the n8n execution."
            : errorMessage === "N8N_INVALID_RESULT"
              ? "n8n responded, but the final result did not contain a recognized booking status. Check the AI Agent output in the n8n execution."
              : "Could not connect to the n8n booking endpoint. Check the server-side N8N_BOOKING_BASE_URL and the n8n execution details.";

    return NextResponse.json(
      { error: diagnostic },
      { status: 502 }
    );
  }
}
