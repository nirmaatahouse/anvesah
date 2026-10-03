import { auth } from "@/server/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/db/prisma/client";
import { StatCard } from "@/components/shared/stat-card";
import { TenantRecentPackages } from "@/features/tenant/tenant-recent-packages";
import { Package, Users, TrendingUp, Sparkles } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tenant Dashboard | ANVESAH" };

export default async function TenantDashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const membership = await prisma.userTenantMembership.findFirst({
    where: { userId: session.user.id, role: { in: ["ADMIN", "STAFF"] }, status: "ACTIVE" },
    include: { tenant: true },
  });

  if (!membership) redirect("/dashboard");

  const tenantId = membership.tenant.id;

  const [tripCount, customerCount, publishedCount, totalViews] = await Promise.all([
    prisma.trip.count({ where: { tenantId } }),
    prisma.userTenantMembership.count({ where: { tenantId, role: "CUSTOMER", status: "ACTIVE" } }),
    prisma.trip.count({ where: { tenantId, status: "PUBLISHED" } }),
    prisma.trip.aggregate({ where: { tenantId }, _sum: { viewCount: true } }),
  ]);

  const recentPackages = await prisma.trip.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 5,
    include: {
      createdBy: {
        select: { id: true, name: true, image: true, username: true, averageRating: true },
      },
      _count: { select: { members: true, reviews: true } },
    },
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{membership.tenant.name}</h1>
        <p className="text-muted-foreground text-sm mt-1">Tenant dashboard overview</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Total Packages"
          value={tripCount}
          icon={Package}
          description={`${publishedCount} published`}
        />
        <StatCard
          title="Customers"
          value={customerCount}
          icon={Users}
          description="Active customers"
        />
        <StatCard
          title="Published"
          value={publishedCount}
          icon={TrendingUp}
          description="Live packages"
        />
        <StatCard
          title="Total Views"
          value={totalViews._sum.viewCount ?? 0}
          icon={Sparkles}
          description="Across all packages"
        />
      </div>

      <TenantRecentPackages packages={recentPackages as Parameters<typeof TenantRecentPackages>[0]["packages"]} tenantId={tenantId} />
    </div>
  );
}
