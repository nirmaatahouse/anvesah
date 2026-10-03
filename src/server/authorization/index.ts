import type { Trip, Tenant, UserTenantMembership } from "@prisma/client";
import type { SessionUser } from "@/types";

type AuthContext = {
  user: SessionUser | null;
  membership?: UserTenantMembership | null;
  tenant?: Tenant | null;
};

export class AuthorizationError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "AuthorizationError";
  }
}

// ─── ROLE CHECKS ──────────────────────────────────────────────────────────────

export function isSuperAdmin(user: SessionUser | null): boolean {
  return user?.role === "SUPER_ADMIN";
}

export function isTenantAdmin(membership: UserTenantMembership | null | undefined): boolean {
  return membership?.role === "ADMIN";
}

export function isTenantStaff(membership: UserTenantMembership | null | undefined): boolean {
  return membership?.role === "STAFF" || membership?.role === "ADMIN";
}

// ─── PLATFORM PERMISSIONS ─────────────────────────────────────────────────────

export function canAccessSuperAdmin(ctx: AuthContext): boolean {
  return isSuperAdmin(ctx.user);
}

export function canManageTenants(ctx: AuthContext): boolean {
  return isSuperAdmin(ctx.user);
}

export function canManageAllUsers(ctx: AuthContext): boolean {
  return isSuperAdmin(ctx.user);
}

export function canManageGlobalAI(ctx: AuthContext): boolean {
  return isSuperAdmin(ctx.user);
}

export function canManageFeatureFlags(ctx: AuthContext): boolean {
  return isSuperAdmin(ctx.user);
}

// ─── TRIP PERMISSIONS ─────────────────────────────────────────────────────────

export function canCreateTrip(
  ctx: AuthContext,
  isConsumerMode: boolean
): boolean {
  if (!ctx.user) return false;
  if (isSuperAdmin(ctx.user)) return true;

  // Consumer mode: any authenticated user can create trips
  if (isConsumerMode) return true;

  // White-label mode: only tenant staff/admin can create trips
  return isTenantStaff(ctx.membership);
}

export function canEditTrip(ctx: AuthContext, trip: Trip): boolean {
  if (!ctx.user) return false;
  if (isSuperAdmin(ctx.user)) return true;

  // Trip creator can edit
  if (trip.createdById === ctx.user.id) return true;

  // Tenant staff/admin can edit trips in their tenant
  if (trip.tenantId && isTenantStaff(ctx.membership)) {
    return ctx.membership?.tenantId === trip.tenantId;
  }

  return false;
}

export function canDeleteTrip(ctx: AuthContext, trip: Trip): boolean {
  if (!ctx.user) return false;
  if (isSuperAdmin(ctx.user)) return true;
  if (trip.createdById === ctx.user.id) return true;
  if (trip.tenantId && ctx.membership?.tenantId === trip.tenantId) {
    return isTenantAdmin(ctx.membership);
  }
  return false;
}

export function canPublishTrip(ctx: AuthContext, trip: Trip): boolean {
  return canEditTrip(ctx, trip);
}

export function canViewTrip(ctx: AuthContext, trip: Trip): boolean {
  // Published trips are public
  if (trip.status === "PUBLISHED") return true;

  if (!ctx.user) return false;
  if (isSuperAdmin(ctx.user)) return true;
  if (trip.createdById === ctx.user.id) return true;

  // Tenant staff can view their tenant's trips
  if (trip.tenantId && ctx.membership?.tenantId === trip.tenantId) {
    return isTenantStaff(ctx.membership);
  }

  return false;
}

export function canManageTripMembers(ctx: AuthContext, trip: Trip): boolean {
  return canEditTrip(ctx, trip);
}

// ─── TENANT PERMISSIONS ───────────────────────────────────────────────────────

export function canManageTenant(ctx: AuthContext, tenantId: string): boolean {
  if (!ctx.user) return false;
  if (isSuperAdmin(ctx.user)) return true;
  return ctx.membership?.tenantId === tenantId && isTenantAdmin(ctx.membership);
}

export function canManageTenantBranding(ctx: AuthContext, tenantId: string): boolean {
  return canManageTenant(ctx, tenantId);
}

export function canManageTenantStaff(ctx: AuthContext, tenantId: string): boolean {
  return canManageTenant(ctx, tenantId);
}

export function canViewTenantAnalytics(ctx: AuthContext, tenantId: string): boolean {
  if (!ctx.user) return false;
  if (isSuperAdmin(ctx.user)) return true;
  if (ctx.membership?.tenantId !== tenantId) return false;
  return isTenantStaff(ctx.membership);
}

// ─── MESSAGING PERMISSIONS ────────────────────────────────────────────────────

export function canAccessConversation(
  ctx: AuthContext,
  conversationMemberUserIds: string[]
): boolean {
  if (!ctx.user) return false;
  if (isSuperAdmin(ctx.user)) return true;
  return conversationMemberUserIds.includes(ctx.user.id);
}

export function canSendMessage(ctx: AuthContext): boolean {
  return !!ctx.user;
}

// ─── REVIEW PERMISSIONS ───────────────────────────────────────────────────────

export function canWriteReview(ctx: AuthContext): boolean {
  return !!ctx.user;
}

export function canDeleteReview(ctx: AuthContext, reviewAuthorId: string): boolean {
  if (!ctx.user) return false;
  if (isSuperAdmin(ctx.user)) return true;
  return ctx.user.id === reviewAuthorId;
}

// ─── AI PERMISSIONS ───────────────────────────────────────────────────────────

export function canUseAI(
  ctx: AuthContext,
  options: {
    globalAIEnabled: boolean;
    tenantAIEnabled?: boolean;
    userHasPremium?: boolean;
    isWhiteLabel?: boolean;
  }
): boolean {
  if (!ctx.user) return false;
  if (!options.globalAIEnabled) return false;

  if (options.isWhiteLabel) {
    // White-label AI is included in tenant subscription
    return options.tenantAIEnabled !== false;
  }

  // Consumer AI requires premium or super admin
  return isSuperAdmin(ctx.user) || options.userHasPremium === true;
}

// ─── ASSERTION HELPERS ────────────────────────────────────────────────────────

export function assertCanCreateTrip(ctx: AuthContext, isConsumerMode: boolean): void {
  if (!canCreateTrip(ctx, isConsumerMode)) {
    throw new AuthorizationError(
      isConsumerMode
        ? "You must be logged in to create a trip."
        : "Only tenant staff can create trips."
    );
  }
}

export function assertCanEditTrip(ctx: AuthContext, trip: Trip): void {
  if (!canEditTrip(ctx, trip)) {
    throw new AuthorizationError("You don't have permission to edit this trip.");
  }
}

export function assertCanAccessSuperAdmin(ctx: AuthContext): void {
  if (!canAccessSuperAdmin(ctx)) {
    throw new AuthorizationError("Super admin access required.");
  }
}

export function assertCanManageTenant(ctx: AuthContext, tenantId: string): void {
  if (!canManageTenant(ctx, tenantId)) {
    throw new AuthorizationError("Tenant admin access required.");
  }
}
