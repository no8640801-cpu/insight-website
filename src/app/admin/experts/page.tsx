import { T } from "@/lib/i18n";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, UserRoundCog } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import ExpertManager, { type ExpertAdminRow } from "./ExpertManager";
import styles from "./experts.module.css";

export const instant = false;

type ExpertProfileRow = {
  id: string;
  slug: string;
  name: string;
  title: string;
  organization: string | null;
  tags: string[];
  is_active: boolean;
  bookable: boolean;
};

type ExpertAccountRow = {
  user_id: string;
  expert_id: string;
  email: string;
  created_at: string;
};

export default async function AdminExpertsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || !isAdmin) redirect("/dashboard");

  const { data: accountData, error: accountError } = await supabase
    .from("expert_accounts")
    .select("user_id, expert_id, email, created_at")
    .order("created_at", { ascending: false });

  let setupError = "";
  let experts: ExpertAdminRow[] = [];
  if (accountError) {
    setupError =
      "Expert account tables are not available yet. Apply the expert-accounts SQL migration, then refresh this page.";
  } else {
    const accounts = (accountData ?? []) as ExpertAccountRow[];
    const expertIds = accounts.map((account) => account.expert_id);
    let profiles: ExpertProfileRow[] = [];
    if (expertIds.length > 0) {
      const { data: profileData, error: profileError } = await supabase
        .from("expert_profiles")
        .select("id, slug, name, title, organization, tags, is_active, bookable")
        .in("id", expertIds);
      if (profileError) {
        setupError = "Could not load expert profiles. Check the expert-accounts migration and database policies.";
      } else {
        profiles = (profileData ?? []) as ExpertProfileRow[];
      }
    }
    const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
    experts = accounts.flatMap((account) => {
      const profile = profileById.get(account.expert_id);
      return profile
        ? [{
            id: profile.id,
            userId: account.user_id,
            email: account.email,
            slug: profile.slug,
            name: profile.name,
            title: profile.title,
            organization: profile.organization,
            tags: profile.tags ?? [],
            isActive: profile.is_active,
            bookable: profile.bookable,
            createdAt: account.created_at,
          }]
        : [];
    });
  }

  return (
    <main className={`admin-page ${styles.expertAdminPage}`}>
      <div className="admin-container">
        <header className={styles.pageHeader}>
          <div>
            <Link href="/admin" className={styles.backLink}>
              <ArrowLeft size={16} /> <T en="Back to Admin Dashboard" ar="العودة للوحة المدير" />
            </Link>
            <div className="admin-eyebrow">
              <UserRoundCog size={15} /> <T en="EXPERT MANAGEMENT" ar="إدارة الخبراء" />
            </div>
            <h1><T en="Expert Accounts" ar="حسابات الخبراء" /></h1>
            <p><T en="Create an expert&apos;s sign-in account and publish their profile to the client directory." ar="أنشئ حساب دخول للخبير وانشر ملفه في الدليل." /></p>
          </div>
          <div className={styles.headerCount}>
            <strong>{experts.length}</strong>
            <span><T en="Expert accounts" ar="حسابات الخبراء" /></span>
          </div>
        </header>
        <ExpertManager initialExperts={experts} setupError={setupError} />
      </div>
    </main>
  );
}
