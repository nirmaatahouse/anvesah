import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";
import { z } from "zod/v4";

async function requireSuperAdmin() {
  const session = await auth();
  const role = (session?.user as { role?: string })?.role;
  if (!session?.user || role !== "SUPER_ADMIN") return null;
  return session.user;
}

const schema = z.object({
  action: z.enum(["publish", "unpublish", "feature", "unfeature", "delete"]),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { action } = parsed.data;

  const trip = await prisma.trip.findUnique({ where: { id }, select: { id: true } });
  if (!trip) return NextResponse.json({ error: "Trip not found" }, { status: 404 });

  if (action === "publish") {
    await prisma.trip.update({ where: { id }, data: { status: "PUBLISHED" } });
    return NextResponse.json({ success: true, message: "Trip published" });
  }

  if (action === "unpublish") {
    await prisma.trip.update({ where: { id }, data: { status: "DRAFT" } });
    return NextResponse.json({ success: true, message: "Trip unpublished" });
  }

  if (action === "feature") {
    await prisma.trip.update({ where: { id }, data: { isFeatured: true } });
    return NextResponse.json({ success: true, message: "Trip featured" });
  }

  if (action === "unfeature") {
    await prisma.trip.update({ where: { id }, data: { isFeatured: false } });
    return NextResponse.json({ success: true, message: "Trip unfeatured" });
  }

  if (action === "delete") {
    await prisma.trip.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "Trip deleted" });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
