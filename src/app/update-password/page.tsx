
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { T, useLang } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";
import { createClient } from "@/lib/supabase/client";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const { t } = useLang();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError(t("Password must be at least 8 characters.", "يجب ألا تقل كلمة المرور عن 8 أحرف."));
      return;
    }

    if (password !== confirmPassword) {
      setError(t("Passwords do not match.", "كلمتا المرور غير متطابقتين."));
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setSuccess(true);
    } catch {
      setError(t("Unable to update password. Please try again.", "تعذّر تحديث كلمة المرور. يرجى المحاولة مرة أخرى."));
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
          <div className="eyebrow"><T en="ACCOUNT SECURITY" ar="أمان الحساب" /></div>
          <h1><T en="Set New Password." ar="تعيين كلمة مرور جديدة." /></h1>
          <p>
            <T en="Choose a new password for your INSIGHT account." ar="اختر كلمة مرور جديدة لحسابك في INSIGHT." />
          </p>
        </div>

        {success ? (
          <div className="space-y-4">
            <div className="auth-message">
              <CheckCircle2 size={20} className="inline me-2" />
              <T en="Your password has been updated successfully." ar="تم تحديث كلمة المرور بنجاح." />
            </div>

            <button
              type="button"
              className="gold-button auth-submit"
              onClick={() => router.replace("/login")}
            >
              <T en="Continue to Sign In" ar="المتابعة إلى تسجيل الدخول" />
              <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-field">
              <label htmlFor="password"><T en="New Password" ar="كلمة المرور الجديدة" /></label>
              <div className="password-wrapper">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("Enter new password", "أدخل كلمة المرور الجديدة")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={t("Toggle password visibility", "إظهار/إخفاء كلمة المرور")}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="confirmPassword"><T en="Confirm New Password" ar="تأكيد كلمة المرور الجديدة" /></label>
              <div className="password-wrapper">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder={t("Confirm new password", "أكّد كلمة المرور الجديدة")}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={t("Toggle password visibility", "إظهار/إخفاء كلمة المرور")}
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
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
                  <T en="Updating..." ar="جارٍ التحديث..." />
                </>
              ) : (
                <>
                  <T en="Update Password" ar="تحديث كلمة المرور" />
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        )}

        <div className="auth-switch">
          <Link href="/login"><T en="Back to Sign In" ar="العودة إلى تسجيل الدخول" /></Link>
        </div>
      </div>
    </main>
  );
}
