import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";
import { z } from "zod/v4";

async function getProStatus(userId: string) {
  const sub = await prisma.subscription.findFirst({
    where: {
      userId,
      plan: "TRAVELER_PLUS",
      status: "ACTIVE",
      currentPeriodEnd: { gte: new Date() },
    },
    select: { id: true },
  });
  return !!sub;
}

// DELETE — only the review author can delete their own written reviews
export async function DELETE(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const review = await prisma.review.findUnique({
    where: { id },
    select: { authorId: true, targetUserId: true },
  });
  if (!review) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Only the author (writer) can delete — never the target (receiver)
  if (review.authorId !== session.user.id) {
    return NextResponse.json({ error: "You can only delete reviews you have written." }, { status: 403 });
  }

  await prisma.review.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

const demoteSchema = z.object({
  demote: z.boolean(),
});

// PATCH — Pro profile owners can demote/restore reviews they received
export async function PATCH(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const body = await request.json();
  const parsed = demoteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const review = await prisma.review.findUnique({
    where: { id },
    select: { targetUserId: true, authorId: true },
  });
  if (!review) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Must be the profile owner who received this review
  if (!review.targetUserId || review.targetUserId !== session.user.id) {
    return NextResponse.json({ error: "Only the review recipient can demote a review." }, { status: 403 });
  }

  // Must have active Pro subscription
  const isPro = await getProStatus(session.user.id);
  if (!isPro) {
    return NextResponse.json(
      { error: "Pro subscription required to demote reviews.", upgrade: true },
      { status: 403 }
    );
  }

  const updated = await prisma.review.update({
    where: { id },
    data: {
      isDemoted: parsed.data.demote,
      demotedAt: parsed.data.demote ? new Date() : null,
    },
    select: { id: true, isDemoted: true },
  });

  return NextResponse.json({ success: true, review: updated });
}
