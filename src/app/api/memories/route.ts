import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";

const FREE_PHOTO_LIMIT = 5;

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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  const memories = await prisma.userMemory.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json(memories);
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const body = await request.json() as {
    url: string;
    type: "IMAGE" | "VIDEO";
    caption?: string;
    tripId?: string;
    category?: string;
    tags?: string[];
  };

  if (!body.url || !body.type) {
    return NextResponse.json({ error: "url and type are required" }, { status: 400 });
  }

  const isPro = await getProStatus(userId);

  // Videos require Pro
  if (body.type === "VIDEO" && !isPro) {
    return NextResponse.json(
      { error: "Video uploads require a Pro subscription.", upgrade: true },
      { status: 403 }
    );
  }

  // Free users capped at 5 images
  if (!isPro) {
    const imageCount = await prisma.userMemory.count({
      where: { userId, type: "IMAGE" },
    });
    if (imageCount >= FREE_PHOTO_LIMIT) {
      return NextResponse.json(
        {
          error: `Free plan is limited to ${FREE_PHOTO_LIMIT} photos. Upgrade to Pro for unlimited photos and videos.`,
          upgrade: true,
          limit: FREE_PHOTO_LIMIT,
          used: imageCount,
        },
        { status: 403 }
      );
    }
  }

  const memory = await prisma.userMemory.create({
    data: {
      userId,
      url: body.url,
      type: body.type,
      caption: body.caption?.trim() || null,
      category: body.category || null,
      tags: body.tags ?? [],
      tripId: body.tripId ?? null,
    },
  });

  return NextResponse.json(memory);
}

export async function DELETE(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const memory = await prisma.userMemory.findUnique({ where: { id } });
  if (!memory || memory.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.userMemory.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
