
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";

import {
  BarChart3,
  LayoutDashboard,
  Plus,
  MessageSquareQuote,
  Rocket,
  LogOut,
  Settings,
  Users,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { logout } from "../actions";
import { T } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";
import StartupConsultantChat from "./StartupConsultantChat";
import styles from "./startup-consultant.module.css";

async function StartupConsultantContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const { data: planData } = await supabase
    .from("account_plans")
    .select("plan")
    .eq("user_id", user.id)
    .maybeSingle();

  const displayName =
    profile?.full_name ||
    user.email?.split("@")[0] ||
    "User";

  return (
    <main className="dashboard-page">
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

        <Link href="/dashboard" className="sidebar-link">
          <LayoutDashboard size={17} />
          <T en="Dashboard" ar="لوحة التحكم" />
        </Link>

        <Link
          href="/dashboard/analysis"
          className="sidebar-link"
        >
          <BarChart3 size={17} />
          <T en="My Analyses" ar="تحليلاتي" />
        </Link>

        <Link
          href="/analysis/new"
          className="sidebar-link"
        >
          <Plus size={17} />
          <T en="New Analysis" ar="تحليل جديد" />
        </Link>

        <Link
          href="/dashboard/startup-consultant"
          className="sidebar-link active"
        >
          <Rocket size={17} />
          <T en="Startup Consultant" ar="مستشار الشركات الناشئة" />
        </Link>

        <Link
          href="/dashboard/reviews"
          className="sidebar-link"
        >
          <MessageSquareQuote size={17} />
          <T en="Reviews" ar="التقييمات" />
        </Link>

        {planData?.plan === "pro" && (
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

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <div className="dashboard-breadcrumb">
              <T en="WORKSPACE / STARTUP CONSULTANT" ar="مساحة العمل / مستشار الشركات الناشئة" />
            </div>

            <h1><T en="Startup Consultant" ar="مستشار الشركات الناشئة" /></h1>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <SiteControls />
            <div className="user-profile">
              <div className="user-avatar">
                {displayName.charAt(0).toUpperCase()}
              </div>
  
              <div>
                <div className="user-name">
                  {displayName}
                </div>
  
                <div className="user-email">
                  {user.email}
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className={styles.chatPageWrap}>
          <div className={styles.intro}>
            <span><T en="YOUR STARTUP JOURNEY STARTS HERE" ar="رحلة شركتك الناشئة تبدأ من هنا" /></span>

            <h2>
              <T en="Have a startup idea?" ar="هل لديك فكرة لشركة ناشئة؟" />
              <br />
              <T en="Let's discuss it." ar="لنناقشها معًا." />
            </h2>

            <p>
              <T
                en="Talk to your AI Startup Consultant, explore your idea, and develop a business plan."
                ar="تحدث مع مستشار الشركات الناشئة بالذكاء الاصطناعي، واستكشف فكرتك، وطوّر خطة عمل."
              />
            </p>
          </div>

          <StartupConsultantChat userId={user.id} />
        </div>
      </section>
    </main>
  );
}

function StartupConsultantLoading() {
  return (
    <main className={styles.loadingScreen} aria-live="polite">
      <div className={styles.loadingContent}>
        <span className={styles.loadingSpinner} aria-hidden="true" />
        <p className={styles.loadingText}><T en="Loading Startup Consultant..." ar="جارٍ تحميل مستشار الشركات الناشئة..." /></p>
      </div>
    </main>
  );
}

export default function StartupConsultantPage() {
  return (
    <Suspense fallback={<StartupConsultantLoading />}>
      <StartupConsultantContent />
    </Suspense>
  );
}
