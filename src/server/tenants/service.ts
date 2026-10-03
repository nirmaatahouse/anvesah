import { prisma } from "@/db/prisma/client";
import type { Tenant, UserTenantMembership } from "@prisma/client";
import type { BrandingConfig, TenantContext } from "@/types";
import { APP_CONFIG } from "@/config";

export async function getTenantBySlug(slug: string): Promise<Tenant | null> {
  return prisma.tenant.findUnique({
    where: { slug, status: "ACTIVE" },
  });
}

export async function getTenantByDomain(domain: string): Promise<Tenant | null> {
  return prisma.tenant.findFirst({
    where: {
      OR: [
        { customDomain: domain },
        { slug: domain.split(".")[0] }, // subdomain matching
      ],
      status: "ACTIVE",
    },
  });
}

export async function getTenantById(id: string): Promise<Tenant | null> {
  return prisma.tenant.findUnique({ where: { id } });
}

export async function resolveTenantFromRequest(
  hostname: string
): Promise<TenantContext> {
  // Strip www. and port
  const host = hostname.replace(/^www\./, "").replace(/:\d+$/, "");
  const isLocalhost = host === "localhost" || host.startsWith("localhost:");
  const isPrimaryDomain = host === "anvesah.com" || host.startsWith("anvesah.com:");

  // Consumer platform
  if (isLocalhost || isPrimaryDomain) {
    return { tenant: null, mode: "CONSUMER", isConsumer: true };
  }

  // Subdomain: abc.anvesah.com → slug "abc"
  if (host.endsWith(".anvesah.com")) {
    const slug = host.replace(".anvesah.com", "");
    const tenant = await getTenantBySlug(slug);
    if (tenant) {
      return { tenant, mode: "WHITE_LABEL", isConsumer: false };
    }
  }

  // Custom domain
  const tenant = await getTenantByDomain(host);
  if (tenant) {
    return { tenant, mode: "WHITE_LABEL", isConsumer: false };
  }

  // Default to consumer
  return { tenant: null, mode: "CONSUMER", isConsumer: true };
}

export function getBrandingConfig(tenant: Tenant | null): BrandingConfig {
  if (!tenant) {
    return {
      name: APP_CONFIG.name,
      logoUrl: null,
      faviconUrl: null,
      primaryColor: "#0F172A",
      secondaryColor: "#7C3AED",
      isWhiteLabel: false,
    };
  }

  return {
    name: tenant.name,
    logoUrl: tenant.logoUrl,
    faviconUrl: tenant.faviconUrl,
    primaryColor: tenant.primaryColor ?? "#0F172A",
    secondaryColor: tenant.secondaryColor ?? "#7C3AED",
    isWhiteLabel: true,
  };
}

export async function getUserMembership(
  userId: string,
  tenantId: string
): Promise<UserTenantMembership | null> {
  return prisma.userTenantMembership.findUnique({
    where: { userId_tenantId: { userId, tenantId } },
  });
}

export async function getUserMemberships(userId: string): Promise<UserTenantMembership[]> {
  return prisma.userTenantMembership.findMany({
    where: { userId, status: "ACTIVE" },
  });
}

export async function createTenant(data: {
  name: string;
  slug: string;
  type?: "WHITE_LABEL" | "CONSUMER";
  adminUserId: string;
}): Promise<Tenant> {
  return prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        name: data.name,
        slug: data.slug,
        type: data.type ?? "WHITE_LABEL",
        status: "PENDING",
      },
    });

    await tx.userTenantMembership.create({
      data: {
        userId: data.adminUserId,
        tenantId: tenant.id,
        role: "ADMIN",
        status: "ACTIVE",
      },
    });

    return tenant;
  });
}

export async function getAllTenants(options?: {
  status?: string;
  page?: number;
  limit?: number;
}) {
  const page = options?.page ?? 1;
  const limit = options?.limit ?? 20;
  const skip = (page - 1) * limit;

  const where = options?.status ? { status: options.status as "ACTIVE" | "SUSPENDED" | "PENDING" | "ARCHIVED" } : {};

  const [tenants, total] = await Promise.all([
    prisma.tenant.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { trips: true, memberships: true },
        },
      },
    }),
    prisma.tenant.count({ where }),
  ]);

  return { tenants, total, page, totalPages: Math.ceil(total / limit) };
}
