"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sparkles, Send, User, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
}

interface AIChatProps {
  userId: string;
  tenantId?: string;
  isWhiteLabel?: boolean;
  tenantName?: string;
  aiSettings: {
    globalEnabled: boolean;
    consumerEnabled: boolean;
    whitelabelEnabled: boolean;
    features: Record<string, boolean>;
  };
}

const STARTER_PROMPTS = [
  "I want to visit Ladakh in December with ₹40,000 for 7 days",
  "Show me adventure trips under ₹30,000",
  "Find food and culture trips to Southeast Asia",
  "I want a relaxed beach trip for 5 days",
];

export function AIChat({
  userId,
  tenantId,
  isWhiteLabel = false,
  aiSettings,
}: AIChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const msgCounter = useRef(0);

  const aiEnabled =
    aiSettings.globalEnabled &&
    (isWhiteLabel ? aiSettings.whitelabelEnabled : aiSettings.consumerEnabled);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;
      setError(null);

      const userMsg: Message = {
        id: `msg-${++msgCounter.current}`,
        role: "user",
        content: text,
      };
      const assistantMsgId = `msg-${++msgCounter.current}`;

      setMessages((prev) => [
        ...prev,
        userMsg,
        { id: assistantMsgId, role: "assistant", content: "", streaming: true },
      ]);
      setInput("");
      setIsLoading(true);

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text, conversationId, tenantId, isWhiteLabel }),
        });

        if (!res.ok || !res.body) {
          throw new Error("Request failed");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buf += decoder.decode(value, { stream: true });
          const parts = buf.split("\n\n");
          buf = parts.pop() ?? "";

          for (const part of parts) {
            if (!part.startsWith("data: ")) continue;
            const raw = part.slice(6);
            try {
              const event = JSON.parse(raw) as { type: string; content?: string; conversationId?: string };
              if (event.type === "meta" && event.conversationId) {
                setConversationId(event.conversationId);
              } else if (event.type === "chunk" && event.content) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content: m.content + event.content }
                      : m
                  )
                );
              } else if (event.type === "done") {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantMsgId ? { ...m, streaming: false } : m
                  )
                );
              }
            } catch {}
          }
        }
      } catch (err) {
        setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId));
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setIsLoading(false);
        textareaRef.current?.focus();
      }
    },
    [isLoading, conversationId, tenantId, isWhiteLabel]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  if (!aiEnabled) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center max-w-sm">
          <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="h-7 w-7 text-muted-foreground" />
          </div>
          <h3 className="font-semibold mb-2">AI Assistant unavailable</h3>
          <p className="text-sm text-muted-foreground">
            The AI assistant is temporarily unavailable. You can still browse trips normally.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col rounded-2xl border border-border bg-card overflow-hidden min-h-0">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="h-16 w-16 rounded-2xl gradient-brand flex items-center justify-center mb-4">
              <Sparkles className="h-8 w-8 text-white" />
            </div>
            <h3 className="font-semibold text-lg mb-2">Your AI Travel Assistant</h3>
            <p className="text-muted-foreground text-sm max-w-sm mb-8">
              Ask me about trips, destinations, budgets, or travel planning. I&apos;ll search real trips and give you honest recommendations.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  className="text-left text-sm p-3 rounded-xl border border-border hover:border-primary/40 hover:bg-accent/30 transition-all"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={cn("flex gap-3", message.role === "user" ? "flex-row-reverse" : "flex-row")}
            >
              <Avatar className="h-7 w-7 flex-shrink-0 mt-0.5">
                <AvatarFallback
                  className={cn(
                    "text-xs",
                    message.role === "assistant" ? "gradient-brand text-white" : "bg-muted"
                  )}
                >
                  {message.role === "assistant" ? (
                    <Sparkles className="h-3.5 w-3.5" />
                  ) : (
                    <User className="h-3.5 w-3.5" />
                  )}
                </AvatarFallback>
              </Avatar>

              <div
                className={cn(
                  "max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
                  message.role === "user"
                    ? "bg-primary text-primary-foreground rounded-tr-sm"
                    : "bg-muted rounded-tl-sm"
                )}
              >
                {message.role === "assistant" ? (
                  <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0.5 prose-headings:my-2">
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                    {message.streaming && message.content === "" && (
                      <span className="inline-flex gap-0.5 items-center h-4">
                        <span className="h-1.5 w-1.5 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <span className="h-1.5 w-1.5 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <span className="h-1.5 w-1.5 bg-muted-foreground rounded-full animate-bounce" />
                      </span>
                    )}
                    {message.streaming && message.content !== "" && (
                      <span className="inline-block w-0.5 h-4 bg-foreground/50 animate-pulse ml-0.5 align-middle" />
                    )}
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap">{message.content}</p>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Error */}
      {error && (
        <div className="px-4 py-2 bg-destructive/10 border-t border-border">
          <p className="text-xs text-destructive flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5" />
            {error}
          </p>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-border">
        <div className="flex gap-2 items-end">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about trips, destinations, budget…"
            className="resize-none min-h-[44px] max-h-32 rounded-xl"
            rows={1}
            disabled={isLoading}
          />
          <Button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || isLoading}
            size="icon"
            className="gradient-brand text-white border-0 h-11 w-11 rounded-xl flex-shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-2 text-center">
          AI recommendations are based on real trips in our platform.
        </p>
      </div>
    </div>
  );
}
