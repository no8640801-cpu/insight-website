import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BarChart3 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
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
          <div><div className={styles.logoName}>INSIGHT.</div><div className={styles.logoSubtitle}>BUSINESS INTELLIGENCE</div></div>
        </Link>
        <div className={styles.sidebarLabel}>MAIN MENU</div>
        <Link href="/dashboard" className={styles.sidebarLink}><BarChart3 size={17} /> Dashboard</Link>
        <Link href="/dashboard/data-advisor" className={`${styles.sidebarLink} ${styles.sidebarLinkActive}`}><BarChart3 size={17} /> Data Advisor</Link>
        <div className={styles.sidebarBottom}><Link href="/dashboard" className={styles.sidebarLink}><ArrowLeft size={17} /> Back to Dashboard</Link></div>
      </aside>
      <section className={styles.main}><header className={styles.topbar}><div><div className={styles.breadcrumb}>WORKSPACE / DATA ADVISOR</div><h1 className={styles.title}>Data Advisor</h1></div><div className={styles.userEmail}>{user.email}</div></header><DataAdvisor /></section>
    </main>
  );
}
