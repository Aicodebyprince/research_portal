import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/adminAuth";
import { deleteRegistration, getRecentRegistrations } from "@/lib/storage";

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

/**
 * DELETE /api/admin/registrations  { id: string }
 * Deletes one registration (researcher cleanup). Requires admin token.
 */
export async function DELETE(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const { id } = body as { id?: unknown };
  if (typeof id !== "string" || !id) {
    return NextResponse.json({ message: "id is required" }, { status: 400 });
  }

  try {
    const deleted = await deleteRegistration(id);
    if (!deleted) {
      return NextResponse.json({ message: "Row not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Registration deleted", id });
  } catch (err) {
    console.error("Delete error:", err);
    return NextResponse.json(
      { message: "Failed to delete registration" },
      { status: 500 }
    );
  }
}
