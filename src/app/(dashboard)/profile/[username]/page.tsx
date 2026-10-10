import { notFound } from "next/navigation";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";
import { ProfileHeader } from "@/features/profile/profile-header";
import { ProfileTabs } from "@/features/profile/profile-tabs";
import type { Metadata } from "next";
import type { TripWithMeta } from "@/types";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const user = await prisma.user.findFirst({
    where: { OR: [{ username }, { id: username }] },
    select: { name: true },
  });
  if (!user) return { title: "User Not Found" };
  return { title: `${user.name} | ANVESAH` };
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;
  const session = await auth();

  const user = await prisma.user.findFirst({
    where: { OR: [{ username }, { id: username }] },
    select: {
      id: true,
      name: true,
      image: true,
      username: true,
      bio: true,
      location: true,
      age: true,
      languages: true,
      travelStyles: true,
      interests: true,
      pacePreference: true,
      accommodationPreference: true,
      transportPreference: true,
      budgetMin: true,
      budgetMax: true,
      showAge: true,
      showLocation: true,
      tripsCompleted: true,
      reviewCount: true,
      averageRating: true,
      createdAt: true,
    },
  });

  if (!user) notFound();

  const isOwnProfile = session?.user?.id === user.id;
  const viewerId = session?.user?.id;

  const [trips, memories, reviews, givenReviews, tripsOrganisedCount, tripsJoinedCount, ownerProSub, viewerProSub] =
    await Promise.all([
      prisma.trip.findMany({
        where: {
          createdById: user.id,
          status: { in: isOwnProfile ? ["PUBLISHED", "COMPLETED", "DRAFT"] : ["PUBLISHED", "COMPLETED"] },
          tenantId: null,
        },
        include: {
          createdBy: {
            select: { id: true, name: true, image: true, username: true, averageRating: true },
          },
          _count: { select: { members: true, reviews: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 12,
      }),

      prisma.userMemory.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),

      prisma.review.findMany({
        where: { entityType: "USER", targetUserId: user.id },
        include: {
          author: { select: { id: true, name: true, image: true, username: true } },
        },
        // demoted reviews go to the bottom on the server
        orderBy: [{ isDemoted: "asc" }, { createdAt: "desc" }],
        take: 50,
      }),

      isOwnProfile
        ? prisma.review.findMany({
            where: { authorId: user.id },
            include: {
              trip: { select: { id: true, title: true, destination: true } },
            },
            orderBy: { createdAt: "desc" },
            take: 50,
          })
        : Promise.resolve([]),

      prisma.trip.count({
        where: { createdById: user.id, tenantId: null },
      }),

      prisma.tripMember.count({
        where: { userId: user.id, role: "MEMBER" },
      }),

      // Owner's Pro status — needed for demotion controls
      prisma.subscription.findFirst({
        where: {
          userId: user.id,
          plan: "TRAVELER_PLUS",
          status: "ACTIVE",
          currentPeriodEnd: { gte: new Date() },
        },
        select: { id: true },
      }),

      // Viewer's Pro status — needed for blur control (skip if own profile, same as ownerPro)
      !isOwnProfile && viewerId
        ? prisma.subscription.findFirst({
            where: {
              userId: viewerId,
              plan: "TRAVELER_PLUS",
              status: "ACTIVE",
              currentPeriodEnd: { gte: new Date() },
            },
            select: { id: true },
          })
        : Promise.resolve(null),
    ]);

  const ownerIsPro = !!ownerProSub;
  // When viewing own profile, viewer IS the owner
  const viewerIsPro = isOwnProfile ? ownerIsPro : !!viewerProSub;

  const imageCount = memories.filter((m) => m.type === "IMAGE").length;

  const serializedTrips = trips.map((t) => ({
    ...t,
    priceMin: t.priceMin != null ? Number(t.priceMin) : null,
    priceMax: t.priceMax != null ? Number(t.priceMax) : null,
    averageRating: t.averageRating != null ? Number(t.averageRating) : null,
    createdBy: {
      ...t.createdBy,
      averageRating: t.createdBy.averageRating != null ? Number(t.createdBy.averageRating) : null,
    },
  })) as unknown as TripWithMeta[];

  const serializedMemories = memories.map((m) => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
  }));

  const serializedReviews = reviews.map((r) => ({
    ...r,
    overallRating: Number(r.overallRating),
  }));

  const serializedGivenReviews = givenReviews.map((r) => ({
    ...r,
    overallRating: Number(r.overallRating),
  }));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <ProfileHeader
        user={user}
        isOwnProfile={isOwnProfile}
        tripsOrganised={tripsOrganisedCount}
        tripsJoined={tripsJoinedCount}
      />
      <ProfileTabs
        trips={serializedTrips}
        userName={user.name ?? "This user"}
        userId={user.id}
        isOwnProfile={isOwnProfile}
        memories={serializedMemories}
        isPro={ownerIsPro}
        imageCount={imageCount}
        reviews={serializedReviews}
        ownerIsPro={ownerIsPro}
        viewerIsPro={viewerIsPro}
        averageRating={user.averageRating != null ? Number(user.averageRating) : null}
        reviewCount={user.reviewCount}
        givenReviews={serializedGivenReviews}
      />
    </div>
  );
}
