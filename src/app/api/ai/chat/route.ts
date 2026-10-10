import { NextRequest } from "next/server";
import { auth } from "@/server/auth";
import { z } from "zod/v4";
import {
  sendAIMessage,
  getOrCreateAIConversation,
  getAISettings,
} from "@/server/ai/service";
import { getUserMembership } from "@/server/tenants/service";
import { checkAndIncrementUsage } from "@/server/ai/usage";
import { prisma } from "@/db/prisma/client";

const schema = z.object({
  message: z.string().min(1).max(2000),
  conversationId: z.string().nullish(),
  tenantId: z.string().nullish(),
  isWhiteLabel: z.boolean().optional(),
  tripId: z.string().nullish(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return Response.json({ error: "Invalid input" }, { status: 400 });
    }

    const { message, conversationId: existingConvId, tenantId, isWhiteLabel, tripId } = parsed.data;

    // Trip-specific chat is always free. General chat is rate-limited.
    if (!tripId) {
      const usage = await checkAndIncrementUsage(userId);
      if (!usage.allowed) {
        return Response.json(
          { error: "LIMIT_REACHED", dailyUsed: usage.dailyUsed, credits: usage.credits },
          { status: 429 }
        );
      }
    }

    const settings = await getAISettings();
    if (!settings.globalEnabled) {
      return streamText(
        "The AI assistant is temporarily unavailable. You can still browse trips normally.",
        null
      );
    }

    if (tenantId) {
      const membership = await getUserMembership(userId, tenantId);
      if (!membership) {
        return Response.json({ error: "Access denied" }, { status: 403 });
      }
    }

    let conversationId = existingConvId ?? undefined;
    if (!conversationId) {
      conversationId = await getOrCreateAIConversation(userId, tenantId ?? null);
    } else {
      const conv = await prisma.aIConversation.findUnique({
        where: { id: conversationId },
        select: { userId: true },
      });
      if (!conv || conv.userId !== userId) {
        return Response.json({ error: "Conversation not found" }, { status: 404 });
      }
    }

    let tenantName = "ANVESAH";
    let tenantAIEnabled = true;

    if (tenantId && isWhiteLabel) {
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { name: true, aiEnabled: true, aiAssistantEnabled: true },
      });
      if (tenant) {
        tenantName = tenant.name;
        tenantAIEnabled = tenant.aiEnabled && tenant.aiAssistantEnabled;
      }
    }

    let tripContext: string | undefined;
    if (tripId) {
      const trip = await prisma.trip.findUnique({
        where: { id: tripId },
        select: {
          id: true,
          title: true,
          destination: true,
          description: true,
          startDate: true,
          endDate: true,
          duration: true,
          priceMin: true,
          priceMax: true,
          currency: true,
          capacity: true,
          travelStyles: true,
          activities: true,
          includes: true,
          excludes: true,
          requiresApproval: true,
          createdBy: { select: { name: true } },
          _count: { select: { members: true } },
        },
      });
      if (trip) {
        tripContext = `
You are answering questions about ONE specific trip. Your answers must be based ONLY on the trip data below. Do NOT search for other trips, do NOT suggest alternatives, do NOT mention any other destination. If the user asks something not covered by the data below, say you don't have that information for this trip.

Trip ID: ${trip.id}
Title: ${trip.title}
Destination: ${trip.destination}
Description: ${trip.description}
Organizer: ${trip.createdBy.name ?? "Unknown"}
Dates: ${trip.startDate ? `${trip.startDate.toDateString()} → ${trip.endDate?.toDateString() ?? "TBD"}` : "Flexible / TBD"}
Duration: ${trip.duration ? `${trip.duration} days` : "Not specified"}
Budget: ${trip.priceMin || trip.priceMax ? `₹${trip.priceMin ?? "?"} – ₹${trip.priceMax ?? "?"}` : "Not specified"}
Spots: ${trip._count.members} joined / ${trip.capacity} max${trip.requiresApproval ? " (approval required to join)" : ""}
Travel styles: ${trip.travelStyles.join(", ") || "Not specified"}
Activities: ${trip.activities.join(", ") || "Not specified"}
Includes: ${trip.includes.join(", ") || "Not specified"}
Excludes: ${trip.excludes.join(", ") || "Not specified"}`.trim();
      }
    }

    const result = await sendAIMessage({
      conversationId,
      userId,
      tenantId: tenantId ?? null,
      message,
      isWhiteLabel: isWhiteLabel ?? false,
      tenantName,
      globalAIEnabled: settings.globalEnabled,
      tenantAIEnabled,
      tripContext,
    });

    return streamText(result.response, result.conversationId);
  } catch (error) {
    console.error("AI chat error:", error);
    return streamText(
      "AI assistant is temporarily unavailable. Please try again.",
      null
    );
  }
}

function streamText(text: string, conversationId: string | null) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));

      if (conversationId) {
        send({ type: "meta", conversationId });
      }

      // Stream token by token with natural pacing
      const tokens = text.split(/(\s+)/);
      for (const token of tokens) {
        if (token === "") continue;
        send({ type: "chunk", content: token });
        await new Promise((r) => setTimeout(r, token.match(/^\s+$/) ? 5 : 18));
      }

      send({ type: "done" });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
