import Link from "next/link";
import { MapPin, Calendar, Users, Star, Zap, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, formatCurrency, formatDateRange, initials, pluralize } from "@/lib/utils";
import type { TripWithMeta, MatchScore } from "@/types";

interface TripCardProps {
  trip: TripWithMeta;
  matchScore?: MatchScore;
  mode?: "consumer" | "whitelabel";
  className?: string;
}

export function TripCard({ trip, matchScore, mode = "consumer", className }: TripCardProps) {
  const spotsLeft = trip.capacity - trip.currentParticipants;
  const isAlmostFull = spotsLeft <= 2 && spotsLeft > 0;
  const isFull = spotsLeft <= 0;

  return (
    <Link
      href={`/trips/${trip.id}`}
      className={cn(
        "group block rounded-2xl overflow-hidden border border-border bg-card card-hover",
        className
      )}
    >
      {/* Cover image */}
      <div className="relative h-48 bg-muted overflow-hidden">
        {trip.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={trip.coverImage}
            alt={trip.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full gradient-hero flex items-center justify-center">
            <MapPin className="h-12 w-12 text-white/30" />
          </div>
        )}

        {/* Badges overlay */}
        <div className="absolute top-3 left-3 flex gap-1.5">
          {trip.isFeatured && (
            <Badge className="gradient-brand text-white border-0 text-xs">
              <Zap className="h-3 w-3 mr-1" />Featured
            </Badge>
          )}
          {isAlmostFull && (
            <Badge variant="destructive" className="text-xs">
              {pluralize(spotsLeft, "spot")} left
            </Badge>
          )}
          {isFull && (
            <Badge variant="secondary" className="text-xs">Full</Badge>
          )}
        </div>

        {/* Match score */}
        {matchScore && mode === "consumer" && (
          <div className="absolute top-3 right-3">
            <div className={cn(
              "text-xs font-bold px-2.5 py-1 rounded-full",
              matchScore.total >= 80 ? "bg-emerald-500 text-white" :
              matchScore.total >= 60 ? "bg-yellow-500 text-white" :
              "bg-muted text-muted-foreground"
            )}>
              {matchScore.total}% match
            </div>
          </div>
        )}

        {/* Rating badge (white-label) */}
        {mode === "whitelabel" && trip.averageRating && (
          <div className="absolute top-3 right-3 bg-black/60 text-white text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1">
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            {Number(trip.averageRating).toFixed(1)}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-base leading-tight line-clamp-2 group-hover:text-primary transition-colors">
            {trip.title}
          </h3>
        </div>

        {/* Destination + dates */}
        <div className="space-y-1.5 mb-3">
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
            <span className="truncate">{trip.destination}</span>
          </div>

          {trip.startDate && trip.endDate && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Calendar className="h-3.5 w-3.5 flex-shrink-0" />
              <span>{formatDateRange(trip.startDate, trip.endDate)}</span>
              {trip.duration && (
                <span className="text-muted-foreground/60">· {trip.duration}d</span>
              )}
            </div>
          )}

          {trip.duration && !trip.startDate && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="h-3.5 w-3.5 flex-shrink-0" />
              <span>{trip.duration} days</span>
            </div>
          )}
        </div>

        {/* Budget */}
        {(trip.priceMin || trip.priceMax) && (
          <div className="text-sm font-semibold mb-3">
            {trip.priceMin && trip.priceMax ? (
              <>
                <span className="text-foreground">
                  {formatCurrency(Number(trip.priceMin), trip.currency, true)}
                </span>
                <span className="text-muted-foreground font-normal"> – </span>
                <span className="text-foreground">
                  {formatCurrency(Number(trip.priceMax), trip.currency, true)}
                </span>
              </>
            ) : (
              <span>
                {formatCurrency(
                  Number(trip.priceMin ?? trip.priceMax),
                  trip.currency,
                  true
                )}
              </span>
            )}
          </div>
        )}

        {/* Activities */}
        {trip.travelStyles.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {trip.travelStyles.slice(0, 3).map((style) => (
              <Badge key={style} variant="secondary" className="text-xs capitalize">
                {style}
              </Badge>
            ))}
            {trip.travelStyles.length > 3 && (
              <Badge variant="secondary" className="text-xs">
                +{trip.travelStyles.length - 3}
              </Badge>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-border/50">
          {/* Organizer */}
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage src={trip.createdBy.image ?? undefined} />
              <AvatarFallback className="text-[10px] gradient-brand text-white">
                {initials(trip.createdBy.name ?? "?")}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs text-muted-foreground truncate max-w-[100px]">
              {trip.createdBy.name}
            </span>
            {trip.createdBy.averageRating && (
              <div className="flex items-center gap-0.5 text-xs text-muted-foreground">
                <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                <span>{Number(trip.createdBy.averageRating).toFixed(1)}</span>
              </div>
            )}
          </div>

          {/* Group size */}
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="h-3.5 w-3.5" />
            <span>{trip.currentParticipants}/{trip.capacity}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
