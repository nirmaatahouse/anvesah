import { TripCard } from "@/components/shared/trip-card";
import { EmptyState } from "@/components/shared/empty-state";
import { MapPin } from "lucide-react";
import type { TripWithMeta } from "@/types";

export function ProfileTrips({
  trips,
  userName,
}: {
  trips: TripWithMeta[];
  userName: string;
}) {
  if (trips.length === 0) {
    return (
      <EmptyState
        icon={MapPin}
        title={`${userName} hasn't created any trips yet`}
        description="When they create trips, they'll appear here."
        action={{ label: "Create a trip", href: "/trips/create" }}
      />
    );
  }

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4">Trips by {userName}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {trips.map((trip) => (
          <TripCard key={trip.id} trip={trip} />
        ))}
      </div>
    </div>
  );
}
