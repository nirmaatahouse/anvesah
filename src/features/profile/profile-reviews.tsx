"use client";

import { useState, useCallback } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, MessageSquare, ChevronDown, ChevronUp, Crown, Lock } from "lucide-react";
import { initials } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";

interface ReviewAuthor {
  id: string;
  name: string | null;
  image: string | null;
  username: string | null;
}

interface UserReview {
  id: string;
  overallRating: number;
  content: string;
  isVerified: boolean;
  isDemoted: boolean;
  createdAt: Date;
  author: ReviewAuthor;
}

interface Props {
  reviews: UserReview[];
  averageRating: number | null;
  reviewCount: number;
  isOwnProfile: boolean;
  ownerIsPro: boolean;
  viewerIsPro: boolean;
}

function StarRow({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  const sz = size === "md" ? "h-4 w-4" : "h-3 w-3";
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`${sz} ${i < Math.round(rating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`}
        />
      ))}
    </div>
  );
}

export function ProfileReviews({
  reviews: initialReviews,
  averageRating,
  reviewCount,
  isOwnProfile,
  ownerIsPro,
  viewerIsPro,
}: Props) {
  const [reviews, setReviews] = useState<UserReview[]>(initialReviews);
  const [demoting, setDemoting] = useState<string | null>(null);

  const toggleDemote = useCallback(async (reviewId: string, currentDemoted: boolean) => {
    setDemoting(reviewId);
    try {
      const res = await fetch(`/api/reviews?id=${reviewId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demote: !currentDemoted }),
      });
      if (!res.ok) return;

      setReviews((prev) => {
        const updated = prev.map((r) =>
          r.id === reviewId ? { ...r, isDemoted: !currentDemoted } : r
        );
        // Re-sort: non-demoted first
        return [...updated].sort((a, b) => {
          if (a.isDemoted !== b.isDemoted) return a.isDemoted ? 1 : -1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
      });
    } finally {
      setDemoting(null);
    }
  }, []);

  // Whether this viewer can see the upgrade prompt
  const canDemote = isOwnProfile && ownerIsPro;

  return (
    <div className="mt-8">
      <div className="flex items-center gap-3 mb-4">
        <h2 className="text-lg font-semibold">Reviews</h2>
        {averageRating != null && reviewCount > 0 && (
          <div className="flex items-center gap-1.5">
            <StarRow rating={averageRating} size="md" />
            <span className="text-sm font-semibold">{averageRating.toFixed(1)}</span>
            <span className="text-sm text-muted-foreground">({reviewCount})</span>
          </div>
        )}
        {isOwnProfile && ownerIsPro && (
          <Badge variant="secondary" className="text-xs gap-1 ml-auto">
            <Crown className="h-3 w-3 text-amber-500" />
            Pro controls active
          </Badge>
        )}
        {isOwnProfile && !ownerIsPro && (
          <Link
            href="/settings/billing"
            className="ml-auto text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 underline underline-offset-2"
          >
            <Crown className="h-3 w-3 text-amber-500" />
            Upgrade to manage reviews
          </Link>
        )}
      </div>

      {reviews.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 border border-dashed border-border rounded-xl text-muted-foreground gap-2">
          <MessageSquare className="h-8 w-8" />
          <p className="text-sm">No reviews yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => {
            // Blur for free viewers on demoted reviews (never blur own profile)
            const isBlurred = review.isDemoted && !viewerIsPro && !isOwnProfile;
            const isDemotedOwnerView = review.isDemoted && isOwnProfile;

            return (
              <div
                key={review.id}
                className={`relative rounded-xl p-4 border transition-all ${
                  isDemotedOwnerView
                    ? "bg-muted/20 border-border/30 opacity-70"
                    : "bg-muted/30 border-border/50"
                }`}
              >
                {/* Blur overlay for free viewers */}
                {isBlurred && (
                  <div className="absolute inset-0 rounded-xl backdrop-blur-sm bg-background/40 z-10 flex flex-col items-center justify-center gap-2">
                    <Lock className="h-5 w-5 text-muted-foreground" />
                    <p className="text-xs font-medium text-muted-foreground">Pro members can view this review</p>
                    <Button size="sm" className="h-7 text-xs gradient-brand text-white border-0" asChild>
                      <Link href="/settings/billing">
                        <Crown className="h-3 w-3 mr-1" />
                        Upgrade to Pro
                      </Link>
                    </Button>
                  </div>
                )}

                <div className={`flex items-start gap-3 ${isBlurred ? "select-none pointer-events-none" : ""}`}>
                  <Avatar className="h-9 w-9 flex-shrink-0">
                    <AvatarImage src={review.author.image ?? undefined} />
                    <AvatarFallback className="gradient-brand text-white text-xs">
                      {initials(review.author.name ?? "?")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-medium">{review.author.name}</p>
                          {review.isVerified && (
                            <Badge variant="secondary" className="text-xs py-0 h-4">Verified</Badge>
                          )}
                          {isDemotedOwnerView && (
                            <Badge variant="outline" className="text-xs py-0 h-4 text-muted-foreground border-muted-foreground/30">
                              Demoted
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <StarRow rating={review.overallRating} />
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>

                      {/* Demote / Restore button — only for Pro profile owner */}
                      {canDemote && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground flex-shrink-0"
                          disabled={demoting === review.id}
                          onClick={() => toggleDemote(review.id, review.isDemoted)}
                          title={review.isDemoted ? "Restore this review to its original position" : "Push this review to the bottom"}
                        >
                          {review.isDemoted ? (
                            <><ChevronUp className="h-3.5 w-3.5 mr-1" />Restore</>
                          ) : (
                            <><ChevronDown className="h-3.5 w-3.5 mr-1" />Demote</>
                          )}
                        </Button>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{review.content}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
