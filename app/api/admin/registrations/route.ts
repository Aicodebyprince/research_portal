import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/adminAuth";
import { getRecentRegistrations } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** GET /api/admin/registrations?limit=50 — most recent rows for the admin table. */
export async function GET(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const raw = req.nextUrl.searchParams.get("limit");
  const limit = Math.min(200, Math.max(1, Number(raw) || 50));

  try {
    const rows = await getRecentRegistrations(limit);
    return NextResponse.json({ registrations: rows });
  } catch (err) {
    console.error("Registrations error:", err);
    return NextResponse.json(
      { message: "Failed to load registrations" },
      { status: 500 }
    );
  }
}
