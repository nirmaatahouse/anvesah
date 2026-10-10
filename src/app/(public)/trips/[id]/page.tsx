import { notFound } from "next/navigation";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";
import { incrementTripView } from "@/server/trips/service";
import { geocode } from "@/lib/geocode";
import { calculateTripMatch, calculateUserMatch } from "@/server/matching/service";
import { TripDetailHero } from "@/features/trips/trip-detail-hero";
import { TripDetailContent } from "@/features/trips/trip-detail-content";
import { TripJoinPanel } from "@/features/trips/trip-join-panel";
import type { Metadata } from "next";
import type { MatchScore } from "@/types";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const trip = await prisma.trip.findUnique({ where: { id }, select: { title: true, destination: true } });
  if (!trip) return { title: "Trip Not Found" };
  return { title: `${trip.title} | ${trip.destination} | ANVESAH` };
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
          user: {
            select: {
              id: true, name: true, image: true, username: true, bio: true,
              travelStyles: true, interests: true, budgetMin: true, budgetMax: true,
              pacePreference: true, accommodationPreference: true,
            },
          },
        },
        orderBy: { role: "asc" },
        take: 20,
      },
      _count: { select: { members: true, reviews: true } },
    },
  });

  const isOwner = session?.user?.id === trip?.createdById;
  if (!trip || (!["PUBLISHED", "COMPLETED"].includes(trip.status) && !isOwner)) notFound();

  // Serialize Prisma Decimal fields so they can cross the Server→Client boundary
  const tripData = {
    ...trip,
    priceMin: trip.priceMin != null ? Number(trip.priceMin) : null,
    priceMax: trip.priceMax != null ? Number(trip.priceMax) : null,
    averageRating: trip.averageRating != null ? Number(trip.averageRating) : null,
    createdBy: {
      ...trip.createdBy,
      averageRating: trip.createdBy.averageRating != null ? Number(trip.createdBy.averageRating) : null,
    },
  } as typeof trip;

  if (!isOwner) await incrementTripView(id, session?.user?.id ?? null).catch(() => null);

  // Build a static map URL as cover fallback when none is set
  let fallbackCoverImage: string | null = null;
  if (!trip.coverImage) {
    const geo = await geocode(trip.destination).catch(() => null);
    if (geo) {
      fallbackCoverImage = `https://staticmap.openstreetmap.de/staticmap.php?center=${geo.lat},${geo.lng}&zoom=9&size=1280x400&maptype=mapnik&markers=${geo.lat},${geo.lng},red-pushpin`;
    }
  }

  const userId = session?.user?.id;
  let memberStatus: "member" | "requested" | "none" = "none";
  let viewerIsPro = false;
  let compatibilityScore: MatchScore | null = null;
  let memberCompatibility: Record<string, number> = {};

  if (userId) {
    const [viewerSub, viewerProfile] = await Promise.all([
      prisma.subscription.findFirst({
        where: {
          userId,
          plan: "TRAVELER_PLUS",
          status: "ACTIVE",
          currentPeriodEnd: { gte: new Date() },
        },
        select: { id: true },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          travelStyles: true,
          interests: true,
          budgetMin: true,
          budgetMax: true,
          accommodationPreference: true,
          pacePreference: true,
        },
      }),
    ]);

    viewerIsPro = !!viewerSub;

    if (viewerIsPro && viewerProfile) {
      compatibilityScore = calculateTripMatch(trip, viewerProfile);
      for (const { user: member } of trip.members) {
        if (member.id !== userId) {
          memberCompatibility[member.id] = calculateUserMatch(viewerProfile, member);
        }
      }
    }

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

  const rawReviews = await prisma.review.findMany({
    where: { entityType: "TRIP", entityId: id },
    include: {
      author: { select: { id: true, name: true, image: true, username: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 6,
  });

  const reviews = rawReviews.map((r) => ({
    ...r,
    overallRating: Number(r.overallRating),
  })) as unknown as typeof rawReviews;

  return (
    <div className="min-h-screen bg-background">
      <TripDetailHero trip={tripData} isOwner={isOwner} fallbackCoverImage={fallbackCoverImage} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <TripDetailContent
              trip={tripData}
              reviews={reviews}
              viewerIsPro={viewerIsPro}
              isAuthenticated={!!userId}
              compatibilityScore={compatibilityScore}
              memberCompatibility={memberCompatibility}
            />
          </div>

          <div className="lg:col-span-1">
            <TripJoinPanel
              trip={tripData}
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
