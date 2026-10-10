"use client";

import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { geocode, type GeoResult } from "@/lib/geocode";

interface Props {
  destination: string;
  zoom?: number;
  height?: string;
  className?: string;
}

// Lazy-load Leaflet only on client — it requires window
let LeafletMap: React.ComponentType<{ geo: GeoResult; zoom: number; height: string }> | null = null;

function MapInner({ geo, zoom, height }: { geo: GeoResult; zoom: number; height: string }) {
  const [Map, setMap] = useState<typeof LeafletMap>(null);

  useEffect(() => {
    if (LeafletMap) { setMap(() => LeafletMap); return; }
    // Dynamic import keeps Leaflet out of the SSR bundle
    Promise.all([
      import("react-leaflet"),
      import("leaflet"),
      import("leaflet/dist/leaflet.css" as string),
    ]).then(([rl, L]) => {
      // Fix Leaflet's broken default icon paths under bundlers
      const iconDefault = L.default.Icon.Default.prototype as unknown as { _getIconUrl?: unknown };
      delete iconDefault._getIconUrl;
      L.default.Icon.Default.mergeOptions({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const { MapContainer, TileLayer, Marker, Popup } = rl;
      const Comp: React.ComponentType<{ geo: GeoResult; zoom: number; height: string }> = ({ geo, zoom, height }) => (
        <MapContainer
          center={[geo.lat, geo.lng]}
          zoom={zoom}
          style={{ height, width: "100%" }}
          scrollWheelZoom={false}
          className="rounded-xl z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[geo.lat, geo.lng]}>
            <Popup>{geo.displayName}</Popup>
          </Marker>
        </MapContainer>
      );
      LeafletMap = Comp;
      setMap(() => Comp);
    });
  }, []);

  if (!Map) return <div style={{ height }} className="rounded-xl bg-muted animate-pulse" />;
  return <Map geo={geo} zoom={zoom} height={height} />;
}

export function DestinationMap({ destination, zoom = 10, height = "280px", className }: Props) {
  const [geo, setGeo] = useState<GeoResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    geocode(destination).then((result) => {
      setGeo(result);
      setLoading(false);
    });
  }, [destination]);

  if (loading) return <div style={{ height }} className={`rounded-xl bg-muted animate-pulse ${className ?? ""}`} />;

  if (!geo) {
    return (
      <div style={{ height }} className={`rounded-xl bg-muted/50 border border-border flex flex-col items-center justify-center gap-2 text-muted-foreground ${className ?? ""}`}>
        <MapPin className="h-5 w-5" />
        <p className="text-sm">Location not found for &quot;{destination}&quot;</p>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-xl border border-border ${className ?? ""}`}>
      <MapInner geo={geo} zoom={zoom} height={height} />
    </div>
  );
}
