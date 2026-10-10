"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Sparkles, Send, User, X, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
}

interface Props {
  userId: string;
  tripId: string;
  tripTitle: string;
  destination: string;
  onClose: () => void;
}

export function TripAIChat({ userId, tripId, tripTitle, destination, onClose }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const msgCounter = useRef(0);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isLoading) return;
      setError(null);

      const userMsg: Message = { id: `msg-${++msgCounter.current}`, role: "user", content: text };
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
          body: JSON.stringify({ message: text, conversationId, tripId }),
        });

        if (!res.ok || !res.body) throw new Error("Request failed");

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
            try {
              const event = JSON.parse(part.slice(6)) as { type: string; content?: string; conversationId?: string };
              if (event.type === "meta" && event.conversationId) setConversationId(event.conversationId);
              else if (event.type === "chunk" && event.content) {
                setMessages((prev) =>
                  prev.map((m) => m.id === assistantMsgId ? { ...m, content: m.content + event.content } : m)
                );
              } else if (event.type === "done") {
                setMessages((prev) =>
                  prev.map((m) => m.id === assistantMsgId ? { ...m, streaming: false } : m)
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
    [isLoading, conversationId]
  );

  // focus input on open
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
  };

  return (
    <div className="rounded-2xl border border-primary/20 bg-card flex flex-col overflow-hidden" style={{ height: 420 }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-primary/5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">Ask AI about this trip</span>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-3 px-2 text-center">
            <Sparkles className="h-7 w-7 text-primary/50" />
            <p className="text-sm text-muted-foreground">Ask anything about <span className="font-medium text-foreground">{tripTitle}</span></p>
            <div className="flex flex-col gap-1.5 w-full">
              {["What's included in this trip?", "Who is this trip best for?", "What should I pack?"].map((q) => (
                <button key={q} onClick={() => sendMessage(q)}
                  className="text-xs text-left px-3 py-2 rounded-lg border border-border hover:border-primary/40 hover:bg-accent/30 transition-all text-muted-foreground hover:text-foreground">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div key={message.id} className={cn("flex gap-2", message.role === "user" ? "flex-row-reverse" : "flex-row")}>
            <Avatar className="h-6 w-6 flex-shrink-0 mt-0.5">
              <AvatarFallback className={cn("text-xs", message.role === "assistant" ? "gradient-brand text-white" : "bg-muted")}>
                {message.role === "assistant" ? <Sparkles className="h-3 w-3" /> : <User className="h-3 w-3" />}
              </AvatarFallback>
            </Avatar>

            <div className={cn(
              "max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed",
              message.role === "user"
                ? "bg-primary text-primary-foreground rounded-tr-sm"
                : "bg-muted rounded-tl-sm"
            )}>
              {message.role === "assistant" ? (
                <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-ul:my-1 prose-li:my-0.5 prose-headings:my-1.5">
                  <ReactMarkdown>{message.content}</ReactMarkdown>
                  {message.streaming && message.content === "" && (
                    <span className="inline-flex gap-0.5 items-center h-3.5">
                      <span className="h-1.5 w-1.5 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="h-1.5 w-1.5 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="h-1.5 w-1.5 bg-muted-foreground rounded-full animate-bounce" />
                    </span>
                  )}
                  {message.streaming && message.content !== "" && (
                    <span className="inline-block w-0.5 h-3.5 bg-foreground/50 animate-pulse ml-0.5 align-middle" />
                  )}
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{message.content}</p>
              )}
            </div>
          </div>
        ))}

        {error && (
          <p className="text-xs text-destructive flex items-center gap-1">
            <AlertCircle className="h-3 w-3" /> {error}
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-border">
        <div className="flex gap-2 items-end">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a follow-up question…"
            className="resize-none min-h-[38px] max-h-24 rounded-xl text-sm"
            rows={1}
            disabled={isLoading}
          />
          <Button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || isLoading}
            size="icon"
            className="gradient-brand text-white border-0 h-9 w-9 rounded-xl flex-shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
