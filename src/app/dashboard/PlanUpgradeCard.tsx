"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { T } from "@/lib/i18n";
import { PRO_FEATURES, STANDARD_FEATURES } from "@/lib/plans";
import {
  Crown,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
} from "lucide-react";

type Props = {
  currentPlan: string;
  hasPendingRequest: boolean;
  credits?: { balance: number; allowance: number; periodEnd: string } | null;
  cancelAtPeriodEnd?: boolean;
};

export default function PlanUpgradeCard({
  currentPlan,
  hasPendingRequest,
  credits,
  cancelAtPeriodEnd = false,
}: Props) {
  const router = useRouter();

  const isPro = currentPlan === "pro";

  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const endDate = credits
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(
        new Date(credits.periodEnd)
      )
    : null;

  async function updateSubscription(action: "cancel" | "resume") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Something went wrong. Please try again.");
        return;
      }
      setConfirming(false);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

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

      {credits && (
        <div className="plan-credits">
          <div className="plan-credits-row">
            <strong>
              {credits.balance.toLocaleString("en-US")}
              <span> / {credits.allowance.toLocaleString("en-US")}</span>{" "}
              <T en="credits left" ar="كريدت متبقي" />
            </strong>
            <small>
              <T en="Resets on" ar="يتجدد في" />{" "}
              {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(credits.periodEnd))}
            </small>
          </div>
          <div className="plan-credits-bar">
            <span style={{ width: `${Math.max(0, Math.min(100, (credits.balance / credits.allowance) * 100))}%` }} />
          </div>
        </div>
      )}

      <div className="plan-pro-features">
        <h4>
          <Sparkles size={16} />
          {isPro ? <T en="Included in your Pro plan" ar="ما تتضمنه باقة Pro" /> : <T en="Included in your Standard plan" ar="ما تتضمنه باقة Standard" />}
        </h4>
        <ul>
          {(isPro ? [...STANDARD_FEATURES, ...PRO_FEATURES] : STANDARD_FEATURES).map((f) => (
            <li key={f.en}><T en={f.en} ar={f.ar} /></li>
          ))}
        </ul>
      </div>

      {!isPro && (
        <div className="plan-pro-features">
          <h4>
            <Sparkles size={16} />
            <T en="Upgrade to Pro" ar="الترقية إلى Pro" />
          </h4>

          <ul>
            <li><T en="5,000 credits / month (instead of 1,500)" ar="5,000 كريدت / شهر (بدلًا من 1,500)" /></li>
            {PRO_FEATURES.map((f) => (
              <li key={f.en}><T en={f.en} ar={f.ar} /></li>
            ))}
          </ul>
        </div>
      )}

      {isPro ? (
        <>
          {cancelAtPeriodEnd ? (
            <>
              <div className="plan-state-message pending-message">
                <Clock size={17} />
                <span>
                  <T
                    en="Your subscription is cancelled. You keep Pro features and your credits until"
                    ar="تم إلغاء اشتراكك. ستحتفظ بمزايا Pro وكريديتك حتى"
                  />{" "}
                  <strong>{endDate}</strong>
                  <T en=", then your account moves to Standard." ar="، ثم ينتقل حسابك إلى باقة Standard." />
                </span>
              </div>

              <button
                type="button"
                className="plan-upgrade-button"
                disabled={busy}
                onClick={() => updateSubscription("resume")}
              >
                <Crown size={17} />
                <T en="Keep my Pro plan" ar="الاحتفاظ باشتراك Pro" />
              </button>
            </>
          ) : (
            <>
              <div className="plan-state-message pro-message">
                <CheckCircle2 size={17} />
                <T en="You are already on the Pro plan." ar="أنت بالفعل على باقة Pro." />
              </div>

              {!confirming ? (
                <button
                  type="button"
                  className="plan-cancel-button"
                  onClick={() => {
                    setError(null);
                    setConfirming(true);
                  }}
                >
                  <T en="Cancel subscription" ar="إلغاء الاشتراك" />
                </button>
              ) : (
                <div className="plan-cancel-confirm">
                  <div className="plan-cancel-confirm-text">
                    <AlertCircle size={17} />
                    <p>
                      <T
                        en="Are you sure you want to cancel? You will keep Pro until"
                        ar="هل أنت متأكد من الإلغاء؟ ستظل على باقة Pro حتى"
                      />{" "}
                      <strong>{endDate}</strong>
                      <T
                        en=", then your account moves to Standard (1,500 credits / month) and Pro features such as Human Analyst meetings are turned off."
                        ar="، ثم ينتقل حسابك إلى باقة Standard (1,500 كريدت / شهر) وتتوقف مزايا Pro مثل اجتماعات المحلل البشري."
                      />
                    </p>
                  </div>

                  <div className="plan-cancel-actions">
                    <button
                      type="button"
                      className="plan-cancel-button danger"
                      disabled={busy}
                      onClick={() => updateSubscription("cancel")}
                    >
                      <T en="Yes, cancel" ar="نعم، ألغِ الاشتراك" />
                    </button>
                    <button
                      type="button"
                      className="plan-cancel-button"
                      disabled={busy}
                      onClick={() => setConfirming(false)}
                    >
                      <T en="Keep Pro" ar="الاحتفاظ بـ Pro" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {error && <p className="plan-cancel-error">{error}</p>}
        </>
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
