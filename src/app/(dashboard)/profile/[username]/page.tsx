import { notFound } from "next/navigation";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";
import { ProfileHeader } from "@/features/profile/profile-header";
import { ProfileTrips } from "@/features/profile/profile-trips";
import type { Metadata } from "next";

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
      languages: true,
      travelStyles: true,
      tripsCompleted: true,
      reviewCount: true,
      averageRating: true,
      createdAt: true,
    },
  });

  if (!user) notFound();

  const trips = await prisma.trip.findMany({
    where: {
      createdById: user.id,
      status: { in: ["PUBLISHED", "COMPLETED"] },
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
  });

  const isOwnProfile = session?.user?.id === user.id;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <ProfileHeader user={user} isOwnProfile={isOwnProfile} />
      <ProfileTrips trips={trips as Parameters<typeof ProfileTrips>[0]["trips"]} userName={user.name ?? "This user"} />
    </div>
  );
}
