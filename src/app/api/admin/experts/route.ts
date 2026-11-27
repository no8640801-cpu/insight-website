import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

function slugBase(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "expert"
  );
}

export async function POST(request: Request) {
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

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const organization =
    typeof body.organization === "string" ? body.organization.trim() : "";
  const workflowName =
    typeof body.workflowName === "string" ? body.workflowName.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const tags = Array.isArray(body.tags)
    ? body.tags
        .filter((tag): tag is string => typeof tag === "string")
        .map((tag) => tag.trim())
        .filter(Boolean)
        .slice(0, 12)
    : [];

  if (
    name.length < 2 || name.length > 100 ||
    title.length < 2 || title.length > 120 ||
    workflowName.length < 2 || workflowName.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
    password.length < 12 || password.length > 72 ||
    organization.length > 120 ||
    tags.some((tag) => tag.length > 40)
  ) {
    return NextResponse.json(
      { error: "Check the expert details. Passwords must be 12–72 characters." },
      { status: 400 }
    );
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

  const { data: authData, error: authError } =
    await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: name, account_type: "expert" },
    });
  if (authError || !authData.user) {
    console.error("Expert Auth account creation failed:", authError?.message);
    return NextResponse.json(
      { error: "Could not create this account. The email may already be registered." },
      { status: 409 }
    );
  }

  const authUserId = authData.user.id;
  const expertId = crypto.randomUUID();
  const slug = `${slugBase(name)}-${expertId.slice(0, 8)}`;
  const { error: profileError } = await adminClient
    .from("expert_profiles")
    .insert({
      id: expertId,
      slug,
      name,
      title,
      organization: organization || null,
      tags,
      workflow_name: workflowName,
      is_active: true,
      bookable: true,
    });

  if (profileError) {
    await adminClient.auth.admin.deleteUser(authUserId);
    console.error("Expert profile creation failed:", profileError.message);
    return NextResponse.json(
      { error: "The expert profile could not be saved. Confirm the database migration has been applied." },
      { status: 503 }
    );
  }

  const { error: accountError } = await adminClient
    .from("expert_accounts")
    .insert({ user_id: authUserId, expert_id: expertId, email });

  if (accountError) {
    await adminClient.from("expert_profiles").delete().eq("id", expertId);
    await adminClient.auth.admin.deleteUser(authUserId);
    console.error("Expert account mapping failed:", accountError.message);
    return NextResponse.json(
      { error: "The expert account link could not be saved. Confirm the database migration has been applied." },
      { status: 503 }
    );
  }

  return NextResponse.json({
    expert: {
      id: expertId,
      slug,
      name,
      title,
      organization: organization || null,
      tags,
      email,
      bookable: true,
      is_active: true,
    },
  }, { status: 201 });
}
