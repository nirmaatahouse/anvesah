import { Metadata } from "next";
import { auth } from "@/server/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus, Briefcase, Backpack } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { prisma } from "@/db/prisma/client";
import { TripCard } from "@/components/shared/trip-card";
import { EmptyState } from "@/components/shared/empty-state";
import type { TripWithMeta } from "@/types";

export const metadata: Metadata = { title: "My Trips" };
export const dynamic = "force-dynamic";

export default async function MyTripsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userId = session.user.id ?? "";

  const [organised, joined] = await Promise.all([
    prisma.trip.findMany({
      where: { createdById: userId, tenantId: null },
      include: {
        createdBy: {
          select: { id: true, name: true, image: true, username: true, averageRating: true },
        },
        _count: { select: { members: true, reviews: true } },
      },
      orderBy: { createdAt: "desc" },
    }),

    prisma.tripMember.findMany({
      where: { userId, role: "MEMBER" },
      include: {
        trip: {
          include: {
            createdBy: {
              select: { id: true, name: true, image: true, username: true, averageRating: true },
            },
            _count: { select: { members: true, reviews: true } },
          },
        },
      },
      orderBy: { joinedAt: "desc" },
    }),
  ]);

  const organisedTrips = organised.map((t) => ({
    ...t,
    priceMin: t.priceMin != null ? Number(t.priceMin) : null,
    priceMax: t.priceMax != null ? Number(t.priceMax) : null,
    averageRating: t.averageRating != null ? Number(t.averageRating) : null,
    createdBy: {
      ...t.createdBy,
      averageRating: t.createdBy.averageRating != null ? Number(t.createdBy.averageRating) : null,
    },
  })) as unknown as TripWithMeta[];

  const joinedTrips = joined.map(({ trip: t }) => ({
    ...t,
    priceMin: t.priceMin != null ? Number(t.priceMin) : null,
    priceMax: t.priceMax != null ? Number(t.priceMax) : null,
    averageRating: t.averageRating != null ? Number(t.averageRating) : null,
    createdBy: {
      ...t.createdBy,
      averageRating: t.createdBy.averageRating != null ? Number(t.createdBy.averageRating) : null,
    },
  })) as unknown as TripWithMeta[];

  return (
    <div className="container mx-auto px-4 max-w-7xl py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">My Trips</h1>
          <p className="text-muted-foreground text-sm mt-1">Trips you organised and trips you joined</p>
        </div>
        <Button asChild className="gradient-brand text-white border-0">
          <Link href="/trips/create">
            <Plus className="h-4 w-4 mr-2" />
            Create a trip
          </Link>
        </Button>
      </div>

      <Tabs defaultValue="organised">
        <TabsList>
          <TabsTrigger value="organised" className="gap-1.5">
            <Briefcase className="h-4 w-4" />
            Organised
            {organisedTrips.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                {organisedTrips.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="joined" className="gap-1.5">
            <Backpack className="h-4 w-4" />
            Joined
            {joinedTrips.length > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                {joinedTrips.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="organised" className="mt-6">
          {organisedTrips.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No trips organised yet"
              description="Create your first trip and find travelers to join you."
              action={{ label: "Create a trip", href: "/trips/create" }}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {organisedTrips.map((trip) => (
                <TripCard key={trip.id} trip={trip} mode="consumer" />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="joined" className="mt-6">
          {joinedTrips.length === 0 ? (
            <EmptyState
              icon={Backpack}
              title="Haven't joined any trips yet"
              description="Browse trips and join one that matches your travel style."
              action={{ label: "Discover trips", href: "/discover" }}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {joinedTrips.map((trip) => (
                <TripCard key={trip.id} trip={trip} mode="consumer" />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
