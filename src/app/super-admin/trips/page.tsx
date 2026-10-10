import { Metadata } from "next";
import { prisma } from "@/db/prisma/client";
import { Prisma } from "@prisma/client";
import { TripsTable } from "./trips-table";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Trips | Super Admin" };

export default async function TripsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const statusFilter = sp.status ?? "";
  const page = Math.max(1, Number(sp.page ?? 1));
  const limit = 20;

  const where: Prisma.TripWhereInput = {};
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { destination: { contains: q, mode: "insensitive" } },
    ];
  }
  if (statusFilter) {
    where.status = statusFilter as "DRAFT" | "PUBLISHED" | "COMPLETED" | "ARCHIVED" | "SUSPENDED";
  }

  const [trips, total] = await Promise.all([
    prisma.trip.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        destination: true,
        status: true,
        isFeatured: true,
        capacity: true,
        currentParticipants: true,
        createdAt: true,
        createdBy: { select: { name: true, email: true } },
        _count: { select: { members: true } },
      },
    }),
    prisma.trip.count({ where }),
  ]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Trips</h1>
        <p className="text-muted-foreground text-sm mt-1">{total} total trips</p>
      </div>
      <TripsTable trips={trips} total={total} page={page} limit={limit} query={q} statusFilter={statusFilter} />
    </div>
  );
}
