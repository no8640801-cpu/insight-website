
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
              BUSINESS INTELLIGENCE
            </div>
          </div>
        </Link>

        <div className="sidebar-label">MAIN MENU</div>

        <Link href="/dashboard" className="sidebar-link">
          <LayoutDashboard size={17} />
          Dashboard
        </Link>

        <Link
          href="/dashboard/analysis"
          className="sidebar-link"
        >
          <BarChart3 size={17} />
          My Analyses
        </Link>

        <Link
          href="/analysis/new"
          className="sidebar-link"
        >
          <Plus size={17} />
          New Analysis
        </Link>

        <Link
          href="/dashboard/startup-consultant"
          className="sidebar-link active"
        >
          <Rocket size={17} />
          Startup Consultant
        </Link>

        <Link
          href="/dashboard/reviews"
          className="sidebar-link"
        >
          <MessageSquareQuote size={17} />
          Reviews
        </Link>

        {planData?.plan === "pro" && (
          <Link
            href="/dashboard/experts"
            className="sidebar-link"
          >
            <Users size={17} />
            Analysis Experts
          </Link>
        )}

        <div className="sidebar-bottom">
          <Link
            href="/dashboard"
            className="sidebar-link"
          >
            <Settings size={17} />
            Settings
          </Link>

          <form action={logout}>
            <button
              type="submit"
              className="sidebar-link logout-button"
            >
              <LogOut size={17} />
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <div className="dashboard-breadcrumb">
              WORKSPACE / STARTUP CONSULTANT
            </div>

            <h1>Startup Consultant</h1>
          </div>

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
        </header>

        <div className={styles.chatPageWrap}>
          <div className={styles.intro}>
            <span>YOUR STARTUP JOURNEY STARTS HERE</span>

            <h2>
              Have a startup idea?
              <br />
              Let&apos;s discuss it.
            </h2>

            <p>
              Talk to your AI Startup Consultant, explore
              your idea, and develop a business plan.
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
        <p className={styles.loadingText}>Loading Startup Consultant...</p>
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
