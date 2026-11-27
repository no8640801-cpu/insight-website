import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const path = new URL(request.url).searchParams.get("path") || "";
  const prefix = `${user.id}/`;
  if (!path.startsWith(prefix) || path.includes("..")) return NextResponse.json({ error: "Invalid file path." }, { status: 400 });

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return NextResponse.json({ error: "Report storage is not configured." }, { status: 500 });
  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey);
  const { data, error } = await admin.storage.from("analysis-reports").createSignedUrl(path, 300);
  if (error || !data?.signedUrl) return NextResponse.json({ error: "Report file is unavailable." }, { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
