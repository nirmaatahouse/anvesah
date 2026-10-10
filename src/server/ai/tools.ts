import { prisma } from "@/db/prisma/client";
import type { AITool } from "./provider";

export const travelTools: AITool[] = [
  {
    type: "function",
    function: {
      name: "searchTrips",
      description:
        "Search for available trips/packages. By default only returns upcoming/future trips. In white-label mode, only searches within the current tenant.",
      parameters: {
        type: "object",
        properties: {
          destination: { type: "string", description: "Destination city/country" },
          startDate: { type: "string", description: "Start date in ISO format" },
          endDate: { type: "string", description: "End date in ISO format" },
          budgetMin: { type: "number", description: "Minimum budget in INR" },
          budgetMax: { type: "number", description: "Maximum budget in INR" },
          activities: {
            type: "array",
            items: { type: "string" },
            description: "Activities like hiking, food, photography",
          },
          travelStyles: {
            type: "array",
            items: { type: "string" },
            description: "Travel styles like adventure, relaxed, cultural",
          },
          limit: { type: "number", description: "Number of results (max 5)" },
          includePast: {
            type: "boolean",
            description: "Set to true ONLY when the user explicitly asks about past, previous, or completed trips. Default is false — always omit this unless the user specifically asks for past trips.",
          },
        },
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "getTrip",
      description: "Get full details for a specific trip or package by ID.",
      parameters: {
        type: "object",
        properties: {
          tripId: { type: "string", description: "Trip ID" },
        },
        required: ["tripId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "getTripReviews",
      description: "Get reviews for a specific trip or package.",
      parameters: {
        type: "object",
        properties: {
          tripId: { type: "string", description: "Trip ID" },
          limit: { type: "number", description: "Number of reviews" },
        },
        required: ["tripId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "compareTrips",
      description: "Compare two or more trips side by side.",
      parameters: {
        type: "object",
        properties: {
          tripIds: {
            type: "array",
            items: { type: "string" },
            description: "Array of trip IDs to compare",
          },
        },
        required: ["tripIds"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "getTenantProfile",
      description: "Get the travel company profile and policies.",
      parameters: {
        type: "object",
        properties: {
          tenantId: { type: "string", description: "Tenant ID" },
        },
        required: ["tenantId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "getUserPhotos",
      description:
        "Get photos from the current user's travel memories. Call this when the user asks to see their photos, wants to recall what a place looked like, or asks about their travel experiences. Returns photo URLs to display inline.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search term — destination name, place type, or subject (e.g. 'hotel', 'beach', 'Goa', 'food')",
          },
          category: {
            type: "string",
            description: "Filter by category",
            enum: ["hotel", "food", "activity", "transport", "landscape", "people", "other"],
          },
          limit: { type: "number", description: "Number of photos to return (max 6)" },
        },
        required: [],
      },
    },
  },
];

// ─── TOOL EXECUTORS ───────────────────────────────────────────────────────────

type ToolContext = {
  tenantId?: string;
  userId?: string;
};

export async function executeTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolContext
): Promise<unknown> {
  switch (name) {
    case "searchTrips":
      return executeSearchTrips(args, ctx);
    case "getTrip":
      return executeGetTrip(args, ctx);
    case "getTripReviews":
      return executeGetTripReviews(args, ctx);
    case "compareTrips":
      return executeCompareTrips(args, ctx);
    case "getTenantProfile":
      return executeGetTenantProfile(args);
    case "getUserPhotos":
      return executeGetUserPhotos(args, ctx);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

async function executeSearchTrips(
  args: Record<string, unknown>,
  ctx: ToolContext
) {
  const limit = Math.min(Number(args.limit ?? 5), 5);

  const where: Record<string, unknown> = {
    status: "PUBLISHED",
  };

  // CRITICAL: tenant isolation
  if (ctx.tenantId) {
    where.tenantId = ctx.tenantId;
  } else {
    where.tenantId = null; // consumer trips only
  }

  if (args.destination) {
    where.destination = {
      contains: args.destination as string,
      mode: "insensitive",
    };
  }

  if (args.budgetMin || args.budgetMax) {
    where.priceMax = {};
    if (args.budgetMin) (where.priceMax as Record<string, unknown>).gte = args.budgetMin;
    if (args.budgetMax) (where.priceMax as Record<string, unknown>).lte = args.budgetMax;
  }

  if (!args.includePast) {
    // Default: only show upcoming trips (startDate in the future, or no date set)
    const now = new Date();
    where.OR = [
      { startDate: null },
      { startDate: { gte: args.startDate ? new Date(args.startDate as string) : now } },
    ];
  } else if (args.startDate) {
    where.startDate = { gte: new Date(args.startDate as string) };
  }

  const trips = await prisma.trip.findMany({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    where: where as any,
    take: limit,
    orderBy: [{ isFeatured: "desc" }, { averageRating: "desc" }],
    select: {
      id: true,
      title: true,
      destination: true,
      startDate: true,
      endDate: true,
      duration: true,
      priceMin: true,
      priceMax: true,
      currency: true,
      travelStyles: true,
      activities: true,
      averageRating: true,
      reviewCount: true,
      capacity: true,
      currentParticipants: true,
      coverImage: true,
      includes: true,
      type: true,
    },
  });

  if (trips.length === 0) {
    return { found: 0, message: "No trips found matching your criteria." };
  }

  return {
    found: trips.length,
    trips: trips.map((t) => ({
      id: t.id,
      title: t.title,
      destination: t.destination,
      dates:
        t.startDate && t.endDate
          ? `${t.startDate.toLocaleDateString()} – ${t.endDate.toLocaleDateString()}`
          : null,
      duration: t.duration ? `${t.duration} days` : null,
      budget:
        t.priceMin && t.priceMax
          ? `₹${Number(t.priceMin).toLocaleString("en-IN")} – ₹${Number(t.priceMax).toLocaleString("en-IN")}`
          : null,
      travelStyles: t.travelStyles,
      activities: t.activities,
      rating: t.averageRating ? `${t.averageRating}/5` : "No ratings yet",
      reviewCount: t.reviewCount,
      spotsLeft: t.capacity - t.currentParticipants,
      includes: t.includes.slice(0, 5),
      type: t.type,
    })),
  };
}

async function executeGetTrip(args: Record<string, unknown>, ctx: ToolContext) {
  const trip = await prisma.trip.findUnique({
    where: { id: args.tripId as string },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          averageRating: true,
          tripsCompleted: true,
          reviewCount: true,
        },
      },
      _count: { select: { members: true, reviews: true } },
    },
  });

  if (!trip) return { error: "Trip not found." };

  // Tenant isolation check
  if (ctx.tenantId && trip.tenantId !== ctx.tenantId) {
    return { error: "Trip not found." };
  }

  return {
    id: trip.id,
    title: trip.title,
    destination: trip.destination,
    description: trip.description,
    dates: trip.startDate && trip.endDate
      ? { start: trip.startDate, end: trip.endDate }
      : null,
    duration: trip.duration,
    budget: { min: trip.priceMin, max: trip.priceMax, currency: trip.currency },
    activities: trip.activities,
    travelStyles: trip.travelStyles,
    includes: trip.includes,
    excludes: trip.excludes,
    capacity: trip.capacity,
    spotsLeft: trip.capacity - trip.currentParticipants,
    rating: trip.averageRating,
    reviewCount: trip.reviewCount,
    organizer: trip.createdBy,
    itinerary: trip.itinerary,
  };
}

async function executeGetTripReviews(
  args: Record<string, unknown>,
  ctx: ToolContext
) {
  const limit = Math.min(Number(args.limit ?? 5), 10);

  const trip = await prisma.trip.findUnique({
    where: { id: args.tripId as string },
    select: { tenantId: true },
  });

  if (!trip) return { error: "Trip not found." };
  if (ctx.tenantId && trip.tenantId !== ctx.tenantId) {
    return { error: "Trip not found." };
  }

  const reviews = await prisma.review.findMany({
    where: { entityId: args.tripId as string, entityType: "TRIP" },
    take: limit,
    orderBy: { createdAt: "desc" },
    select: {
      overallRating: true,
      content: true,
      createdAt: true,
      author: { select: { name: true } },
    },
  });

  if (reviews.length === 0) {
    return { message: "No reviews yet for this trip." };
  }

  return {
    count: reviews.length,
    reviews: reviews.map((r) => ({
      rating: r.overallRating,
      review: r.content,
      author: r.author.name ?? "Anonymous",
      date: r.createdAt.toLocaleDateString(),
    })),
  };
}

async function executeCompareTrips(
  args: Record<string, unknown>,
  ctx: ToolContext
) {
  const ids = (args.tripIds as string[]).slice(0, 3);

  const trips = await prisma.trip.findMany({
    where: {
      id: { in: ids },
      ...(ctx.tenantId ? { tenantId: ctx.tenantId } : { tenantId: null }),
    },
    select: {
      id: true,
      title: true,
      destination: true,
      priceMin: true,
      priceMax: true,
      duration: true,
      activities: true,
      travelStyles: true,
      includes: true,
      averageRating: true,
      reviewCount: true,
      capacity: true,
      currentParticipants: true,
    },
  });

  return {
    comparison: trips.map((t) => ({
      id: t.id,
      title: t.title,
      destination: t.destination,
      budget: t.priceMin && t.priceMax
        ? `₹${Number(t.priceMin).toLocaleString("en-IN")} – ₹${Number(t.priceMax).toLocaleString("en-IN")}`
        : "TBD",
      duration: t.duration ? `${t.duration} days` : "Flexible",
      activities: t.activities,
      includes: t.includes,
      rating: t.averageRating ? `${t.averageRating}/5 (${t.reviewCount} reviews)` : "No ratings",
      spotsLeft: t.capacity - t.currentParticipants,
    })),
  };
}

async function executeGetTenantProfile(args: Record<string, unknown>) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: args.tenantId as string },
    select: {
      name: true,
      description: true,
      contactEmail: true,
      supportEmail: true,
      websiteUrl: true,
      termsUrl: true,
      privacyUrl: true,
    },
  });

  if (!tenant) return { error: "Company not found." };
  return tenant;
}

async function executeGetUserPhotos(args: Record<string, unknown>, ctx: ToolContext) {
  if (!ctx.userId) return { error: "No user context available." };

  const limit = Math.min(Number(args.limit ?? 6), 6);
  const q = (args.query as string | undefined)?.toLowerCase().trim();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {
    userId: ctx.userId,
    type: "IMAGE",
  };

  if (args.category) {
    where.category = args.category;
  }

  if (q) {
    where.OR = [
      { caption: { contains: q, mode: "insensitive" } },
      { category: { contains: q, mode: "insensitive" } },
      { tags: { has: q } },
    ];
    // Also remove the category filter if we have a text query — search is broader
    delete where.category;
    if (args.category) where.OR.push({ category: args.category });
  }

  const photos = await prisma.userMemory.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
    select: { id: true, url: true, caption: true, category: true, tags: true },
  });

  if (photos.length === 0) {
    return {
      found: 0,
      message: q
        ? `No photos found matching "${q}". The user may not have uploaded photos with that tag yet.`
        : "No photos uploaded yet.",
    };
  }

  return {
    found: photos.length,
    photos: photos.map((p) => ({
      url: p.url,
      caption: p.caption ?? p.category ?? "Travel memory",
      category: p.category,
    })),
    instruction: "Display each photo as a markdown image: ![caption](url). Show them in your response alongside relevant text.",
  };
}
