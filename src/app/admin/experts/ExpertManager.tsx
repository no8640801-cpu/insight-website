"use client";

import { T } from "@/lib/i18n";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, LoaderCircle, Plus, UserRound, Users } from "lucide-react";
import styles from "./experts.module.css";

export type ExpertAdminRow = {
  id: string;
  userId: string;
  email: string;
  slug: string;
  name: string;
  title: string;
  organization: string | null;
  tags: string[];
  isActive: boolean;
  bookable: boolean;
  createdAt: string;
};

export default function ExpertManager({
  initialExperts,
  setupError,
}: {
  initialExperts: ExpertAdminRow[];
  setupError: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setError("");
    setSuccess("");
    setSaving(true);
    const form = new FormData(formElement);
    const tags = String(form.get("tags") ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    try {
      const response = await fetch("/api/admin/experts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          title: form.get("title"),
          organization: form.get("organization"),
          email: form.get("email"),
          password: form.get("password"),
          workflowName: form.get("workflowName"),
          tags,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not create the expert account.");
        return;
      }
      formElement.reset();
      setSuccess(`Account created for ${data.expert.name}. The profile is now active in the client directory.`);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(expert: ExpertAdminRow, field: "is_active" | "bookable") {
    setError("");
    setSuccess("");
    setBusyId(expert.id);
    try {
      const response = await fetch(`/api/admin/experts/${encodeURIComponent(expert.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: !expert[field === "is_active" ? "isActive" : "bookable"] }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not update this expert.");
        return;
      }
      setSuccess(field === "is_active"
        ? `${expert.name}'s directory visibility was updated.`
        : `${expert.name}'s booking availability was updated.`);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className={styles.content}>
      {setupError && <div className={styles.notice} role="status">{setupError}</div>}
      {error && <div className={`${styles.notice} ${styles.error}`} role="alert">{error}</div>}
      {success && <div className={`${styles.notice} ${styles.success}`} role="status">{success}</div>}

      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <span className={styles.panelIcon}><Plus size={19} /></span>
          <div>
            <h2><T en="Create an expert account" ar="إنشاء حساب خبير" /></h2>
            <p><T en="The expert can sign in immediately with the email and password you set." ar="يمكن للخبير الدخول فورًا بالبريد وكلمة المرور التي تحددها." /></p>
          </div>
        </div>
        <form className={styles.form} onSubmit={handleCreate}>
          <div className={styles.formGrid}>
            <label className={styles.field}>
              <span><T en="Expert full name" ar="اسم الخبير بالكامل" /></span>
              <input name="name" required minLength={2} maxLength={100} autoComplete="name" placeholder="e.g. Amina Hassan" />
            </label>
            <label className={styles.field}>
              <span><T en="Professional title" ar="المسمى الوظيفي" /></span>
              <input name="title" required minLength={2} maxLength={120} placeholder="e.g. Senior Financial Analyst" />
            </label>
            <label className={styles.field}>
              <span><T en="Email address" ar="البريد الإلكتروني" /></span>
              <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="expert@company.com" />
            </label>
            <label className={styles.field}>
              <span><T en="Sign-in password" ar="كلمة مرور الدخول" /></span>
              <input name="password" type="password" required minLength={12} maxLength={72} autoComplete="new-password" placeholder="At least 12 characters" />
            </label>
            <label className={styles.field}>
              <span><T en="Calendar staff name" ar="اسم الموظف في التقويم" /></span>
              <input name="workflowName" required minLength={2} maxLength={100} placeholder="Exact staff name configured in the booking workflow" />
              <small><T en="Must match the expert name/staff entry in the connected n8n calendar workflow." ar="يجب أن يطابق اسم الخبير في تقويم n8n المتصل." /></small>
            </label>
            <label className={styles.field}>
              <span><T en="Organization" ar="الجهة" /> <em><T en="Optional" ar="اختياري" /></em></span>
              <input name="organization" maxLength={120} placeholder="Company or organization" />
            </label>
            <label className={`${styles.field} ${styles.fullWidth}`}>
              <span><T en="Specialty tags" ar="التخصصات" /> <em><T en="Optional" ar="اختياري" /></em></span>
              <input name="tags" placeholder="Finance, Business Planning, Data Analysis" />
              <small><T en="Separate tags with commas. Up to 12 tags can be shown on the client card." ar="افصل بينها بفواصل، حتى 12 تخصصًا." /></small>
            </label>
          </div>
          <div className={styles.formFooter}>
            <p><T en="The password is sent to Supabase Auth and is not saved in the expert profile. Share it with the expert securely." ar="تُرسل كلمة المرور إلى Supabase Auth ولا تُحفظ في ملف الخبير. شاركها معه بأمان." /></p>
            <button type="submit" className={styles.submitButton} disabled={saving}>
              {saving ? <LoaderCircle size={17} className={styles.spin} /> : <Plus size={17} />}
              {saving ? <T en="Creating account…" ar="جارٍ إنشاء الحساب…" /> : <T en="Create Expert Account" ar="إنشاء حساب خبير" />}
            </button>
          </div>
        </form>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <span className={styles.panelIcon}><Users size={19} /></span>
          <div>
            <h2><T en="Experts in the client directory" ar="الخبراء في الدليل" /></h2>
            <p><T en="Active profiles appear to Pro clients. Existing meetings remain available if a profile is deactivated." ar="الملفات النشطة تظهر لعملاء Pro، والمواعيد الحالية تظل متاحة عند إيقاف الملف." /></p>
          </div>
        </div>
        {initialExperts.length === 0 ? (
          <div className={styles.emptyState}>
            <UserRound size={26} />
            <strong><T en="No expert accounts yet" ar="لا توجد حسابات خبراء بعد" /></strong>
            <span><T en="Create an account above to add an expert to the client directory." ar="أنشئ حسابًا بالأعلى لإضافة خبير." /></span>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr><th><T en="Expert" ar="الخبير" /></th><th><T en="Email" ar="البريد" /></th><th><T en="Directory" ar="الدليل" /></th><th><T en="Bookings" ar="الحجز" /></th><th><T en="Actions" ar="إجراءات" /></th></tr>
              </thead>
              <tbody>
                {initialExperts.map((expert) => (
                  <tr key={expert.id}>
                    <td>
                      <div className={styles.expertName}><span>{expert.name.slice(0, 1).toUpperCase()}</span><div><strong>{expert.name}</strong><small>{expert.title}{expert.organization ? ` · ${expert.organization}` : ""}</small></div></div>
                    </td>
                    <td>{expert.email}</td>
                    <td><span className={`${styles.status} ${expert.isActive ? styles.active : styles.inactive}`}>{expert.isActive ? <T en="Active" ar="نشط" /> : <T en="Hidden" ar="مخفي" />}</span></td>
                    <td><span className={`${styles.status} ${expert.bookable ? styles.active : styles.inactive}`}>{expert.bookable ? <T en="Bookable" ar="متاح للحجز" /> : <T en="Paused" ar="متوقف" />}</span></td>
                    <td>
                      <div className={styles.actions}>
                        <button type="button" disabled={busyId === expert.id} onClick={() => updateStatus(expert, "is_active")}>
                          {busyId === expert.id ? <LoaderCircle size={14} className={styles.spin} /> : <UserRound size={14} />}
                          {expert.isActive ? <T en="Hide" ar="إخفاء" /> : <T en="Show" ar="إظهار" />}
                        </button>
                        <button type="button" disabled={busyId === expert.id} onClick={() => updateStatus(expert, "bookable")}>
                          {busyId === expert.id ? <LoaderCircle size={14} className={styles.spin} /> : <CalendarClock size={14} />}
                          {expert.bookable ? <T en="Pause booking" ar="إيقاف الحجز" /> : <T en="Enable booking" ar="تفعيل الحجز" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
