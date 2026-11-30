import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight, BarChart3, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { listActiveExperts, getInitials } from "@/lib/expert-directory";
import MyBookings from "./MyBookings";
import { T } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";

export const instant = false;

export default async function ExpertsPage() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: planData } = await supabase
    .from("account_plans")
    .select("plan")
    .eq("user_id", user.id)
    .maybeSingle();

  // Analysis Experts are a Pro feature
  if (planData?.plan !== "pro") redirect("/upgrade");

  const { experts } = await listActiveExperts(supabase);

  const { data: bookings } = await supabase
    .from("expert_bookings")
    .select("id, expert_name, service, start_at, status, event_id")
    .eq("user_id", user.id)
    .order("start_at", { ascending: false })
    .limit(30);

  return (
    <main className="analysis-page">
      <header className="analysis-topbar">
        <Link href="/dashboard" className="analysis-brand">
          <span className="analysis-brand-icon">
            <BarChart3 size={22} />
          </span>
          <span>
            <strong>INSIGHT.</strong>
            <small><T en="BUSINESS INTELLIGENCE" ar="ذكاء الأعمال" /></small>
          </span>
        </Link>

        <div className="analysis-topbar-actions">
          <SiteControls />

          <Link href="/dashboard" className="analysis-back">
            <ArrowLeft size={16} />
            <T en="Back to Dashboard" ar="العودة إلى لوحة التحكم" />
          </Link>
        </div>
      </header>

      <div className="analysis-content">
        <div className="analysis-intro">
          <span className="analysis-eyebrow"><T en="PRO · ANALYSIS EXPERTS" ar="Pro · خبراء التحليل" /></span>
          <h1><T en="Consult our experts" ar="استشر خبراءنا" /></h1>
          <p>
            <T
              en="Pick an expert, check their schedule and book a one-hour meeting to review your analysis or get advice."
              ar="اختر خبيرًا، وتحقق من جدوله، واحجز اجتماعًا لمدة ساعة لمراجعة تحليلك أو للحصول على نصيحة."
            />
          </p>
        </div>

        <div className="experts-grid">
          {experts.map((expert) => {
            const card = (
              <>
                <div className="expert-avatar">{getInitials(expert.name)}</div>
                <h3>{expert.name}</h3>
                <p className="expert-title">{expert.title}</p>
                {expert.organization && (
                  <p className="expert-org">{expert.organization}</p>
                )}
                <div className="expert-tags">
                  {expert.tags.slice(0, 3).map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <span className="expert-card-cta">
                  {expert.bookable ? (
                    <>
                      <T en="View schedule" ar="عرض الجدول" /> <ArrowRight size={14} />
                    </>
                  ) : (
                    <T en="Booking opens soon" ar="الحجز يُفتح قريبًا" />
                  )}
                </span>
              </>
            );

            return expert.bookable ? (
              <Link
                key={expert.slug}
                href={`/dashboard/experts/${expert.slug}`}
                className="expert-card"
              >
                {card}
              </Link>
            ) : (
              <div key={expert.slug} className="expert-card disabled">
                {card}
              </div>
            );
          })}
          {experts.length === 0 && (
            <div className="empty-state">
              <Users size={28} />
              <h3><T en="No experts available yet" ar="لا يوجد خبراء متاحون بعد" /></h3>
              <p><T en="New experts will appear here as soon as they are added by an administrator." ar="سيظهر الخبراء الجدد هنا بمجرد إضافتهم من قبل المسؤول." /></p>
            </div>
          )}
        </div>

        <section className="expert-section">
          <h2>
            <Users size={18} /> <T en="My Bookings" ar="حجوزاتي" />
          </h2>
          <MyBookings bookings={bookings ?? []} serverNow={new Date().getTime()} />
        </section>
      </div>
    </main>
  );
}
