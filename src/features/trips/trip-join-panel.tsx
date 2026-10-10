"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CheckCircle, Clock, Users, Settings, Share2, Sparkles } from "lucide-react";
import { formatCurrency, formatDateRange } from "@/lib/utils";
import Link from "next/link";
import { TripAIChat } from "@/features/trips/trip-ai-chat";
import type { Trip } from "@prisma/client";

interface Props {
  trip: Pick<Trip, "id" | "title" | "destination" | "capacity" | "currentParticipants" | "priceMin" | "priceMax" | "currency" | "requiresApproval" | "startDate" | "endDate" | "duration" | "status">;
  userId: string | null;
  isOwner: boolean;
  memberStatus: "member" | "requested" | "none";
}

export function TripJoinPanel({ trip, userId, isOwner, memberStatus: initialStatus }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAI, setShowAI] = useState(false);

  const spotsLeft = trip.capacity - trip.currentParticipants;
  const isFull = spotsLeft <= 0;

  const handleJoin = async () => {
    if (!userId) {
      router.push(`/login?callbackUrl=/trips/${trip.id}`);
      return;
    }
    setLoading(true);
    setError(null);

    const res = await fetch(`/api/trips/${trip.id}/join`, { method: "POST" });
    const data = await res.json() as { success: boolean; status?: string; error?: string };

    if (data.success) {
      setStatus(data.status === "requested" ? "requested" : "member");
      router.refresh();
    } else {
      setError(data.error ?? "Something went wrong");
    }
    setLoading(false);
  };

  const handleShare = async () => {
    await navigator.share?.({ title: "Check this trip on ANVESAH", url: window.location.href })
      .catch(() => navigator.clipboard?.writeText(window.location.href));
  };

  return (
    <div className="sticky top-4 space-y-4">
      {/* Join card */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        {/* Price */}
        {(trip.priceMin || trip.priceMax) && (
          <div className="mb-4">
            <p className="text-2xl font-bold text-primary">
              {trip.priceMin && trip.priceMax
                ? `${formatCurrency(Number(trip.priceMin), trip.currency, true)} – ${formatCurrency(Number(trip.priceMax), trip.currency, true)}`
                : formatCurrency(Number(trip.priceMin ?? trip.priceMax), trip.currency, true)}
            </p>
            <p className="text-xs text-muted-foreground">per person</p>
          </div>
        )}

        {/* Dates */}
        {trip.startDate && trip.endDate && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
            <Clock className="h-4 w-4 flex-shrink-0" />
            <span>{formatDateRange(trip.startDate, trip.endDate)}</span>
          </div>
        )}

        {/* Spots */}
        <div className="flex items-center gap-2 text-sm mb-4">
          <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <span className={isFull ? "text-destructive font-medium" : "text-muted-foreground"}>
            {isFull
              ? "No spots left"
              : `${spotsLeft} of ${trip.capacity} spots available`}
          </span>
        </div>

        <Separator className="mb-4" />

        {isOwner ? (
          <div className="space-y-2">
            <Badge variant="secondary" className="w-full justify-center py-2">You are the organizer</Badge>
            <Link href={`/trips/${trip.id}/edit`}>
              <Button variant="outline" className="w-full" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                Manage Trip
              </Button>
            </Link>
          </div>
        ) : status === "member" ? (
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2 py-2 text-emerald-600 font-medium text-sm">
              <CheckCircle className="h-4 w-4" />
              You&apos;re going!
            </div>
            <Link href="/messages">
              <Button variant="outline" className="w-full" size="sm">View Group Chat</Button>
            </Link>
          </div>
        ) : status === "requested" ? (
          <div className="flex items-center justify-center gap-2 py-3 text-amber-600 font-medium text-sm bg-amber-50 dark:bg-amber-950/20 rounded-xl">
            <Clock className="h-4 w-4" />
            Request pending approval
          </div>
        ) : (
          <div className="space-y-3">
            <Button
              className="w-full gradient-brand text-white border-0"
              onClick={handleJoin}
              disabled={loading || isFull || trip.status === "COMPLETED"}
            >
              {loading
                ? "Processing…"
                : isFull
                  ? "Trip Full"
                  : trip.requiresApproval
                    ? "Request to Join"
                    : "Join Trip"}
            </Button>

            {!userId && (
              <p className="text-xs text-center text-muted-foreground">
                Sign in required to join trips
              </p>
            )}

            {trip.requiresApproval && !isFull && (
              <p className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1">
                <Clock className="h-3 w-3" />
                Organizer approval required
              </p>
            )}

            {error && (
              <p className="text-xs text-center text-destructive">{error}</p>
            )}
          </div>
        )}
      </div>

      {/* AI assistant — inline chat */}
      {showAI && userId ? (
        <TripAIChat
          userId={userId}
          tripId={trip.id}
          tripTitle={trip.title}
          destination={trip.destination}
          onClose={() => setShowAI(false)}
        />
      ) : (
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">Ask ANVESAH AI</span>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            Get details about this trip: what&apos;s included, pricing, who it&apos;s for, and more.
          </p>
          {userId ? (
            <Button
              variant="outline"
              size="sm"
              className="w-full border-primary/30 hover:bg-primary/10"
              onClick={() => setShowAI(true)}
            >
              <Sparkles className="h-3.5 w-3.5 mr-1.5 text-primary" />
              Ask AI about this trip
            </Button>
          ) : (
            <Link href={`/login?callbackUrl=/trips/${trip.id}`}>
              <Button variant="outline" size="sm" className="w-full border-primary/30 hover:bg-primary/10">
                <Sparkles className="h-3.5 w-3.5 mr-1.5 text-primary" />
                Sign in to ask AI
              </Button>
            </Link>
          )}
        </div>
      )}

      {/* Share */}
      <Button variant="ghost" size="sm" className="w-full" onClick={handleShare}>
        <Share2 className="h-4 w-4 mr-2" />
        Share trip
      </Button>
    </div>
  );
}
