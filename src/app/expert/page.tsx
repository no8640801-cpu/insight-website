import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, CalendarClock, FileText, LogOut, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { logout } from "../dashboard/actions";
import styles from "./expert.module.css";

export const instant = false;

type Booking = {
  id: string;
  expert_name: string;
  service: string;
  job_id: string | null;
  start_at: string;
  end_at: string;
  status: string;
};

function formatWhen(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Cairo",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export default async function ExpertDashboardPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: expertAccount, error: accountError } = await supabase
    .from("expert_accounts")
    .select("expert_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (accountError || !expertAccount) redirect("/dashboard");

  const { data: expert, error: expertError } = await supabase
    .from("expert_profiles")
    .select("id, slug, name, title, organization, tags, is_active")
    .eq("id", expertAccount.expert_id)
    .maybeSingle();
  if (expertError || !expert) redirect("/dashboard");

  const { data: bookingData, error: bookingError } = await supabase
    .from("expert_bookings")
    .select("id, expert_name, service, job_id, start_at, end_at, status")
    .eq("expert_slug", expert.slug)
    .order("start_at", { ascending: false })
    .limit(100);
  const bookings = (bookingData ?? []) as Booking[];
  const now = new Date().getTime();
  const upcoming = bookings
    .filter((booking) => booking.status === "booked" && new Date(booking.start_at).getTime() >= now)
    .sort((a, b) => a.start_at.localeCompare(b.start_at));
  const history = bookings.filter((booking) => !upcoming.includes(booking));
  const reviewRequests = bookings.filter(
    (booking) => booking.service === "Analysis Review" && booking.job_id
  );

  return (
    <main className={styles.page}>
      <div className={styles.wrap}>
        <header className={styles.topbar}>
          <Link href="/" className={styles.brand}><span className={styles.brandMark}><UserRound size={19} /></span><span><strong>INSIGHT.</strong><small>EXPERT WORKSPACE</small></span></Link>
          <form action={logout}><button className={styles.signOut} type="submit"><LogOut size={15} /> Sign out</button></form>
        </header>

        <section className={styles.hero}>
          <div>
            <span className={styles.eyebrow}>EXPERT DASHBOARD</span>
            <h1>Welcome, {expert.name}</h1>
            <p>{expert.title}{expert.organization ? ` · ${expert.organization}` : ""}</p>
          </div>
          <div className={styles.heroStats}>
            <div><strong>{upcoming.length}</strong><span>Upcoming meetings</span></div>
            <div><strong>{reviewRequests.length}</strong><span>Review requests</span></div>
          </div>
        </section>

        {!expert.is_active && <div className={styles.inactiveNotice}>Your profile is hidden from the client directory. Existing assigned meetings and reports remain available here.</div>}

        <section className={styles.section}>
          <div className={styles.sectionHeader}><div><span className={styles.eyebrow}>YOUR SCHEDULE</span><h2>Upcoming meetings</h2></div><span className={styles.count}>{upcoming.length}</span></div>
          {bookingError ? (
            <div className={styles.empty}>Unable to load meetings. Please refresh or contact an administrator.</div>
          ) : upcoming.length === 0 ? (
            <div className={styles.empty}><CalendarClock size={24} /><strong>No upcoming meetings</strong><span>New client bookings assigned to you will appear here.</span></div>
          ) : (
            <div className={styles.meetingList}>
              {upcoming.map((booking) => (
                <article className={styles.meeting} key={booking.id}>
                  <span className={styles.meetingIcon}><CalendarClock size={19} /></span>
                  <div className={styles.meetingInfo}><strong>{booking.service}</strong><span>{formatWhen(booking.start_at)} (Cairo)</span><small>{booking.end_at ? `Ends ${formatWhen(booking.end_at)} (Cairo)` : ""}</small></div>
                  <div className={styles.meetingRight}><span className={styles.booked}>Booked</span>{booking.job_id && booking.service === "Analysis Review" && <Link href={`/expert/reports/${booking.job_id}`} className={styles.reportLink}><FileText size={15} /> Review report</Link>}</div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeader}><div><span className={styles.eyebrow}>CLIENT SUBMISSIONS</span><h2>Analysis review requests</h2></div><span className={styles.count}>{reviewRequests.length}</span></div>
          {reviewRequests.length === 0 ? (
            <div className={styles.empty}><FileText size={23} /><strong>No review requests yet</strong><span>When a client books an Analysis Review and chooses one of their reports, it will appear here.</span></div>
          ) : (
            <div className={styles.reviewList}>
              {reviewRequests.map((booking) => (
                <article className={styles.review} key={`review-${booking.id}`}>
                  <div><strong>{booking.expert_name}</strong><span>{formatWhen(booking.start_at)} (Cairo) · {booking.status}</span></div>
                  <Link href={`/expert/reports/${booking.job_id}`} className={styles.reportLink}><FileText size={15} /> Open report</Link>
                </article>
              ))}
            </div>
          )}
        </section>

        {history.length > 0 && <section className={styles.section}><div className={styles.sectionHeader}><div><span className={styles.eyebrow}>MEETING HISTORY</span><h2>Past &amp; cancelled</h2></div><span className={styles.count}>{history.length}</span></div><div className={styles.meetingList}>{history.map((booking) => <article className={`${styles.meeting} ${styles.past}`} key={`past-${booking.id}`}><span className={styles.meetingIcon}><CalendarClock size={19} /></span><div className={styles.meetingInfo}><strong>{booking.service}</strong><span>{formatWhen(booking.start_at)} (Cairo)</span></div><div className={styles.meetingRight}><span className={styles.muted}>{booking.status}</span>{booking.job_id && booking.service === "Analysis Review" && <Link href={`/expert/reports/${booking.job_id}`} className={styles.reportLink}><FileText size={15} /> Report</Link>}</div></article>)}</div></section>}

        <footer className={styles.footer}><Link href="/" className={styles.footerBack}><ArrowLeft size={14} /> Insight home</Link><span>Expert workspace · {user.email}</span></footer>
      </div>
    </main>
  );
}
