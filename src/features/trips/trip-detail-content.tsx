import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, CheckCircle, XCircle, MapPin, Package, Users } from "lucide-react";
import { formatDateRange, initials } from "@/lib/utils";
import type { Trip, User, TripMember, Review } from "@prisma/client";

type TripWithDetails = Trip & {
  createdBy: Pick<User, "id" | "name" | "image" | "username" | "bio">;
  members: (TripMember & { user: Pick<User, "id" | "name" | "image" | "username"> })[];
  _count: { members: number; reviews: number };
};

type ReviewWithAuthor = Review & {
  author: Pick<User, "id" | "name" | "image" | "username">;
};

interface Props {
  trip: TripWithDetails;
  reviews: ReviewWithAuthor[];
}

export function TripDetailContent({ trip, reviews }: Props) {
  const itinerary = trip.itinerary as Record<string, { title: string; description: string }> | null;

  return (
    <div className="space-y-8">
      {/* Description */}
      <section>
        <h2 className="text-xl font-semibold mb-4">About this trip</h2>
        <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
          {trip.description}
        </p>
      </section>

      {/* Activities & Styles */}
      {(trip.activities.length > 0 || trip.travelStyles.length > 0) && (
        <>
          <Separator />
          <section>
            <h2 className="text-xl font-semibold mb-4">Activities & Style</h2>
            <div className="flex flex-wrap gap-2">
              {trip.travelStyles.map((s) => (
                <Badge key={s} variant="secondary" className="capitalize">{s}</Badge>
              ))}
              {trip.activities.map((a) => (
                <Badge key={a} variant="outline" className="capitalize">{a}</Badge>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Itinerary */}
      {itinerary && Object.keys(itinerary).length > 0 && (
        <>
          <Separator />
          <section>
            <h2 className="text-xl font-semibold mb-4">Itinerary</h2>
            <div className="space-y-4">
              {Object.entries(itinerary).map(([day, data], idx) => (
                <div key={day} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="h-8 w-8 rounded-full gradient-brand flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {idx + 1}
                    </div>
                    {idx < Object.keys(itinerary).length - 1 && (
                      <div className="w-px flex-1 bg-border mt-1" />
                    )}
                  </div>
                  <div className="pb-4">
                    <p className="font-medium text-sm">{data.title || `Day ${idx + 1}`}</p>
                    {data.description && (
                      <p className="text-sm text-muted-foreground mt-1">{data.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Includes / Excludes */}
      {(trip.includes.length > 0 || trip.excludes.length > 0) && (
        <>
          <Separator />
          <section>
            <h2 className="text-xl font-semibold mb-4">
              <Package className="inline h-5 w-5 mr-2 text-primary" />
              What's included
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {trip.includes.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-emerald-600 mb-2 flex items-center gap-1.5">
                    <CheckCircle className="h-4 w-4" /> Included
                  </h3>
                  <ul className="space-y-1.5">
                    {trip.includes.map((item) => (
                      <li key={item} className="text-sm text-muted-foreground flex items-start gap-2">
                        <CheckCircle className="h-3.5 w-3.5 mt-0.5 text-emerald-500 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {trip.excludes.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-destructive mb-2 flex items-center gap-1.5">
                    <XCircle className="h-4 w-4" /> Not included
                  </h3>
                  <ul className="space-y-1.5">
                    {trip.excludes.map((item) => (
                      <li key={item} className="text-sm text-muted-foreground flex items-start gap-2">
                        <XCircle className="h-3.5 w-3.5 mt-0.5 text-destructive/70 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* Members */}
      {trip.members.length > 0 && (
        <>
          <Separator />
          <section>
            <h2 className="text-xl font-semibold mb-4">
              <Users className="inline h-5 w-5 mr-2 text-primary" />
              Who&apos;s going ({trip._count.members})
            </h2>
            <div className="flex flex-wrap gap-3">
              {trip.members.map(({ user }) => (
                <div key={user.id} className="flex items-center gap-2 bg-muted/50 rounded-full px-3 py-1.5">
                  <Avatar className="h-6 w-6">
                    <AvatarImage src={user.image ?? undefined} />
                    <AvatarFallback className="gradient-brand text-white text-[10px]">
                      {initials(user.name ?? "?")}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm">{user.name}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Reviews */}
      {reviews.length > 0 && (
        <>
          <Separator />
          <section>
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-xl font-semibold">Reviews</h2>
              {trip.averageRating && (
                <div className="flex items-center gap-1.5 text-sm">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="font-semibold">{Number(trip.averageRating).toFixed(1)}</span>
                  <span className="text-muted-foreground">({trip.reviewCount})</span>
                </div>
              )}
            </div>
            <div className="space-y-4">
              {reviews.map((review) => (
                <div key={review.id} className="bg-muted/30 rounded-xl p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={review.author.image ?? undefined} />
                      <AvatarFallback className="gradient-brand text-white text-xs">
                        {initials(review.author.name ?? "?")}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{review.author.name}</p>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${i < Number(review.overallRating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  {review.content && (
                    <p className="text-sm text-muted-foreground leading-relaxed">{review.content}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Location */}
      <Separator />
      <section>
        <h2 className="text-xl font-semibold mb-4">
          <MapPin className="inline h-5 w-5 mr-2 text-primary" />
          Destination
        </h2>
        <div className="h-48 rounded-xl bg-muted flex items-center justify-center border border-border">
          <div className="text-center text-muted-foreground">
            <MapPin className="h-8 w-8 mx-auto mb-2" />
            <p className="font-medium">{trip.destination}</p>
            <p className="text-xs mt-1">Map integration coming soon</p>
          </div>
        </div>
      </section>
    </div>
  );
}
