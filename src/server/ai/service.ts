import { prisma } from "@/db/prisma/client";
import { generateResponse, estimateCost, type AIMessage } from "./provider";
import { travelTools, executeTool } from "./tools";
import type { AIContext } from "@/types";

const SYSTEM_PROMPT_CONSUMER = `You are ANVESAH's AI Travel Assistant — a knowledgeable, friendly companion helping users find and plan trips.

Your job is to help users:
- Find trips that match their dates, budget, and interests
- Compare trip options
- Understand what's included in a trip
- Learn about other travelers and organizers
- Make informed travel decisions

Rules you MUST follow:
1. Only share information retrieved through your tools — never invent prices, availability, ratings, or reviews
2. When no trips are found, say so clearly and suggest adjusting filters
3. Be honest about what you don't know
4. Keep responses concise and helpful
5. Format numbers in Indian Rupees (₹) unless otherwise specified
6. Surface factual trust signals (ratings, verified organizers, review count) — don't make claims about safety outcomes`;

const SYSTEM_PROMPT_WHITE_LABEL = (tenantName: string) =>
  `You are the AI Travel Assistant for ${tenantName} — helping customers discover and book the perfect trip.

Your job is to help customers:
- Find packages that match their preferences and budget
- Compare available packages
- Understand itineraries and what's included
- Answer questions about ${tenantName}'s offerings

Rules you MUST follow:
1. Only recommend packages from ${tenantName}'s inventory — never suggest competitors
2. Only share information retrieved through your tools — never invent prices, availability, or inclusions
3. If a package detail is unavailable, say so clearly
4. Be professional, friendly, and helpful
5. Format budgets in Indian Rupees unless the customer specifies otherwise
6. Direct booking or payment inquiries to ${tenantName}'s team`;

export async function getOrCreateAIConversation(
  userId: string,
  tenantId: string | null | undefined,
  context?: AIContext
): Promise<string> {
  const conversation = await prisma.aIConversation.create({
    data: {
      userId,
      tenantId: tenantId ?? undefined,
      context: context ?? {},
    },
  });
  return conversation.id;
}

export async function sendAIMessage(options: {
  conversationId: string;
  userId: string;
  tenantId?: string | null;
  message: string;
  context?: AIContext;
  isWhiteLabel?: boolean;
  tenantName?: string;
  globalAIEnabled?: boolean;
  tenantAIEnabled?: boolean;
}): Promise<{ response: string; conversationId: string }> {
  const {
    conversationId,
    userId,
    tenantId,
    message,
    isWhiteLabel = false,
    tenantName = "ANVESAH",
    globalAIEnabled = true,
    tenantAIEnabled = true,
  } = options;

  if (!globalAIEnabled) {
    return {
      response: "The AI assistant is temporarily unavailable. You can still browse trips normally.",
      conversationId,
    };
  }

  if (isWhiteLabel && !tenantAIEnabled) {
    return {
      response: "The AI assistant is not available at this time. Please contact our team for help.",
      conversationId,
    };
  }

  // Save user message
  await prisma.aIMessage.create({
    data: {
      conversationId,
      role: "user",
      content: message,
    },
  });

  // Load conversation history
  const history = await prisma.aIMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    take: 20,
  });

  const systemPrompt = isWhiteLabel
    ? SYSTEM_PROMPT_WHITE_LABEL(tenantName)
    : SYSTEM_PROMPT_CONSUMER;

  const messages: AIMessage[] = [
    { role: "system", content: systemPrompt },
    ...history.map((m) => ({
      role: m.role as AIMessage["role"],
      content: m.content,
    })),
  ];

  const requestStart = Date.now();
  let finalResponse = "";
  let inputTokens = 0;
  let outputTokens = 0;
  const model = process.env.OPENROUTER_DEFAULT_MODEL ?? "openai/gpt-4o-mini";

  try {
    // Agentic loop with tool use
    let iterations = 0;
    const maxIterations = 5;
    let currentMessages = [...messages];

    while (iterations < maxIterations) {
      iterations++;

      const result = await generateResponse({
        messages: currentMessages,
        tools: travelTools,
        model,
      });

      if (result.usage) {
        inputTokens += result.usage.inputTokens;
        outputTokens += result.usage.outputTokens;
      }

      if (!result.toolCalls || result.toolCalls.length === 0) {
        finalResponse = result.content;
        break;
      }

      // Execute tool calls
      const toolResults: AIMessage[] = [];
      for (const toolCall of result.toolCalls) {
        const fnName = "function" in toolCall ? toolCall.function.name : "";
        const fnArgs = "function" in toolCall ? toolCall.function.arguments : "{}";
        const toolArgs = JSON.parse(fnArgs) as Record<string, unknown>;
        const toolResult = await executeTool(fnName, toolArgs, {
          tenantId: tenantId ?? undefined,
          userId,
        });

        toolResults.push({
          role: "tool",
          content: JSON.stringify(toolResult),
          tool_call_id: toolCall.id,
        });
      }

      currentMessages = [
        ...currentMessages,
        {
          role: "assistant" as const,
          content: result.content,
          tool_calls: result.toolCalls,
        },
        ...toolResults,
      ];
    }

    if (!finalResponse) {
      finalResponse = "I wasn't able to find the information you need. Could you rephrase your question?";
    }

    // Save assistant response
    await prisma.aIMessage.create({
      data: {
        conversationId,
        role: "assistant",
        content: finalResponse,
      },
    });

    // Track usage
    const latencyMs = Date.now() - requestStart;
    const cost = estimateCost(inputTokens, outputTokens, model);

    await prisma.aIRequest.create({
      data: {
        tenantId: tenantId ?? undefined,
        userId,
        conversationId,
        feature: "CHAT",
        provider: "OPENROUTER",
        model,
        status: "COMPLETED",
        inputTokens,
        outputTokens,
        estimatedCost: cost,
        latencyMs,
      },
    });

    if (tenantId && (inputTokens + outputTokens) > 0) {
      await prisma.tenant.update({
        where: { id: tenantId },
        data: { aiTokensUsedThisMonth: { increment: inputTokens + outputTokens } },
      });
    }

    return { response: finalResponse, conversationId };
  } catch (error) {
    const latencyMs = Date.now() - requestStart;

    await prisma.aIRequest.create({
      data: {
        tenantId: tenantId ?? undefined,
        userId,
        conversationId,
        feature: "CHAT",
        provider: "OPENROUTER",
        model,
        status: "FAILED",
        latencyMs,
        errorMessage: error instanceof Error ? error.message : "Unknown error",
      },
    });

    throw error;
  }
}

export async function getAISettings(): Promise<{
  globalEnabled: boolean;
  consumerEnabled: boolean;
  whitelabelEnabled: boolean;
  features: Record<string, boolean>;
}> {
  const flags = await prisma.featureFlag.findMany({
    where: {
      key: {
        in: [
          "GLOBAL_AI_ENABLED",
          "CONSUMER_AI_ENABLED",
          "WHITELABEL_AI_ENABLED",
          "AI_ASSISTANT",
          "AI_ITINERARY",
          "AI_REVIEW_SUMMARY",
          "AI_MATCHING",
          "AI_TRIP_COMPARISON",
        ],
      },
    },
  });

  const flagMap = Object.fromEntries(flags.map((f) => [f.key, f.enabled]));

  return {
    globalEnabled: flagMap.GLOBAL_AI_ENABLED !== false,
    consumerEnabled: flagMap.CONSUMER_AI_ENABLED !== false,
    whitelabelEnabled: flagMap.WHITELABEL_AI_ENABLED !== false,
    features: {
      assistant: flagMap.AI_ASSISTANT !== false,
      itinerary: flagMap.AI_ITINERARY !== false,
      reviewSummary: flagMap.AI_REVIEW_SUMMARY !== false,
      matching: flagMap.AI_MATCHING !== false,
      tripComparison: flagMap.AI_TRIP_COMPARISON !== false,
    },
  };
}
