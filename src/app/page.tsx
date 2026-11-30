import Link from "next/link";
import { Suspense } from "react";
import { T } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";
import ApprovedReviews from "./components/approved-reviews";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BrainCircuit,
  FileSpreadsheet,
  TrendingUp,
  Users,
  Wallet,
  Target,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
export const instant = false;
const analysisTypes = [
  {
    icon: TrendingUp,
    title: "Sales Analysis",
    titleAr: "تحليل المبيعات",
    description:
      "Discover sales trends, revenue performance, top-selling products, and hidden opportunities.",
    descriptionAr:
      "اكتشف اتجاهات المبيعات وأداء الإيرادات وأفضل المنتجات مبيعًا والفرص الخفية.",
  },
  {
    icon: Target,
    title: "Marketing Analysis",
    titleAr: "تحليل التسويق",
    description:
      "Measure campaign performance, understand customer acquisition, and optimize marketing strategies.",
    descriptionAr:
      "قِس أداء الحملات وافهم اكتساب العملاء وحسّن استراتيجياتك التسويقية.",
  },
  {
    icon: Wallet,
    title: "Financial Analysis",
    titleAr: "التحليل المالي",
    description:
      "Evaluate revenue, expenses, profitability, and cash flow to understand your financial health.",
    descriptionAr:
      "قيّم الإيرادات والمصروفات والربحية والتدفق النقدي لتفهم وضعك المالي.",
  },
  {
    icon: Users,
    title: "Customer Analysis",
    titleAr: "تحليل العملاء",
    description:
      "Understand customer behavior, retention, segmentation, and purchasing patterns.",
    descriptionAr:
      "افهم سلوك العملاء والاحتفاظ بهم وتقسيمهم وأنماط الشراء.",
  },
  {
    icon: BarChart3,
    title: "Competitor Analysis",
    titleAr: "تحليل المنافسين",
    description:
      "Identify competitive advantages, market gaps, and opportunities to differentiate your business.",
    descriptionAr:
      "حدّد المزايا التنافسية وفجوات السوق وفرص التميّز لنشاطك.",
  },
  {
    icon: BrainCircuit,
    title: "Business Intelligence",
    titleAr: "ذكاء الأعمال",
    description:
      "Combine multiple data sources to generate a comprehensive view of your business performance.",
    descriptionAr:
      "اجمع عدة مصادر بيانات للحصول على رؤية شاملة لأداء نشاطك.",
  },
];

const publicReviewAnalysisLabels: Record<string, string> = {
  business_analysis: "Business Analysis",
  market_research: "Market Research",
  competitor_analysis: "Competitor Analysis",
  customer_sentiment_analysis: "Customer Sentiment Analysis",
  ai_business_recommendations: "AI Business Recommendations",
  financial_statements: "Financial Statements",
  human_analyst: "Human Analyst",
  report_review: "Report Review",
  consultation: "Consultation",
  custom_reports: "Custom Reports",
  data_analysis: "Business Analysis",
  competitors_analysis_and_market_research: "Competitors Analysis & Market Research",
  action_plan: "Action Plan",
};

const processSteps = [
  {
    number: "01",
    title: "Choose Your Analysis",
    description: "Select one or multiple analysis services based on your business goals.",
    titleAr: "اختر تحليلك",
    descriptionAr: "اختر خدمة تحليل أو أكثر وفق أهداف عملك.",
  },
  {
    number: "02",
    title: "Upload Your Data",
    description: "Submit your business documents and the required datasets securely.",
    titleAr: "ارفع بياناتك",
    descriptionAr: "أرسل مستندات عملك ومجموعات البيانات المطلوبة بأمان.",
  },
  {
    number: "03",
    title: "Intelligent Analysis",
    description: "Our analysis engine processes your data and identifies important insights.",
    titleAr: "تحليل ذكي",
    descriptionAr: "يعالج محرك التحليل لدينا بياناتك ويستخرج أهم الرؤى.",
  },
  {
    number: "04",
    title: "Get Your Report",
    description: "Receive visual reports, strategic insights, and actionable recommendations.",
    titleAr: "احصل على تقريرك",
    descriptionAr: "استلم تقارير مرئية ورؤى استراتيجية وتوصيات قابلة للتنفيذ.",
  },
];

export default function Home() {
  

  return (
    <main>
      {/* Navigation */}
      <header className="site-container navbar">
        <Link href="/" className="logo">
          <div className="logo-icon">
            <BarChart3 size={23} />
          </div>

          <div>
            <div className="logo-name">INSIGHT.</div>
            <div className="logo-subtitle">
              <T en="BUSINESS INTELLIGENCE" ar="ذكاء الأعمال" />
            </div>
          </div>
        </Link>

        <nav className="nav-links">
          <Link href="#home"><T en="Home" ar="الرئيسية" /></Link>
          <Link href="#services"><T en="Services" ar="الخدمات" /></Link>
          <Link href="#process"><T en="How It Works" ar="كيف يعمل" /></Link>
          <Link href="#reviews"><T en="Reviews" ar="التقييمات" /></Link>
          <SiteControls />
        </nav>

        <div className="navbar-actions">
          <SiteControls className="lang-switcher--mobile-only" />

          <Link href="/login" className="gold-button">
            <T en="Sign In" ar="تسجيل الدخول" /> <ArrowUpRight size={15} />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section id="home" className="site-container hero">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} style={{ display: "inline" }} />
            {" "}<T en="DATA-DRIVEN BUSINESS GROWTH" ar="نمو الأعمال القائم على البيانات" />
          </div>

          <h1 className="hero-title">
            <T en="Turn Your Data Into Your Next" ar="حوّل بياناتك إلى" />{" "}
            <span><T en="Big Decision." ar="قرارك الكبير القادم." /></span>
          </h1>

          <p className="hero-description">
            <T
              en="Unlock the full potential of your business data. Discover hidden insights, identify growth opportunities, and make smarter decisions through intelligent business analysis."
              ar="اكتشف الإمكانات الكاملة لبيانات عملك. استخرج رؤى خفية، وحدّد فرص النمو، واتخذ قرارات أذكى من خلال التحليل الذكي للأعمال."
            />
          </p>

          <div className="hero-actions">
            <Link href="/register" className="gold-button">
              <T en="Start Your Analysis" ar="ابدأ تحليلك" />
              <ArrowRight size={16} />
            </Link>

            <Link href="#services" className="outline-button">
              <T en="Explore Services" ar="استكشف الخدمات" />
            </Link>
          </div>

          <div className="hero-note">
            <ShieldCheck size={17} color="#c6a66b" />
            <T en="Secure Data Processing · Intelligent Insights · Actionable Results" ar="معالجة آمنة للبيانات · رؤى ذكية · نتائج قابلة للتنفيذ" />
          </div>
        </div>

        {/* Dashboard Preview */}
        <div className="hero-visual">
          <div className="visual-label">
            <T en="BUSINESS PERFORMANCE OVERVIEW" ar="نظرة عامة على أداء الأعمال" />
          </div>

          <div className="visual-stats">
            <div className="stat-box">
              <div className="stat-label"><T en="Revenue Growth" ar="نمو الإيرادات" /></div>
              <div className="stat-value">+24.8%</div>
            </div>

            <div className="stat-box">
              <div className="stat-label"><T en="Business Insights" ar="رؤى الأعمال" /></div>
              <div className="stat-value">128</div>
            </div>
          </div>

          <div style={{ marginTop: 28 }}>
            <div className="visual-label">
              <T en="PERFORMANCE OVERVIEW" ar="نظرة عامة على الأداء" />
            </div>

            <div className="visual-chart">
              {[35, 48, 40, 65, 53, 80, 70, 95].map(
                (height, index) => (
                  <div
                    key={index}
                    className="chart-bar"
                    style={{ height: `${height}%` }}
                  />
                )
              )}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginTop: 18,
              color: "#c6a66b",
              fontSize: 11,
            }}
          >
            <TrendingUp size={15} />
            <T en="Your business potential, clearly visualized." ar="إمكانات عملك، مُصوَّرة بوضوح." />
          </div>
        </div>
      </section>

      {/* Analysis Services */}
      <section id="services" className="section">
        <div className="site-container">
          <div className="section-heading">
            <div className="eyebrow"><T en="OUR ANALYSIS SERVICES" ar="خدمات التحليل لدينا" /></div>

            <h2 className="section-title">
              <T en="Every Business Decision Starts With The Right Insight." ar="كل قرار تجاري يبدأ برؤية صحيحة." />
            </h2>

            <p className="section-description">
              <T
                en="Choose the analysis services that match your business objectives. Combine multiple analysis types in one request to get a more complete understanding of your business."
                ar="اختر خدمات التحليل التي تناسب أهداف عملك. اجمع عدة أنواع من التحليل في طلب واحد لتحصل على فهم أشمل لنشاطك."
              />
            </p>
          </div>

          <div className="analysis-grid">
            {analysisTypes.map((item) => {
              const Icon = item.icon;

              return (
                <article className="analysis-card" key={item.title}>
                  <div className="card-icon">
                    <Icon size={23} />
                  </div>

                  <h3><T en={item.title} ar={item.titleAr} /></h3>

                  <p><T en={item.description} ar={item.descriptionAr} /></p>

                  <Link href="/register" className="card-link">
                    <T en="Explore Analysis" ar="استكشف التحليل" />
                    <ArrowUpRight size={14} />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="process" className="section process-section">
        <div className="site-container">
          <div className="section-heading">
            <div className="eyebrow"><T en="A SIMPLE PROCESS" ar="عملية بسيطة" /></div>

            <h2 className="section-title">
              <T en="From Raw Data To Strategic Decisions." ar="من البيانات الخام إلى القرارات الاستراتيجية." />
            </h2>

            <p className="section-description">
              <T
                en="A simple and structured process that transforms your business documents into meaningful intelligence."
                ar="عملية بسيطة ومنظمة تحوّل مستندات عملك إلى معرفة ذات قيمة."
              />
            </p>
          </div>

          <div className="process-grid">
            {processSteps.map((step) => (
              <div className="process-item" key={step.number}>
                <div className="process-number">{step.number}</div>

                <h3><T en={step.title} ar={step.titleAr} /></h3>

                <p><T en={step.description} ar={step.descriptionAr} /></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      
      {/* Approved Customer Reviews */}
<Suspense
  fallback={
    <section id="reviews" className="section">
      <div className="site-container text-center text-[#A8A8A8]">
        <T en="Loading customer reviews..." ar="جارٍ تحميل تقييمات العملاء..." />
      </div>
    </section>
  }
>
  <ApprovedReviews />
</Suspense>

      {/* Call To Action */}
      <section className="site-container">
        <div className="cta-section">
          <div className="eyebrow"><T en="YOUR NEXT BUSINESS MOVE" ar="خطوتك التالية في عملك" /></div>

          <h2 className="section-title">
            <T en="Ready To Discover What Your Data Can Tell You?" ar="هل أنت مستعد لاكتشاف ما تقوله بياناتك؟" />
          </h2>

          <p>
            <T
              en="Start analyzing your business data and turn complex information into clear opportunities for growth."
              ar="ابدأ بتحليل بيانات عملك وحوّل المعلومات المعقدة إلى فرص نمو واضحة."
            />
          </p>

          <Link href="/register" className="gold-button">
            <T en="Create Your Account" ar="أنشئ حسابك" />
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="site-container footer-content">
          <div className="logo">
            <div className="logo-icon">
              <FileSpreadsheet size={20} />
            </div>

            <div>
              <div className="logo-name">INSIGHT.</div>
              <div className="logo-subtitle">
                <T en="BUSINESS INTELLIGENCE" ar="ذكاء الأعمال" />
              </div>
            </div>
          </div>

          <div>
            <T en="© 2026 INSIGHT. All rights reserved." ar="© 2026 INSIGHT. جميع الحقوق محفوظة." />
          </div>
        </div>
      </footer>
    </main>
  );
}
