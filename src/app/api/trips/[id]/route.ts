import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const trip = await prisma.trip.findUnique({ where: { id }, select: { createdById: true } });
  if (!trip) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (trip.createdById !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json() as {
    title?: string;
    destination?: string;
    description?: string;
    startDate?: string | null;
    endDate?: string | null;
    duration?: number | null;
    priceMin?: number | null;
    priceMax?: number | null;
    capacity?: number;
    travelStyles?: string[];
    activities?: string[];
    requiresApproval?: boolean;
    coverImage?: string | null;
  };

  const updated = await prisma.trip.update({
    where: { id },
    data: {
      ...(body.title !== undefined && { title: body.title?.trim() }),
      ...(body.destination !== undefined && { destination: body.destination?.trim() }),
      ...(body.description !== undefined && { description: body.description?.trim() }),
      ...(body.startDate !== undefined && { startDate: body.startDate ? new Date(body.startDate) : null }),
      ...(body.endDate !== undefined && { endDate: body.endDate ? new Date(body.endDate) : null }),
      ...(body.duration !== undefined && { duration: body.duration }),
      ...(body.priceMin !== undefined && { priceMin: body.priceMin }),
      ...(body.priceMax !== undefined && { priceMax: body.priceMax }),
      ...(body.capacity !== undefined && { capacity: body.capacity }),
      ...(body.travelStyles !== undefined && { travelStyles: body.travelStyles }),
      ...(body.activities !== undefined && { activities: body.activities }),
      ...(body.requiresApproval !== undefined && { requiresApproval: body.requiresApproval }),
      ...(body.coverImage !== undefined && { coverImage: body.coverImage }),
    },
  });

  return NextResponse.json({ success: true, tripId: updated.id });
}
