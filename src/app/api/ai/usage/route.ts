import { NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { getUsageStatus } from "@/server/ai/usage";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const status = await getUsageStatus(session.user.id);
  return NextResponse.json(status);
}
