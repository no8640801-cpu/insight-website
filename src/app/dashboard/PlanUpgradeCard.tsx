"use client";

import { useRouter } from "next/navigation";
import { T } from "@/lib/i18n";
import {
  Crown,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";

type Props = {
  currentPlan: string;
  hasPendingRequest: boolean;
};

export default function PlanUpgradeCard({
  currentPlan,
  hasPendingRequest,
}: Props) {
  const router = useRouter();

  const isPro = currentPlan === "pro";

  return (
    <section className="plan-upgrade-card">
      <div className="plan-upgrade-top">
        <div>
          <div className="plan-upgrade-eyebrow">
            <T en="YOUR SUBSCRIPTION" ar="اشتراكك" />
          </div>
          <h3><T en="Your Current Plan" ar="باقتك الحالية" /></h3>
        </div>

        <span className={`plan-badge ${isPro ? "pro" : "standard"}`}>
          {isPro ? "PRO" : "STANDARD"}
        </span>
      </div>

      <div className="plan-upgrade-body">
        <div className="plan-upgrade-icon">
          <Crown size={24} />
        </div>

        <div>
          <h4>{isPro ? <T en="Pro Plan" ar="باقة Pro" /> : <T en="Standard Plan" ar="باقة Standard" />}</h4>
          <p>
            {isPro ? (
              <T
                en="Your account has access to Pro plan features."
                ar="يمكن لحسابك الوصول إلى مزايا باقة Pro."
              />
            ) : (
              <T
                en="You can upgrade your account to unlock additional services."
                ar="يمكنك ترقية حسابك للاستفادة من خدمات إضافية."
              />
            )}
          </p>
        </div>
      </div>

      {!isPro && (
        <div className="plan-pro-features">
          <h4>
            <Sparkles size={16} />
            <T en="Upgrade to Pro" ar="الترقية إلى Pro" />
          </h4>

          <ul>
            <li><T en="Human expert review of your analysis" ar="مراجعة خبير بشري لتحليلك" /></li>
            <li><T en="Direct consultation with a relevant expert" ar="استشارة مباشرة مع خبير مختص" /></li>
            <li><T en="Review and confirmation before final PDF reports" ar="مراجعة واعتماد قبل إصدار تقارير PDF النهائية" /></li>
            <li><T en="Priority processing" ar="معالجة ذات أولوية" /></li>
          </ul>
        </div>
      )}

      {isPro ? (
        <div className="plan-state-message pro-message">
          <CheckCircle2 size={17} />
          <T en="You are already on the Pro plan." ar="أنت بالفعل على باقة Pro." />
        </div>
      ) : (
        <>
          {hasPendingRequest && (
            <div className="plan-state-message pending-message">
              <Clock size={17} />
              <T
                en="You have an earlier upgrade request waiting for admin approval. You can also upgrade instantly by paying online."
                ar="لديك طلب ترقية سابق في انتظار موافقة المسؤول. يمكنك أيضًا الترقية فورًا بالدفع عبر الإنترنت."
              />
            </div>
          )}

          <button
            type="button"
            className="plan-upgrade-button"
            onClick={() => router.push("/upgrade")}
          >
            <Crown size={17} />
            <T en="Upgrade to Pro" ar="الترقية إلى Pro" />
          </button>
        </>
      )}
    </section>
  );
}
