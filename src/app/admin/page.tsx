
import { T } from "@/lib/i18n";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BarChart3,
  Users,
  FileText,
  Clock3,
  Crown,
  Activity,
  ShieldCheck,
  MessageSquareQuote,
  UserRoundCog,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";

export const instant = false;

const analysisLabels: Record<string, string> = {
  data_analysis: "Business Analysis",
  competitors_analysis_and_market_research:
    "Competitors Analysis & Market Research",
  action_plan: "Action Plan",
};

export default async function AdminDashboardPage() {

  const supabase = await createClient();

  // 1. Check authentication
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 2. Check admin permissions
  const { data: isAdmin, error: adminError } =
    await supabase.rpc("is_admin");

  if (adminError || !isAdmin) {
    redirect("/dashboard");
  }

  // 3. Get dashboard statistics
  const [
    customersResult,
    analysesResult,
    pendingResult,
    proResult,
    recentAnalysesResult,
    pendingReviewsResult,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true }),

    supabase
      .from("analysis_jobs")
      .select("id", { count: "exact", head: true })
      .neq("title", "Startup Consultant"),

    supabase
      .from("plan_upgrade_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),

    supabase
      .from("account_plans")
      .select("user_id", { count: "exact", head: true })
      .eq("plan", "pro"),

    supabase
      .from("analysis_jobs")
      .select("id, title, analysis_types, status, created_at")
      .neq("title", "Startup Consultant")
      .order("created_at", { ascending: false })
      .limit(5),

    supabase
      .from("customer_reviews")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);

  const stats = [
    {
      title: <T en="Total Customers" ar="إجمالي العملاء" />,
      value: customersResult.count ?? 0,
      icon: Users,
      description: <T en="Registered accounts" ar="الحسابات المسجلة" />,
    },
    {
      title: <T en="Analysis Requests" ar="طلبات التحليل" />,
      value: analysesResult.count ?? 0,
      icon: FileText,
      description: <T en="All submitted requests" ar="كل الطلبات المرسلة" />,
    },
    {
      title: <T en="Pending Pro Requests" ar="طلبات Pro المعلقة" />,
      value: pendingResult.count ?? 0,
      icon: Clock3,
      description: <T en="Waiting for your review" ar="في انتظار مراجعتك" />,
    },
    {
      title: <T en="Pro Accounts" ar="حسابات Pro" />,
      value: proResult.count ?? 0,
      icon: Crown,
      description: <T en="Active Pro customers" ar="عملاء Pro النشطون" />,
    },
    {
      title: <T en="Pending Reviews" ar="تقييمات معلقة" />,
      value: pendingReviewsResult.count ?? 0,
      icon: MessageSquareQuote,
      description: <T en="Waiting for your approval" ar="في انتظار موافقتك" />,
    },
  ];

  const recentAnalyses = recentAnalysesResult.data ?? [];

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function statusClass(status: string) {
    switch (status) {
      case "completed":
        return "admin-status completed";
      case "processing":
        return "admin-status processing";
      case "failed":
        return "admin-status failed";
      default:
        return "admin-status pending";
    }
  }

  return (
    <main className="admin-page">
      <div className="admin-container">

        {/* Header */}
        <header className="admin-header">
          <div>
            <div className="admin-eyebrow">
              <ShieldCheck size={15} />
              <T en="ADMINISTRATION" ar="الإدارة" />
            </div>

            <h1><T en="Admin Dashboard" ar="لوحة تحكم المدير" /></h1>

            <p>
              <T en="Monitor your platform, manage customers, and review business analysis requests." ar="تابع المنصة، وأدر العملاء، وراجع طلبات تحليل الأعمال." />
            </p>
          </div>

          <div className="admin-user">
            <div className="admin-avatar">
              <ShieldCheck size={20} />
            </div>

            <div>
              <strong><T en="Administrator" ar="المدير" /></strong>
              <span>{user.email}</span>
            </div>
          </div>
        </header>

        {/* Overview */}
        <section className="admin-section">
          <div className="admin-section-heading">
            <div>
              <span className="admin-eyebrow"><T en="PLATFORM OVERVIEW" ar="نظرة على المنصة" /></span>
              <h2><T en="Overview" ar="نظرة عامة" /></h2>
            </div>

            <span className="admin-live">
              <span />
              <T en="Live Data" ar="بيانات مباشرة" />
            </span>
          </div>

          <div className="admin-stats-grid">
            {stats.map((stat, index) => {
              const Icon = stat.icon;

              return (
                <div className="admin-stat-card" key={index}>
                  <div className="admin-stat-top">
                    <span>{stat.title}</span>
                    <div className="admin-stat-icon">
                      <Icon size={21} />
                    </div>
                  </div>

                  <strong className="admin-stat-value">
                    {stat.value.toLocaleString()}
                  </strong>

                  <span className="admin-stat-description">
                    {stat.description}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Requests */}
        <section className="admin-section">
          <div className="admin-section-heading">
            <div>
              <span className="admin-eyebrow"><T en="CUSTOMER ACTIVITY" ar="نشاط العملاء" /></span>
              <h2><T en="Recent Analysis Requests" ar="أحدث طلبات التحليل" /></h2>
            </div>
          </div>

          <div className="admin-table-wrapper">
            {recentAnalyses.length === 0 ? (
              <div className="admin-empty">
                <BarChart3 size={32} />
                <h3><T en="No analysis requests yet" ar="لا توجد طلبات تحليل بعد" /></h3>
                <p>
                  <T en="Customer requests will appear here once submitted." ar="ستظهر طلبات العملاء هنا بعد إرسالها." />
                </p>
              </div>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th><T en="Request" ar="الطلب" /></th>
                    <th><T en="Analysis Types" ar="أنواع التحليل" /></th>
                    <th><T en="Status" ar="الحالة" /></th>
                    <th><T en="Date" ar="التاريخ" /></th>
                  </tr>
                </thead>

                <tbody>
                  {recentAnalyses.map((analysis) => (
                    <tr key={analysis.id}>
                      <td>
                        <div className="admin-request-title">
                          <FileText size={17} />
                          <span>{analysis.title}</span>
                        </div>
                      </td>

                      <td>
                        <div className="admin-analysis-types">
                          {analysis.analysis_types
                            ?.map((type: string) => analysisLabels[type] || type.replaceAll("_", " "))
                            .join(", ") || "—"}
                        </div>
                      </td>

                      <td>
                        <span className={statusClass(analysis.status)}>
                          {analysis.status}
                        </span>
                      </td>

                      <td>{formatDate(analysis.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Quick Access */}
        <section className="admin-section">
          <div className="admin-section-heading">
            <div>
              <span className="admin-eyebrow"><T en="MANAGEMENT" ar="الإدارة" /></span>
              <h2><T en="Quick Access" ar="وصول سريع" /></h2>
            </div>
          </div>

          <div className="admin-quick-grid">
            <div className="admin-quick-card">
              <div className="admin-quick-icon">
                <Users size={22} />
              </div>

              <h3><T en="Customer Management" ar="إدارة العملاء" /></h3>
              <p>
                <T en="View customer accounts and manage their subscription plans." ar="اعرض حسابات العملاء وأدر باقات اشتراكهم." />
              </p>

              <a href="/admin/customers" className="admin-quick-link">
                <T en="Manage Customers →" ar="إدارة العملاء ←" />
              </a>
            </div>

            <div className="admin-quick-card">
              <div className="admin-quick-icon">
                <UserRoundCog size={22} />
              </div>

              <h3><T en="Expert Management" ar="إدارة الخبراء" /></h3>
              <p><T en="Create expert sign-in accounts and manage their client-directory visibility and booking status." ar="أنشئ حسابات دخول للخبراء وتحكم في ظهورهم وحالة الحجز." /></p>

              <Link href="/admin/experts" className="admin-quick-link">
                <T en="Manage Expert Accounts →" ar="إدارة حسابات الخبراء ←" />
              </Link>
            </div>

            
<div className="admin-quick-card">
  <div className="admin-quick-icon">
    <Crown size={22} />
  </div>

  <h3><T en="Pro Upgrade Requests" ar="طلبات الترقية إلى Pro" /></h3>

  <p>
    <T en="Review customer requests to upgrade their accounts to Pro." ar="راجع طلبات العملاء للترقية إلى Pro." />
  </p>

  <a href="/admin/upgrades" className="admin-quick-link">
    <T en="Manage Upgrade Requests →" ar="إدارة طلبات الترقية ←" />
  </a>
</div>


            <div className="admin-quick-card">
              <div className="admin-quick-icon">
                <MessageSquareQuote size={22} />
              </div>

              <h3><T en="Reviews Management" ar="إدارة التقييمات" /></h3>
              <p>
                <T en="Approve or reject customer reviews before they appear publicly." ar="اقبل أو ارفض تقييمات العملاء قبل نشرها." />
              </p>
              <a href="/admin/reviews" className="admin-quick-link">
                <T en="Manage Reviews →" ar="إدارة التقييمات ←" />
              </a>
            </div>

            <div className="admin-quick-card">
              <div className="admin-quick-icon">
                <Activity size={22} />
              </div>

              <h3><T en="Analysis Management" ar="إدارة التحليلات" /></h3>
              <p>
                <T en="Monitor submitted requests and track their processing status." ar="تابع الطلبات المرسلة وحالة تنفيذها." />
              </p>

              <Link href="/admin/analyses" className="admin-quick-link">
                <T en="Manage Analyses →" ar="إدارة التحليلات ←" />
              </Link>
            </div>
          </div>
        </section>

      </div>
    </main>
  );
}
