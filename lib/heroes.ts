import { getSupabase } from "@/lib/supabase";

/**
 * RegTrust Founding Heroes wall (server-only).
 *
 * Rules (see README_HEROES_WALL.md):
 * - Only registrations that explicitly opted in (`show_on_wall = true`)
 *   ever appear. Old/pilot/bot rows have the flag false (column default),
 *   so their names are never exposed.
 * - Order is server-side registration order: `registered_at` ascending
 *   (set by the API route / DB, never by the client), `id` as tie-break.
 *   The first opted-in supporter is Hero #1 and stays on top forever.
 * - Hero number = rank among opted-in supporters. Progress = opted-in
 *   count toward FOUNDING_LIMIT. Someone who does not opt in gets a
 *   plain thank-you screen and no public number.
 * - Only the first name leaves the server. Emails are never selected here.
 * - If the migration (supabase/heroes_wall.sql) has not been run yet,
 *   every function degrades gracefully: empty wall, no rank, and
 *   registration itself keeps working.
 */

export const FOUNDING_LIMIT = 30;

export interface Hero {
  rank: number;
  firstName: string;
  founding: boolean;
}

export interface HeroesWallData {
  heroes: Hero[];
  count: number;
  foundingLimit: number;
  /** false when the DB column/migration is not in place yet. */
  available: boolean;
}

/** First name only — never expose a full name or email on the wall. */
export function firstNameOf(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] ?? "";
  // Display-safe (React escapes output anyway): strip markup chars, cap length.
  const cleaned = first.replace(/[<>"`]/g, "").slice(0, 24);
  return cleaned || "Supporter";
}

const EMPTY: HeroesWallData = {
  heroes: [],
  count: 0,
  foundingLimit: FOUNDING_LIMIT,
  available: false,
};

/** Public wall data: first names in registration order, nothing else. */
export async function getHeroesWall(): Promise<HeroesWallData> {
  try {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("registrations")
      .select("full_name, registered_at")
      .eq("show_on_wall", true)
      .order("registered_at", { ascending: true })
      .order("id", { ascending: true })
      .limit(500);
    if (error) return EMPTY; // e.g. migration not run yet
    const heroes = (data ?? []).map((r, i) => ({
      rank: i + 1,
      firstName: firstNameOf(String((r as { full_name?: unknown }).full_name ?? "")),
      founding: i + 1 <= FOUNDING_LIMIT,
    }));
    return {
      heroes,
      count: heroes.length,
      foundingLimit: FOUNDING_LIMIT,
      available: true,
    };
  } catch {
    return EMPTY;
  }
}

/**
 * Rank of one opted-in registration among opted-in supporters,
 * using the same server-side order as the wall. Null if not opted in,
 * not found, or the migration has not been run.
 */
export async function getHeroRank(registrationId: string): Promise<number | null> {
  try {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("registrations")
      .select("id")
      .eq("show_on_wall", true)
      .order("registered_at", { ascending: true })
      .order("id", { ascending: true })
      .limit(5000);
    if (error || !data) return null;
    const idx = data.findIndex(
      (r) => String((r as { id?: unknown }).id) === registrationId
    );
    return idx >= 0 ? idx + 1 : null;
  } catch {
    return null;
  }
}
