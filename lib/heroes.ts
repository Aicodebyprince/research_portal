import { getSupabase } from "@/lib/supabase";

/**
 * RegTrust Founders Wall (server-only).
 *
 * Rules (see README_HEROES_WALL.md):
 * - No separate opt-in checkbox and no numbers/cap: every genuine public
 *   registration goes on the wall. The single consent checkbox states
 *   clearly that the registrant's FULL NAME will be shown publicly on
 *   the Founders Wall. The register route sets `show_on_wall = true`
 *   for genuine public registrations only.
 * - Lab/bot/duplicate task rows are forced `show_on_wall = false`
 *   server-side and can never appear. Old/pilot rows already in the DB
 *   have the flag false (column default), so their names never appear.
 * - Order is server-side registration order: `registered_at` ascending
 *   (set by the API route / DB, never by the client), `id` as tie-break.
 *   Whoever registers first stays on top; new names are added below.
 * - Only the full name leaves the server. Emails are never selected here.
 * - If the migration (supabase/heroes_wall.sql) has not been run yet,
 *   this degrades gracefully: empty wall, and registration itself keeps
 *   working. (Migration already run in production; no re-run needed —
 *   the app reads `full_name` directly server-side.)
 */

export interface Founder {
  name: string;
}

export interface FoundersWallData {
  founders: Founder[];
  /** false when the DB column/migration is not in place yet. */
  available: boolean;
}

/** Full name, display-safe (React escapes output anyway). */
export function displayNameOf(fullName: string): string {
  const cleaned = fullName
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[<>"`]/g, "")
    .slice(0, 60)
    .trim();
  return cleaned || "Supporter";
}

const EMPTY: FoundersWallData = { founders: [], available: false };

/** Public wall data: full names in registration order, nothing else. */
export async function getFoundersWall(): Promise<FoundersWallData> {
  try {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("registrations")
      .select("full_name, registered_at")
      .eq("show_on_wall", true)
      .order("registered_at", { ascending: true })
      .order("id", { ascending: true })
      .limit(1000);
    if (error) return EMPTY; // e.g. migration not run yet
    const founders = (data ?? []).map((r) => ({
      name: displayNameOf(
        String((r as { full_name?: unknown }).full_name ?? "")
      ),
    }));
    return { founders, available: true };
  } catch {
    return EMPTY;
  }
}
