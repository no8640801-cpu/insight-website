import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }
  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError || !isAdmin) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const updates: { is_active?: boolean; bookable?: boolean } = {};
  if (typeof body.is_active === "boolean") updates.is_active = body.is_active;
  if (typeof body.bookable === "boolean") updates.bookable = body.bookable;
  if (Object.keys(updates).length !== 1) {
    return NextResponse.json({ error: "Choose one status to update." }, { status: 400 });
  }

  let adminClient;
  try {
    adminClient = createAdminClient();
  } catch {
    return NextResponse.json(
      { error: "Expert account setup is incomplete. Configure SUPABASE_SERVICE_ROLE_KEY on the server first." },
      { status: 503 }
    );
  }
  const { id } = await params;
  const { data, error } = await adminClient
    .from("expert_profiles")
    .update(updates)
    .eq("id", id)
    .select("id, is_active, bookable")
    .maybeSingle();
  if (error) {
    console.error("Expert status update failed:", error.message);
    return NextResponse.json({ error: "Could not update this expert." }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Expert not found." }, { status: 404 });
  }
  return NextResponse.json({ expert: data });
}
