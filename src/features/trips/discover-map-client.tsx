"use client";

import dynamic from "next/dynamic";
import type { TripWithMeta } from "@/types";

const DiscoverMapInner = dynamic(
  () => import("@/features/trips/discover-map").then((m) => m.DiscoverMap),
  { ssr: false, loading: () => <div className="h-[520px] rounded-xl bg-muted animate-pulse" /> }
);

export function DiscoverMapClient({ trips }: { trips: TripWithMeta[] }) {
  return <DiscoverMapInner trips={trips} />;
}
