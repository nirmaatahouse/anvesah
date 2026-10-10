import { Metadata } from "next";
import { prisma } from "@/db/prisma/client";
import { SettingsClient } from "./settings-client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings | Super Admin" };

export default async function AdminSettingsPage() {
  const monetizationFlag = await prisma.featureFlag.findUnique({
    where: { key: "monetization_enabled" },
    select: { enabled: true },
  });
  const monetizationEnabled = monetizationFlag?.enabled ?? false;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Platform-wide configuration and monetization control.</p>
      </div>

      <div className="space-y-6 max-w-2xl">
        <SettingsClient monetizationEnabled={monetizationEnabled} />

        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="font-semibold text-sm mb-1">Payment Gateway</h3>
          <p className="text-sm text-muted-foreground">
            Razorpay. Set <code className="text-xs bg-muted px-1 py-0.5 rounded">RAZORPAY_KEY_ID</code> and{" "}
            <code className="text-xs bg-muted px-1 py-0.5 rounded">RAZORPAY_KEY_SECRET</code> in{" "}
            <code className="text-xs bg-muted px-1 py-0.5 rounded">.env.local</code> to activate payments.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="font-semibold text-sm mb-1">AI Provider</h3>
          <p className="text-sm text-muted-foreground">
            OpenRouter → <code className="text-xs bg-muted px-1 py-0.5 rounded">gpt-4o-mini</code>. Configure via{" "}
            <code className="text-xs bg-muted px-1 py-0.5 rounded">OPENAI_API_KEY</code> and{" "}
            <code className="text-xs bg-muted px-1 py-0.5 rounded">OPENAI_BASE_URL</code>.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="font-semibold text-sm mb-1">Database</h3>
          <p className="text-sm text-muted-foreground">
            Neon (PostgreSQL serverless). Schema changes via{" "}
            <code className="text-xs bg-muted px-1 py-0.5 rounded">prisma db push</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
