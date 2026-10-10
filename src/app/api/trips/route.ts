import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { createTrip, publishTrip } from "@/server/trips/service";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json() as {
    title: string;
    destination: string;
    description: string;
    startDate?: string;
    endDate?: string;
    duration?: number;
    priceMin?: number;
    priceMax?: number;
    capacity?: number;
    travelStyles?: string[];
    activities?: string[];
    requiresApproval?: boolean;
    coverImage?: string;
  };

  if (!body.title?.trim() || !body.destination?.trim() || !body.description?.trim()) {
    return NextResponse.json(
      { success: false, error: "Title, destination, and description are required" },
      { status: 400 }
    );
  }

  if (body.description.trim().length < 20) {
    return NextResponse.json(
      { success: false, error: "Description must be at least 20 characters" },
      { status: 400 }
    );
  }

  const trip = await createTrip({
    title: body.title.trim(),
    destination: body.destination.trim(),
    description: body.description.trim(),
    type: "TRIP",
    tenantId: null,
    createdById: session.user.id,
    startDate: body.startDate ? new Date(body.startDate) : undefined,
    endDate: body.endDate ? new Date(body.endDate) : undefined,
    duration: body.duration,
    priceMin: body.priceMin,
    priceMax: body.priceMax,
    currency: "INR",
    capacity: body.capacity ?? 10,
    travelStyles: body.travelStyles ?? [],
    activities: body.activities ?? [],
    coverImage: body.coverImage,
  });

  await import("@/db/prisma/client").then(({ prisma }) =>
    prisma.trip.update({
      where: { id: trip.id },
      data: { requiresApproval: body.requiresApproval ?? false },
    })
  );

  await publishTrip(trip.id);

  return NextResponse.json({ success: true, tripId: trip.id });
}
