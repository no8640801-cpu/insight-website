
import { connection } from "next/server";
import PlanUpgradeCard from "./PlanUpgradeCard";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  BarChart3,
  FileText,
  Plus,
  TrendingUp,
  Clock,
  ArrowUpRight,
  LogOut,
  Building2,
  LayoutDashboard,
  Settings,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Eye,
  MessageSquareQuote,
  Users,
  Rocket,
  Database,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { logout } from "./actions";
import { T } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";

export const instant = false;

const statusLabels: Record<string, { en: string; ar: string }> = {
  pending: { en: "Pending", ar: "قيد الانتظار" },
  processing: { en: "Processing", ar: "قيد المعالجة" },
  completed: { en: "Completed", ar: "مكتمل" },
  failed: { en: "Failed", ar: "فشل" },
  cancelled: { en: "Cancelled", ar: "ملغى" },
};

const analysisLabels: Record<string, { en: string; ar: string }> = {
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

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date));
}

function getStatusIcon(status: string) {
  switch (status) {
    case "completed":
      return <CheckCircle2 size={14} />;

    case "failed":
      return <AlertCircle size={14} />;

    case "cancelled":
      return <XCircle size={14} />;

    default:
      return <Clock size={14} />;
  }
}

export default async function DashboardPage() {
  await connection();
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: expertAccount, error: expertAccountError } = await supabase
    .from("expert_accounts")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!expertAccountError && expertAccount) redirect("/expert");

  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin) redirect("/admin");

  // Get customer profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, company_name")
    .eq("id", user.id)
    .maybeSingle();

  const displayName =
    profile?.full_name || user.email?.split("@")[0] || "User";

  // Credit balance (also applies the monthly reset, and a due Pro cancellation).
  // Must run BEFORE reading the plan so an expired cancelled Pro shows as Standard.
  const { data: creditRows } = await supabase.rpc("get_credit_balance");
  const creditRow = Array.isArray(creditRows) ? creditRows[0] : creditRows;
  const cancelAtPeriodEnd = Boolean(creditRow?.cancel_at_period_end);

  // Get current account plan
  const { data: planData } = await supabase
    .from("account_plans")
    .select("plan")
    .eq("user_id", user.id)
    .maybeSingle();

  const currentPlan = planData?.plan || "standard";

  const credits = creditRow
    ? {
        balance: Number(creditRow.balance),
        allowance: Number(creditRow.allowance),
        periodEnd: String(creditRow.period_end),
      }
    : null;

  // Check pending upgrade request
  const { data: pendingRequest } = await supabase
    .from("plan_upgrade_requests")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "pending")
    .maybeSingle();

  const hasPendingRequest = Boolean(pendingRequest);

  // Get all analysis requests belonging to this user
  const { data: analyses, error: analysesError } = await supabase
    .from("analysis_jobs")
    .select("id, title, analysis_types, status, created_at")
      .neq("title", "Startup Consultant")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const analysisJobs = analyses || [];

  // Dashboard statistics
  const totalAnalyses = analysisJobs.length;

  const completedAnalyses = analysisJobs.filter(
    (job) => job.status === "completed"
  ).length;

  const processingAnalyses = analysisJobs.filter(
    (job) => job.status === "processing"
  ).length;

  const pendingAnalyses = analysisJobs.filter(
    (job) => job.status === "pending"
  ).length;

  const recentAnalyses = analysisJobs.slice(0, 5);

  return (
    <main className="dashboard-page">
      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        <Link href="/" className="auth-logo">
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

        <div className="sidebar-label"><T en="MAIN MENU" ar="القائمة الرئيسية" /></div>

        <Link
          href="/dashboard"
          className="sidebar-link active"
        >
          <LayoutDashboard size={17} />
          <T en="Dashboard" ar="لوحة التحكم" />
        </Link>

        {/* Analysis History */}
        <Link
          href="/dashboard/analysis"
          className="sidebar-link"
        >
          <BarChart3 size={17} />
          <T en="My Analyses" ar="تحليلاتي" />
        </Link>

        {/* New Analysis */}
        <Link
          href="/analysis/new"
          className="sidebar-link"
        >
          <Plus size={17} />
          <T en="New Analysis" ar="تحليل جديد" />
        </Link>

        {/* Startup Consultant */}
        <Link
          href="/dashboard/startup-consultant"
          className="sidebar-link"
        >
          <Rocket size={17} />
          <T en="Startup Consultant" ar="مستشار الشركات الناشئة" />
        </Link>

        {/* Independent Data Advisor */}
        <Link
          href="/dashboard/data-advisor"
          className="sidebar-link"
        >
          <Database size={17} />
          <T en="Data Advisor" ar="مستشار البيانات" />
        </Link>

        {/* Customer Reviews */}
        <Link
          href="/dashboard/reviews"
          className="sidebar-link"
        >
          <MessageSquareQuote size={17} />
          <T en="Reviews" ar="التقييمات" />
        </Link>

        {/* Analysis Experts (Pro only) */}
        {currentPlan === "pro" && (
          <Link
            href="/dashboard/experts"
            className="sidebar-link"
          >
            <Users size={17} />
            <T en="Analysis Experts" ar="خبراء التحليل" />
          </Link>
        )}

        <div className="sidebar-bottom">
          <Link
            href="/dashboard"
            className="sidebar-link"
          >
            <Settings size={17} />
            <T en="Settings" ar="الإعدادات" />
          </Link>

          <form action={logout}>
            <button
              type="submit"
              className="sidebar-link logout-button"
            >
              <LogOut size={17} />
              <T en="Sign Out" ar="تسجيل الخروج" />
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <div className="dashboard-breadcrumb">
              <T en="WORKSPACE / DASHBOARD" ar="مساحة العمل / لوحة التحكم" />
            </div>

            <h1><T en="Dashboard" ar="لوحة التحكم" /></h1>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <SiteControls />
            <div className="user-profile">
              <div className="user-avatar">
                {displayName.charAt(0).toUpperCase()}
              </div>
  
              <div>
                <div className="user-name">{displayName}</div>
                <div className="user-email">{user.email}</div>
              </div>
            </div>
          </div>
        </header>

        {/* Welcome Section */}
        <div className="welcome-section">
          <div>
            <div className="eyebrow">
              <T en="YOUR BUSINESS WORKSPACE" ar="مساحة عملك التجارية" />
            </div>

            <h2>
              <T
                en={`Welcome back, ${displayName}.`}
                ar={`مرحبًا بعودتك، ${displayName}.`}
              />
            </h2>

            <p>
              <T
                en="Your business intelligence workspace is ready. Track your analysis requests and discover opportunities hidden in your data."
                ar="مساحة ذكاء الأعمال الخاصة بك جاهزة. تابع طلبات التحليل واكتشف الفرص الكامنة في بياناتك."
              />
            </p>

            {profile?.company_name && (
              <div className="company-tag">
                <Building2 size={14} />
                {profile.company_name}
              </div>
            )}
          </div>

          <Link
            href="/analysis/new"
            className="gold-button"
          >
            <Plus size={17} />
            <T en="New Analysis" ar="تحليل جديد" />
          </Link>
        </div>

        {/* Plan Upgrade */}
        <PlanUpgradeCard
          currentPlan={currentPlan}
          hasPendingRequest={hasPendingRequest}
          credits={credits}
          cancelAtPeriodEnd={cancelAtPeriodEnd}
        />

        {/* Startup Consultant Promotion */}
        <section className="startupConsultantPromo">
          <div className="startupConsultantPromoIcon">
            <Rocket size={25} />
          </div>

          <div className="startupConsultantPromoContent">
            <span className="startupConsultantPromoEyebrow">
              <T en="STARTUP CONSULTANT" ar="مستشار الشركات الناشئة" />
            </span>

            <h2><T en="Do you have a startup idea?" ar="هل لديك فكرة لشركة ناشئة؟" /></h2>

            <p>
              <T
                en="Let's discuss it. Get guidance, develop your business idea, and turn it into a complete business plan."
                ar="دعنا نناقشها. احصل على التوجيه وطوّر فكرة مشروعك وحوّلها إلى خطة عمل متكاملة."
              />
            </p>

            <Link
              href="/dashboard/startup-consultant"
              className="startupConsultantPromoButton"
            >
              <T en="Let's Discuss" ar="لنتناقش" />
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </section>

        {/* Statistics */}
        <div className="dashboard-stats">
          <div className="dashboard-stat-card">
            <div className="dashboard-stat-top">
              <span><T en="Total Analyses" ar="إجمالي التحليلات" /></span>
              <FileText size={19} />
            </div>

            <h3>{totalAnalyses}</h3>
            <p><T en="Your submitted analysis requests" ar="طلبات التحليل التي قدمتها" /></p>
          </div>

          <div className="dashboard-stat-card">
            <div className="dashboard-stat-top">
              <span><T en="Completed Reports" ar="التقارير المكتملة" /></span>
              <TrendingUp size={19} />
            </div>

            <h3>{completedAnalyses}</h3>
            <p><T en="Reports ready to view" ar="تقارير جاهزة للعرض" /></p>
          </div>

          <div className="dashboard-stat-card">
            <div className="dashboard-stat-top">
              <span><T en="Processing" ar="قيد المعالجة" /></span>
              <Clock size={19} />
            </div>

            <h3>{processingAnalyses}</h3>
            <p><T en="Analyses currently in progress" ar="تحليلات قيد التنفيذ حاليًا" /></p>
          </div>
        </div>

        {/* Pending Requests Summary */}
        {pendingAnalyses > 0 && (
          <div className="analysis-pending-notice">
            <Clock size={19} />

            <div>
              <strong>
                <T
                  en={`${pendingAnalyses} request${pendingAnalyses > 1 ? "s are" : " is"} waiting to be processed.`}
                  ar={`${pendingAnalyses} ${pendingAnalyses > 1 ? "طلبات في انتظار المعالجة." : "طلب في انتظار المعالجة."}`}
                />
              </strong>

              <p>
                <T en="Your requests have been received successfully." ar="تم استلام طلباتك بنجاح." />
              </p>

              <Link
                href="/dashboard/analysis"
                className="text-link"
              >
                <T en="Manage Requests" ar="إدارة الطلبات" />
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        )}

        {/* Recent Analyses */}
        <section className="dashboard-content-card">
          <div className="dashboard-card-heading">
            <div>
              <h3><T en="Your Recent Analyses" ar="أحدث تحليلاتك" /></h3>
              <p><T en="Track your business analysis requests." ar="تابع طلبات التحليل التجاري الخاصة بك." /></p>
            </div>

            <Link
              href="/dashboard/analysis"
              className="text-link"
            >
              <T en="View All" ar="عرض الكل" />
              <ArrowUpRight size={15} />
            </Link>
          </div>

          {analysesError ? (
            <div className="empty-state">
              <AlertCircle size={28} />

              <h3><T en="Unable to Load Analyses" ar="تعذر تحميل التحليلات" /></h3>

              <p>
                <T
                  en="We could not retrieve your analysis requests. Please refresh the page and try again."
                  ar="تعذر استرجاع طلبات التحليل الخاصة بك. يرجى تحديث الصفحة والمحاولة مرة أخرى."
                />
              </p>
            </div>
          ) : recentAnalyses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <BarChart3 size={30} />
              </div>

              <h3><T en="No Analysis Yet" ar="لا توجد تحليلات بعد" /></h3>

              <p>
                <T
                  en="You haven't submitted any analysis requests. Start by selecting the analysis services that match your business needs."
                  ar="لم تقدم أي طلبات تحليل بعد. ابدأ باختيار خدمات التحليل التي تناسب احتياجات عملك."
                />
              </p>

              <Link
                href="/analysis/new"
                className="gold-button"
              >
                <T en="Start Your First Analysis" ar="ابدأ تحليلك الأول" />
                <ArrowUpRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="dashboard-analysis-list">
              {recentAnalyses.map((job) => (
                <div
                  key={job.id}
                  className="dashboard-analysis-item"
                >
                  <div className="dashboard-analysis-icon">
                    <FileText size={21} />
                  </div>

                  <div className="dashboard-analysis-info">
                    {job.status === "completed" ? (
                      <Link
                        href={`/dashboard/analysis/${job.id}`}
                        className="font-semibold transition hover:text-[#C6A66B]"
                      >
                        {job.title || <T en="Business Analysis" ar="التحليل التجاري" />}
                      </Link>
                    ) : (
                      <strong>
                        {job.title || <T en="Business Analysis" ar="التحليل التجاري" />}
                      </strong>
                    )}

                    <p>
                      {(job.analysis_types || []).map(
                        (type: string, i: number) => (
                          <span key={`${type}-${i}`}>
                            {i > 0 && " · "}
                            {analysisLabels[type] ? (
                              <T
                                en={analysisLabels[type].en}
                                ar={analysisLabels[type].ar}
                              />
                            ) : (
                              type
                            )}
                          </span>
                        )
                      )}
                    </p>

                    <small>
                      {formatDate(job.created_at)}
                    </small>
                  </div>

                  <div
                    className={`analysis-status status-${job.status}`}
                  >
                    {getStatusIcon(job.status)}

                    {statusLabels[job.status] ? (
                      <T
                        en={statusLabels[job.status].en}
                        ar={statusLabels[job.status].ar}
                      />
                    ) : (
                      job.status
                    )}
                  </div>

                  {job.status === "completed" && (
                    <Link
                      href={`/dashboard/analysis/${job.id}`}
                      className="ms-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C6A66B] transition hover:text-[#e1c58d]"
                    >
                      <Eye size={15} />
                      <T en="View Report" ar="عرض التقرير" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section className="quick-actions">
          <h3><T en="Quick Actions" ar="إجراءات سريعة" /></h3>

          <div className="quick-action-grid">
            <Link
              href="/analysis/new"
              className="quick-action-card"
            >
              <div className="card-icon">
                <Plus size={22} />
              </div>

              <div>
                <h4><T en="Create New Analysis" ar="إنشاء تحليل جديد" /></h4>
                <p><T en="Start analyzing your business data." ar="ابدأ بتحليل بيانات عملك." /></p>
              </div>
            </Link>

            <Link
              href="/dashboard/analysis"
              className="quick-action-card"
            >
              <div className="card-icon">
                <FileText size={22} />
              </div>

              <div>
                <h4><T en="Analysis History" ar="سجل التحليلات" /></h4>
                <p><T en="Explore your previous analysis requests." ar="استعرض طلبات التحليل السابقة." /></p>
              </div>
            </Link>

            <Link
              href="/dashboard/data-advisor"
              className="quick-action-card data-advisor-quick-card"
            >
              <div className="card-icon">
                <Database size={22} />
              </div>

              <div>
                <h4><T en="Data Advisor" ar="مستشار البيانات" /></h4>
                <p><T en="Upload reports and ask focused questions about your data." ar="ارفع التقارير واطرح أسئلة محددة حول بياناتك." /></p>
              </div>
            </Link>
          </div>
        </section>

        <footer className="dashboard-footer">
          <T en="INSIGHT. BUSINESS INTELLIGENCE © 2026" ar="INSIGHT. ذكاء الأعمال © 2026" />
        </footer>
      </section>
    </main>
  );
}
