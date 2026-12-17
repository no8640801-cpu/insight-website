"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { CREDIT_COSTS } from "@/lib/credits";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function deletePendingAnalysis(formData: FormData) {
  const supabase = await createClient();
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || !isAdmin) redirect("/dashboard");

  const id = String(formData.get("id") ?? "");
  const admin = createAdminClient();

  // Permanently deletes the row, and only while it is still pending.
  const { data: job, error } = await admin
    .from("analysis_jobs")
    .delete()
    .eq("id", id)
    .eq("status", "pending")
    .select("user_id, analysis_types")
    .maybeSingle();

  if (error || !job) {
    console.error("Analysis delete failed:", { id, error });
    redirect("/admin/analyses?result=failed");
  }

  // Remove the files the customer uploaded with this request.
  const folder = `${job.user_id}/${id}`;
  const bucket = admin.storage.from("analysis-files");
  const { data: files } = await bucket.list(folder);
  if (files?.length) await bucket.remove(files.map((file) => `${folder}/${file.name}`));

  // Give back what the report request cost. Startup Consultant messages were already
  // answered, so they are not refunded. The delete above succeeds once, so no double refund.
  const amount = ((job.analysis_types ?? []) as string[])
    .filter((type) => type !== "startup_consultant")
    .reduce((sum, type) => sum + (CREDIT_COSTS[type as keyof typeof CREDIT_COSTS] ?? 0), 0);

  let result = "deleted";
  if (amount > 0) {
    const { error: refundError } = await admin.rpc("refund_credits", {
      p_user: job.user_id,
      p_amount: amount,
      p_reference: id,
    });
    result = refundError ? "refund_failed" : "refunded";
    if (refundError) console.error("Credit refund failed:", { id, userId: job.user_id, amount, refundError });
  }

  revalidatePath("/admin");
  revalidatePath("/admin/analyses");
  revalidatePath("/dashboard", "layout");
  redirect(`/admin/analyses?result=${result}&amount=${amount}`);
}
