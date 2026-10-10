import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Star, MessageSquare } from "lucide-react";
import { initials } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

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
  createdAt: Date;
  author: ReviewAuthor;
}

interface Props {
  reviews: UserReview[];
  averageRating: number | null;
  reviewCount: number;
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

export function ProfileReviews({ reviews, averageRating, reviewCount }: Props) {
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
      </div>

      {reviews.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 border border-dashed border-border rounded-xl text-muted-foreground gap-2">
          <MessageSquare className="h-8 w-8" />
          <p className="text-sm">No reviews yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="bg-muted/30 rounded-xl p-4 border border-border/50">
              <div className="flex items-start gap-3">
                <Avatar className="h-9 w-9 flex-shrink-0">
                  <AvatarImage src={review.author.image ?? undefined} />
                  <AvatarFallback className="gradient-brand text-white text-xs">
                    {initials(review.author.name ?? "?")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{review.author.name}</p>
                      {review.isVerified && (
                        <Badge variant="secondary" className="text-xs py-0 h-4">Verified</Badge>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <StarRow rating={review.overallRating} />
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{review.content}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
