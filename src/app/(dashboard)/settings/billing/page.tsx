import { redirect } from "next/navigation";
import { auth } from "@/server/auth";
import { prisma } from "@/db/prisma/client";
import { getUsageStatus } from "@/server/ai/usage";
import { BillingClient } from "./billing-client";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Billing & Plan | ANVESAH" };

export default async function BillingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/settings/billing");

  const userId = session.user.id;

  const [usage, subscription, payments] = await Promise.all([
    getUsageStatus(userId),
    prisma.subscription.findFirst({
      where: { userId, plan: "TRAVELER_PLUS", status: "ACTIVE" },
      select: { currentPeriodEnd: true, currentPeriodStart: true },
    }),
    prisma.payment.findMany({
      where: { userId, status: "COMPLETED" },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, type: true, amount: true, createdAt: true, tripId: true, trip: { select: { title: true } } },
    }),
  ]);

  return (
    <BillingClient
      usage={usage}
      subscription={subscription ? {
        currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
        currentPeriodStart: subscription.currentPeriodStart.toISOString(),
      } : null}
      payments={payments.map((p) => ({
        id: p.id,
        type: p.type,
        amount: p.amount,
        createdAt: p.createdAt.toISOString(),
        tripTitle: p.trip?.title ?? null,
      }))}
    />
  );
}
