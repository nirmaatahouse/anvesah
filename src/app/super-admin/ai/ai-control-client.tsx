"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Brain, Zap, ToggleLeft, ToggleRight, Loader2 } from "lucide-react";

interface TopUser {
  userId: string;
  count: number;
  name: string | null;
  email: string | null;
  credits: number;
}

interface Props {
  globalEnabled: boolean;
  consumerEnabled: boolean;
  todayTotal: number;
  totalRequests30d: number;
  topUsers: TopUser[];
}

export function AIControlClient({ globalEnabled, consumerEnabled, todayTotal, totalRequests30d, topUsers }: Props) {
  const router = useRouter();
  const [flags, setFlags] = useState({ globalEnabled, consumerEnabled });
  const [loading, setLoading] = useState<string | null>(null);
  const [grantLoading, setGrantLoading] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  const toggleFlag = useCallback(async (key: string, field: "globalEnabled" | "consumerEnabled") => {
    const newVal = !flags[field];
    setLoading(key);
    try {
      await fetch("/api/super-admin/flags", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, enabled: newVal }),
      });
      setFlags((f) => ({ ...f, [field]: newVal }));
    } finally {
      setLoading(null);
    }
  }, [flags]);

  const grantCredits = useCallback(async (userId: string, credits: number) => {
    setGrantLoading(userId);
    try {
      const res = await fetch(`/api/super-admin/users/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "grant-credits", credits }),
      });
      const data = await res.json() as { message?: string };
      setMsg(data.message ?? "Done");
      router.refresh();
    } finally {
      setGrantLoading(null);
    }
  }, [router]);

  const Toggle = ({ enabled, onToggle, isLoading }: { enabled: boolean; onToggle: () => void; isLoading: boolean }) => (
    <button onClick={onToggle} disabled={isLoading} className="flex items-center gap-2">
      {isLoading
        ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        : enabled
          ? <ToggleRight className="h-6 w-6 text-primary" />
          : <ToggleLeft className="h-6 w-6 text-muted-foreground" />}
      <span className={`text-sm font-medium ${enabled ? "text-primary" : "text-muted-foreground"}`}>
        {enabled ? "Enabled" : "Disabled"}
      </span>
    </button>
  );

  return (
    <div className="space-y-6">
      {/* Toggle cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-sm">Global AI</h3>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            Master switch — disabling this turns off AI everywhere on the platform.
          </p>
          <Toggle
            enabled={flags.globalEnabled}
            onToggle={() => toggleFlag("ai_global_enabled", "globalEnabled")}
            isLoading={loading === "ai_global_enabled"}
          />
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-sm">Consumer AI</h3>
          </div>
          <p className="text-xs text-muted-foreground mb-4">
            AI assistant for regular travelers. Trip chat is unaffected.
          </p>
          <Toggle
            enabled={flags.consumerEnabled}
            onToggle={() => toggleFlag("ai_consumer_enabled", "consumerEnabled")}
            isLoading={loading === "ai_consumer_enabled"}
          />
        </div>
      </div>

      {/* Usage stats */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="font-semibold text-sm mb-4">Usage</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground text-xs mb-1">Messages today</p>
            <p className="text-2xl font-bold tabular-nums">{todayTotal}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs mb-1">AI requests (30d)</p>
            <p className="text-2xl font-bold tabular-nums">{totalRequests30d}</p>
          </div>
        </div>
      </div>

      {/* Top users today */}
      {topUsers.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm">Top users today</h3>
            {msg && <p className="text-xs text-primary font-medium">{msg}</p>}
          </div>
          <div className="space-y-3">
            {topUsers.map((u) => (
              <div key={u.userId} className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{u.name ?? u.email ?? u.userId}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                  <div className="text-right">
                    <p className="text-sm font-semibold tabular-nums">{u.count} msgs</p>
                    <p className="text-xs text-muted-foreground">{u.credits} credits</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs px-2"
                    disabled={grantLoading === u.userId}
                    onClick={() => grantCredits(u.userId, 100)}
                  >
                    {grantLoading === u.userId
                      ? <Loader2 className="h-3 w-3 animate-spin" />
                      : "+100 credits"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
