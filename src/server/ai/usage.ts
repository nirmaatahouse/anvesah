import { prisma } from "@/db/prisma/client";

export const FREE_DAILY_LIMIT = 10;

export type UsageCheckResult =
  | { allowed: true; source: "pro" | "daily" | "credits"; remaining: number | null }
  | { allowed: false; dailyUsed: number; credits: number };

export async function isProOrganizer(userId: string): Promise<boolean> {
  const sub = await prisma.subscription.findFirst({
    where: {
      userId,
      status: "ACTIVE",
      plan: "TRAVELER_PLUS",
      currentPeriodEnd: { gte: new Date() },
    },
    select: { id: true },
  });
  return !!sub;
}

export async function checkAndIncrementUsage(userId: string): Promise<UsageCheckResult> {
  if (await isProOrganizer(userId)) {
    return { allowed: true, source: "pro", remaining: null };
  }

  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

  const usage = await prisma.aIUsageDay.upsert({
    where: { userId_date: { userId, date: today } },
    create: { userId, date: today, count: 1 },
    update: { count: { increment: 1 } },
  });

  if (usage.count <= FREE_DAILY_LIMIT) {
    return { allowed: true, source: "daily", remaining: FREE_DAILY_LIMIT - usage.count };
  }

  // Daily limit hit — try credits
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { aiCredits: true } });
  if (user && user.aiCredits > 0) {
    await Promise.all([
      prisma.user.update({ where: { id: userId }, data: { aiCredits: { decrement: 1 } } }),
      // Roll back the over-count on daily usage so the day counter stays accurate
      prisma.aIUsageDay.update({
        where: { userId_date: { userId, date: today } },
        data: { count: { decrement: 1 } },
      }),
    ]);
    return { allowed: true, source: "credits", remaining: user.aiCredits - 1 };
  }

  // Roll back the over-count
  await prisma.aIUsageDay.update({
    where: { userId_date: { userId, date: today } },
    data: { count: { decrement: 1 } },
  });

  return { allowed: false, dailyUsed: FREE_DAILY_LIMIT, credits: 0 };
}

export async function getUsageStatus(userId: string): Promise<{
  plan: "free" | "pro";
  dailyUsed: number;
  dailyLimit: number;
  remaining: number | null;
  credits: number;
}> {
  if (await isProOrganizer(userId)) {
    return { plan: "pro", dailyUsed: 0, dailyLimit: FREE_DAILY_LIMIT, remaining: null, credits: 0 };
  }

  const today = new Date().toISOString().slice(0, 10);
  const [usage, user] = await Promise.all([
    prisma.aIUsageDay.findUnique({
      where: { userId_date: { userId, date: today } },
      select: { count: true },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { aiCredits: true } }),
  ]);

  const dailyUsed = Math.min(usage?.count ?? 0, FREE_DAILY_LIMIT);
  const credits = user?.aiCredits ?? 0;
  return {
    plan: "free",
    dailyUsed,
    dailyLimit: FREE_DAILY_LIMIT,
    remaining: FREE_DAILY_LIMIT - dailyUsed,
    credits,
  };
}
