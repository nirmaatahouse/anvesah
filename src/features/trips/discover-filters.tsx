"use client";

import { useRouter, usePathname } from "next/navigation";
import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import type { TripSearchParams } from "@/types";

const TRAVEL_STYLES = ["Adventure", "Relaxed", "Cultural", "Photography", "Food", "Nature", "Backpacking", "Luxury"];

interface DiscoverFiltersProps {
  initialParams: TripSearchParams;
}

export function DiscoverFilters({ initialParams }: DiscoverFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();

  const updateFilter = useCallback(
    (key: string, value: string | string[] | undefined) => {
      const params = new URLSearchParams();

      if (initialParams.destination) params.set("destination", initialParams.destination);
      if (initialParams.budgetMin) params.set("budgetMin", String(initialParams.budgetMin));
      if (initialParams.budgetMax) params.set("budgetMax", String(initialParams.budgetMax));
      if (initialParams.travelStyles?.length) {
        for (const s of initialParams.travelStyles) params.append("travelStyles", s);
      }

      if (key !== "clear") {
        if (Array.isArray(value)) {
          params.delete(key);
          for (const v of value) params.append(key, v);
        } else if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      }

      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, initialParams]
  );

  const toggleStyle = (style: string) => {
    const current = initialParams.travelStyles ?? [];
    const next = current.includes(style)
      ? current.filter((s) => s !== style)
      : [...current, style];
    updateFilter("travelStyles", next);
  };

  return (
    <div className="space-y-6 p-4 rounded-2xl border border-border bg-card">
      <div>
        <h3 className="font-semibold text-sm mb-3">Destination</h3>
        <Input
          placeholder="e.g. Ladakh, Vietnam…"
          defaultValue={initialParams.destination ?? ""}
          onBlur={(e) => updateFilter("destination", e.target.value || undefined)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              updateFilter("destination", (e.target as HTMLInputElement).value || undefined);
            }
          }}
        />
      </div>

      <Separator />

      <div>
        <h3 className="font-semibold text-sm mb-3">Budget (₹)</h3>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Min</Label>
            <Input
              type="number"
              placeholder="0"
              defaultValue={initialParams.budgetMin ?? ""}
              onBlur={(e) => updateFilter("budgetMin", e.target.value || undefined)}
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Max</Label>
            <Input
              type="number"
              placeholder="Any"
              defaultValue={initialParams.budgetMax ?? ""}
              onBlur={(e) => updateFilter("budgetMax", e.target.value || undefined)}
            />
          </div>
        </div>
      </div>

      <Separator />

      <div>
        <h3 className="font-semibold text-sm mb-3">Travel Style</h3>
        <div className="space-y-2">
          {TRAVEL_STYLES.map((style) => (
            <div key={style} className="flex items-center gap-2.5">
              <Checkbox
                id={`style-${style}`}
                checked={initialParams.travelStyles?.includes(style) ?? false}
                onCheckedChange={() => toggleStyle(style)}
              />
              <Label htmlFor={`style-${style}`} className="text-sm cursor-pointer">
                {style}
              </Label>
            </div>
          ))}
        </div>
      </div>

      {(initialParams.destination ||
        initialParams.budgetMin ||
        initialParams.budgetMax ||
        initialParams.travelStyles?.length) && (
        <>
          <Separator />
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => router.push(pathname)}
          >
            Clear filters
          </Button>
        </>
      )}
    </div>
  );
}
