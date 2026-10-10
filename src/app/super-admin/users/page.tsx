import { Metadata } from "next";
import { prisma } from "@/db/prisma/client";
import { UsersTable } from "./users-table";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Users | Super Admin" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = Math.max(1, Number(sp.page ?? 1));
  const limit = 20;

  const where = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { email: { contains: q, mode: "insensitive" as const } },
          { username: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        image: true,
        role: true,
        isActive: true,
        isBanned: true,
        aiCredits: true,
        createdAt: true,
        _count: { select: { createdTrips: true } },
        subscriptions: {
          where: { status: "ACTIVE", currentPeriodEnd: { gte: new Date() } },
          select: { plan: true, currentPeriodEnd: true },
          take: 1,
        },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Users</h1>
        <p className="text-muted-foreground text-sm mt-1">{total} total users</p>
      </div>
      <UsersTable users={users} total={total} page={page} limit={limit} query={q} />
    </div>
  );
}
