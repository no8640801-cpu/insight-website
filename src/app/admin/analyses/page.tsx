import Link from "next/link";
import { redirect } from "next/navigation";

import { T } from "@/lib/i18n";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

import { deletePendingAnalysis } from "./actions";

export const instant = false;

const statusAr: Record<string, string> = {
  pending: "قيد الانتظار",
  processing: "قيد المعالجة",
  completed: "مكتمل",
  failed: "فشل",
  cancelled: "ملغي",
};

export default async function AdminAnalysesPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string; amount?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || !isAdmin) redirect("/dashboard");

  const { result, amount } = await searchParams;
  const admin = createAdminClient();

  const [{ data: jobs, error }, { data: accounts }] = await Promise.all([
    admin
      .from("analysis_jobs")
      .select("id, user_id, title, analysis_types, status, created_at")
      .neq("title", "Startup Consultant")
      .order("created_at", { ascending: false })
      .limit(1000),
    admin.auth.admin.listUsers({ perPage: 1000 }),
  ]);

  const emails = new Map((accounts?.users ?? []).map((account) => [account.id, account.email]));

  return (
    <main className="admin-page">
      <div className="admin-container">
        <Link href="/admin" className="upgrades-back">
          <T en="Back to Admin Dashboard" ar="العودة للوحة المدير" />
        </Link>

        <header className="admin-header">
          <div>
            <h1><T en="Analysis Management" ar="إدارة التحليلات" /></h1>
            <p><T en="All customer analysis requests." ar="كل طلبات التحليل الخاصة بالعملاء." /></p>
          </div>
        </header>

        {result === "deleted" && <p role="status"><T en="The request was permanently deleted." ar="تم حذف الطلب نهائيًا." /></p>}
        {result === "refunded" && <p role="status"><T en={`Deleted. ${Number(amount)} credits were returned to the customer.`} ar={`تم الحذف، ورجع ${Number(amount)} كريديت للعميل.`} /></p>}
        {result === "refund_failed" && <p role="alert"><T en={`Deleted, but returning ${Number(amount)} credits failed. Add them manually.`} ar={`تم الحذف، لكن فشل إرجاع ${Number(amount)} كريديت. أضيفيها يدويًا.`} /></p>}
        {result === "failed" && <p role="alert"><T en="The request could not be deleted. It may no longer be pending." ar="تعذّر حذف الطلب. ربما لم يعد قيد الانتظار." /></p>}

        <div className="admin-table-wrapper">
          {error ? (
            <div className="admin-empty"><T en="Could not load requests." ar="تعذّر تحميل الطلبات." /></div>
          ) : !jobs?.length ? (
            <div className="admin-empty"><T en="No analysis requests yet" ar="لا توجد طلبات تحليل بعد" /></div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th><T en="Request" ar="الطلب" /></th>
                  <th><T en="Customer" ar="العميل" /></th>
                  <th><T en="Analysis Types" ar="أنواع التحليل" /></th>
                  <th><T en="Status" ar="الحالة" /></th>
                  <th><T en="Date" ar="التاريخ" /></th>
                  <th><T en="Actions" ar="إجراءات" /></th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td>{job.title}</td>
                    <td>{emails.get(job.user_id) ?? "—"}</td>
                    <td>{(job.analysis_types ?? []).join(", ").replaceAll("_", " ")}</td>
                    <td><T en={job.status} ar={statusAr[job.status] ?? job.status} /></td>
                    <td>{new Date(job.created_at).toLocaleDateString("en-GB")}</td>
                    <td>
                      {job.status === "pending" && (
                        <details>
                          <summary className="admin-cancel"><T en="Cancel" ar="إلغاء" /></summary>
                          <form action={deletePendingAnalysis}>
                            <input type="hidden" name="id" value={job.id} />
                            <button type="submit" className="admin-cancel">
                              <T en="Confirm permanent delete" ar="تأكيد الحذف النهائي" />
                            </button>
                          </form>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </main>
  );
}
