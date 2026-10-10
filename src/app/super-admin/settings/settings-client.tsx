"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ToggleLeft, ToggleRight, Loader2, IndianRupee, Brain } from "lucide-react";

interface Props {
  monetizationEnabled: boolean;
}

export function SettingsClient({ monetizationEnabled: initial }: Props) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const toggle = useCallback(async () => {
    const newVal = !enabled;
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/super-admin/flags", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "monetization_enabled", enabled: newVal }),
      });
      const data = await res.json() as { success?: boolean };
      if (data.success) {
        setEnabled(newVal);
        setMsg(newVal ? "Monetization is now ON — payments will be required." : "Monetization is OFF — platform is in free mode.");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }, [enabled, router]);

  return (
    <div className="space-y-4">
      {/* Monetization master switch */}
      <div className={`rounded-xl border p-5 transition-colors ${
        enabled ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/30 bg-amber-500/5"
      }`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <IndianRupee className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-sm">Monetization</h3>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                enabled ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-600"
              }`}>
                {enabled ? "ON" : "OFF"}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mb-2">
              Master switch for all payment requirements on the platform.
            </p>
            <ul className="text-xs text-muted-foreground space-y-1 mb-3">
              <li className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${enabled ? "bg-emerald-500" : "bg-muted-foreground/40"}`} />
                Trip seat fees (charged when group size &gt; 2)
              </li>
              <li className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${enabled ? "bg-emerald-500" : "bg-muted-foreground/40"}`} />
                Featured listing boosts (₹499 per boost)
              </li>
              <li className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${enabled ? "bg-emerald-500" : "bg-muted-foreground/40"}`} />
                Pro Organizer subscriptions via Razorpay
              </li>
              <li className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full flex-shrink-0 bg-muted-foreground/40" />
                <span className="line-through text-muted-foreground/60">AI credits and daily limits (always enforced)</span>
              </li>
            </ul>
            {msg && (
              <p className="text-xs font-medium text-primary mt-2">{msg}</p>
            )}
          </div>
          <button
            onClick={toggle}
            disabled={loading}
            className="flex items-center gap-2 flex-shrink-0 mt-1"
          >
            {loading ? (
              <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
            ) : enabled ? (
              <ToggleRight className="h-10 w-10 text-emerald-500" />
            ) : (
              <ToggleLeft className="h-10 w-10 text-amber-500" />
            )}
          </button>
        </div>
        {!enabled && (
          <div className="mt-3 pt-3 border-t border-amber-500/20">
            <p className="text-xs text-amber-600 font-medium">
              Free mode active — use this during onboarding to burn for users. Flip ON when you&apos;re ready to charge.
            </p>
          </div>
        )}
      </div>

      {/* AI note */}
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 mb-1">
          <Brain className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-sm">AI Monetization</h3>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">Always ON</span>
        </div>
        <p className="text-sm text-muted-foreground">
          AI credits and daily usage limits are always enforced regardless of the monetization toggle.
          Manage from <a href="/super-admin/ai" className="underline underline-offset-2 hover:text-foreground">AI Control</a>.
        </p>
      </div>
    </div>
  );
}
