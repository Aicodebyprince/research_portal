import { NextResponse } from "next/server";
import { getFoundersWall } from "@/lib/heroes";

/**
 * Public Founders Wall.
 * Returns full names in registration order only — never emails.
 * Degrades to an empty wall if the heroes migration has not run yet.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const wall = await getFoundersWall();
  return NextResponse.json(wall, {
    headers: { "Cache-Control": "no-store" },
  });
}
