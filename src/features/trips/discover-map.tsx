"use client";

import { useEffect, useRef, useState } from "react";
import { geocode, type GeoResult } from "@/lib/geocode";
import type { TripWithMeta } from "@/types";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";

interface Props {
  trips: TripWithMeta[];
}

type TripWithCoords = TripWithMeta & { geo: GeoResult };

// Singleton flag so we only import Leaflet once
let leafletReady = false;

export function DiscoverMap({ trips }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "empty">("loading");

  useEffect(() => {
    if (!mapRef.current) return;
    let destroyed = false;

    async function init() {
      const [rl, L] = await Promise.all([
        import("react-leaflet"),
        import("leaflet"),
        import("leaflet/dist/leaflet.css" as string),
      ]);

      if (!leafletReady) {
        const iconProto = L.default.Icon.Default.prototype as unknown as { _getIconUrl?: unknown };
        delete iconProto._getIconUrl;
        L.default.Icon.Default.mergeOptions({
          iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
          iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
          shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        });
        leafletReady = true;
      }

      // Geocode unique destinations (deduplicate)
      const unique = [...new Set(trips.map((t) => t.destination))];
      const geoMap = new Map<string, GeoResult | null>();

      await Promise.all(
        unique.map(async (dest) => {
          const result = await geocode(dest);
          geoMap.set(dest, result);
        })
      );

      if (destroyed) return;

      const withCoords: TripWithCoords[] = trips
        .map((t) => ({ ...t, geo: geoMap.get(t.destination)! }))
        .filter((t) => t.geo != null);

      if (withCoords.length === 0) { setStatus("empty"); return; }

      // Render map imperatively (avoids SSR issues with react-leaflet in dynamic context)
      const { renderToStaticMarkup } = await import("react-dom/server");
      const container = mapRef.current!;
      container.innerHTML = "";

      const bounds = L.default.latLngBounds(withCoords.map((t) => [t.geo.lat, t.geo.lng]));
      const map = L.default.map(container).fitBounds(bounds, { padding: [40, 40], maxZoom: 8 });

      L.default.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      withCoords.forEach((trip) => {
        const popup = `
          <div style="min-width:180px">
            <p style="font-weight:600;font-size:13px;margin:0 0 2px">${trip.title}</p>
            <p style="color:#666;font-size:12px;margin:0 0 6px">${trip.destination}</p>
            ${trip.priceMin ? `<p style="font-size:12px;margin:0 0 6px">from ${formatCurrency(Number(trip.priceMin), trip.currency, true)}</p>` : ""}
            <a href="/trips/${trip.id}" style="font-size:12px;color:#7c3aed;font-weight:500">View trip →</a>
          </div>
        `;
        L.default.marker([trip.geo.lat, trip.geo.lng]).addTo(map).bindPopup(popup);
      });

      setStatus("ready");
    }

    init();
    return () => { destroyed = true; };
  }, [trips]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-border" style={{ height: "520px" }}>
      <div ref={mapRef} className="w-full h-full z-0" />
      {status === "loading" && (
        <div className="absolute inset-0 bg-muted animate-pulse flex items-center justify-center text-sm text-muted-foreground">
          Loading map…
        </div>
      )}
      {status === "empty" && (
        <div className="absolute inset-0 bg-muted/50 flex items-center justify-center text-sm text-muted-foreground">
          No locations found for current trips
        </div>
      )}
    </div>
  );
}
