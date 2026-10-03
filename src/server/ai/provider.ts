import OpenAI from "openai";
import { AI_CONFIG } from "@/config";

export type AIMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  tool_call_id?: string;
  tool_calls?: OpenAI.Chat.ChatCompletionMessageToolCall[];
};

export type AITool = OpenAI.Chat.ChatCompletionTool;

export interface GenerateOptions {
  messages: AIMessage[];
  tools?: AITool[];
  model?: string;
  maxTokens?: number;
  temperature?: number;
  stream?: false;
}

export interface StreamOptions extends Omit<GenerateOptions, "stream"> {
  stream: true;
  onChunk: (chunk: string) => void;
  onToolCall?: (toolName: string, args: unknown) => void;
}

let _client: OpenAI | null = null;

function getClient(): OpenAI {
  if (_client) return _client;

  _client = new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY ?? "",
    baseURL: AI_CONFIG.openrouterBaseUrl,
    defaultHeaders: {
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      "X-Title": "ANVESAH Travel Platform",
    },
  });

  return _client;
}

export async function generateResponse(options: GenerateOptions): Promise<{
  content: string;
  toolCalls?: OpenAI.Chat.ChatCompletionMessageToolCall[];
  usage?: { inputTokens: number; outputTokens: number };
}> {
  const client = getClient();
  const model = options.model ?? AI_CONFIG.defaultModel;

  const response = await client.chat.completions.create({
    model,
    messages: options.messages as OpenAI.Chat.ChatCompletionMessageParam[],
    tools: options.tools,
    max_tokens: options.maxTokens ?? AI_CONFIG.maxTokens,
    temperature: options.temperature ?? AI_CONFIG.temperature,
  });

  const choice = response.choices[0];
  const content = choice.message.content ?? "";
  const toolCalls = choice.message.tool_calls;

  return {
    content,
    toolCalls,
    usage: response.usage
      ? {
          inputTokens: response.usage.prompt_tokens,
          outputTokens: response.usage.completion_tokens,
        }
      : undefined,
  };
}

export async function streamResponse(options: StreamOptions): Promise<{
  fullContent: string;
  usage?: { inputTokens: number; outputTokens: number };
}> {
  const client = getClient();
  const model = options.model ?? AI_CONFIG.defaultModel;

  const stream = await client.chat.completions.create({
    model,
    messages: options.messages as OpenAI.Chat.ChatCompletionMessageParam[],
    tools: options.tools,
    max_tokens: options.maxTokens ?? AI_CONFIG.maxTokens,
    temperature: options.temperature ?? AI_CONFIG.temperature,
    stream: true,
    stream_options: { include_usage: true },
  });

  let fullContent = "";
  let usage: { inputTokens: number; outputTokens: number } | undefined;

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta;

    if (delta?.content) {
      fullContent += delta.content;
      options.onChunk(delta.content);
    }

    if (chunk.usage) {
      usage = {
        inputTokens: chunk.usage.prompt_tokens,
        outputTokens: chunk.usage.completion_tokens,
      };
    }
  }

  return { fullContent, usage };
}

export function estimateCost(
  inputTokens: number,
  outputTokens: number,
  model: string
): number {
  // Approximate costs in USD (OpenRouter pricing varies)
  const costs: Record<string, { input: number; output: number }> = {
    "openai/gpt-4o-mini": { input: 0.00015, output: 0.0006 },
    "openai/gpt-4o": { input: 0.005, output: 0.015 },
  };

  const pricing = costs[model] ?? { input: 0.001, output: 0.003 };
  return (inputTokens / 1000) * pricing.input + (outputTokens / 1000) * pricing.output;
}
