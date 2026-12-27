import { NextResponse } from "next/server";
import { getHeroesWall } from "@/lib/heroes";

/**
 * Public Founding Heroes wall.
 * Returns first names + rank only — never emails or full names.
 * Degrades to an empty wall if the heroes migration has not run yet.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const wall = await getHeroesWall();
  return NextResponse.json(wall, {
    headers: { "Cache-Control": "no-store" },
  });
}
