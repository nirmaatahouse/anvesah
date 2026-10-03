import { notFound } from "next/navigation";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";
import { incrementTripView } from "@/server/trips/service";
import { TripDetailHero } from "@/features/trips/trip-detail-hero";
import { TripDetailContent } from "@/features/trips/trip-detail-content";
import { TripJoinPanel } from "@/features/trips/trip-join-panel";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const trip = await prisma.trip.findUnique({ where: { id }, select: { title: true, destination: true } });
  if (!trip) return { title: "Trip Not Found" };
  return { title: `${trip.title} — ${trip.destination} | ANVESAH` };
}

export default async function TripDetailPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();

  const trip = await prisma.trip.findUnique({
    where: { id },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          image: true,
          username: true,
          bio: true,
          averageRating: true,
          tripsCompleted: true,
          reviewCount: true,
          travelStyles: true,
        },
      },
      members: {
        include: {
          user: { select: { id: true, name: true, image: true, username: true } },
        },
        take: 12,
      },
      _count: { select: { members: true, reviews: true } },
    },
  });

  if (!trip || !["PUBLISHED", "COMPLETED"].includes(trip.status)) notFound();

  await incrementTripView(id).catch(() => null);

  const userId = session?.user?.id;
  let memberStatus: "member" | "requested" | "none" = "none";
  let isOwner = false;

  if (userId) {
    isOwner = trip.createdById === userId;

    if (!isOwner) {
      const [member, request] = await Promise.all([
        prisma.tripMember.findUnique({
          where: { tripId_userId: { tripId: id, userId } },
        }),
        prisma.tripJoinRequest.findUnique({
          where: { tripId_userId: { tripId: id, userId } },
        }),
      ]);
      if (member) memberStatus = "member";
      else if (request) memberStatus = "requested";
    }
  }

  const reviews = await prisma.review.findMany({
    where: { entityType: "TRIP", entityId: id },
    include: {
      author: { select: { id: true, name: true, image: true, username: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 6,
  });

  return (
    <div className="min-h-screen bg-background">
      <TripDetailHero trip={trip} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <TripDetailContent trip={trip} reviews={reviews} />
          </div>

          <div className="lg:col-span-1">
            <TripJoinPanel
              trip={trip}
              userId={userId ?? null}
              isOwner={isOwner}
              memberStatus={memberStatus}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
