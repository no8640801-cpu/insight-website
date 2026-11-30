
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, Loader2, MailCheck } from "lucide-react";
import { T, useLang } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const { t } = useLang();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);

    try {
      const supabase = createClient();

      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/confirm?next=/update-password`,
        });

      if (resetError) {
        setError(resetError.message);
        return;
      }

      setSuccess(true);
    } catch {
      setError(t("Something went wrong. Please try again.", "حدث خطأ ما. يرجى المحاولة مرة أخرى."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <SiteControls variant="floating" />
      <div className="auth-card">
        <Link href="/" className="auth-logo">
          <div className="logo-icon">
            <BarChart3 size={23} />
          </div>
          <div>
            <div className="logo-name">INSIGHT.</div>
            <div className="logo-subtitle">
              <T en="BUSINESS INTELLIGENCE" ar="ذكاء الأعمال" />
            </div>
          </div>
        </Link>

        <div className="auth-heading">
          <div className="eyebrow"><T en="ACCOUNT RECOVERY" ar="استعادة الحساب" /></div>
          <h1><T en="Forgot Password?" ar="هل نسيت كلمة المرور؟" /></h1>
          <p>
            <T
              en="Enter your email address and we will send you a link to reset your password."
              ar="أدخل بريدك الإلكتروني وسنرسل إليك رابطًا لإعادة تعيين كلمة المرور."
            />
          </p>
        </div>

        {success ? (
          <div className="space-y-4">
            <div className="auth-message">
              <MailCheck size={20} className="inline me-2" />
              <T
                en="If an account exists with this email, a password reset link has been sent. Please check your inbox."
                ar="إذا كان هناك حساب مرتبط بهذا البريد الإلكتروني، فقد تم إرسال رابط إعادة تعيين كلمة المرور. يرجى مراجعة صندوق الوارد."
              />
            </div>

            <Link
              href="/login"
              className="gold-button auth-submit"
            >
              <T en="Back to Sign In" ar="العودة إلى تسجيل الدخول" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-field">
              <label htmlFor="email"><T en="Email Address" ar="البريد الإلكتروني" /></label>
              <input
                id="email"
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            {error && (
              <div className="auth-message error-message">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="gold-button auth-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  <T en="Sending..." ar="جارٍ الإرسال..." />
                </>
              ) : (
                <T en="Send Reset Link" ar="إرسال رابط إعادة التعيين" />
              )}
            </button>
          </form>
        )}

        <div className="auth-switch">
          <Link
            href="/login"
            className="inline-flex items-center gap-2"
          >
            <ArrowLeft size={15} />
            <T en="Back to Sign In" ar="العودة إلى تسجيل الدخول" />
          </Link>
        </div>
      </div>
    </main>
  );
}
