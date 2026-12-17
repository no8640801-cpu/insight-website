
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Crown,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import CheckoutButton from "./CheckoutButton";
import { T } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";
import { PLAN_CREDITS, PRO_FEATURES, STANDARD_FEATURES } from "@/lib/plans";

export const instant = false;

type SearchParams = Promise<{ payment?: string }>;


export default async function UpgradePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();

  const { payment } = await searchParams;

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: planData } = await supabase
    .from("account_plans")
    .select("plan")
    .eq("user_id", user.id)
    .maybeSingle();

  const isPro = planData?.plan === "pro";
  const paymentSuccessful = payment === "success";

  // Already Pro and not returning from Stripe
  if (isPro && !paymentSuccessful) {
    redirect("/dashboard");
  }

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

      <div className="upgrade-content">

        {/* Payment successful screen */}
        {paymentSuccessful ? (
          <section className="upgrade-card">
            <div className="upgrade-success-screen">
              <div className="upgrade-success-icon">
                <CheckCircle2 size={42} />
              </div>

              <span className="analysis-step">
                <T en="PAYMENT CONFIRMED" ar="تم تأكيد الدفع" />
              </span>

              <h1><T en="Payment Successful!" ar="تمت عملية الدفع بنجاح!" /></h1>

              <p>
                <T
                  en="Thank you for upgrading your INSIGHT account. Your payment has been received successfully."
                  ar="شكرًا لترقية حسابك في INSIGHT. تم استلام دفعتك بنجاح."
                />
              </p>

              <div className="upgrade-summary">
                <div>
                  <span><T en="Account" ar="الحساب" /></span>
                  <strong>{user.email}</strong>
                </div>

                <div>
                  <span><T en="Plan" ar="الباقة" /></span>
                  <strong><T en="Standard → Pro" ar="Standard ← Pro" /></strong>
                </div>

                <div>
                  <span><T en="Payment Status" ar="حالة الدفع" /></span>
                  <strong className="payment-status-success">
                    <T en="Successful" ar="ناجح" />
                  </strong>
                </div>
              </div>

              <Link
                href="/dashboard"
                className="plan-upgrade-button upgrade-pay-button upgrade-success-button"
              >
                <CheckCircle2 size={17} />
                <T en="Payment Successful" ar="تمت عملية الدفع بنجاح" />
              </Link>

              {!isPro && (
                <p className="upgrade-processing-note">
                  <T
                    en="Your Pro features may take a few moments to appear while your account upgrade is being processed."
                    ar="قد تستغرق مزايا Pro بضع لحظات حتى تظهر أثناء معالجة ترقية حسابك."
                  />
                </p>
              )}
            </div>
          </section>
        ) : (
          <>
            {payment === "canceled" && (
              <div className="upgrade-banner warning">
                <AlertCircle size={19} />

                <div>
                  <strong><T en="Payment canceled" ar="تم إلغاء الدفع" /></strong>
                  <p>
                    <T
                      en="No charge was made. You can try again whenever you are ready."
                      ar="لم يتم خصم أي مبلغ. يمكنك المحاولة مرة أخرى في أي وقت."
                    />
                  </p>
                </div>
              </div>
            )}

            {!isPro && (
              <section className="upgrade-card">
                <div className="upgrade-card-header">
                  <span className="upgrade-card-icon">
                    <Crown size={26} />
                  </span>

                  <div>
                    <span className="analysis-step">
                      <T en="UPGRADE YOUR PLAN" ar="رقِّ باقتك" />
                    </span>

                    <h1>INSIGHT Pro</h1>

                    <p>
                      <T
                        en="Unlock expert-led analysis and premium services."
                        ar="استفد من تحليل يقوده الخبراء وخدمات مميزة."
                      />
                    </p>
                  </div>
                </div>

                <div className="plan-compare">
                  <div className="plan-compare-card">
                    <span className="plan-badge standard">STANDARD</span>
                    <strong className="plan-compare-credits">
                      {PLAN_CREDITS.standard.toLocaleString("en-US")}{" "}
                      <T en="Credits / month" ar="كريدت / شهر" />
                    </strong>
                    <ul>
                      {STANDARD_FEATURES.map((feature) => (
                        <li key={feature.en}><T en={feature.en} ar={feature.ar} /></li>
                      ))}
                    </ul>
                  </div>

                  <div className="plan-compare-card pro">
                    <span className="plan-badge pro">PRO</span>
                    <strong className="plan-compare-credits">
                      {PLAN_CREDITS.pro.toLocaleString("en-US")}{" "}
                      <T en="Credits / month" ar="كريدت / شهر" />
                    </strong>
                    <ul>
                      {PRO_FEATURES.map((feature) => (
                        <li key={feature.en}><T en={feature.en} ar={feature.ar} /></li>
                      ))}
                    </ul>
                  </div>
                </div>

                <ul className="upgrade-feature-list">
                  {PRO_FEATURES.map((feature) => (
                    <li key={feature.en}>
                      <CheckCircle2 size={16} />
                      <T en={feature.en} ar={feature.ar} />
                    </li>
                  ))}
                </ul>

                <div className="upgrade-summary">
                  <div>
                    <span><T en="Account" ar="الحساب" /></span>
                    <strong>{user.email}</strong>
                  </div>

                  <div>
                    <span><T en="Plan" ar="الباقة" /></span>
                    <strong><T en="Standard → Pro" ar="Standard ← Pro" /></strong>
                  </div>

                  <div>
                    <span><T en="Total" ar="الإجمالي" /></span>
                    <strong><T en="Shown on the secure payment page" ar="يظهر في صفحة الدفع الآمنة" /></strong>
                  </div>
                </div>

                <CheckoutButton />

                <p className="upgrade-secure-note">
                  <ShieldCheck size={14} />
                  <T
                    en="Payments are processed securely by Stripe. We never see or store your card details."
                    ar="تتم معالجة المدفوعات بأمان عبر Stripe. لا نطلع على بيانات بطاقتك ولا نخزنها."
                  />
                </p>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
