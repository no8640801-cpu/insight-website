import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SupabaseClient } from "@supabase/supabase-js";

import { PLAN_CREDITS } from "@/lib/plans";

/** Credits included each month. Keep in sync with plan_credit_allowance() in the SQL migration. */
export { PLAN_CREDITS };

/** How many credits each service costs. Change the numbers here only. */
export const CREDIT_COSTS = {
  ai_assistant: 5, // one chat message with the website assistant
  data_analysis: 300, // one Data Analysis report
  competitors_analysis_and_market_research: 400, // one Competitor Analysis report
  action_plan: 300, // one Action Plan report
  data_advisor: 20, // one Data Advisor message
  startup_consultant: 20, // one Startup Consultant message
} as const;

export type CreditService = keyof typeof CREDIT_COSTS;

export class InsufficientCreditsError extends Error {
  constructor() {
    super("You do not have enough credits for this action.");
  }
}

/** Spend credits for the signed-in user. Throws InsufficientCreditsError when the balance is too low. */
export async function spendCredits(
  supabase: SupabaseClient,
  amount: number,
  reason: string,
  reference?: string
): Promise<number> {
  const { data, error } = await supabase.rpc("consume_credits", {
    p_amount: amount,
    p_reason: reason,
    p_reference: reference ?? null,
  });

  if (error) {
    if (error.message.includes("insufficient_credits")) {
      throw new InsufficientCreditsError();
    }
    throw new Error(`Could not use credits: ${error.message}`);
  }
  return data as number;
}

/** Give credits back when the service failed after they were spent. Never throws. */
export async function refundCredits(userId: string, amount: number, reference?: string) {
  try {
    await createAdminClient().rpc("refund_credits", {
      p_user: userId,
      p_amount: amount,
      p_reference: reference ?? null,
    });
  } catch (error) {
    console.error("Credit refund failed:", { userId, amount, error });
  }
}

export const NO_CREDITS_RESPONSE = {
  error: "You have run out of credits for this month. Upgrade to Pro or wait for your monthly reset.",
  code: "insufficient_credits",
};
