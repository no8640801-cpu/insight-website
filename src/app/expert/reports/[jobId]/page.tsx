import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Download, FileText, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import ReportContent from "../../ReportContent";
import styles from "../../expert.module.css";

export const instant = false;

type PdfFile = {
  name?: string;
  lang?: string;
  filename?: string;
  storage_path: string;
};

type DownloadablePdf = { name: string; filename: string; url: string };

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

function pdfLabel(file: PdfFile) {
  if (file.name) return file.name;
  if (file.lang === "ar") return "Arabic Report";
  if (file.lang === "en") return "English Report";
  return (file.filename || "Analysis Report.pdf").replace(/\.pdf$/i, "").replace(/[-_]/g, " ");
}

export default async function ExpertReportPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  await connection();
  const { jobId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: account } = await supabase
    .from("expert_accounts")
    .select("expert_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!account) redirect("/dashboard");
  const { data: expert } = await supabase
    .from("expert_profiles")
    .select("slug, name")
    .eq("id", account.expert_id)
    .maybeSingle();
  if (!expert) redirect("/dashboard");

  // Check the assignment explicitly as well as relying on the database RLS policies.
  const { data: assignedBooking } = await supabase
    .from("expert_bookings")
    .select("id")
    .eq("expert_slug", expert.slug)
    .eq("job_id", jobId)
    .eq("service", "Analysis Review")
    .limit(1)
    .maybeSingle();
  if (!assignedBooking) notFound();

  const [{ data: job }, { data: report, error: reportError }] = await Promise.all([
    supabase
      .from("analysis_jobs")
      .select("id, title, analysis_types, status, plan_snapshot, created_at")
      .eq("id", jobId)
      .maybeSingle(),
    supabase
      .from("analysis_reports")
      .select("job_id, summary, report_content, pdf_storage_path, pdf_files, report_status, created_at")
      .eq("job_id", jobId)
      .maybeSingle(),
  ]);
  if (reportError) {
    console.error("Error loading expert review report:", reportError);
    throw new Error("Unable to load this report.");
  }
  if (!job) notFound();

  const pdfRows: PdfFile[] = Array.isArray(report?.pdf_files)
    ? report.pdf_files.filter(
        (file: unknown): file is PdfFile =>
          !!file && typeof file === "object" &&
          typeof (file as PdfFile).storage_path === "string" &&
          Boolean((file as PdfFile).storage_path)
      )
    : [];
  if (pdfRows.length === 0 && report?.pdf_storage_path) {
    pdfRows.push({ filename: "report.pdf", name: "Analysis Report", storage_path: report.pdf_storage_path });
  }

  let downloadablePdfs: DownloadablePdf[] = [];
  if (report && pdfRows.length > 0 && report.report_status === "finalized") {
    try {
      const adminClient = createAdminClient();
      const signed = await Promise.all(pdfRows.map(async (file) => {
        const filename = file.filename || "report.pdf";
        const { data, error } = await adminClient.storage
          .from("analysis-reports")
          .createSignedUrl(file.storage_path, 15 * 60, { download: filename });
        return error || !data?.signedUrl
          ? null
          : { name: pdfLabel(file), filename, url: data.signedUrl };
      }));
      downloadablePdfs = signed.filter((file): file is DownloadablePdf => file !== null);
    } catch (error) {
      console.error("Could not sign expert report downloads:", error);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.wrap}>
        <header className={styles.topbar}>
          <Link href="/expert" className={styles.brand}><span className={styles.brandMark}><FileText size={19} /></span><span><strong>INSIGHT.</strong><small>EXPERT WORKSPACE</small></span></Link>
          <Link href="/expert" className={styles.signOut}><ArrowLeft size={15} /> Back to dashboard</Link>
        </header>
        <div className="mx-auto max-w-4xl space-y-6 py-8">
          <div>
            <span className="analysis-eyebrow">CLIENT REPORT · REVIEW REQUEST</span>
            <h1 className="mt-2 text-3xl font-semibold">{job.title || "Analysis Report"}</h1>
            <p className="mt-2 text-sm text-slate-500">Requested {formatDate(job.created_at)} · Assigned to {expert.name}</p>
          </div>
          {!report ? (
            <section className="rounded-xl border border-blue-200 bg-white p-6 text-sm text-slate-600">
              This analysis is assigned to you, but the report is not available yet. Refresh this page after it has been completed.
            </section>
          ) : (
            <>
              {downloadablePdfs.length > 0 && <section className="rounded-xl border border-blue-100 bg-white p-5"><div className="mb-3 flex items-center gap-2 font-semibold"><FileText size={18} /> Download report files</div><div className="grid gap-2">{downloadablePdfs.map((pdf) => <a key={pdf.url} href={pdf.url} className="inline-flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-sm text-blue-700 hover:border-blue-500"><span>{pdf.name}</span><Download size={16} /></a>)}</div></section>}
              <section className="rounded-xl border border-blue-100 bg-white p-5 sm:p-7">
                <div className="mb-5 flex flex-wrap items-center gap-2"><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{report.report_status || job.status}</span><span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">{job.plan_snapshot === "pro" ? "Pro" : "Standard"}</span></div>
                {report.summary && <div className="mb-6 rounded-lg bg-sky-50 p-4"><div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800"><ShieldCheck size={16} /> Executive summary</div><p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{report.summary}</p></div>}
                <h2 className="mb-4 text-lg font-semibold">Detailed analysis</h2>
                <ReportContent value={report.report_content} />
              </section>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
