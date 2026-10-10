"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { LayoutGrid, Map } from "lucide-react";

export function ViewToggle({ current }: { current: "list" | "map" }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const setView = (view: "list" | "map") => {
    const params = new URLSearchParams(searchParams.toString());
    if (view === "list") params.delete("view");
    else params.set("view", "map");
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="flex items-center gap-1 border border-border rounded-lg p-0.5">
      <Button
        variant={current === "list" ? "default" : "ghost"}
        size="sm"
        className="h-7 gap-1.5 text-xs"
        onClick={() => setView("list")}
      >
        <LayoutGrid className="size-3" />
        List
      </Button>
      <Button
        variant={current === "map" ? "default" : "ghost"}
        size="sm"
        className="h-7 gap-1.5 text-xs"
        onClick={() => setView("map")}
      >
        <Map className="size-3" />
        Map
      </Button>
    </div>
  );
}
