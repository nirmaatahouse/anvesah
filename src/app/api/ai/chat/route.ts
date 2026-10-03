import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/server/auth";
import { z } from "zod/v4";
import {
  sendAIMessage,
  getOrCreateAIConversation,
  getAISettings,
} from "@/server/ai/service";
import { getUserMembership } from "@/server/tenants/service";
import { prisma } from "@/db/prisma/client";

const schema = z.object({
  message: z.string().min(1).max(2000),
  conversationId: z.string().optional(),
  tenantId: z.string().optional(),
  isWhiteLabel: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const { message, conversationId: existingConvId, tenantId, isWhiteLabel } = parsed.data;

    // Verify AI is enabled
    const settings = await getAISettings();
    if (!settings.globalEnabled) {
      return NextResponse.json({
        success: true,
        response: "The AI assistant is temporarily unavailable. You can still browse trips normally.",
        conversationId: null,
      });
    }

    // Tenant isolation: verify user belongs to tenant if specified
    if (tenantId) {
      const membership = await getUserMembership(userId, tenantId);
      if (!membership) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }
    }

    // Get or create conversation
    let conversationId = existingConvId;
    if (!conversationId) {
      conversationId = await getOrCreateAIConversation(userId, tenantId ?? null);
    } else {
      // Verify conversation belongs to user
      const conv = await prisma.aIConversation.findUnique({
        where: { id: conversationId },
        select: { userId: true },
      });
      if (!conv || conv.userId !== userId) {
        return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
      }
    }

    // Get tenant info for white-label context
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

    const result = await sendAIMessage({
      conversationId,
      userId,
      tenantId: tenantId ?? null,
      message,
      isWhiteLabel: isWhiteLabel ?? false,
      tenantName,
      globalAIEnabled: settings.globalEnabled,
      tenantAIEnabled,
    });

    return NextResponse.json({
      success: true,
      response: result.response,
      conversationId: result.conversationId,
    });
  } catch (error) {
    console.error("AI chat error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "AI assistant is temporarily unavailable. Please try again.",
      },
      { status: 500 }
    );
  }
}
