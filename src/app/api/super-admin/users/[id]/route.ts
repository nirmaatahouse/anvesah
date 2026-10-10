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
  action: z.enum(["grant-pro", "revoke-pro", "grant-credits", "ban", "unban", "toggle-active"]),
  credits: z.number().int().positive().optional(),
  days: z.number().int().positive().optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { action, credits, days } = parsed.data;

  const user = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  if (action === "grant-pro") {
    const now = new Date();
    const end = new Date(now);
    end.setDate(end.getDate() + (days ?? 30));

    const existing = await prisma.subscription.findFirst({
      where: { userId: id, plan: "TRAVELER_PLUS" },
      select: { id: true },
    });

    if (existing) {
      await prisma.subscription.update({
        where: { id: existing.id },
        data: { status: "ACTIVE", currentPeriodStart: now, currentPeriodEnd: end },
      });
    } else {
      await prisma.subscription.create({
        data: {
          userId: id,
          plan: "TRAVELER_PLUS",
          status: "ACTIVE",
          currentPeriodStart: now,
          currentPeriodEnd: end,
        },
      });
    }
    return NextResponse.json({ success: true, message: `Pro granted for ${days ?? 30} days` });
  }

  if (action === "revoke-pro") {
    await prisma.subscription.updateMany({
      where: { userId: id, plan: "TRAVELER_PLUS", status: "ACTIVE" },
      data: { status: "CANCELLED" },
    });
    return NextResponse.json({ success: true, message: "Pro revoked" });
  }

  if (action === "grant-credits") {
    const amount = credits ?? 100;
    await prisma.user.update({
      where: { id },
      data: { aiCredits: { increment: amount } },
    });
    return NextResponse.json({ success: true, message: `${amount} credits granted` });
  }

  if (action === "ban") {
    await prisma.user.update({ where: { id }, data: { isBanned: true, bannedAt: new Date() } });
    return NextResponse.json({ success: true, message: "User banned" });
  }

  if (action === "unban") {
    await prisma.user.update({ where: { id }, data: { isBanned: false, bannedAt: null } });
    return NextResponse.json({ success: true, message: "User unbanned" });
  }

  if (action === "toggle-active") {
    const current = await prisma.user.findUnique({ where: { id }, select: { isActive: true } });
    if (!current) return NextResponse.json({ error: "User not found" }, { status: 404 });
    const newActive = !current.isActive;
    await prisma.user.update({ where: { id }, data: { isActive: newActive } });
    return NextResponse.json({
      success: true,
      message: newActive ? "Login enabled for user" : "Login disabled for user",
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
