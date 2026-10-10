"use client";

import { useState, useTransition, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Crown, Zap, Ban, CheckCircle, ChevronLeft, ChevronRight, Search, Loader2, UserX, UserCheck } from "lucide-react";
import { initials } from "@/lib/utils";

interface User {
  id: string;
  name: string | null;
  email: string | null;
  username: string | null;
  image: string | null;
  role: string;
  isActive: boolean;
  isBanned: boolean;
  aiCredits: number;
  createdAt: Date;
  _count: { createdTrips: number };
  subscriptions: { plan: string; currentPeriodEnd: Date }[];
}

interface Props {
  users: User[];
  total: number;
  page: number;
  limit: number;
  query: string;
}

const PLAN_LABELS: Record<string, string> = {
  TRAVELER_PLUS: "Pro",
  STARTER: "Starter",
  GROWTH: "Growth",
  BUSINESS: "Business",
  ENTERPRISE: "Enterprise",
};

function fmt(d: Date) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function UsersTable({ users, total, page, limit, query }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(query);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [creditInputs, setCreditInputs] = useState<Record<string, string>>({});
  const [proDays, setProDays] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});

  const totalPages = Math.ceil(total / limit);

  const doSearch = () => {
    startTransition(() => {
      router.push(`/super-admin/users?q=${encodeURIComponent(search)}&page=1`);
    });
  };

  const action = useCallback(async (userId: string, body: object) => {
    setLoadingId(userId);
    try {
      const res = await fetch(`/api/super-admin/users/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json() as { success?: boolean; message?: string; error?: string };
      setMessages((m) => ({ ...m, [userId]: data.message ?? data.error ?? "Done" }));
      if (data.success) router.refresh();
    } finally {
      setLoadingId(null);
    }
  }, [router]);

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doSearch()}
            placeholder="Search by name, email, username…"
            className="pl-9"
          />
        </div>
        <Button variant="outline" onClick={doSearch} disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">User</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Trips</th>
                <th className="text-center px-4 py-3 font-medium text-muted-foreground">Credits</th>
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Joined</th>
                <th className="text-right px-4 py-3 font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((user) => {
                const activeSub = user.subscriptions[0];
                const isLoading = loadingId === user.id;
                const msg = messages[user.id];

                return (
                  <tr key={user.id} className={`transition-colors ${!user.isActive ? "bg-muted/30" : "hover:bg-muted/20"}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8 flex-shrink-0">
                          <AvatarImage src={user.image ?? undefined} />
                          <AvatarFallback className="text-xs gradient-brand text-white">
                            {initials(user.name ?? user.email ?? "?")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-medium truncate">{user.name ?? "—"}</p>
                          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                          {user.username && (
                            <p className="text-xs text-muted-foreground">@{user.username}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        <Badge variant={user.role === "SUPER_ADMIN" ? "default" : "secondary"} className="text-xs">
                          {user.role}
                        </Badge>
                        {activeSub && (
                          <div className="flex items-center gap-1">
                            <Crown className="h-3 w-3 text-amber-500" />
                            <span className="text-xs text-amber-600 font-medium">
                              {PLAN_LABELS[activeSub.plan] ?? activeSub.plan}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              until {fmt(activeSub.currentPeriodEnd)}
                            </span>
                          </div>
                        )}
                        {user.isBanned && (
                          <Badge variant="destructive" className="text-xs">Banned</Badge>
                        )}
                        {!user.isActive && (
                          <Badge variant="outline" className="text-xs text-muted-foreground border-muted-foreground/30">
                            Login Disabled
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">{user._count.createdTrips}</td>
                    <td className="px-4 py-3 text-center tabular-nums">
                      <span className="flex items-center justify-center gap-1">
                        <Zap className="h-3.5 w-3.5 text-primary" />
                        {user.aiCredits}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                      {fmt(user.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-2 items-end">
                        {msg && (
                          <p className="text-xs text-primary font-medium">{msg}</p>
                        )}

                        {/* Grant Pro / Subscription */}
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="number"
                            min={1}
                            max={365}
                            placeholder="30"
                            value={proDays[user.id] ?? ""}
                            onChange={(e) => setProDays((p) => ({ ...p, [user.id]: e.target.value }))}
                            className="h-7 w-16 text-xs px-2"
                          />
                          <span className="text-xs text-muted-foreground">days</span>
                          {activeSub ? (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs px-2 text-destructive border-destructive/30"
                              disabled={isLoading}
                              onClick={() => action(user.id, { action: "revoke-pro" })}
                            >
                              {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : "Revoke"}
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs px-2 border-amber-500/40 text-amber-600 hover:bg-amber-500/10"
                              disabled={isLoading}
                              onClick={() => action(user.id, {
                                action: "grant-pro",
                                days: Number(proDays[user.id] ?? 30) || 30,
                              })}
                            >
                              {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : (
                                <><Crown className="h-3 w-3 mr-1" />Grant Pro</>
                              )}
                            </Button>
                          )}
                        </div>

                        {/* Grant AI credits */}
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="number"
                            min={1}
                            placeholder="100"
                            value={creditInputs[user.id] ?? ""}
                            onChange={(e) => setCreditInputs((c) => ({ ...c, [user.id]: e.target.value }))}
                            className="h-7 w-16 text-xs px-2"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs px-2"
                            disabled={isLoading}
                            onClick={() => action(user.id, {
                              action: "grant-credits",
                              credits: Number(creditInputs[user.id] ?? 100) || 100,
                            })}
                          >
                            {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : (
                              <><Zap className="h-3 w-3 mr-1" />Credits</>
                            )}
                          </Button>
                        </div>

                        {/* Enable / Disable login */}
                        {user.role !== "SUPER_ADMIN" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className={`h-7 text-xs px-2 ${user.isActive ? "text-orange-600 hover:text-orange-700" : "text-emerald-600 hover:text-emerald-700"}`}
                            disabled={isLoading}
                            onClick={() => action(user.id, { action: "toggle-active" })}
                            title={user.isActive ? "Prevent this user from logging in" : "Allow this user to log in"}
                          >
                            {user.isActive
                              ? <><UserX className="h-3 w-3 mr-1" />Disable Login</>
                              : <><UserCheck className="h-3 w-3 mr-1" />Enable Login</>}
                          </Button>
                        )}

                        {/* Ban / Unban */}
                        {user.role !== "SUPER_ADMIN" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className={`h-7 text-xs px-2 ${user.isBanned ? "text-emerald-600" : "text-destructive"}`}
                            disabled={isLoading}
                            onClick={() => action(user.id, { action: user.isBanned ? "unban" : "ban" })}
                          >
                            {user.isBanned
                              ? <><CheckCircle className="h-3 w-3 mr-1" />Unban</>
                              : <><Ban className="h-3 w-3 mr-1" />Ban</>}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-muted-foreground">
            Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => router.push(`/super-admin/users?q=${encodeURIComponent(query)}&page=${page - 1}`)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => router.push(`/super-admin/users?q=${encodeURIComponent(query)}&page=${page + 1}`)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
