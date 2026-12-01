import { NextResponse } from "next/server";
import { getProSession } from "@/lib/session";
import { getLanguage } from "@/lib/server-language";
import { getQuickAddIndex } from "@/lib/quick-add-server";

export const dynamic = "force-dynamic";

const PRIVATE = { "Cache-Control": "private, no-store" };

/** The catalogue with this client's prices and their usual products, for quick add. */
export async function GET() {
  if (!(await getProSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: PRIVATE });
  }
  const index = await getQuickAddIndex(await getLanguage());
  if (!index) {
    return NextResponse.json({ error: "Catalogue unavailable" }, { status: 503, headers: PRIVATE });
  }
  return NextResponse.json(index, { headers: PRIVATE });
}
