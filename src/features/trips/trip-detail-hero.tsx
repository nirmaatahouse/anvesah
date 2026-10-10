"use client";

import { useRouter } from "next/navigation";
import { Calendar, Users, Star, Eye, Clock, ArrowLeft, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatDateRange, formatCurrency, initials } from "@/lib/utils";
import Link from "next/link";
import type { Trip, User, TripMember } from "@prisma/client";

type TripWithDetails = Trip & {
  createdBy: Pick<User, "id" | "name" | "image" | "username" | "bio" | "averageRating" | "tripsCompleted" | "reviewCount">;
  members: (TripMember & { user: Pick<User, "id" | "name" | "image" | "username"> })[];
  _count: { members: number; reviews: number };
};

interface HeroProps {
  trip: TripWithDetails;
  isOwner?: boolean;
  fallbackCoverImage?: string | null;
}

export function TripDetailHero({ trip, isOwner = false, fallbackCoverImage }: HeroProps) {
  const router = useRouter();
  const coverSrc = trip.coverImage ?? fallbackCoverImage ?? null;
  const spotsLeft = trip.capacity - trip.currentParticipants;

  return (
    <div className="relative">
      {/* Cover */}
      <div className="relative h-64 sm:h-80 lg:h-96 bg-muted overflow-hidden">
        {coverSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverSrc}
            alt={trip.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full gradient-hero" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />

        {/* Back button */}
        <div className="absolute top-4 left-4">
          <Button variant="secondary" size="sm" className="glass" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Back
          </Button>
        </div>

      </div>

      {/* Info bar below hero */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 relative z-10">
        <div className="bg-card border border-border rounded-2xl p-6 shadow-lg">
          <div className="flex flex-wrap items-start gap-3 mb-4">
            <Badge variant={trip.type === "PACKAGE" ? "default" : "secondary"} className="text-xs">
              {trip.type === "PACKAGE" ? "Package" : "Community Trip"}
            </Badge>
            {trip.isFeatured && (
              <Badge className="gradient-brand text-white border-0 text-xs">Featured</Badge>
            )}
            {trip.travelStyles.slice(0, 3).map((s) => (
              <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
            ))}
          </div>

          <div className="flex items-start justify-between gap-3 mb-3">
            <h1 className="text-2xl sm:text-3xl font-bold">{trip.title}</h1>
            {isOwner && (
              <Link href={`/trips/${trip.id}/edit`} className="flex-shrink-0 -mt-1">
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                  <Pencil className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground mb-4">
            {trip.startDate && trip.endDate && (
              <div className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-primary" />
                <span>{formatDateRange(trip.startDate, trip.endDate)}</span>
              </div>
            )}

            {trip.duration && (
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" />
                <span>{trip.duration} days</span>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-primary" />
              <span>
                {trip.currentParticipants}/{trip.capacity} joined
                {spotsLeft > 0 && spotsLeft <= 5 && (
                  <span className="ml-1 text-destructive font-medium">
                    · {spotsLeft} left
                  </span>
                )}
              </span>
            </div>

            {trip.averageRating && (
              <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span>
                  {Number(trip.averageRating).toFixed(1)}
                  {trip.reviewCount > 0 && (
                    <span className="text-muted-foreground/70"> ({trip.reviewCount} reviews)</span>
                  )}
                </span>
              </div>
            )}

            {trip.viewCount > 0 && (
              <div className="flex items-center gap-1.5">
                <Eye className="h-4 w-4" />
                <span>{trip.viewCount.toLocaleString()} views</span>
              </div>
            )}
          </div>

          {/* Price */}
          {(trip.priceMin || trip.priceMax) && (
            <div className="text-xl font-bold text-primary">
              {trip.priceMin && trip.priceMax
                ? `${formatCurrency(Number(trip.priceMin), trip.currency, true)} – ${formatCurrency(Number(trip.priceMax), trip.currency, true)}`
                : formatCurrency(Number(trip.priceMin ?? trip.priceMax), trip.currency, true)}
              <span className="text-sm font-normal text-muted-foreground"> / person</span>
            </div>
          )}

          {/* Organizer row */}
          <div className="flex items-center gap-3 mt-4 pt-4 border-t border-border/50">
            <Avatar className="h-9 w-9">
              <AvatarImage src={trip.createdBy.image ?? undefined} />
              <AvatarFallback className="gradient-brand text-white text-sm">
                {initials(trip.createdBy.name ?? "?")}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">
                Organized by{" "}
                <Link
                  href={`/profile/${trip.createdBy.username ?? trip.createdBy.id}`}
                  className="hover:text-primary transition-colors"
                >
                  {trip.createdBy.name}
                </Link>
              </p>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                {trip.createdBy.averageRating && (
                  <span className="flex items-center gap-0.5">
                    <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                    {Number(trip.createdBy.averageRating).toFixed(1)} rating
                  </span>
                )}
                {trip.createdBy.tripsCompleted > 0 && (
                  <span>{trip.createdBy.tripsCompleted} trips led</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
