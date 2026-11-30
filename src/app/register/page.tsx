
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
  ShieldCheck,
} from "lucide-react";
import { T, useLang } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLang();

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleRegister(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setSuccess("");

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

      const { data, error } = await supabase.auth.signUp({
  email: email.trim(),
  password,
  options: {
    emailRedirectTo: `${window.location.origin}/auth/confirm`,
    data: {
      full_name: fullName.trim(),
      company_name: companyName.trim(),
    },
  },
});

console.log("SIGN UP RESULT:", {
  user: data.user
    ? {
        id: data.user.id,
        email: data.user.email,
        created_at: data.user.created_at,
        confirmed_at: data.user.confirmed_at,
      }
    : null,
  session: !!data.session,
  error: error?.message ?? null,
});

if (error) {
  setError(error.message);
  return;
}

if (!data.user) {
  setError(t("Supabase did not return a user. Please try again.", "لم يتم إرجاع مستخدم. يرجى المحاولة مرة أخرى."));
  return;
}

if (data.session) {
  router.replace("/dashboard");
  router.refresh();
} else {
  setSuccess(
    t(
      "Registration request received. Please check your email to confirm your account.",
      "تم استلام طلب التسجيل. يرجى مراجعة بريدك الإلكتروني لتأكيد حسابك."
    )
  );
}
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

        {/* Logo */}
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

        {/* Heading */}
        <div className="auth-heading">
          <div className="eyebrow">
            <T en="CREATE YOUR ACCOUNT" ar="أنشئ حسابك" />
          </div>

          <h1><T en="Start Your Business Journey." ar="ابدأ رحلة عملك." /></h1>

          <p>
            <T
              en="Create your account to unlock intelligent business analytics and insights."
              ar="أنشئ حسابك للوصول إلى تحليلات ورؤى ذكية لأعمالك."
            />
          </p>
        </div>

        {/* Registration Form */}
        <form
          onSubmit={handleRegister}
          className="auth-form"
        >

          {/* Full Name */}
          <div className="form-field">
            <label htmlFor="fullName">
              <T en="Full Name" ar="الاسم الكامل" />
            </label>

            <input
              id="fullName"
              type="text"
              placeholder={t("Enter your full name", "أدخل اسمك الكامل")}
              value={fullName}
              onChange={(e) =>
                setFullName(e.target.value)
              }
              required
              autoComplete="name"
            />
          </div>

          {/* Company Name */}
          <div className="form-field">
            <label htmlFor="companyName">
              <T en="Company Name" ar="اسم الشركة" />
            </label>

            <input
              id="companyName"
              type="text"
              placeholder={t("Enter your company name", "أدخل اسم شركتك")}
              value={companyName}
              onChange={(e) =>
                setCompanyName(e.target.value)
              }
              required
              autoComplete="organization"
            />
          </div>

          {/* Email */}
          <div className="form-field">
            <label htmlFor="email">
              <T en="Email Address" ar="البريد الإلكتروني" />
            </label>

            <input
              id="email"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              required
              autoComplete="email"
            />
          </div>

          {/* Password */}
          <div className="form-field">
            <label htmlFor="password">
              <T en="Password" ar="كلمة المرور" />
            </label>

            <div className="password-wrapper">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder={t("At least 8 characters", "8 أحرف على الأقل")}
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                required
                minLength={8}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                aria-label={t("Toggle password visibility", "إظهار/إخفاء كلمة المرور")}
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="form-field">
            <label htmlFor="confirmPassword">
              <T en="Confirm Password" ar="تأكيد كلمة المرور" />
            </label>

            <input
              id="confirmPassword"
              type="password"
              placeholder={t("Confirm your password", "أكّد كلمة المرور")}
              value={confirmPassword}
              onChange={(e) =>
                setConfirmPassword(e.target.value)
              }
              required
              autoComplete="new-password"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="auth-message error-message">
              {error}
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="auth-message success-message">
              {success}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="gold-button auth-submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2
                  size={17}
                  className="animate-spin"
                />
                <T en="Creating Account..." ar="جارٍ إنشاء الحساب..." />
              </>
            ) : (
              <>
                <T en="Create Account" ar="إنشاء حساب" />
                <ArrowRight size={17} />
              </>
            )}
          </button>

        </form>

        {/* Security */}
        <div className="auth-security">
          <ShieldCheck size={16} />
          <T en="Your business information is securely managed." ar="تتم إدارة معلومات عملك بشكل آمن." />
        </div>

        {/* Login Link */}
        <div className="auth-switch">
          <T en="Already have an account?" ar="لديك حساب بالفعل؟" />{" "}
          <Link href="/login">
            <T en="Sign In" ar="تسجيل الدخول" />
          </Link>
        </div>

        <Link href="/" className="auth-back">
          <T en="Back to Home" ar="العودة إلى الرئيسية" />
        </Link>

      </div>
    </main>
  );
}
