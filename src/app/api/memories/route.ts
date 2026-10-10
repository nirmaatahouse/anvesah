import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";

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

  const body = await request.json() as { url: string; type: "IMAGE" | "VIDEO"; caption?: string; tripId?: string };

  if (!body.url || !body.type) {
    return NextResponse.json({ error: "url and type are required" }, { status: 400 });
  }

  const memory = await prisma.userMemory.create({
    data: {
      userId: session.user.id,
      url: body.url,
      type: body.type,
      caption: body.caption ?? null,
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
