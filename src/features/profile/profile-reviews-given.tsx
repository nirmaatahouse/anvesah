"use client";

import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, PenLine, Trash2 } from "lucide-react";
import { initials } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";

interface GivenReview {
  id: string;
  overallRating: number;
  content: string;
  isVerified: boolean;
  entityType: string;
  entityId: string;
  createdAt: Date;
  trip: { id: string; title: string; destination: string } | null;
}

interface Props {
  initialReviews: GivenReview[];
}

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${i < Math.round(rating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`}
        />
      ))}
    </div>
  );
}

export function ProfileReviewsGiven({ initialReviews }: Props) {
  const [reviews, setReviews] = useState(initialReviews);
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      const res = await fetch(`/api/reviews?id=${id}`, { method: "DELETE" });
      if (res.ok) setReviews((prev) => prev.filter((r) => r.id !== id));
    } finally {
      setDeleting(null);
    }
  };

  if (reviews.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 border border-dashed border-border rounded-xl text-muted-foreground gap-2">
        <PenLine className="h-8 w-8" />
        <p className="text-sm">You haven&apos;t written any reviews yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <div key={review.id} className="bg-muted/30 rounded-xl p-4 border border-border/50">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              {review.trip ? (
                <Link
                  href={`/trips/${review.trip.id}`}
                  className="font-medium text-sm hover:text-primary transition-colors line-clamp-1"
                >
                  {review.trip.title}
                </Link>
              ) : (
                <p className="font-medium text-sm text-muted-foreground capitalize">
                  {review.entityType.toLowerCase()} review
                </p>
              )}
              {review.trip && (
                <p className="text-xs text-muted-foreground mt-0.5">{review.trip.destination}</p>
              )}
              <div className="flex items-center gap-2 mt-1.5">
                <StarRow rating={review.overallRating} />
                {review.isVerified && (
                  <Badge variant="secondary" className="text-xs py-0 h-4">Verified</Badge>
                )}
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{review.content}</p>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-destructive flex-shrink-0"
              disabled={deleting === review.id}
              onClick={() => handleDelete(review.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
