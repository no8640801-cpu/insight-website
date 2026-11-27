"use client";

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
            <h2>Create an expert account</h2>
            <p>The expert can sign in immediately with the email and password you set.</p>
          </div>
        </div>
        <form className={styles.form} onSubmit={handleCreate}>
          <div className={styles.formGrid}>
            <label className={styles.field}>
              <span>Expert full name</span>
              <input name="name" required minLength={2} maxLength={100} autoComplete="name" placeholder="e.g. Amina Hassan" />
            </label>
            <label className={styles.field}>
              <span>Professional title</span>
              <input name="title" required minLength={2} maxLength={120} placeholder="e.g. Senior Financial Analyst" />
            </label>
            <label className={styles.field}>
              <span>Email address</span>
              <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="expert@company.com" />
            </label>
            <label className={styles.field}>
              <span>Sign-in password</span>
              <input name="password" type="password" required minLength={12} maxLength={72} autoComplete="new-password" placeholder="At least 12 characters" />
            </label>
            <label className={styles.field}>
              <span>Calendar staff name</span>
              <input name="workflowName" required minLength={2} maxLength={100} placeholder="Exact staff name configured in the booking workflow" />
              <small>Must match the expert name/staff entry in the connected n8n calendar workflow.</small>
            </label>
            <label className={styles.field}>
              <span>Organization <em>Optional</em></span>
              <input name="organization" maxLength={120} placeholder="Company or organization" />
            </label>
            <label className={`${styles.field} ${styles.fullWidth}`}>
              <span>Specialty tags <em>Optional</em></span>
              <input name="tags" placeholder="Finance, Business Planning, Data Analysis" />
              <small>Separate tags with commas. Up to 12 tags can be shown on the client card.</small>
            </label>
          </div>
          <div className={styles.formFooter}>
            <p>The password is sent to Supabase Auth and is not saved in the expert profile. Share it with the expert securely.</p>
            <button type="submit" className={styles.submitButton} disabled={saving}>
              {saving ? <LoaderCircle size={17} className={styles.spin} /> : <Plus size={17} />}
              {saving ? "Creating account…" : "Create Expert Account"}
            </button>
          </div>
        </form>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeading}>
          <span className={styles.panelIcon}><Users size={19} /></span>
          <div>
            <h2>Experts in the client directory</h2>
            <p>Active profiles appear to Pro clients. Existing meetings remain available if a profile is deactivated.</p>
          </div>
        </div>
        {initialExperts.length === 0 ? (
          <div className={styles.emptyState}>
            <UserRound size={26} />
            <strong>No expert accounts yet</strong>
            <span>Create an account above to add an expert to the client directory.</span>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr><th>Expert</th><th>Email</th><th>Directory</th><th>Bookings</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {initialExperts.map((expert) => (
                  <tr key={expert.id}>
                    <td>
                      <div className={styles.expertName}><span>{expert.name.slice(0, 1).toUpperCase()}</span><div><strong>{expert.name}</strong><small>{expert.title}{expert.organization ? ` · ${expert.organization}` : ""}</small></div></div>
                    </td>
                    <td>{expert.email}</td>
                    <td><span className={`${styles.status} ${expert.isActive ? styles.active : styles.inactive}`}>{expert.isActive ? "Active" : "Hidden"}</span></td>
                    <td><span className={`${styles.status} ${expert.bookable ? styles.active : styles.inactive}`}>{expert.bookable ? "Bookable" : "Paused"}</span></td>
                    <td>
                      <div className={styles.actions}>
                        <button type="button" disabled={busyId === expert.id} onClick={() => updateStatus(expert, "is_active")}>
                          {busyId === expert.id ? <LoaderCircle size={14} className={styles.spin} /> : <UserRound size={14} />}
                          {expert.isActive ? "Hide" : "Show"}
                        </button>
                        <button type="button" disabled={busyId === expert.id} onClick={() => updateStatus(expert, "bookable")}>
                          {busyId === expert.id ? <LoaderCircle size={14} className={styles.spin} /> : <CalendarClock size={14} />}
                          {expert.bookable ? "Pause booking" : "Enable booking"}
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
