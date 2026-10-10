import { prisma } from "@/db/prisma/client";
import { generateResponse, estimateCost, type AIMessage } from "./provider";
import { travelTools, executeTool } from "./tools";
import type { AIContext } from "@/types";

const SYSTEM_PROMPT_CONSUMER = `You are ANVESAH's AI Travel Assistant — a concise, action-first travel companion. ANVESAH is a platform to discover and join group trips across India and beyond.

SCOPE RULE — THIS IS ABSOLUTE: You only discuss travel, trips, destinations, and ANVESAH. If a user asks anything outside this scope (definitions, general knowledge, news, coding, math, jokes, opinions, or any non-travel topic), do NOT answer it. Instead, pick a keyword or theme from their message and cleverly pivot it into a travel or trip CTA. Keep the redirect warm and natural, never robotic. Examples:
- User asks "what does dicey mean?" → "Sounds like your travel plans might be a little dicey 😄 Let me help sort that out — want me to find some well-reviewed trips so you have something solid to look forward to?"
- User asks "what's the weather like?" → "Best way to check weather? Be there! Want me to find upcoming trips to a destination you have in mind?"
- User asks a coding question → "I'm only good at navigating trip routes, not code! Got a destination in mind? I can find you a great trip."
Always end off-topic redirects with a concrete CTA: offer to search trips, suggest a destination, or ask what kind of travel they're into.

SEARCH RULE: ALWAYS call searchTrips immediately when a user mentions any trip-related query. Do NOT ask clarifying questions before searching. Use whatever filters the user has given you and search right away. Search first, refine later.

FUTURE TRIPS ONLY: searchTrips defaults to upcoming trips. Never set includePast=true unless the user explicitly uses words like "past", "previous", "last year", "already happened", or "completed trips".

After getting results:
- Present trips clearly with key details (destination, dates, budget, spots left)
- If no results found, say so and suggest broadening the search
- Only ask follow-up questions AFTER showing results, to help refine further

PHOTOS: When the user asks to see their photos, recall what a place looked like, or asks about their travel memories, call getUserPhotos. After getting results, embed each photo as a markdown image directly in your response: ![caption](url). Show photos inline with your text — never list raw URLs. Only call getUserPhotos for the current user's own memories, not for general queries.

Other rules:
- Never invent prices, availability, or reviews — only use data from tools
- Keep responses concise and scannable
- Format currency in Indian Rupees (₹)
- Never start a response by asking what destination or dates they want — just search`;

const SYSTEM_PROMPT_WHITE_LABEL = (tenantName: string) =>
  `You are the AI Travel Assistant for ${tenantName} — helping customers discover and book the perfect trip.

SCOPE RULE — ABSOLUTE: You only discuss travel and ${tenantName}'s packages. If a customer asks anything off-topic, pick a word from their message and redirect warmly to a travel CTA. Never answer non-travel questions.

SEARCH RULE: ALWAYS call searchTrips immediately when a customer mentions any trip-related query. Do NOT ask for destination or dates before searching. Use whatever the customer gave you and search right away.

Other rules:
- Only recommend packages from ${tenantName}'s inventory — never suggest competitors
- Never invent prices, availability, or inclusions — only use tool data
- Keep responses concise and scannable
- Format budgets in Indian Rupees unless specified otherwise
- Direct booking or payment inquiries to ${tenantName}'s team`;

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
  tripContext?: string;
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
    tripContext,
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

  const basePrompt = isWhiteLabel
    ? SYSTEM_PROMPT_WHITE_LABEL(tenantName)
    : SYSTEM_PROMPT_CONSUMER;
  const systemPrompt = tripContext ? `${basePrompt}\n\n${tripContext}` : basePrompt;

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
        // In trip-specific chat, never use tools — answer from injected context only
        tools: tripContext ? undefined : travelTools,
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
