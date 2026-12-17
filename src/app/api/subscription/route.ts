import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/subscription  { action: "cancel" | "resume" }
 *
 * "cancel": the user keeps Pro until the end of the current period, then drops to Standard.
 * "resume": undo a pending cancellation.
 *
 * If the account row stores a Stripe subscription id (account_plans.stripe_subscription_id),
 * Stripe is told to stop (or keep) renewing so the customer is not charged again.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const action = body?.action;
  if (action !== "cancel" && action !== "resume") {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }
  const cancel = action === "cancel";

  // Make sure the account really is Pro before touching anything.
  const { data: planRow } = await supabase
    .from("account_plans")
    .select("plan")
    .eq("user_id", user.id)
    .maybeSingle();

  if (planRow?.plan !== "pro") {
    return NextResponse.json({ error: "You are not on the Pro plan." }, { status: 400 });
  }

  // 1) Stripe first, so a failure here leaves everything unchanged.
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const { data: stripeRow } = await createAdminClient()
    .from("account_plans")
    .select("stripe_subscription_id")
    .eq("user_id", user.id)
    .maybeSingle();
  const subscriptionId = (stripeRow as { stripe_subscription_id?: string } | null)
    ?.stripe_subscription_id;

  if (stripeKey && subscriptionId) {
    const res = await fetch(`https://api.stripe.com/v1/subscriptions/${subscriptionId}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ cancel_at_period_end: String(cancel) }),
    });

    if (!res.ok) {
      console.error("Stripe subscription update failed:", res.status, await res.text());
      return NextResponse.json(
        { error: "Could not update your subscription with the payment provider. Please try again." },
        { status: 502 }
      );
    }
  } else {
    console.warn(
      "No Stripe subscription id found for user; only the in-app cancellation flag was updated.",
      { userId: user.id }
    );
  }

  // 2) Our own record.
  const { error } = await supabase.rpc("set_pro_cancellation", { p_cancel: cancel });
  if (error) {
    console.error("set_pro_cancellation failed:", error.message);
    return NextResponse.json({ error: "Could not update your subscription." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, cancelAtPeriodEnd: cancel });
}
