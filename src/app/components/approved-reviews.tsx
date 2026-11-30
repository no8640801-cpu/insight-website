import { createClient } from "@/lib/supabase/server";
import { Star } from "lucide-react";
import { T } from "@/lib/i18n";

const publicReviewAnalysisLabels: Record<string, { en: string; ar: string }> = {
  business_analysis: { en: "Business Analysis", ar: "التحليل التجاري" },
  market_research: { en: "Market Research", ar: "أبحاث السوق" },
  competitor_analysis: { en: "Competitor Analysis", ar: "تحليل المنافسين" },
  customer_sentiment_analysis: { en: "Customer Sentiment Analysis", ar: "تحليل آراء العملاء" },
  ai_business_recommendations: { en: "AI Business Recommendations", ar: "توصيات الأعمال بالذكاء الاصطناعي" },
  financial_statements: { en: "Financial Statements", ar: "القوائم المالية" },
  human_analyst: { en: "Human Analyst", ar: "محلل بشري" },
  report_review: { en: "Report Review", ar: "مراجعة التقرير" },
  consultation: { en: "Consultation", ar: "استشارة" },
  custom_reports: { en: "Custom Reports", ar: "تقارير مخصصة" },
  data_analysis: { en: "Business Analysis", ar: "التحليل التجاري" },
  competitors_analysis_and_market_research: { en: "Competitors Analysis & Market Research", ar: "تحليل المنافسين وأبحاث السوق" },
  action_plan: { en: "Action Plan", ar: "خطة العمل" },
};

export default async function ApprovedReviews() {
  const supabase = await createClient();

  const { data: approvedReviews } = await supabase
    .from("customer_reviews")
    .select("id, user_id, analysis_types, rating, review_text, created_at")
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(6);

  if (!approvedReviews || approvedReviews.length === 0) {
    return null;
  }

  const reviewUserIds = [
    ...new Set(approvedReviews.map((review) => review.user_id)),
  ];

  const { data: reviewProfiles } = reviewUserIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", reviewUserIds)
    : { data: [] as { id: string; full_name: string | null }[] };

  const reviewProfileById = new Map(
    (reviewProfiles ?? []).map((profile) => [profile.id, profile])
  );

  const averageRating =
    approvedReviews.reduce((total, review) => total + review.rating, 0) /
    approvedReviews.length;

  return (
    <section id="reviews" className="section">
      <div className="site-container">
        <div className="section-heading">
          <div className="eyebrow"><T en="CUSTOMER EXPERIENCES" ar="تجارب العملاء" /></div>

          <h2 className="section-title"><T en="What Our Clients Say." ar="ماذا يقول عملاؤنا." /></h2>

          <p className="section-description">
            <T
              en="Feedback from customers who have received their INSIGHT analysis reports."
              ar="آراء العملاء الذين استلموا تقارير تحليل INSIGHT الخاصة بهم."
            />
          </p>
        </div>

        <div className="mb-8 flex flex-wrap items-center justify-center gap-3 text-sm text-[#D1D1D1]">
          <span className="text-2xl font-semibold text-[#F5F0E7]">
            {averageRating.toFixed(1)}
          </span>

          <span
            className="flex items-center gap-1 text-[#C6A66B]"
            aria-label={`${averageRating.toFixed(1)} out of 5 stars`}
          >
            {Array.from({ length: 5 }, (_, index) => (
              <Star
                key={index}
                size={18}
                className={
                  index < Math.round(averageRating)
                    ? "fill-[#C6A66B]"
                    : "text-[#555555]"
                }
              />
            ))}
          </span>

          <span className="text-[#A8A8A8]">
            <T
              en={`Based on ${approvedReviews.length} approved ${approvedReviews.length === 1 ? "review" : "reviews"}`}
              ar={`بناءً على ${approvedReviews.length} ${approvedReviews.length === 1 ? "تقييم معتمد" : "تقييمات معتمدة"}`}
            />
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {approvedReviews.map((review) => {
            const profile = reviewProfileById.get(review.user_id);

            const types = Array.isArray(review.analysis_types)
              ? review.analysis_types
              : [];

            const typeLabels = types.map((type: string) => {
              const label = publicReviewAnalysisLabels[type];
              return label ? (
                <T en={label.en} ar={label.ar} />
              ) : (
                type.replaceAll("_", " ")
              );
            });

            return (
              <article
                key={review.id}
                className="rounded-2xl border border-white/10 bg-[#1B212A] p-6"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#C6A66B]">
                    {typeLabels.length > 0 ? (
                      typeLabels.map((label: React.ReactNode, i: number) => (
                        <span key={i}>
                          {i > 0 && " · "}
                          {label}
                        </span>
                      ))
                    ) : (
                      <T en="INSIGHT Analysis" ar="تحليل INSIGHT" />
                    )}
                  </span>
                </div>

                <div
                  className="mb-4 flex items-center gap-1 text-[#C6A66B]"
                  aria-label={`${review.rating} out of 5 stars`}
                >
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      size={15}
                      className={
                        index < review.rating
                          ? "fill-[#C6A66B]"
                          : "text-[#555555]"
                      }
                    />
                  ))}
                </div>

                <p className="min-h-28 whitespace-pre-wrap text-sm leading-7 text-[#D1D1D1]">
                  “{review.review_text}”
                </p>

                <div className="mt-5 border-t border-white/10 pt-4">
                  <p className="text-sm font-semibold text-[#F5F0E7]">
                    {profile?.full_name || (
                      <T en="INSIGHT Customer" ar="عميل INSIGHT" />
                    )}
                  </p>

                  <p className="mt-1 text-xs text-[#858585]">
                    <T en="INSIGHT Client" ar="عميل INSIGHT" />
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}