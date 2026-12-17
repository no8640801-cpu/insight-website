
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { CREDIT_COSTS, InsufficientCreditsError, NO_CREDITS_RESPONSE, refundCredits, spendCredits } from "@/lib/credits";

export const maxDuration = 60;

const BUCKET_NAME = "analysis-reports";
const SIGNED_URL_EXPIRY = 10 * 60;

type StoredPdf = {
  name?: string;
  lang?: string;
  filename?: string;
  storage_path?: string;
};

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

export async function POST(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to use Startup Consultant." },
      { status: 401 }
    );
  }

  let body: {
    message?: string;
    sessionId?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request." },
      { status: 400 }
    );
  }

  const message =
    typeof body.message === "string"
      ? body.message.trim()
      : "";

  const sessionId =
    typeof body.sessionId === "string"
      ? body.sessionId.trim()
      : "";

  if (!message || message.length > 4000) {
    return NextResponse.json(
      { error: "Message is required and must be under 4,000 characters." },
      { status: 400 }
    );
  }

  if (!isUuid(sessionId)) {
    return NextResponse.json(
      { error: "Invalid conversation session." },
      { status: 400 }
    );
  }

  const webhookUrl =
    process.env.N8N_STARTUP_CONSULTANT_WEBHOOK_URL?.trim();

  const headerName =
    process.env.N8N_STARTUP_CONSULTANT_HEADER_NAME?.trim();

  const headerValue =
    process.env.N8N_STARTUP_CONSULTANT_HEADER_VALUE?.trim();

  if (!webhookUrl || !headerName || !headerValue) {
    return NextResponse.json(
      { error: "Startup Consultant is not configured yet." },
      { status: 500 }
    );
  }

  try {
    await spendCredits(supabase, CREDIT_COSTS.startup_consultant, "startup_consultant", sessionId);
  } catch (creditError) {
    if (creditError instanceof InsufficientCreditsError) {
      return NextResponse.json(
        { ...NO_CREDITS_RESPONSE, required: CREDIT_COSTS.startup_consultant },
        { status: 402 }
      );
    }
    console.error("Startup Consultant credit error:", creditError);
    return NextResponse.json(
      { error: "Could not check your credits. Please try again." },
      { status: 500 }
    );
  }

  try {
    // Verify whether this conversation already has a job.
    const { data: existingJob, error: lookupError } =
      await supabase
        .from("analysis_jobs")
        .select("id")
        .eq("id", sessionId)
        .eq("user_id", user.id)
        .maybeSingle();

    if (lookupError) {
      throw new Error("Could not verify the conversation.");
    }

    // Create one job per Startup Consultant conversation.
    // The same ID is used as the n8n session ID and report job ID.
    if (!existingJob) {
      const { data: planData } = await supabase
        .from("account_plans")
        .select("plan")
        .eq("user_id", user.id)
        .maybeSingle();

      const plan =
        planData?.plan === "pro" ? "pro" : "standard";

      const { error: insertError } = await supabase
        .from("analysis_jobs")
        .insert({
          id: sessionId,
          user_id: user.id,
          title: "Startup Consultant",
          analysis_types: ["startup_consultant"],
          instructions: "Startup Consultant conversation",
          plan_snapshot: plan,
          status: "pending",
        });

      if (insertError) {
        console.error("Startup job creation error:", insertError);
        await refundCredits(user.id, CREDIT_COSTS.startup_consultant, sessionId);

        return NextResponse.json(
          { error: "Could not start this conversation. Please start a new chat." },
          { status: 409 }
        );
      }
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    headers[headerName] = headerValue;

    const webhookResponse = await fetch(webhookUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        chatInput: message,
        session_id: sessionId,
        job_id: sessionId,
        user_id: user.id,
        user_email: user.email ?? "",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(55000),
    });

    if (!webhookResponse.ok) {
      throw new Error(
        `Startup Consultant returned HTTP ${webhookResponse.status}.`
      );
    }

    const rawResponse = await webhookResponse.json();

    const result = Array.isArray(rawResponse)
      ? rawResponse[0]
      : rawResponse;

    // Normal chat response.
    if (result?.type === "message") {
      const reply =
        typeof result.reply === "string"
          ? result.reply.trim()
          : "";

      if (!reply) {
        throw new Error("The consultant returned an empty reply.");
      }

      return NextResponse.json({
        success: true,
        type: "message",
        reply,
      });
    }

    // Report response.
    if (result?.type === "report") {
      if (
        result.job_id &&
        result.job_id !== sessionId
      ) {
        throw new Error("The returned report does not match this conversation.");
      }

      const { data: report, error: reportError } =
        await supabase
          .from("analysis_reports")
          .select("job_id, pdf_files, pdf_storage_path, report_status")
          .eq("job_id", sessionId)
          .eq("user_id", user.id)
          .maybeSingle();

      if (reportError || !report) {
        throw new Error("The report was created, but its saved files could not be found.");
      }

      let storedFiles: StoredPdf[] = [];

      if (Array.isArray(report.pdf_files)) {
        storedFiles = report.pdf_files as StoredPdf[];
      }

      // Backward compatibility with reports that have one PDF only.
      if (
        storedFiles.length === 0 &&
        report.pdf_storage_path
      ) {
        storedFiles = [
          {
            name: "Business Plan",
            filename: "business-plan.pdf",
            storage_path: report.pdf_storage_path,
          },
        ];
      }

      const reportFiles = await Promise.all(
        storedFiles
          .filter(
            (file) =>
              typeof file.storage_path === "string" &&
              file.storage_path.length > 0
          )
          .map(async (file) => {
            const { data, error } = await supabase.storage
              .from(BUCKET_NAME)
              .createSignedUrl(
                file.storage_path!,
                SIGNED_URL_EXPIRY,
                {
                  download: file.filename || true,
                }
              );

            if (error || !data?.signedUrl) {
              throw new Error("Could not create a secure report download link.");
            }

            return {
              name: file.name || "Business Plan",
              lang: file.lang || "",
              filename: file.filename || "business-plan.pdf",
              storage_path: file.storage_path!,
              download_url: data.signedUrl,
            };
          })
      );

      if (reportFiles.length === 0) {
        throw new Error("No PDF files were found for this report.");
      }

      return NextResponse.json({
        success: true,
        type: "report",
        reply:
          typeof result.message === "string"
            ? result.message
            : "Your business plan has been generated successfully.",
        job_id: sessionId,
        reportFiles,
      });
    }

    throw new Error("The consultant returned an unsupported response.");
  } catch (error) {
    console.error("Startup Consultant API error:", error);
    await refundCredits(user.id, CREDIT_COSTS.startup_consultant, sessionId);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "The Startup Consultant is unavailable right now.",
      },
      { status: 502 }
    );
  }
}
