import { Metadata } from "next";
import { Suspense } from "react";
import { searchTrips } from "@/server/trips/service";
import { TripCard } from "@/components/shared/trip-card";
import { TripGridSkeleton } from "@/components/shared/loading-state";
import { EmptyState } from "@/components/shared/empty-state";
import { DiscoverFilters } from "@/features/trips/discover-filters";
import { SortToggle } from "@/features/trips/sort-toggle";
import { ViewToggle } from "@/features/trips/view-toggle";
import { DiscoverMapClient } from "@/features/trips/discover-map-client";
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
    endDate?: string;
    budgetMin?: string;
    budgetMax?: string;
    travelStyles?: string | string[];
    activities?: string | string[];
    sortBy?: string;
    view?: string;
    page?: string;
  }>;
}

async function TripResults({ params, view }: { params: TripSearchParams; view: "list" | "map" }) {
  let result: Awaited<ReturnType<typeof searchTrips>>;
  try {
    result = await searchTrips({ ...params, limit: view === "map" ? 50 : undefined });
  } catch {
    return (
      <EmptyState
        icon={Compass}
        title="Couldn't load trips"
        description="We're having trouble connecting to the database. Please try again in a moment."
        action={{ label: "Refresh", href: "/discover" }}
      />
    );
  }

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

  if (view === "map") {
    return <DiscoverMapClient trips={result.items} />;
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
  const view = sp.view === "map" ? "map" : "list";

  const params: TripSearchParams = {
    destination: sp.destination,
    startDate: sp.startDate ? new Date(sp.startDate) : undefined,
    endDate: sp.endDate ? new Date(sp.endDate) : undefined,
    budgetMin: sp.budgetMin ? Number(sp.budgetMin) : undefined,
    budgetMax: sp.budgetMax ? Number(sp.budgetMax) : undefined,
    travelStyles: sp.travelStyles
      ? Array.isArray(sp.travelStyles)
        ? sp.travelStyles
        : [sp.travelStyles]
      : undefined,
    sortBy: sp.sortBy === "price" ? "price" : sp.sortBy === "date" ? "date" : undefined,
    page: sp.page ? Number(sp.page) : 1,
  };

  return (
    <div className="container mx-auto px-4 max-w-7xl py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Discover Trips</h1>
        <p className="text-muted-foreground">Find travelers going where you&apos;re going.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="w-full lg:w-64 flex-shrink-0">
          <DiscoverFilters initialParams={params} />
        </aside>

        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex items-center justify-between gap-4">
            {view === "list" && (
              <SortToggle currentSort={params.sortBy} hasDateFilter={!!(params.startDate || params.endDate)} />
            )}
            <div className="ml-auto">
              <ViewToggle current={view} />
            </div>
          </div>
          <Suspense fallback={view === "map" ? <div className="h-[520px] rounded-xl bg-muted animate-pulse" /> : <TripGridSkeleton />}>
            <TripResults params={params} view={view} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
