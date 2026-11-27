import type { SupabaseClient } from "@supabase/supabase-js";

export type Expert = {
  id: string;
  slug: string;
  name: string;
  workflowName: string;
  title: string;
  organization: string | null;
  tags: string[];
  bookable: boolean;
  isActive: boolean;
};

type ExpertRow = {
  id: string;
  slug: string;
  name: string;
  workflow_name: string;
  title: string;
  organization: string | null;
  tags: string[] | null;
  bookable: boolean;
  is_active: boolean;
};

const EXPERT_FIELDS =
  "id, slug, name, workflow_name, title, organization, tags, bookable, is_active";

function toExpert(row: ExpertRow): Expert {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    workflowName: row.workflow_name,
    title: row.title,
    organization: row.organization,
    tags: row.tags ?? [],
    bookable: row.bookable,
    isActive: row.is_active,
  };
}

export async function listActiveExperts(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("expert_profiles")
    .select(EXPERT_FIELDS)
    .eq("is_active", true)
    .order("name", { ascending: true });

  return {
    experts: ((data ?? []) as ExpertRow[]).map(toExpert),
    error,
  };
}

export async function getActiveExpert(
  supabase: SupabaseClient,
  slug: string
) {
  const { data, error } = await supabase
    .from("expert_profiles")
    .select(EXPERT_FIELDS)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  return {
    expert: data ? toExpert(data as ExpertRow) : null,
    error,
  };
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export const SERVICES = ["Expert Consultation", "Analysis Review"] as const;
export type Service = (typeof SERVICES)[number];
