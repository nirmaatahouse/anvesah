import { Metadata } from "next";
import { prisma } from "@/db/prisma/client";
import { FlagsClient } from "./flags-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Feature Flags | Super Admin" };

const DEFAULT_FLAGS = [
  { key: "monetization_enabled", description: "Master payment switch — controls seat fees, boosts, and subscriptions. AI limits are always enforced.", defaultEnabled: false },
  { key: "ai_global_enabled", description: "Master AI switch — affects all AI features platform-wide", defaultEnabled: true },
  { key: "ai_consumer_enabled", description: "AI assistant for regular travelers on the consumer app", defaultEnabled: true },
  { key: "ai_whitelabel_enabled", description: "AI assistant for white-label tenant apps", defaultEnabled: true },
  { key: "trip_reviews_enabled", description: "Allow users to leave reviews on trips", defaultEnabled: true },
  { key: "trip_matching_enabled", description: "Show AI-powered traveler matching suggestions", defaultEnabled: true },
  { key: "featured_listings_enabled", description: "Show featured trips on discover and homepage", defaultEnabled: true },
];

export default async function FlagsPage() {
  const existingFlags = await prisma.featureFlag.findMany({
    select: { key: true, enabled: true, description: true },
  });

  const flagMap = Object.fromEntries(existingFlags.map((f) => [f.key, f.enabled]));

  const flags = DEFAULT_FLAGS.map((f) => ({
    ...f,
    enabled: flagMap[f.key] ?? f.defaultEnabled,
  }));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Feature Flags</h1>
        <p className="text-muted-foreground text-sm mt-1">Toggle platform features on or off.</p>
      </div>
      <FlagsClient flags={flags} />
    </div>
  );
}
