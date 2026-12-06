import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/adminAuth";
import { LABELS, setLabel, type Label } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/admin/labels  { id: string, label: "GENUINE_USER"|...|null }
 * Sets the research label for one registration (null = clear).
 */
export async function PATCH(req: NextRequest) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Invalid JSON body" }, { status: 400 });
  }

  const { id, label } = body as { id?: unknown; label?: unknown };
  if (typeof id !== "string" || !id) {
    return NextResponse.json({ message: "id is required" }, { status: 400 });
  }
  if (label !== null && !LABELS.includes(label as Label)) {
    return NextResponse.json(
      { message: `label must be one of: ${LABELS.join(", ")}, or null` },
      { status: 400 }
    );
  }

  try {
    await setLabel(id, label as Label | null);
    return NextResponse.json({ message: "Label updated", id, label });
  } catch (err) {
    console.error("Label error:", err);
    return NextResponse.json(
      { message: "Failed to update label" },
      { status: 500 }
    );
  }
}
