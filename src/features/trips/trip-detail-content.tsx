"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, CheckCircle, XCircle, MapPin, Package, Users, ArrowRight } from "lucide-react";
import { formatDateRange, initials } from "@/lib/utils";
import type { Trip, User, TripMember, Review } from "@prisma/client";

const DestinationMap = dynamic(
  () => import("@/components/shared/destination-map").then((m) => m.DestinationMap),
  { ssr: false, loading: () => <div className="h-[280px] rounded-xl bg-muted animate-pulse" /> }
);

type TripWithDetails = Trip & {
  createdBy: Pick<User, "id" | "name" | "image" | "username" | "bio">;
  members: (TripMember & { user: Pick<User, "id" | "name" | "image" | "username" | "bio" | "travelStyles"> })[];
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
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                Who&apos;s going
                <span className="text-base font-normal text-muted-foreground">({trip._count.members})</span>
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {trip.members.map(({ user, role }) => {
                const isOrganizer = role === "ORGANIZER";
                const card = (
                  <div className={`relative flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition-all ${
                    user.username ? "hover:border-primary/40 hover:bg-accent/20 cursor-pointer" : "cursor-default"
                  } ${isOrganizer ? "border-primary/30 bg-primary/5" : "border-border bg-card"}`}>
                    {isOrganizer && (
                      <span className="absolute top-2 right-2 text-[10px] font-semibold px-1.5 py-0.5 rounded-full gradient-brand text-white leading-none">
                        Organizer
                      </span>
                    )}
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={user.image ?? undefined} />
                      <AvatarFallback className="gradient-brand text-white text-sm">
                        {initials(user.name ?? "?")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 w-full">
                      <p className="text-sm font-medium truncate">{user.name ?? "Traveler"}</p>
                      {user.bio && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">{user.bio}</p>
                      )}
                      {user.travelStyles.length > 0 && (
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          {user.travelStyles.slice(0, 2).join(" · ")}
                        </p>
                      )}
                    </div>
                    {user.username && (
                      <span className="flex items-center gap-0.5 text-xs text-primary font-medium mt-0.5">
                        View profile <ArrowRight className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                );
                return user.username ? (
                  <Link key={user.id} href={`/profile/${user.username}`}>
                    {card}
                  </Link>
                ) : (
                  <div key={user.id}>{card}</div>
                );
              })}
            </div>
            {trip._count.members > trip.members.length && (
              <p className="text-sm text-muted-foreground mt-3 text-center">
                +{trip._count.members - trip.members.length} more travelers
              </p>
            )}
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
          Location
        </h2>
        <DestinationMap destination={trip.destination} height="280px" />
      </section>
    </div>
  );
}
