"use client";

import { useState, useTransition, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Zap, Globe, EyeOff, Trash2, ChevronLeft, ChevronRight, Search, Loader2, ExternalLink } from "lucide-react";
import Link from "next/link";

interface Trip {
  id: string;
  title: string;
  destination: string;
  status: string;
  isFeatured: boolean;
  capacity: number;
  currentParticipants: number;
  createdAt: Date;
  createdBy: { name: string | null; email: string | null };
  _count: { members: number };
}

interface Props {
  trips: Trip[];
  total: number;
  page: number;
  limit: number;
  query: string;
  statusFilter: string;
}

const STATUS_COLORS: Record<string, string> = {
  PUBLISHED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  DRAFT: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  COMPLETED: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  CANCELLED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

function fmt(d: Date) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function TripsTable({ trips, total, page, limit, query, statusFilter }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(query);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, string>>({});

  const totalPages = Math.ceil(total / limit);

  const doSearch = () => {
    startTransition(() => {
      router.push(`/super-admin/trips?q=${encodeURIComponent(search)}&status=${statusFilter}&page=1`);
    });
  };

  const action = useCallback(async (tripId: string, act: string) => {
    if (act === "delete" && !confirm("Delete this trip permanently? This cannot be undone.")) return;
    setLoadingId(`${tripId}:${act}`);
    try {
      const res = await fetch(`/api/super-admin/trips/${tripId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: act }),
      });
      const data = await res.json() as { success?: boolean; message?: string; error?: string };
      setMessages((m) => ({ ...m, [tripId]: data.message ?? data.error ?? "Done" }));
      if (data.success) router.refresh();
    } finally {
      setLoadingId(null);
    }
  }, [router]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doSearch()}
            placeholder="Search title or destination…"
            className="pl-9"
          />
        </div>
        <Button variant="outline" onClick={doSearch} disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
        </Button>
        {["", "PUBLISHED", "DRAFT", "COMPLETED", "ARCHIVED"].map((s) => (
          <button
            key={s}
            onClick={() => router.push(`/super-admin/trips?q=${encodeURIComponent(query)}&status=${s}&page=1`)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              statusFilter === s
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border text-muted-foreground hover:bg-accent/50"
            }`}
          >
            {s || "All"}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Trip</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Organizer</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Members</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Created</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {trips.map((trip) => {
                const msg = messages[trip.id];
                const isLoading = (act: string) => loadingId === `${trip.id}:${act}`;

                return (
                  <tr key={trip.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-medium truncate max-w-[200px]">{trip.title}</p>
                            {trip.isFeatured && (
                              <Zap className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" aria-label="Featured" />
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{trip.destination}</p>
                        </div>
                        <Link href={`/trips/${trip.id}`} target="_blank" className="text-muted-foreground hover:text-foreground mt-0.5">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm">{trip.createdBy.name ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">{trip.createdBy.email}</p>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[trip.status] ?? "bg-muted text-muted-foreground"}`}>
                        {trip.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">
                      {trip._count.members} / {trip.capacity}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                      {fmt(trip.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1.5 items-end">
                        {msg && <p className="text-xs text-primary font-medium">{msg}</p>}

                        <div className="flex items-center gap-1">
                          {/* Publish / Unpublish */}
                          {trip.status === "DRAFT" ? (
                            <Button size="sm" variant="outline" className="h-7 text-xs px-2"
                              disabled={!!loadingId} onClick={() => action(trip.id, "publish")}>
                              {isLoading("publish") ? <Loader2 className="h-3 w-3 animate-spin" /> : (
                                <><Globe className="h-3 w-3 mr-1" />Publish</>
                              )}
                            </Button>
                          ) : trip.status === "PUBLISHED" ? (
                            <Button size="sm" variant="outline" className="h-7 text-xs px-2"
                              disabled={!!loadingId} onClick={() => action(trip.id, "unpublish")}>
                              {isLoading("unpublish") ? <Loader2 className="h-3 w-3 animate-spin" /> : (
                                <><EyeOff className="h-3 w-3 mr-1" />Unpublish</>
                              )}
                            </Button>
                          ) : null}

                          {/* Feature / Unfeature */}
                          {trip.isFeatured ? (
                            <Button size="sm" variant="outline" className="h-7 text-xs px-2"
                              disabled={!!loadingId} onClick={() => action(trip.id, "unfeature")}>
                              {isLoading("unfeature") ? <Loader2 className="h-3 w-3 animate-spin" /> : "Unfeature"}
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" className="h-7 text-xs px-2 border-amber-500/40 text-amber-600 hover:bg-amber-500/10"
                              disabled={!!loadingId} onClick={() => action(trip.id, "feature")}>
                              {isLoading("feature") ? <Loader2 className="h-3 w-3 animate-spin" /> : (
                                <><Zap className="h-3 w-3 mr-1" />Feature</>
                              )}
                            </Button>
                          )}

                          {/* Delete */}
                          <Button size="sm" variant="ghost" className="h-7 text-xs px-2 text-destructive"
                            disabled={!!loadingId} onClick={() => action(trip.id, "delete")}>
                            {isLoading("delete") ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                          </Button>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">
            Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1}
              onClick={() => router.push(`/super-admin/trips?q=${encodeURIComponent(query)}&status=${statusFilter}&page=${page - 1}`)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages}
              onClick={() => router.push(`/super-admin/trips?q=${encodeURIComponent(query)}&status=${statusFilter}&page=${page + 1}`)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
