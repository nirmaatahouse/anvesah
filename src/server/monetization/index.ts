import { prisma } from "@/db/prisma/client";

export async function isMonetizationEnabled(): Promise<boolean> {
  const flag = await prisma.featureFlag.findUnique({
    where: { key: "monetization_enabled" },
    select: { enabled: true },
  });
  // Default false — free mode during onboarding. Flip ON in Settings when ready to charge.
  return flag?.enabled ?? false;
}
