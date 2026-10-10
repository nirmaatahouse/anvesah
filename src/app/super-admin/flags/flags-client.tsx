"use client";

import { useState, useCallback } from "react";
import { ToggleLeft, ToggleRight, Loader2 } from "lucide-react";

interface Flag {
  key: string;
  description: string;
  enabled: boolean;
}

export function FlagsClient({ flags: initial }: { flags: Flag[] }) {
  const [flags, setFlags] = useState(initial);
  const [loading, setLoading] = useState<string | null>(null);

  const toggle = useCallback(async (key: string) => {
    const current = flags.find((f) => f.key === key);
    if (!current) return;
    const newVal = !current.enabled;
    setLoading(key);
    try {
      await fetch("/api/super-admin/flags", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, enabled: newVal }),
      });
      setFlags((prev) => prev.map((f) => (f.key === key ? { ...f, enabled: newVal } : f)));
    } finally {
      setLoading(null);
    }
  }, [flags]);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {flags.map((flag, i) => (
        <div
          key={flag.key}
          className={`flex items-center justify-between px-5 py-4 ${i < flags.length - 1 ? "border-b border-border" : ""}`}
        >
          <div className="min-w-0 mr-4">
            <p className="font-mono text-sm font-medium">{flag.key}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{flag.description}</p>
          </div>
          <button
            onClick={() => toggle(flag.key)}
            disabled={loading === flag.key}
            className="flex items-center gap-2 flex-shrink-0"
          >
            {loading === flag.key ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : flag.enabled ? (
              <ToggleRight className="h-7 w-7 text-primary" />
            ) : (
              <ToggleLeft className="h-7 w-7 text-muted-foreground" />
            )}
            <span className={`text-sm font-medium w-16 ${flag.enabled ? "text-primary" : "text-muted-foreground"}`}>
              {flag.enabled ? "ON" : "OFF"}
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}
