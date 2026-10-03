import { Metadata } from "next";
import { auth } from "@/server/auth";
import { redirect } from "next/navigation";
import { AIChat } from "@/features/ai/ai-chat";
import { getAISettings } from "@/server/ai/service";

export const metadata: Metadata = {
  title: "AI Travel Assistant",
};

export default async function AIPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const aiSettings = await getAISettings();

  return (
    <div className="container mx-auto px-4 max-w-4xl py-8 h-[calc(100vh-4rem)] flex flex-col">
      <div className="mb-4">
        <h1 className="text-2xl font-bold">AI Travel Assistant</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Ask me anything about trips, destinations, or travel planning.
        </p>
      </div>

      <AIChat
        userId={session.user.id ?? ""}
        aiSettings={aiSettings}
      />
    </div>
  );
}
