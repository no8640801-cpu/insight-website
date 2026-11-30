"use client";

import { useState } from "react";
import { T, useLang } from "@/lib/i18n";
import { AlertCircle, Loader2, Lock } from "lucide-react";

export default function CheckoutButton() {
  const { t } = useLang();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handlePay() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/checkout", { method: "POST" });
      const data = await response.json();

      if (!response.ok || !data.checkout_url) {
        throw new Error(
          data.error ||
            t("Could not start the payment.", "تعذر بدء عملية الدفع.")
        );
      }

      // Send the customer to Stripe's secure payment page
      window.location.href = data.checkout_url;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t(
              "Something went wrong. Please try again.",
              "حدث خطأ ما. يرجى المحاولة مرة أخرى."
            )
      );
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="plan-upgrade-button upgrade-pay-button"
        onClick={handlePay}
        disabled={loading}
      >
        {loading ? (
          <>
            <Loader2 size={17} className="plan-spinner" />
            <T en="Redirecting to secure payment..." ar="جارٍ التحويل إلى الدفع الآمن..." />
          </>
        ) : (
          <>
            <Lock size={16} />
            <T en="Continue to Secure Payment" ar="المتابعة إلى الدفع الآمن" />
          </>
        )}
      </button>

      {error && (
        <div className="plan-feedback error">
          <AlertCircle size={15} />
          {error}
        </div>
      )}
    </>
  );
}
