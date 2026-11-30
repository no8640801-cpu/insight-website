"use client";

import { useState } from "react";
import { Star, Send } from "lucide-react";
import { submitReview } from "./actions";
import { T, useLang } from "@/lib/i18n";

type EligibleJob = {
  id: string;
  title: string | null;
  analysis_types: string[] | null;
};

const labels: Record<string, { en: string; ar: string }> = {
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

export default function ReviewForm({
  jobs,
  selectedJobId,
}: {
  jobs: EligibleJob[];
  selectedJobId?: string;
}) {
  const [rating, setRating] = useState(0);
  const { isArabic, t } = useLang();

  return (
    <form action={submitReview} className="space-y-5">
      <div>
        <label
          htmlFor="job_id"
          className="mb-2 block text-sm font-medium text-[#F5F0E7]"
        >
          <T en="Analysis Report" ar="تقرير التحليل" />
        </label>
        <select
          id="job_id"
          name="job_id"
          required
          defaultValue={selectedJobId ?? ""}
          className="w-full rounded-xl border border-white/10 bg-[#11151B] px-4 py-3 text-sm text-[#F5F0E7] outline-none focus:border-[#C6A66B]"
        >
          <option value="" disabled>
            {t("Select a report you received", "اختر تقريرًا استلمته")}
          </option>
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.title || t("Analysis Report", "تقرير التحليل")} — {(job.analysis_types ?? [])
                .map((type) => (isArabic ? labels[type]?.ar : labels[type]?.en) || type.replaceAll("_", " "))
                .join(isArabic ? "، " : ", ")}
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="mb-3 block text-sm font-medium text-[#F5F0E7]">
          <T en="Your Rating" ar="تقييمك" />
        </legend>
        <div className="flex items-center gap-2" role="radiogroup" aria-label={t("Rating", "التقييم")}>
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className="cursor-pointer">
              <input
                className="sr-only"
                type="radio"
                name="rating"
                value={value}
                checked={rating === value}
                onChange={() => setRating(value)}
                required
              />
              <Star
                size={30}
                strokeWidth={1.7}
                className={
                  value <= rating
                    ? "fill-[#C6A66B] text-[#C6A66B]"
                    : "text-[#777777] hover:text-[#C6A66B]"
                }
              />
              <span className="sr-only">{t(`${value} ${value === 1 ? "star" : "stars"}`, `${value} ${value === 1 ? "نجمة" : value <= 5 ? "نجوم" : "نجمة"}`)}</span>
            </label>
          ))}
          <span className="ms-2 text-sm text-[#A8A8A8]">
            {rating ? t(`${rating} out of 5`, `${rating} من 5`) : t("Select a rating", "اختر تقييمًا")}
          </span>
        </div>
      </fieldset>

      <div>
        <label
          htmlFor="review_text"
          className="mb-2 block text-sm font-medium text-[#F5F0E7]"
        >
          <T en="Your Review" ar="رأيك" />
        </label>
        <textarea
          id="review_text"
          name="review_text"
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          placeholder={t("Tell us about the quality of your report and your experience with INSIGHT...", "حدثنا عن جودة تقريرك وتجربتك مع INSIGHT...")}
          className="w-full resize-y rounded-xl border border-white/10 bg-[#11151B] px-4 py-3 text-sm leading-6 text-[#F5F0E7] outline-none placeholder:text-[#777777] focus:border-[#C6A66B]"
        />
        <p className="mt-2 text-xs text-[#858585]">
          <T en="Write between 10 and 2,000 characters. Your review will be published only after admin approval." ar="اكتب ما بين 10 و2,000 حرف. لن يُنشر تقييمك إلا بعد موافقة الإدارة." />
        </p>
      </div>

      <button
        type="submit"
        disabled={rating === 0}
        className="inline-flex items-center gap-2 rounded-xl bg-[#C6A66B] px-5 py-3 text-sm font-semibold text-[#11151B] transition hover:bg-[#d8bb83] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Send size={16} />
        <T en="Submit for Approval" ar="إرسال للموافقة" />
      </button>
    </form>
  );
}
