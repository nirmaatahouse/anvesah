"use client";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ProfileTrips } from "@/features/profile/profile-trips";
import { ProfileMemories } from "@/features/profile/profile-memories";
import { ProfileReviews } from "@/features/profile/profile-reviews";
import { ProfileReviewsGiven } from "@/features/profile/profile-reviews-given";
import { Map, ImageIcon, Star, PenLine } from "lucide-react";
import type { TripWithMeta } from "@/types";

interface Memory {
  id: string;
  url: string;
  type: "IMAGE" | "VIDEO";
  caption: string | null;
  category: string | null;
  tags: string[];
  createdAt: string;
}

interface UserReview {
  id: string;
  overallRating: number;
  content: string;
  isVerified: boolean;
  isDemoted: boolean;
  createdAt: Date;
  author: {
    id: string;
    name: string | null;
    image: string | null;
    username: string | null;
  };
}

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
  trips: TripWithMeta[];
  userName: string;
  userId: string;
  isOwnProfile: boolean;
  memories: Memory[];
  isPro: boolean;
  imageCount: number;
  reviews: UserReview[];
  ownerIsPro: boolean;
  viewerIsPro: boolean;
  averageRating: number | null;
  reviewCount: number;
  givenReviews: GivenReview[];
}

export function ProfileTabs({
  trips,
  userName,
  userId,
  isOwnProfile,
  memories,
  isPro,
  imageCount,
  reviews,
  ownerIsPro,
  viewerIsPro,
  averageRating,
  reviewCount,
  givenReviews,
}: Props) {
  return (
    <Tabs defaultValue="trips" className="mt-6">
      <TabsList className="w-full sm:w-auto">
        <TabsTrigger value="trips" className="gap-1.5">
          <Map className="h-4 w-4" />
          Trips
          {trips.length > 0 && (
            <span className="ml-1 text-xs text-muted-foreground">({trips.length})</span>
          )}
        </TabsTrigger>
        <TabsTrigger value="memories" className="gap-1.5">
          <ImageIcon className="h-4 w-4" />
          Memories
          {memories.length > 0 && (
            <span className="ml-1 text-xs text-muted-foreground">({memories.length})</span>
          )}
        </TabsTrigger>
        <TabsTrigger value="reviews" className="gap-1.5">
          <Star className="h-4 w-4" />
          Reviews
          {reviewCount > 0 && (
            <span className="ml-1 text-xs text-muted-foreground">({reviewCount})</span>
          )}
        </TabsTrigger>
        {isOwnProfile && (
          <TabsTrigger value="given" className="gap-1.5">
            <PenLine className="h-4 w-4" />
            Written
            {givenReviews.length > 0 && (
              <span className="ml-1 text-xs text-muted-foreground">({givenReviews.length})</span>
            )}
          </TabsTrigger>
        )}
      </TabsList>

      <TabsContent value="trips" className="mt-6">
        <ProfileTrips trips={trips} userName={userName} />
      </TabsContent>

      <TabsContent value="memories" className="mt-6">
        <ProfileMemories
          userId={userId}
          isOwnProfile={isOwnProfile}
          initialMemories={memories}
          isPro={isPro}
          imageCount={imageCount}
        />
      </TabsContent>

      <TabsContent value="reviews" className="mt-6">
        <ProfileReviews
          reviews={reviews}
          averageRating={averageRating}
          reviewCount={reviewCount}
          isOwnProfile={isOwnProfile}
          ownerIsPro={ownerIsPro}
          viewerIsPro={viewerIsPro}
        />
      </TabsContent>

      {isOwnProfile && (
        <TabsContent value="given" className="mt-6">
          <ProfileReviewsGiven initialReviews={givenReviews} />
        </TabsContent>
      )}
    </Tabs>
  );
}
