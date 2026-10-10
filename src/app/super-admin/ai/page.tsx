import { Metadata } from "next";
import { prisma } from "@/db/prisma/client";
import { AIControlClient } from "./ai-control-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "AI Control | Super Admin" };

export default async function AIControlPage() {
  const today = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    globalEnabled,
    consumerEnabled,
    todayUsage,
    topUsers,
    totalRequests30d,
  ] = await Promise.all([
    prisma.featureFlag.findUnique({ where: { key: "ai_global_enabled" }, select: { enabled: true } }),
    prisma.featureFlag.findUnique({ where: { key: "ai_consumer_enabled" }, select: { enabled: true } }),
    prisma.aIUsageDay.aggregate({ _sum: { count: true }, where: { date: today } }),
    prisma.aIUsageDay.findMany({
      where: { date: today },
      orderBy: { count: "desc" },
      take: 10,
      include: { user: { select: { name: true, email: true, aiCredits: true } } },
    }),
    prisma.aIRequest.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
  ]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">AI Control</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage AI availability and monitor usage.</p>
      </div>
      <AIControlClient
        globalEnabled={globalEnabled?.enabled ?? true}
        consumerEnabled={consumerEnabled?.enabled ?? true}
        todayTotal={todayUsage._sum.count ?? 0}
        totalRequests30d={totalRequests30d}
        topUsers={topUsers.map((u) => ({
          userId: u.userId,
          count: u.count,
          name: u.user.name,
          email: u.user.email,
          credits: u.user.aiCredits,
        }))}
      />
    </div>
  );
}
