import { Metadata } from "next";
import { prisma } from "@/db/prisma/client";
import { StatCard } from "@/components/shared/stat-card";
import { Users, Building2, Map, Brain, Crown, Zap, Activity, Star, IndianRupee, DollarSign, Cpu, ToggleRight, ToggleLeft } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Super Admin Dashboard" };

export default async function SuperAdminDashboard() {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const today = new Date().toISOString().slice(0, 10);

  const [
    userCount,
    tenantCount,
    tripCount,
    publishedTripCount,
    featuredTripCount,
    proCount,
    aiRequestCount,
    todayAIMessages,
    recentUsers,
    recentTrips,
    revenue30d,
    aiStats30d,
    monetizationFlag,
    newUsersThisMonth,
    activeUsersCount,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.tenant.count(),
    prisma.trip.count(),
    prisma.trip.count({ where: { status: "PUBLISHED" } }),
    prisma.trip.count({ where: { isFeatured: true } }),
    prisma.subscription.count({ where: { plan: "TRAVELER_PLUS", status: "ACTIVE", currentPeriodEnd: { gte: new Date() } } }),
    prisma.aIRequest.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.aIUsageDay.aggregate({ _sum: { count: true }, where: { date: today } }),
    prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, createdAt: true, isActive: true },
    }),
    prisma.trip.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      where: { status: "PUBLISHED" },
      select: { id: true, title: true, destination: true, createdAt: true, isFeatured: true, createdBy: { select: { name: true } } },
    }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { status: "COMPLETED", createdAt: { gte: thirtyDaysAgo } },
    }),
    prisma.aIRequest.aggregate({
      _sum: { estimatedCost: true, inputTokens: true, outputTokens: true },
      where: { createdAt: { gte: thirtyDaysAgo } },
    }),
    prisma.featureFlag.findUnique({ where: { key: "monetization_enabled" }, select: { enabled: true } }),
    prisma.user.count({ where: { createdAt: { gte: startOfMonth } } }),
    prisma.user.count({ where: { isActive: true, isBanned: false } }),
  ]);

  const revenueRupees = Math.round((revenue30d._sum.amount ?? 0) / 100);
  const aiCostUsd = Number(aiStats30d._sum.estimatedCost ?? 0);
  const totalTokens = (aiStats30d._sum.inputTokens ?? 0) + (aiStats30d._sum.outputTokens ?? 0);
  const monetizationOn = monetizationFlag?.enabled ?? false;

  function fmt(d: Date) {
    return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Platform Overview</h1>
        <p className="text-muted-foreground text-sm mt-1">ANVESAH platform administration</p>
      </div>

      {/* Monetization status banner */}
      <div className={`flex items-center justify-between rounded-xl border px-5 py-3.5 mb-6 ${
        monetizationOn
          ? "border-emerald-500/30 bg-emerald-500/5"
          : "border-amber-500/30 bg-amber-500/5"
      }`}>
        <div className="flex items-center gap-3">
          {monetizationOn
            ? <ToggleRight className="h-5 w-5 text-emerald-500" />
            : <ToggleLeft className="h-5 w-5 text-amber-500" />}
          <div>
            <p className={`text-sm font-semibold ${monetizationOn ? "text-emerald-600" : "text-amber-600"}`}>
              Monetization is {monetizationOn ? "ON" : "OFF — Free mode active"}
            </p>
            <p className="text-xs text-muted-foreground">
              {monetizationOn
                ? "Payments are required for seat fees, featured boosts, and subscriptions."
                : "All platform features are free. AI credits and limits still apply."}
            </p>
          </div>
        </div>
        <a
          href="/super-admin/settings"
          className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
        >
          Change in Settings →
        </a>
      </div>

      {/* Platform stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Users" value={userCount.toLocaleString()} description={`${newUsersThisMonth} joined this month`} icon={Users} />
        <StatCard title="Active Users" value={activeUsersCount.toLocaleString()} icon={Activity} />
        <StatCard title="Pro Subscribers" value={proCount.toLocaleString()} icon={Crown} />
        <StatCard title="Published Trips" value={publishedTripCount.toLocaleString()} icon={Map} />
        <StatCard title="Featured Trips" value={featuredTripCount.toLocaleString()} icon={Star} />
        <StatCard title="Tenants" value={tenantCount.toLocaleString()} icon={Building2} />
        <StatCard title="AI Requests (30d)" value={aiRequestCount.toLocaleString()} icon={Brain} />
        <StatCard title="AI Messages Today" value={(todayAIMessages._sum.count ?? 0).toLocaleString()} icon={Zap} />
      </div>

      {/* Financial overview */}
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Financial (30 days)</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard
          title="Revenue from Users"
          value={`₹${revenueRupees.toLocaleString("en-IN")}`}
          description="Completed payments"
          icon={IndianRupee}
          highlight={revenueRupees > 0}
        />
        <StatCard
          title="AI Cost to Us"
          value={`$${aiCostUsd.toFixed(2)}`}
          description="OpenRouter charges"
          icon={DollarSign}
        />
        <StatCard
          title="Tokens Consumed"
          value={totalTokens > 1000 ? `${(totalTokens / 1000).toFixed(1)}k` : totalTokens.toString()}
          description="Input + output tokens"
          icon={Cpu}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent users */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold text-sm mb-4">Recent sign-ups</h2>
          {recentUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No users yet.</p>
          ) : (
            <div className="space-y-3">
              {recentUsers.map((user) => (
                <div key={user.id} className="flex items-center justify-between text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{user.name ?? "—"}</p>
                      {!user.isActive && (
                        <span className="text-[10px] font-medium text-destructive bg-destructive/10 px-1.5 py-0.5 rounded">
                          Login Disabled
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{fmt(user.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent trips */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold text-sm mb-4">Recent trips</h2>
          {recentTrips.length === 0 ? (
            <p className="text-sm text-muted-foreground">No trips yet.</p>
          ) : (
            <div className="space-y-3">
              {recentTrips.map((trip) => (
                <div key={trip.id} className="flex items-center justify-between text-sm">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="font-medium">{trip.title}</p>
                      {trip.isFeatured && <Star className="h-3 w-3 text-amber-500" />}
                    </div>
                    <p className="text-xs text-muted-foreground">{trip.destination} · {trip.createdBy.name}</p>
                  </div>
                  <p className="text-xs text-muted-foreground">{fmt(trip.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
