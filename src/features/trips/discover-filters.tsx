"use client";

import { useRouter, usePathname } from "next/navigation";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, X } from "lucide-react";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";
import type { TripSearchParams } from "@/types";

const TRAVEL_STYLES = ["Adventure", "Relaxed", "Cultural", "Photography", "Food", "Nature", "Backpacking", "Luxury"];

interface DiscoverFiltersProps {
  initialParams: TripSearchParams;
}

export function DiscoverFilters({ initialParams }: DiscoverFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(
    initialParams.startDate
      ? { from: initialParams.startDate, to: initialParams.endDate }
      : undefined
  );

  const buildParams = useCallback(
    (overrides: Record<string, string | string[] | undefined>) => {
      const params = new URLSearchParams();

      const merged = {
        destination: initialParams.destination,
        startDate: initialParams.startDate ? format(initialParams.startDate, "yyyy-MM-dd") : undefined,
        endDate: initialParams.endDate ? format(initialParams.endDate, "yyyy-MM-dd") : undefined,
        budgetMin: initialParams.budgetMin !== undefined ? String(initialParams.budgetMin) : undefined,
        budgetMax: initialParams.budgetMax !== undefined ? String(initialParams.budgetMax) : undefined,
        travelStyles: initialParams.travelStyles,
        ...overrides,
      };

      if (merged.destination) params.set("destination", merged.destination as string);
      if (merged.startDate) params.set("startDate", merged.startDate as string);
      if (merged.endDate) params.set("endDate", merged.endDate as string);
      if (merged.budgetMin) params.set("budgetMin", merged.budgetMin as string);
      if (merged.budgetMax) params.set("budgetMax", merged.budgetMax as string);
      if (Array.isArray(merged.travelStyles)) {
        for (const s of merged.travelStyles) params.append("travelStyles", s);
      }

      return params.toString();
    },
    [initialParams]
  );

  const updateFilter = useCallback(
    (key: string, value: string | string[] | undefined) => {
      if (key === "clear") {
        router.push(pathname);
        return;
      }
      router.push(`${pathname}?${buildParams({ [key]: value })}`);
    },
    [router, pathname, buildParams]
  );

  const handleDateSelect = (range: DateRange | undefined) => {
    setDateRange(range);
    if (!range?.from) {
      router.push(`${pathname}?${buildParams({ startDate: undefined, endDate: undefined })}`);
      setCalendarOpen(false);
      return;
    }
    const startDate = format(range.from, "yyyy-MM-dd");
    const endDate = range.to && range.to.getTime() !== range.from.getTime()
      ? format(range.to, "yyyy-MM-dd")
      : undefined;
    router.push(`${pathname}?${buildParams({ startDate, endDate })}`);
    if (range?.from && range?.to && range.from.getTime() !== range.to.getTime()) {
      setCalendarOpen(false);
    }
  };

  const clearDates = () => {
    setDateRange(undefined);
    router.push(`${pathname}?${buildParams({ startDate: undefined, endDate: undefined })}`);
  };

  const toggleStyle = (style: string) => {
    const current = initialParams.travelStyles ?? [];
    const next = current.includes(style)
      ? current.filter((s) => s !== style)
      : [...current, style];
    updateFilter("travelStyles", next);
  };

  const hasAnyFilter =
    initialParams.destination ||
    initialParams.budgetMin !== undefined ||
    initialParams.budgetMax !== undefined ||
    initialParams.travelStyles?.length ||
    initialParams.startDate;

  const dateLabel = dateRange?.from
    ? dateRange.to && dateRange.to.getTime() !== dateRange.from.getTime()
      ? `${format(dateRange.from, "MMM d")} – ${format(dateRange.to, "MMM d, yyyy")}`
      : format(dateRange.from, "MMM d, yyyy")
    : "Select dates";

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
        <h3 className="font-semibold text-sm mb-3">Dates</h3>
        <div className="space-y-2">
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger className="inline-flex w-full items-center justify-start gap-2 rounded-md border border-border bg-background px-2.5 py-1.5 text-[0.8rem] font-normal transition-colors hover:bg-muted">
              <CalendarIcon className="size-3.5 text-muted-foreground" />
              <span className={dateRange?.from ? "" : "text-muted-foreground"}>
                {dateLabel}
              </span>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="range"
                selected={dateRange}
                onSelect={handleDateSelect}
                numberOfMonths={1}
                disabled={{ before: new Date() }}
              />
            </PopoverContent>
          </Popover>
          {dateRange?.from && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full h-7 text-xs text-muted-foreground gap-1"
              onClick={clearDates}
            >
              <X className="size-3" />
              Clear dates
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Pick one date or a range to find trips covering those days.
        </p>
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

      {hasAnyFilter && (
        <>
          <Separator />
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => updateFilter("clear", undefined)}
          >
            Clear all filters
          </Button>
        </>
      )}
    </div>
  );
}
