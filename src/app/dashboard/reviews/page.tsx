import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, MessageSquareQuote, Star, Clock3, CheckCircle2, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import ReviewForm from "./ReviewForm";
import { T } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";
export const instant = false;
type SearchParams = Promise<{ job?: string; submitted?: string; error?: string }>;

type Bi = { en: string; ar: string };

const analysisLabels: Record<string, Bi> = {
  business_analysis: { en: "Business Analysis", ar: "تحليل الأعمال" },
  market_research: { en: "Market Research", ar: "أبحاث السوق" },
  competitor_analysis: { en: "Competitor Analysis", ar: "تحليل المنافسين" },
  customer_sentiment_analysis: { en: "Customer Sentiment Analysis", ar: "تحليل مشاعر العملاء" },
  ai_business_recommendations: { en: "AI Business Recommendations", ar: "توصيات الأعمال بالذكاء الاصطناعي" },
  financial_statements: { en: "Financial Statements", ar: "القوائم المالية" },
  human_analyst: { en: "Human Analyst", ar: "محلل بشري" },
  report_review: { en: "Report Review", ar: "مراجعة التقرير" },
  consultation: { en: "Consultation", ar: "استشارة" },
  custom_reports: { en: "Custom Reports", ar: "تقارير مخصصة" },
  data_analysis: { en: "Business Analysis", ar: "تحليل الأعمال" },
  competitors_analysis_and_market_research: { en: "Competitors Analysis & Market Research", ar: "تحليل المنافسين وأبحاث السوق" },
  action_plan: { en: "Action Plan", ar: "خطة العمل" },
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function statusPresentation(status: string) {
  if (status === "approved") return { label: { en: "Published", ar: "منشور" }, icon: CheckCircle2, className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400" };
  if (status === "rejected") return { label: { en: "Not approved", ar: "غير معتمد" }, icon: XCircle, className: "border-red-500/20 bg-red-500/10 text-red-400" };
  return { label: { en: "Pending approval", ar: "بانتظار الموافقة" }, icon: Clock3, className: "border-amber-500/20 bg-amber-500/10 text-amber-400" };
}

export default async function CustomerReviewsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: jobs, error: jobsError } = await supabase
    .from("analysis_jobs")
    .select("id, title, analysis_types, status")
      .neq("title", "Startup Consultant")
    .eq("user_id", user.id)
    .eq("status", "completed")
    .order("created_at", { ascending: false });

  const jobIds = (jobs ?? []).map((job) => job.id);
  let eligibleJobs: { id: string; title: string | null; analysis_types: string[] | null }[] = [];

  if (jobIds.length > 0) {
    const { data: reports } = await supabase
      .from("analysis_reports")
      .select("job_id, report_status, pdf_storage_path")
      .eq("user_id", user.id)
      .in("job_id", jobIds);

    const reportByJob = new Map((reports ?? []).map((report) => [report.job_id, report]));

    for (const job of jobs ?? []) {
      const report = reportByJob.get(job.id);
      if (!report?.pdf_storage_path) continue;

      const { data: signedPdf, error } = await supabase.storage
        .from("analysis-reports")
        .createSignedUrl(report.pdf_storage_path, 60);

      if (!error && signedPdf?.signedUrl) {
        eligibleJobs.push({
          id: job.id,
          title: job.title,
          analysis_types: job.analysis_types,
        });
      }
    }
  }

  const { data: reviews, error: reviewsError } = await supabase
    .from("customer_reviews")
    .select("id, job_id, analysis_types, rating, review_text, status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const reviewedJobIds = new Set((reviews ?? []).map((review) => review.job_id));
  const jobsAvailableForReview = eligibleJobs.filter((job) => !reviewedJobIds.has(job.id));
  const selectedJobId = jobsAvailableForReview.some((job) => job.id === params.job) ? params.job : undefined;
  const errorMessages: Record<string, Bi> = {
    invalid: { en: "Please select a report and a valid star rating.", ar: "يرجى اختيار تقرير وتقييم صحيح بالنجوم." },
    length: { en: "Your review must contain between 10 and 2,000 characters.", ar: "يجب أن يتراوح طول تقييمك بين 10 و2,000 حرف." },
    "not-eligible": { en: "This report is not eligible for a review yet. Make sure its final report belongs to your account.", ar: "هذا التقرير غير مؤهل للتقييم بعد. تأكد من أن تقريره النهائي يخص حسابك." },
    "pdf-unavailable": { en: "The PDF is not currently available for download. Please try again later.", ar: "ملف PDF غير متاح للتنزيل حاليًا. يرجى المحاولة لاحقًا." },
    "already-reviewed": { en: "You have already submitted a review for this report.", ar: "لقد أرسلت تقييمًا لهذا التقرير بالفعل." },
    "submit-failed": { en: "We could not submit your review. Please try again.", ar: "تعذر إرسال تقييمك. يرجى المحاولة مرة أخرى." },
  };

  return (
    <main className="min-h-screen bg-[#11151B] px-4 py-8 text-[#F5F0E7] sm:px-8 lg:px-10">
      <SiteControls variant="floating" />
      <div className="mx-auto max-w-5xl space-y-8">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-[#A8A8A8] transition hover:text-[#C6A66B]">
          <ArrowLeft size={16} /> <T en="Back to Dashboard" ar="العودة إلى لوحة التحكم" />
        </Link>

        <header className="rounded-2xl border border-white/10 bg-[#1B212A] p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#C6A66B]/10 p-3 text-[#C6A66B]"><MessageSquareQuote size={24} /></div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C6A66B]"><T en="CUSTOMER EXPERIENCE" ar="تجربة العملاء" /></p>
              <h1 className="mt-1 text-3xl font-semibold"><T en="Reviews" ar="التقييمات" /></h1>
            </div>
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#A8A8A8]">
            <T en="Share your experience after receiving your finalized PDF report. Your review will be checked by our admin team before it appears publicly." ar="شاركنا تجربتك بعد استلام تقريرك النهائي بصيغة PDF. سيراجع فريق الإدارة تقييمك قبل ظهوره للعامة." />
          </p>
        </header>

        {params.submitted === "1" && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
            <T en="Your review has been submitted successfully and is waiting for admin approval." ar="تم إرسال تقييمك بنجاح وهو بانتظار موافقة الإدارة." />
          </div>
        )}
        {params.error && errorMessages[params.error] && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"><T en={errorMessages[params.error].en} ar={errorMessages[params.error].ar} /></div>
        )}

        <section className="rounded-2xl border border-white/10 bg-[#1B212A] p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold"><T en="Write a Review" ar="اكتب تقييمًا" /></h2>
            <p className="mt-1 text-sm text-[#A8A8A8]"><T en="Only reports with a finalized, downloadable PDF are eligible." ar="التقارير التي لها ملف PDF نهائي قابل للتنزيل فقط هي المؤهلة." /></p>
          </div>

          {jobsAvailableForReview.length > 0 ? (
            <ReviewForm jobs={jobsAvailableForReview} selectedJobId={selectedJobId} />
          ) : jobsError ? (
            <p className="text-sm text-red-300"><T en="We could not load your completed reports. Please refresh the page." ar="تعذر تحميل تقاريرك المكتملة. يرجى تحديث الصفحة." /></p>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#11151B] p-5 text-sm leading-7 text-[#A8A8A8]">
              <T en="You do not have any eligible reports to review right now. Once a finalized PDF report is available in your account, you can share your feedback here." ar="لا توجد لديك تقارير مؤهلة للتقييم حاليًا. بمجرد توفر تقرير PDF نهائي في حسابك، يمكنك مشاركة رأيك هنا." />
              <div className="mt-3"><Link href="/dashboard/analysis" className="font-semibold text-[#C6A66B] hover:text-[#e1c58d]"><T en="View my analyses" ar="عرض تحليلاتي" /></Link></div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#1B212A] p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold"><T en="My Reviews" ar="تقييماتي" /></h2>
              <p className="mt-1 text-sm text-[#A8A8A8]"><T en="Track the approval status of your submitted reviews." ar="تابع حالة الموافقة على تقييماتك المرسلة." /></p>
            </div>
            <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-[#A8A8A8]"><T en={`${reviews?.length ?? 0} submitted`} ar={`${reviews?.length ?? 0} مرسل`} /></span>
          </div>

          {reviewsError ? (
            <p className="text-sm text-red-300"><T en="Unable to load your reviews right now." ar="تعذر تحميل تقييماتك حاليًا." /></p>
          ) : !reviews?.length ? (
            <p className="rounded-xl border border-white/10 bg-[#11151B] p-5 text-sm text-[#A8A8A8]"><T en="You have not submitted any reviews yet." ar="لم ترسل أي تقييمات بعد." /></p>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => {
                const status = statusPresentation(review.status);
                const StatusIcon = status.icon;
                const types = Array.isArray(review.analysis_types) ? review.analysis_types : [];
                const typesEn = types.map((type: string) => analysisLabels[type]?.en || type.replaceAll("_", " ")).join(" · ") || "Analysis report";
                const typesAr = types.map((type: string) => analysisLabels[type]?.ar || type.replaceAll("_", " ")).join(" · ") || "تقرير التحليل";
                return (
                  <article key={review.id} className="rounded-xl border border-white/10 bg-[#11151B] p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1 text-[#C6A66B]">
                          {Array.from({ length: 5 }, (_, index) => <Star key={index} size={15} className={index < review.rating ? "fill-[#C6A66B]" : "text-[#555555]"} />)}
                        </div>
                        <p className="mt-2 text-xs text-[#A8A8A8]"><T en={typesEn} ar={typesAr} /> · {formatDate(review.created_at)}</p>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${status.className}`}><StatusIcon size={13} /><T en={status.label.en} ar={status.label.ar} /></span>
                    </div>
                    <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[#D1D1D1]">{review.review_text}</p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
