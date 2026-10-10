import type {
  User,
  Tenant,
  Trip,
  TripMember,
  UserTenantMembership,
  Subscription,
  Review,
  Notification,
  AIConversation,
  AIMessage,
} from "@prisma/client";

// ─── RE-EXPORTS ───────────────────────────────────────────────────────────────

export type {
  User,
  Tenant,
  Trip,
  TripMember,
  UserTenantMembership,
  Subscription,
  Review,
  Notification,
  AIConversation,
  AIMessage,
};

// ─── PLATFORM CONTEXT ─────────────────────────────────────────────────────────

export type PlatformMode = "CONSUMER" | "WHITE_LABEL";

export interface TenantContext {
  tenant: Tenant | null;
  mode: PlatformMode;
  isConsumer: boolean;
}

// ─── SESSION / AUTH ───────────────────────────────────────────────────────────

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: string;
  username: string | null;
}

// ─── ENRICHED TYPES ───────────────────────────────────────────────────────────

export type TripWithMeta = Trip & {
  createdBy: Pick<User, "id" | "name" | "image" | "username" | "averageRating">;
  _count: {
    members: number;
    reviews: number;
  };
};

export type TripWithDetails = Trip & {
  createdBy: Pick<User, "id" | "name" | "image" | "username" | "averageRating" | "tripsCompleted" | "reviewCount">;
  members: (TripMember & { user: Pick<User, "id" | "name" | "image" | "username"> })[];
  _count: {
    members: number;
    reviews: number;
  };
};

export type TenantWithBranding = Tenant & {
  _count: {
    trips: number;
    memberships: number;
  };
};

// ─── API RESPONSES ────────────────────────────────────────────────────────────

export interface ApiSuccess<T = unknown> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  code?: string;
}

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError;

// ─── PAGINATION ───────────────────────────────────────────────────────────────

export interface PaginationParams {
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
  hasMore: boolean;
}

// ─── TRIP SEARCH ──────────────────────────────────────────────────────────────

export interface TripSearchParams {
  destination?: string;
  startDate?: Date;
  endDate?: Date;
  budgetMin?: number;
  budgetMax?: number;
  groupSize?: number;
  travelStyles?: string[];
  activities?: string[];
  tenantId?: string;
  type?: string;
  status?: string;
  sortBy?: "date" | "price";
  page?: number;
  limit?: number;
}

// ─── MATCHING ─────────────────────────────────────────────────────────────────

export interface MatchScore {
  total: number;
  breakdown: {
    dates: number;
    destination: number;
    budget: number;
    interests: number;
    travelStyle: number;
    activities: number;
    accommodation: number;
    pace: number;
  };
  signals: MatchSignal[];
}

export interface MatchSignal {
  label: string;
  matched: boolean;
  weight: number;
}

// ─── AI ───────────────────────────────────────────────────────────────────────

export interface AIContext {
  tripId?: string;
  packageId?: string;
  tenantId?: string;
  userId?: string;
  page?: string;
  [key: string]: string | undefined;
}

export interface AIToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

export interface StreamingState {
  isStreaming: boolean;
  currentActivity?: string;
  error?: string;
}

// ─── BRANDING ─────────────────────────────────────────────────────────────────

export interface BrandingConfig {
  name: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  isWhiteLabel: boolean;
}
