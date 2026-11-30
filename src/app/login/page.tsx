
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
} from "lucide-react";
import { T, useLang } from "@/lib/i18n";
import { SiteControls } from "@/lib/theme";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLang();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError(loginError.message);
        return;
      }

      // Check whether the signed-in user is an admin
      const { data: isAdmin, error: adminError } =
        await supabase.rpc("is_admin");

      if (adminError) {
        setError(t("Unable to verify account permissions. Please try again.", "تعذّر التحقق من صلاحيات الحساب. يرجى المحاولة مرة أخرى."));
        await supabase.auth.signOut();
        return;
      }

      // Redirect according to account role
      if (isAdmin) {
        router.replace("/admin");
      } else {
        const { data: expertAccount, error: expertAccountError } = await supabase
          .from("expert_accounts")
          .select("user_id")
          .eq("user_id", data.user.id)
          .maybeSingle();

        router.replace(
          !expertAccountError && expertAccount ? "/expert" : "/dashboard"
        );
      }

      router.refresh();

    } catch {
      setError(t("Unable to sign in. Please try again.", "تعذّر تسجيل الدخول. يرجى المحاولة مرة أخرى."));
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
          <div className="eyebrow"><T en="WELCOME BACK" ar="مرحبًا بعودتك" /></div>
          <h1><T en="Welcome Back." ar="مرحبًا بعودتك." /></h1>
          <p>
            <T en="Sign in to access your business intelligence dashboard." ar="سجّل الدخول للوصول إلى لوحة التحكم الخاصة بذكاء أعمالك." />
          </p>
        </div>

        <form onSubmit={handleLogin} className="auth-form">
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

          <div className="form-field">
            <label htmlFor="password"><T en="Password" ar="كلمة المرور" /></label>

            <div className="password-wrapper">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder={t("Enter your password", "أدخل كلمة المرور")}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={t("Toggle password visibility", "إظهار/إخفاء كلمة المرور")}
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
                      <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-sm text-[#C6A66B] transition hover:text-[#e1c58d]"
            >
              <T en="Forgot Password?" ar="هل نسيت كلمة المرور؟" />
            </Link>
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
                <T en="Signing In..." ar="جارٍ تسجيل الدخول..." />
              </>
            ) : (
              <>
                <T en="Sign In" ar="تسجيل الدخول" />
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>

        <div className="auth-switch">
          <T en="Don't have an account?" ar="ليس لديك حساب؟" />{" "}
          <Link href="/register"><T en="Create Account" ar="إنشاء حساب" /></Link>
        </div>

        <Link href="/" className="auth-back">
          <T en="Back to Home" ar="العودة إلى الرئيسية" />
        </Link>
      </div>
    </main>
  );
}
