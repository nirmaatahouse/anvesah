"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Zap, Crown, History, CheckCircle, Lock, Star } from "lucide-react";
import { cn } from "@/lib/utils";

type PaymentType = "SEAT_FEE" | "FEATURED_BOOST" | "AI_CREDITS" | "PRO_ORGANIZER";

interface Payment {
  id: string;
  type: PaymentType;
  amount: number;
  createdAt: string;
  tripTitle: string | null;
}

interface Props {
  usage: {
    plan: "free" | "pro";
    dailyUsed: number;
    dailyLimit: number;
    remaining: number | null;
    credits: number;
  };
  subscription: {
    currentPeriodEnd: string;
    currentPeriodStart: string;
  } | null;
  payments: Payment[];
}

const TYPE_LABEL: Record<PaymentType, string> = {
  SEAT_FEE: "Trip listing fee",
  FEATURED_BOOST: "Featured listing",
  AI_CREDITS: "AI credits",
  PRO_ORGANIZER: "Pro Organizer",
};

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function BillingClient({ usage, subscription, payments }: Props) {
  const isPro = usage.plan === "pro";

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Billing & Plan</h1>
        <p className="text-muted-foreground text-sm mt-1">Your current plan and usage.</p>
      </div>

      {/* Current plan */}
      <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isPro
              ? <Crown className="h-5 w-5 text-amber-500" />
              : <Zap className="h-5 w-5 text-muted-foreground" />}
            <h2 className="font-semibold">{isPro ? "Traveler Plus" : "Free plan"}</h2>
          </div>
          {isPro
            ? <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/30">Active</Badge>
            : <Badge variant="outline">Free</Badge>}
        </div>

        {isPro && subscription && (
          <p className="text-sm text-muted-foreground">
            Active until <span className="font-medium text-foreground">{fmt(subscription.currentPeriodEnd)}</span>
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className={cn("rounded-xl p-3 border", isPro ? "border-primary/20 bg-primary/5" : "border-border bg-muted/30")}>
            <p className="text-muted-foreground text-xs mb-1">AI messages / day</p>
            <p className="font-semibold">
              {isPro ? "Unlimited" : `${usage.dailyUsed} / ${usage.dailyLimit} used`}
            </p>
          </div>
          <div className={cn("rounded-xl p-3 border", isPro ? "border-primary/20 bg-primary/5" : "border-border bg-muted/30")}>
            <p className="text-muted-foreground text-xs mb-1">AI credits</p>
            <p className="font-semibold">{usage.credits} credits</p>
          </div>
        </div>

        {isPro && (
          <div className="space-y-1.5">
            {[
              "Unlimited AI messages",
              "Unlimited photos & videos in memories",
              "Compatibility score on trips",
              "Full trip gallery access",
              "Review management (demote/restore)",
              "Organizer badge on profile",
            ].map((f) => (
              <p key={f} className="text-sm flex items-center gap-2">
                <CheckCircle className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                {f}
              </p>
            ))}
          </div>
        )}

        {!isPro && (
          <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
            Want to upgrade? Contact us and we&apos;ll set it up for you.
          </p>
        )}
      </section>

      {/* Upgrade CTA for free users */}
      {!isPro && (
        <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Crown className="h-5 w-5 text-amber-500" />
                <h2 className="font-semibold">Traveler Plus</h2>
                <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/30 text-xs">₹99/month</Badge>
              </div>
              <p className="text-xs text-muted-foreground">Unlock the full ANVESAH experience</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              { icon: Star, label: "Trip compatibility scores" },
              { icon: Lock, label: "Review management controls" },
              { icon: Crown, label: "Unlimited memories (photos + videos)" },
              { icon: CheckCircle, label: "Full gallery on trip details" },
            ].map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-sm">
                <Icon className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />
                <span>{label}</span>
              </div>
            ))}
          </div>
          <Button className="w-full gradient-brand text-white border-0" asChild>
            <Link href="mailto:hello@anvesah.com?subject=Upgrade to Traveler Plus">
              <Crown className="h-4 w-4 mr-2" />
              Get Traveler Plus · ₹99/month
            </Link>
          </Button>
        </section>
      )}

      {/* Payment history */}
      {payments.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-muted-foreground" />
            <h2 className="font-semibold">Payment history</h2>
          </div>
          <Separator />
          <div className="space-y-2">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2 border-b border-border last:border-0 text-sm">
                <div>
                  <p className="font-medium">{TYPE_LABEL[p.type]}</p>
                  {p.tripTitle && (
                    <p className="text-xs text-muted-foreground">{p.tripTitle}</p>
                  )}
                  <p className="text-xs text-muted-foreground">{fmt(p.createdAt)}</p>
                </div>
                <span className="font-semibold">₹{p.amount / 100}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {payments.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4">No transactions yet.</p>
      )}
    </div>
  );
}
