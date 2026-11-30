import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Download,
  FileText,
  ShieldCheck,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { T } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";

export const instant = false;

type PdfFile = {
  name?: string;
  lang?: string;
  filename?: string;
  storage_path: string;
};

type Report = {
  id: string;
  job_id: string;
  user_id: string;
  summary: string | null;
  report_content: unknown;
  pdf_storage_path: string | null;
  pdf_files: PdfFile[] | null;
  report_status: string;
  created_at: string;
  updated_at: string;
};

type Job = {
  id: string;
  title: string | null;
  analysis_types: string[] | null;
  status: string;
  plan_snapshot: string | null;
  created_at: string;
};

type DownloadablePdf = {
  name: string;
  nameAr: string;
  filename: string;
  storage_path: string;
  url: string;
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(date));
}

const SPECIAL_LABELS: Record<string, { en: string; ar: string }> = {
  data_analysis: { en: "Business Analysis", ar: "تحليل الأعمال" },
  competitors_analysis_and_market_research: {
    en: "Competitors Analysis & Market Research",
    ar: "تحليل المنافسين وأبحاث السوق",
  },
  action_plan: { en: "Action Plan", ar: "خطة العمل" },
};

function formatLabel(value: string) {
  if (SPECIAL_LABELS[value]) return SPECIAL_LABELS[value];

  const label = value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  return { en: label, ar: label };
}

function getPdfName(file: PdfFile): { en: string; ar: string } {
  if (file.name) return { en: file.name, ar: file.name };

  if (file.lang === "ar") return { en: "Arabic Report", ar: "التقرير بالعربية" };
  if (file.lang === "en") {
    return { en: "English Report", ar: "التقرير بالإنجليزية" };
  }

  if (file.filename) {
    const name = file.filename.replace(/\.pdf$/i, "").replace(/[-_]/g, " ");
    return { en: name, ar: name };
  }

  return { en: "Analysis Report", ar: "تقرير التحليل" };
}

export default async function ReportDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <main className="min-h-screen bg-[#11151B] p-8 text-[#F5F0E7]">
        <T en="Please sign in to view this report." ar="يرجى تسجيل الدخول لعرض هذا التقرير." />
        <Link href="/login" className="ml-2 text-[#C6A66B]">
          <T en="Login" ar="تسجيل الدخول" />
        </Link>
      </main>
    );
  }

  const { data: job } = await supabase
    .from("analysis_jobs")
    .select("id, title, analysis_types, status, plan_snapshot, created_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!job) {
    notFound();
  }

  const { data: report, error: reportError } = await supabase
    .from("analysis_reports")
    .select(
      "id, job_id, user_id, summary, report_content, pdf_storage_path, pdf_files, report_status, created_at, updated_at"
    )
    .eq("job_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (reportError) {
    console.error("Error loading analysis report:", reportError);
    throw new Error("Unable to load the analysis report.");
  }

  if (!report) {
    return (
      <main className="min-h-screen bg-[#11151B] px-4 py-10 text-[#F5F0E7] sm:px-8">
        <SiteControls variant="floating" />
        <div className="mx-auto max-w-4xl">
          <Link
            href="/dashboard/analysis"
            className="inline-flex items-center gap-2 text-sm text-[#A8A8A8] hover:text-[#C6A66B]"
          >
            <ArrowLeft size={16} />
            <T en="Back to Analysis History" ar="العودة إلى سجل التحليلات" />
          </Link>

          <div className="mt-8 rounded-2xl border border-white/10 bg-[#1B212A] p-8">
            <FileText className="mb-4 text-[#C6A66B]" size={34} />

            <h1 className="text-2xl font-semibold">
              {job.title || <T en="Analysis Report" ar="تقرير التحليل" />}
            </h1>

            {job.status === "completed" ? (
              <>
                <p className="mt-3 text-[#A8A8A8]">
                  <T
                    en="Your analysis is completed. The report is being prepared and will appear here once it is saved."
                    ar="اكتمل تحليلك. جارٍ تجهيز التقرير وسيظهر هنا بمجرد حفظه."
                  />
                </p>

                <span className="mt-5 inline-flex rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-400">
                  <T en="Report preparation" ar="تجهيز التقرير" />
                </span>
              </>
            ) : (
              <>
                <p className="mt-3 text-[#A8A8A8]">
                  <T en="This analysis does not have a completed report yet." ar="لا يتوفر تقرير مكتمل لهذا التحليل بعد." />
                </p>

                <span className="mt-5 inline-flex rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-xs text-blue-400">
                  <T en="Status:" ar="الحالة:" /> {job.status}
                </span>
              </>
            )}
          </div>
        </div>
      </main>
    );
  }

  const typedReport = report as Report;
  const typedJob = job as Job;

  // Read all PDFs from the new pdf_files column.
  const storedPdfFiles: PdfFile[] = Array.isArray(typedReport.pdf_files)
    ? typedReport.pdf_files.filter(
        (file): file is PdfFile =>
          typeof file === "object" &&
          file !== null &&
          typeof file.storage_path === "string" &&
          file.storage_path.length > 0
      )
    : [];

  // Backward compatibility with old reports containing one PDF only.
  const pdfFilesToLoad: PdfFile[] =
    storedPdfFiles.length > 0
      ? storedPdfFiles
      : typedReport.pdf_storage_path
        ? [
            {
              name: "Analysis Report",
              filename: "report.pdf",
              storage_path: typedReport.pdf_storage_path,
            },
          ]
        : [];

  // Generate a separate signed URL for every PDF.
  const signedPdfResults = await Promise.all(
    pdfFilesToLoad.map(async (file) => {
      const filename = file.filename || "report.pdf";

      const { data, error } = await supabase.storage
        .from("analysis-reports")
        .createSignedUrl(file.storage_path, 60 * 10, {
          download: filename,
        });

      if (error || !data?.signedUrl) {
        console.error(
          `Could not create signed URL for ${file.storage_path}:`,
          error
        );

        return null;
      }

      return {
        name: getPdfName(file).en,
        nameAr: getPdfName(file).ar,
        filename,
        storage_path: file.storage_path,
        url: data.signedUrl,
      };
    })
  );

  const downloadablePdfs: DownloadablePdf[] = signedPdfResults.filter(
    (file): file is DownloadablePdf => file !== null
  );

  const { data: existingReview } = await supabase
    .from("customer_reviews")
    .select("id, status")
    .eq("job_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  const canSubmitReview = Boolean(
    downloadablePdfs.length > 0 && !existingReview
  );

  return (
    <main className="min-h-screen bg-[#11151B] px-4 py-8 text-[#F5F0E7] sm:px-8 lg:px-10">
      <div className="mx-auto max-w-5xl space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/dashboard/analysis"
            className="inline-flex items-center gap-2 text-sm text-[#A8A8A8] transition hover:text-[#C6A66B]"
          >
            <ArrowLeft size={16} />
            <T en="Back to Analysis History" ar="العودة إلى سجل التحليلات" />
          </Link>
        </div>

        {canSubmitReview ? (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#C6A66B]/20 bg-[#1B212A] p-5">
            <div>
              <h2 className="font-semibold text-[#F5F0E7]">
                <T en="How was your experience?" ar="كيف كانت تجربتك؟" />
              </h2>

              <p className="mt-1 text-sm text-[#A8A8A8]">
                <T
                  en="Your final PDF reports are available. Share your feedback about this analysis."
                  ar="تقارير PDF النهائية متاحة. شاركنا رأيك في هذا التحليل."
                />
              </p>
            </div>

            <Link
              href={`/dashboard/reviews?job=${typedJob.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C6A66B] px-5 py-3 text-sm font-semibold text-[#11151B] transition hover:bg-[#d8bb83]"
            >
              <T en="Write a Review" ar="اكتب تقييمًا" />
            </Link>
          </section>
        ) : existingReview ? (
          <section className="rounded-2xl border border-white/10 bg-[#1B212A] p-5">
            <p className="font-semibold text-[#F5F0E7]"><T en="Review submitted" ar="تم إرسال التقييم" /></p>

            <p className="mt-1 text-sm text-[#A8A8A8]">
              {existingReview.status === "approved"
                ? <T en="Your review has been published. Thank you for your feedback." ar="تم نشر تقييمك. شكرًا لك على ملاحظاتك." />
                : existingReview.status === "rejected"
                  ? <T en="Your review was not approved. You can contact support if you have questions." ar="لم تتم الموافقة على تقييمك. يمكنك التواصل مع الدعم إذا كانت لديك أسئلة." />
                  : <T en="Your review is waiting for admin approval." ar="تقييمك بانتظار موافقة المسؤول." />}
            </p>
          </section>
        ) : null}

        <header className="rounded-2xl border border-white/10 bg-[#1B212A] p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
              <T en="Analysis Completed" ar="اكتمل التحليل" />
            </span>

            <span className="rounded-full border border-[#C6A66B]/20 bg-[#C6A66B]/10 px-3 py-1 text-xs text-[#C6A66B]">
              <T en="Ready" ar="جاهز" />
            </span>
          </div>

          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-[#C6A66B]">
            INSIGHT <T en="Business Intelligence" ar="ذكاء الأعمال" />
          </p>

          <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">
            {typedJob.title || <T en="Analysis Report" ar="تقرير التحليل" />}
          </h1>

          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#A8A8A8]">
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={15} />
              {formatDate(typedJob.created_at)}
            </span>

            <span>
              {typedJob.plan_snapshot === "pro" ? (
                <T en="Pro Plan" ar="باقة Pro" />
              ) : (
                <T en="Standard Plan" ar="باقة Standard" />
              )}
            </span>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {(typedJob.analysis_types ?? []).map((type) => (
              <span
                key={type}
                className="rounded-lg border border-white/10 bg-[#11151B] px-3 py-1.5 text-xs text-[#D1D1D1]"
              >
                <T {...formatLabel(type)} />
              </span>
            ))}
          </div>
        </header>

        {/* PDF Downloads */}
        <section className="rounded-2xl border border-[#C6A66B]/20 bg-[#1B212A] p-6 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-[#C6A66B]/10 p-2.5 text-[#C6A66B]">
              <FileText size={21} />
            </div>

            <div>
              <h2 className="text-xl font-semibold"><T en="Your PDF Reports" ar="تقارير PDF الخاصة بك" /></h2>
              <p className="mt-1 text-xs text-[#A8A8A8]">
                <T en="Download your available analysis reports separately." ar="نزّل تقارير التحليل المتاحة لك كل على حدة." />
              </p>
            </div>
          </div>

          {downloadablePdfs.length > 0 ? (
            <div className="space-y-3">
              {downloadablePdfs.map((pdf, index) => (
                <div
                  key={`${pdf.storage_path}-${index}`}
                  className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#11151B] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-red-500/10 p-3 text-red-400">
                      <FileText size={23} />
                    </div>

                    <div>
                      <h3 className="font-semibold text-[#F5F0E7]">
                        <T en={pdf.name} ar={pdf.nameAr} />
                      </h3>

                      <p className="mt-1 text-xs text-[#A8A8A8]">
                        <T en="PDF Document" ar="مستند PDF" />
                      </p>
                    </div>
                  </div>

                  <a
                    href={pdf.url}
                    download={pdf.filename}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C6A66B] px-5 py-3 text-sm font-semibold text-[#11151B] transition hover:bg-[#d8bb83]"
                  >
                    <Download size={17} />
                    <T en="Download PDF" ar="تنزيل PDF" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-white/10 bg-[#11151B] p-4 text-sm text-[#A8A8A8]">
              <T en="No PDF files are available yet." ar="لا تتوفر ملفات PDF بعد." />
            </p>
          )}

        </section>

        {typedReport.summary && (
          <section className="rounded-2xl border border-[#C6A66B]/20 bg-[#1B212A] p-6 sm:p-8">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-xl bg-[#C6A66B]/10 p-2.5 text-[#C6A66B]">
                <ShieldCheck size={21} />
              </div>

              <h2 className="text-xl font-semibold"><T en="Executive Summary" ar="الملخص التنفيذي" /></h2>
            </div>

            <p className="whitespace-pre-wrap text-sm leading-8 text-[#D1D1D1]">
              {typedReport.summary}
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
