import { Metadata } from "next";
import { prisma } from "@/db/prisma/client";
import { StatCard } from "@/components/shared/stat-card";
import { Users, Building2, Map, Brain, AlertTriangle, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Super Admin Dashboard" };

export default async function SuperAdminDashboard() {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    userCount,
    tenantCount,
    tripCount,
    aiRequestCount,
    aiCost,
    recentTenants,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.tenant.count(),
    prisma.trip.count(),
    prisma.aIRequest.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.aIRequest.aggregate({
      _sum: { estimatedCost: true },
      where: { createdAt: { gte: thirtyDaysAgo } },
    }),
    prisma.tenant.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, status: true, type: true, createdAt: true },
    }),
  ]);

  const monthlyCost = Number(aiCost._sum.estimatedCost ?? 0);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Platform Overview</h1>
        <p className="text-muted-foreground text-sm mt-1">
          ANVESAH platform administration
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
        <StatCard
          title="Total Users"
          value={userCount.toLocaleString()}
          icon={Users}
          className="xl:col-span-1"
        />
        <StatCard
          title="Tenants"
          value={tenantCount.toLocaleString()}
          icon={Building2}
          className="xl:col-span-1"
        />
        <StatCard
          title="Total Trips"
          value={tripCount.toLocaleString()}
          icon={Map}
          className="xl:col-span-1"
        />
        <StatCard
          title="AI Requests (30d)"
          value={aiRequestCount.toLocaleString()}
          icon={Brain}
          className="xl:col-span-1"
        />
        <StatCard
          title="AI Cost (30d)"
          value={`$${monthlyCost.toFixed(2)}`}
          icon={Activity}
          highlight={monthlyCost > 50}
          className="xl:col-span-1"
        />
        <StatCard
          title="Reports"
          value="0"
          icon={AlertTriangle}
          className="xl:col-span-1"
        />
      </div>

      {/* Recent tenants */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Tenants</CardTitle>
        </CardHeader>
        <CardContent>
          {recentTenants.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No tenants yet.</p>
          ) : (
            <div className="space-y-3">
              {recentTenants.map((tenant) => (
                <div key={tenant.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div>
                    <p className="font-medium text-sm">{tenant.name}</p>
                    <p className="text-xs text-muted-foreground">{tenant.type}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      tenant.status === "ACTIVE" ? "bg-emerald-100 text-emerald-700" :
                      tenant.status === "PENDING" ? "bg-yellow-100 text-yellow-700" :
                      "bg-muted text-muted-foreground"
                    }`}>
                      {tenant.status}
                    </span>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(tenant.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
