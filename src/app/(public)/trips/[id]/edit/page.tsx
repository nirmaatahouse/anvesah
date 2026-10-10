import { notFound, redirect } from "next/navigation";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";
import { EditTripForm } from "@/features/trips/edit-trip-form";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = { title: "Edit Trip | ANVESAH" };

export default async function EditTripPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=/trips/${id}/edit`);

  const trip = await prisma.trip.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      destination: true,
      description: true,
      startDate: true,
      endDate: true,
      duration: true,
      priceMin: true,
      priceMax: true,
      capacity: true,
      travelStyles: true,
      activities: true,
      requiresApproval: true,
      coverImage: true,
      createdById: true,
    },
  });

  if (!trip || trip.createdById !== session.user.id) notFound();

  const tripData = {
    ...trip,
    priceMin: trip.priceMin != null ? Number(trip.priceMin) : null,
    priceMax: trip.priceMax != null ? Number(trip.priceMax) : null,
    startDate: trip.startDate ? trip.startDate.toISOString().split("T")[0] : null,
    endDate: trip.endDate ? trip.endDate.toISOString().split("T")[0] : null,
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Edit trip</h1>
        <p className="text-sm text-muted-foreground mt-1">{trip.title}</p>
      </div>
      <EditTripForm trip={tripData} />
    </div>
  );
}
