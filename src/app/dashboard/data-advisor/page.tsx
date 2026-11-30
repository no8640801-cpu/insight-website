import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { T } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";
import DataAdvisor from "./DataAdvisor";
import styles from "./data-advisor.module.css";

export const instant = false;

export default async function DataAdvisorPage() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className={styles.page}>
      <aside className={styles.sidebar}>
        <Link href="/" className={styles.logo}>
          <div className={styles.logoIcon}><BarChart3 size={23} /></div>
          <div><div className={styles.logoName}>INSIGHT.</div><div className={styles.logoSubtitle}><T en="BUSINESS INTELLIGENCE" ar="ذكاء الأعمال" /></div></div>
        </Link>
        <div className={styles.sidebarLabel}><T en="MAIN MENU" ar="القائمة الرئيسية" /></div>
        <Link href="/dashboard" className={styles.sidebarLink}><BarChart3 size={17} /> <T en="Dashboard" ar="لوحة التحكم" /></Link>
        <Link href="/dashboard/data-advisor" className={`${styles.sidebarLink} ${styles.sidebarLinkActive}`}><BarChart3 size={17} /> <T en="Data Advisor" ar="مستشار البيانات" /></Link>
        <div className={styles.sidebarBottom}><Link href="/dashboard" className={styles.sidebarLink}><ArrowLeft size={17} /> <T en="Back to Dashboard" ar="العودة إلى لوحة التحكم" /></Link></div>
      </aside>
      <section className={styles.main}><header className={styles.topbar}><div><div className={styles.breadcrumb}><T en="WORKSPACE / DATA ADVISOR" ar="مساحة العمل / مستشار البيانات" /></div><h1 className={styles.title}><T en="Data Advisor" ar="مستشار البيانات" /></h1></div><div style={{ display: "flex", alignItems: "center", gap: 16 }}><SiteControls /><div className={styles.userEmail}>{user.email}</div></div></header><DataAdvisor /></section>
    </main>
  );
}
