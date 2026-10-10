import { prisma } from "@/db/prisma/client";
import type { Trip, TripStatus, TripType } from "@prisma/client";
import type { TripSearchParams, PaginatedResult, TripWithMeta } from "@/types";
import { slugify } from "@/lib/utils";
import { PLATFORM_LIMITS } from "@/config";

export async function searchTrips(
  params: TripSearchParams
): Promise<PaginatedResult<TripWithMeta>> {
  const page = params.page ?? 1;
  const limit = Math.min(params.limit ?? PLATFORM_LIMITS.paginationDefault, PLATFORM_LIMITS.paginationMax);
  const skip = (page - 1) * limit;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {
    status: (params.status as TripStatus) ?? "PUBLISHED",
    tenantId: params.tenantId ?? null,
  };

  if (params.destination) {
    where.destination = { contains: params.destination, mode: "insensitive" };
  }

  if (params.budgetMin !== undefined || params.budgetMax !== undefined) {
    where.AND = [
      ...(params.budgetMin ? [{ priceMin: { lte: params.budgetMax ?? 999999999 } }] : []),
      ...(params.budgetMax ? [{ priceMax: { gte: params.budgetMin ?? 0 } }] : []),
    ];
  }

  if (params.startDate || params.endDate) {
    const filterStart = params.startDate;
    const filterEnd = params.endDate ?? params.startDate;
    where.AND = [
      ...(where.AND ?? []),
      ...(filterEnd ? [{ startDate: { lte: filterEnd } }] : []),
      ...(filterStart ? [{ endDate: { gte: filterStart } }] : []),
    ];
  }

  if (params.type) {
    where.type = params.type as TripType;
  }

  if (params.travelStyles?.length) {
    where.travelStyles = { hasSome: params.travelStyles };
  }

  if (params.activities?.length) {
    where.activities = { hasSome: params.activities };
  }

  const hasDates = params.startDate || params.endDate;
  const orderBy =
    params.sortBy === "price"
      ? [{ priceMin: "asc" as const }, { startDate: "asc" as const }]
      : hasDates
        ? [{ duration: "asc" as const }, { startDate: "asc" as const }]
        : [{ isFeatured: "desc" as const }, { averageRating: "desc" as const }, { createdAt: "desc" as const }];

  const [trips, total] = await Promise.all([
    prisma.trip.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        createdBy: {
          select: { id: true, name: true, image: true, username: true, averageRating: true },
        },
        _count: { select: { members: true, reviews: true } },
      },
    }),
    prisma.trip.count({ where }),
  ]);

  return {
    items: trips as TripWithMeta[],
    total,
    page,
    totalPages: Math.ceil(total / limit),
    hasMore: page < Math.ceil(total / limit),
  };
}

export async function getTripBySlug(
  slug: string,
  tenantId?: string | null
): Promise<Trip | null> {
  return prisma.trip.findFirst({
    where: {
      slug,
      tenantId: tenantId ?? null,
      status: { in: ["PUBLISHED", "COMPLETED"] },
    },
  });
}

export async function getTripById(id: string): Promise<Trip | null> {
  return prisma.trip.findUnique({ where: { id } });
}

export async function createTrip(data: {
  title: string;
  destination: string;
  description: string;
  type?: TripType;
  tenantId?: string | null;
  createdById: string;
  startDate?: Date;
  endDate?: Date;
  duration?: number;
  priceMin?: number;
  priceMax?: number;
  currency?: string;
  capacity?: number;
  travelStyles?: string[];
  activities?: string[];
  accommodation?: string[];
  transportation?: string[];
  includes?: string[];
  excludes?: string[];
  itinerary?: unknown;
  coverImage?: string;
}): Promise<Trip> {
  const baseSlug = slugify(data.title);
  const existingSlug = await prisma.trip.findFirst({
    where: { slug: baseSlug, tenantId: data.tenantId ?? null },
  });
  const slug = existingSlug
    ? `${baseSlug}-${Date.now().toString(36)}`
    : baseSlug;

  return prisma.trip.create({
    data: {
      title: data.title,
      slug,
      destination: data.destination,
      description: data.description,
      type: data.type ?? "TRIP",
      status: "PUBLISHED",
      publishedAt: new Date(),
      tenantId: data.tenantId ?? null,
      createdById: data.createdById,
      startDate: data.startDate,
      endDate: data.endDate,
      duration: data.duration,
      priceMin: data.priceMin,
      priceMax: data.priceMax,
      currency: data.currency ?? "INR",
      capacity: data.capacity ?? 10,
      travelStyles: data.travelStyles ?? [],
      activities: data.activities ?? [],
      accommodation: data.accommodation ?? [],
      transportation: data.transportation ?? [],
      includes: data.includes ?? [],
      excludes: data.excludes ?? [],
      itinerary: data.itinerary ?? undefined,
      coverImage: data.coverImage,
    },
  });
}

export async function updateTrip(
  id: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>
): Promise<Trip> {
  return prisma.trip.update({ where: { id }, data });
}

export async function publishTrip(id: string): Promise<Trip> {
  return prisma.trip.update({
    where: { id },
    data: { status: "PUBLISHED", publishedAt: new Date() },
  });
}

export async function unpublishTrip(id: string): Promise<Trip> {
  return prisma.trip.update({
    where: { id },
    data: { status: "DRAFT" },
  });
}

export async function incrementTripView(id: string, viewerId: string | null): Promise<void> {
  if (viewerId) {
    // For logged-in users, only count one view per day
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recent = await prisma.tripView.findFirst({
      where: { tripId: id, userId: viewerId, viewedAt: { gte: since } },
      select: { id: true },
    });
    if (recent) return;
    await prisma.$transaction([
      prisma.tripView.create({ data: { tripId: id, userId: viewerId } }),
      prisma.trip.update({ where: { id }, data: { viewCount: { increment: 1 } } }),
    ]);
  } else {
    // Anonymous visitors always count
    await prisma.trip.update({ where: { id }, data: { viewCount: { increment: 1 } } });
  }
}

export async function getUserTrips(
  userId: string,
  tenantId?: string | null
): Promise<TripWithMeta[]> {
  return prisma.trip.findMany({
    where: {
      createdById: userId,
      tenantId: tenantId ?? null,
    },
    orderBy: { createdAt: "desc" },
    include: {
      createdBy: {
        select: { id: true, name: true, image: true, username: true, averageRating: true },
      },
      _count: { select: { members: true, reviews: true } },
    },
  }) as Promise<TripWithMeta[]>;
}

export async function getTenantTrips(
  tenantId: string,
  status?: TripStatus
): Promise<Trip[]> {
  return prisma.trip.findMany({
    where: {
      tenantId,
      ...(status ? { status } : {}),
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
}
