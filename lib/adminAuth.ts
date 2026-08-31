import { NextRequest } from "next/server";

/**
 * Simple shared-secret gate for the admin/research endpoints.
 * Set ADMIN_ACCESS_TOKEN in .env — if it's unset, access is denied
 * by default rather than silently left open.
 */
export function isAuthorizedAdmin(req: NextRequest): boolean {
  const expected = process.env.ADMIN_ACCESS_TOKEN;
  if (!expected) return false;

  const header = req.headers.get("x-admin-token");
  const query = req.nextUrl.searchParams.get("token");
  const provided = header ?? query;

  return provided === expected;
}
