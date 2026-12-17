// Plan definitions shown on the website (safe to import from client and server components).
// Credit costs per service live in src/lib/credits.ts.

export const PLAN_CREDITS = { standard: 1500, pro: 5000 } as const;

export type PlanFeature = { en: string; ar: string };

export const STANDARD_FEATURES: PlanFeature[] = [
  { en: "AI Assistant", ar: "المساعد الذكي" },
  { en: "Data Analysis", ar: "تحليل البيانات" },
  { en: "Competitor Analysis", ar: "تحليل المنافسين" },
  { en: "Action Plan", ar: "خطة العمل" },
  { en: "Data Advisor", ar: "مستشار البيانات" },
  { en: "Startup Consultant", ar: "مستشار الشركات الناشئة" },
];

export const PRO_FEATURES: PlanFeature[] = [
  { en: "All Standard services", ar: "كل خدمات Standard" },
  { en: "Higher analysis usage", ar: "استخدام أكبر للتحليلات" },
  { en: "Human Analyst meetings", ar: "اجتماعات مع محلل بشري" },
  {
    en: "Priority support and services when needed",
    ar: "أولوية في الدعم والخدمات عند الحاجة",
  },
];
