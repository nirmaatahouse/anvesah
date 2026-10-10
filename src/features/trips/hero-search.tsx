"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, ArrowRight, CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";

export function HeroSearch() {
  const router = useRouter();
  const [destination, setDestination] = useState("");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [calendarOpen, setCalendarOpen] = useState(false);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (destination.trim()) params.set("destination", destination.trim());
    if (dateRange?.from) {
      params.set("startDate", format(dateRange.from, "yyyy-MM-dd"));
      if (dateRange.to && dateRange.to.getTime() !== dateRange.from.getTime()) {
        params.set("endDate", format(dateRange.to, "yyyy-MM-dd"));
      }
    }
    const qs = params.toString();
    router.push(qs ? `/discover?${qs}` : "/discover");
  };

  const dateLabel = dateRange?.from
    ? dateRange.to && dateRange.to.getTime() !== dateRange.from.getTime()
      ? `${format(dateRange.from, "MMM d")} – ${format(dateRange.to, "MMM d")}`
      : format(dateRange.from, "MMM d, yyyy")
    : null;

  return (
    <div className="glass rounded-2xl p-3 max-w-2xl mx-auto mb-8">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {/* Destination */}
        <div className="flex items-center gap-2 bg-white/5 rounded-xl px-4 py-3">
          <MapPin className="h-4 w-4 text-white/50 flex-shrink-0" />
          <input
            type="text"
            placeholder="Where to?"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="bg-transparent text-sm text-white placeholder:text-white/40 outline-none w-full"
          />
        </div>

        {/* Date picker */}
        <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
          <PopoverTrigger className="flex items-center gap-2 bg-white/5 rounded-xl px-4 py-3 w-full text-left">
            <CalendarIcon className="h-4 w-4 text-white/50 flex-shrink-0" />
            <span className={`text-sm ${dateLabel ? "text-white" : "text-white/40"}`}>
              {dateLabel ?? "When?"}
            </span>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="range"
              selected={dateRange}
              onSelect={(range) => {
                setDateRange(range);
                if (range?.from && range?.to && range.from.getTime() !== range.to.getTime()) {
                  setCalendarOpen(false);
                }
              }}
              numberOfMonths={1}
              disabled={{ before: new Date() }}
            />
            {dateRange?.from && (
              <div className="flex items-center justify-between px-3 pb-3 gap-2">
                <button
                  onClick={() => { setDateRange(undefined); }}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Clear
                </button>
                <button
                  onClick={() => setCalendarOpen(false)}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Done
                </button>
              </div>
            )}
          </PopoverContent>
        </Popover>

        {/* Search button */}
        <Button
          onClick={handleSearch}
          className="gradient-brand border-0 rounded-xl h-full text-sm font-semibold"
        >
          Search Trips
          <ArrowRight className="h-4 w-4 ml-1.5" />
        </Button>
      </div>
    </div>
  );
}
