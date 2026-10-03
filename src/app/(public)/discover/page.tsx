import { Metadata } from "next";
import { Suspense } from "react";
import { searchTrips } from "@/server/trips/service";
import { TripCard } from "@/components/shared/trip-card";
import { TripGridSkeleton } from "@/components/shared/loading-state";
import { EmptyState } from "@/components/shared/empty-state";
import { DiscoverFilters } from "@/features/trips/discover-filters";
import { Compass } from "lucide-react";
import type { TripSearchParams } from "@/types";

export const metadata: Metadata = {
  title: "Discover Trips",
  description: "Browse trips from travelers around the world. Find your perfect adventure.",
};

interface PageProps {
  searchParams: Promise<{
    destination?: string;
    startDate?: string;
    budgetMin?: string;
    budgetMax?: string;
    travelStyles?: string | string[];
    activities?: string | string[];
    page?: string;
  }>;
}

async function TripGrid({ params }: { params: TripSearchParams }) {
  const result = await searchTrips(params);

  if (result.items.length === 0) {
    return (
      <EmptyState
        icon={Compass}
        title="No trips found"
        description="Try adjusting your filters or be the first to create a trip to this destination."
        action={{ label: "Create a trip", href: "/trips/create" }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        {result.total} trip{result.total !== 1 ? "s" : ""} found
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {result.items.map((trip) => (
          <TripCard key={trip.id} trip={trip} mode="consumer" />
        ))}
      </div>
    </div>
  );
}

export default async function DiscoverPage({ searchParams }: PageProps) {
  const sp = await searchParams;

  const params: TripSearchParams = {
    destination: sp.destination,
    startDate: sp.startDate ? new Date(sp.startDate) : undefined,
    budgetMin: sp.budgetMin ? Number(sp.budgetMin) : undefined,
    budgetMax: sp.budgetMax ? Number(sp.budgetMax) : undefined,
    travelStyles: sp.travelStyles
      ? Array.isArray(sp.travelStyles)
        ? sp.travelStyles
        : [sp.travelStyles]
      : undefined,
    page: sp.page ? Number(sp.page) : 1,
  };

  return (
    <div className="container mx-auto px-4 max-w-7xl py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Discover Trips</h1>
        <p className="text-muted-foreground">Find travelers going where you&apos;re going.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filters sidebar */}
        <aside className="w-full lg:w-64 flex-shrink-0">
          <DiscoverFilters initialParams={params} />
        </aside>

        {/* Trip grid */}
        <div className="flex-1 min-w-0">
          <Suspense fallback={<TripGridSkeleton />}>
            <TripGrid params={params} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
