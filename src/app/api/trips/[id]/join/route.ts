import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const trip = await prisma.trip.findUnique({
    where: { id },
    include: { _count: { select: { members: true } } },
  });

  if (!trip || trip.status !== "PUBLISHED") {
    return NextResponse.json({ success: false, error: "Trip not found" }, { status: 404 });
  }

  if (trip.currentParticipants >= trip.capacity) {
    return NextResponse.json({ success: false, error: "Trip is full" }, { status: 400 });
  }

  const existing = await prisma.tripMember.findUnique({
    where: { tripId_userId: { tripId: id, userId: session.user.id } },
  });

  if (existing) {
    return NextResponse.json({ success: false, error: "Already a member" }, { status: 400 });
  }

  const existingRequest = await prisma.tripJoinRequest.findUnique({
    where: { tripId_userId: { tripId: id, userId: session.user.id } },
  });

  if (existingRequest) {
    return NextResponse.json(
      { success: false, error: "Request already pending" },
      { status: 400 }
    );
  }

  if (trip.requiresApproval) {
    await prisma.tripJoinRequest.create({
      data: { tripId: id, userId: session.user.id },
    });
    return NextResponse.json({ success: true, status: "requested" });
  }

  await prisma.$transaction([
    prisma.tripMember.create({
      data: { tripId: id, userId: session.user.id, role: "MEMBER" },
    }),
    prisma.trip.update({
      where: { id },
      data: { currentParticipants: { increment: 1 } },
    }),
  ]);

  return NextResponse.json({ success: true, status: "joined" });
}
