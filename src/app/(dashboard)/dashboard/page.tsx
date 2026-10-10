import { Metadata } from "next";
import { auth } from "@/server/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Map, Compass, MessageSquare, Sparkles, Plus, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/db/prisma/client";
import { TripCard } from "@/components/shared/trip-card";
import { EmptyState } from "@/components/shared/empty-state";
import type { TripWithMeta } from "@/types";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userId = session.user.id ?? "";
  const now = new Date();

  const rawTrips = await prisma.trip.findMany({
    where: {
      createdById: userId,
      tenantId: null,
      status: { in: ["PUBLISHED", "DRAFT"] },
      OR: [{ endDate: null }, { endDate: { gte: now } }],
    },
    include: {
      createdBy: {
        select: { id: true, name: true, image: true, username: true, averageRating: true },
      },
      _count: { select: { members: true, reviews: true } },
    },
    orderBy: { startDate: "asc" },
    take: 3,
  });

  const myTrips = rawTrips.map((t) => ({
    ...t,
    priceMin: t.priceMin != null ? Number(t.priceMin) : null,
    priceMax: t.priceMax != null ? Number(t.priceMax) : null,
    averageRating: t.averageRating != null ? Number(t.averageRating) : null,
    createdBy: {
      ...t.createdBy,
      averageRating: t.createdBy.averageRating != null ? Number(t.createdBy.averageRating) : null,
    },
  })) as unknown as TripWithMeta[];

  const firstName = session.user.name?.split(" ")[0] ?? "Traveler";

  return (
    <div className="container mx-auto px-4 max-w-7xl py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold">
            Welcome back, {firstName} 👋
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Ready for your next adventure?
          </p>
        </div>
        <Button asChild className="gradient-brand text-white border-0 w-fit">
          <Link href="/trips/create">
            <Plus className="h-4 w-4 mr-2" />
            Create a trip
          </Link>
        </Button>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { href: "/discover", icon: Compass, label: "Discover", desc: "Find trips" },
          { href: "/trips/my", icon: Map, label: "My Trips", desc: "Manage your trips" },
          { href: "/messages", icon: MessageSquare, label: "Messages", desc: "Your conversations" },
          { href: "/ai", icon: Sparkles, label: "AI Assistant", desc: "Plan with AI" },
        ].map(({ href, icon: Icon, label, desc }) => (
          <Link key={href} href={href}>
            <Card className="h-full hover:border-primary/30 hover:bg-accent/30 transition-all cursor-pointer group">
              <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                <div className="h-10 w-10 rounded-xl bg-muted group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                  <Icon className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <div>
                  <p className="font-medium text-sm">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* My trips */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-lg">Active & Upcoming Trips</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/trips/my">View all</Link>
          </Button>
        </div>

        {myTrips.length === 0 ? (
          <EmptyState
            icon={Map}
            title="No trips yet"
            description="Create your first trip and find travelers to join you."
            action={{ label: "Create a trip", href: "/trips/create" }}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {myTrips.slice(0, 3).map((trip) => (
              <TripCard key={trip.id} trip={trip} mode="consumer" />
            ))}
          </div>
        )}
      </div>

      {/* Suggested next steps */}
      {myTrips.length === 0 && (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Star className="h-4 w-4 text-yellow-500" />
              Complete your profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              A complete profile helps other travelers know if you&apos;re a good match.
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link href="/settings/profile">Complete profile</Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
