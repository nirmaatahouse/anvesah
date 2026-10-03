import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { MapPin, Star, Globe, Backpack, Calendar, Settings } from "lucide-react";
import { initials, formatDate } from "@/lib/utils";
import Link from "next/link";

interface UserProfile {
  id: string;
  name: string | null;
  image: string | null;
  username: string | null;
  bio: string | null;
  location: string | null;
  languages: string[];
  travelStyles: string[];
  tripsCompleted: number;
  reviewCount: number;
  averageRating: { toString(): string } | null;
  createdAt: Date;
}

export function ProfileHeader({
  user,
  isOwnProfile,
}: {
  user: UserProfile;
  isOwnProfile: boolean;
}) {
  return (
    <div className="bg-card border border-border rounded-2xl p-6 mb-8">
      <div className="flex flex-col sm:flex-row gap-5 items-start">
        <Avatar className="h-20 w-20 flex-shrink-0">
          <AvatarImage src={user.image ?? undefined} />
          <AvatarFallback className="gradient-brand text-white text-2xl">
            {initials(user.name ?? "?")}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h1 className="text-xl font-bold">{user.name}</h1>
              {user.username && (
                <p className="text-sm text-muted-foreground">@{user.username}</p>
              )}
            </div>
            {isOwnProfile && (
              <Link href="/settings/profile">
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-1.5" />
                  Edit Profile
                </Button>
              </Link>
            )}
          </div>

          {user.bio && (
            <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{user.bio}</p>
          )}

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-3 text-sm text-muted-foreground">
            {user.location && (
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />{user.location}
              </span>
            )}
            {user.languages.length > 0 && (
              <span className="flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5" />{user.languages.join(", ")}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Joined {formatDate(user.createdAt)}
            </span>
          </div>
        </div>
      </div>

      <Separator className="my-5" />

      <div className="flex flex-wrap gap-6">
        <div className="text-center">
          <p className="text-2xl font-bold">{user.tripsCompleted}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1 justify-center mt-0.5">
            <Backpack className="h-3 w-3" /> Trips
          </p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold">{user.reviewCount}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Reviews</p>
        </div>
        {user.averageRating != null && Number(user.averageRating) > 0 && (
          <div className="text-center">
            <p className="text-2xl font-bold flex items-center gap-1 justify-center">
              <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
              {Number(user.averageRating).toFixed(1)}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">Avg rating</p>
          </div>
        )}
      </div>

      {user.travelStyles.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-4">
          {user.travelStyles.map((s) => (
            <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
          ))}
        </div>
      )}
    </div>
  );
}
