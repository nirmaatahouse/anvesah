"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowUpDown, CalendarDays, IndianRupee } from "lucide-react";

interface SortToggleProps {
  currentSort?: "date" | "price";
  hasDateFilter: boolean;
}

export function SortToggle({ currentSort, hasDateFilter }: SortToggleProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const setSort = (sort: "date" | "price" | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (sort) {
      params.set("sortBy", sort);
    } else {
      params.delete("sortBy");
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  const effectiveSort = currentSort ?? (hasDateFilter ? "date" : undefined);

  return (
    <div className="flex items-center gap-2">
      <ArrowUpDown className="size-3.5 text-muted-foreground" />
      <span className="text-sm text-muted-foreground">Sort:</span>
      <div className="flex gap-1">
        <Button
          variant={effectiveSort === "date" || (!currentSort && hasDateFilter) ? "default" : "outline"}
          size="sm"
          className="h-7 gap-1.5 text-xs"
          onClick={() => setSort(hasDateFilter ? undefined : "date")}
        >
          <CalendarDays className="size-3" />
          {hasDateFilter ? "Closest dates" : "Date"}
        </Button>
        <Button
          variant={currentSort === "price" ? "default" : "outline"}
          size="sm"
          className="h-7 gap-1.5 text-xs"
          onClick={() => setSort(currentSort === "price" ? undefined : "price")}
        >
          <IndianRupee className="size-3" />
          Price
        </Button>
      </div>
    </div>
  );
}
