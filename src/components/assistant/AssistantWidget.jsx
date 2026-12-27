"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Send, Sparkles, X } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { api } from "@/lib/api";
import { cn, formatTaka } from "@/lib/format";

const WELCOME = {
  role: "assistant",
  content:
    "Hi! I'm Bechedaw Assistant 👋 Tell me what you're looking for — your budget, category, condition or city — and I'll find real, approved listings on Bechedaw.com.",
  listings: [],
};

const SUGGESTIONS = [
  "Used bicycle under 10,000 taka in Dhaka",
  "Like-new phone below 30,000",
  "Books in good condition",
];

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setShowHint(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, sending, open]);

  const sendMessage = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || sending) return;
    setInput("");
    const history = messages
      .filter((message) => !message.welcome)
      .slice(-8)
      .map((message) => ({ role: message.role, content: message.content }));

    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setSending(true);
    try {
      const res = await api.post("/api/assistant/chat", { message: text, history }, { auth: false });
      const data = res.data;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          listings: data.listings || [],
          source: data.source,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error?.message ||
            "I couldn't reach the assistant just now. Please try again in a moment, or browse listings directly.",
          listings: [],
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {open ? (
        <section
          aria-label="Bechedaw Assistant chat"
          className="fixed right-3 bottom-3 z-[60] flex h-[min(34rem,calc(100vh-1.5rem))] w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl animate-pop sm:right-5 sm:bottom-5"
        >
          <div className="flex items-center gap-3 bg-gradient-to-r from-brand-800 to-brand-600 px-4 py-3.5 text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
              <Bot className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-sm font-bold">
                Bechedaw Assistant <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              </p>
              <p className="truncate text-xs text-brand-100">Finds real approved listings for you</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-brand-50 transition hover:bg-white/15"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 px-4 py-4">
            {messages.map((message, index) => (
              <div key={index} className={cn("flex flex-col", message.role === "user" ? "items-end" : "items-start")}>
                <div
                  className={cn(
                    "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line shadow-sm",
                    message.role === "user"
                      ? "rounded-br-md bg-brand-600 text-white"
                      : message.error
                        ? "rounded-bl-md border border-rose-200 bg-rose-50 text-rose-800"
                        : "rounded-bl-md border border-slate-200 bg-white text-slate-700",
                  )}
                >
                  {message.content}
                </div>

                {message.listings?.length > 0 ? (
                  <div className="mt-2 grid w-full max-w-[92%] gap-2">
                    {message.listings.map((listing) => (
                      <Link
                        key={listing.id}
                        href={`/listings/${listing.id}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition hover:border-brand-300 hover:bg-brand-50/50"
                      >
                        <SafeImage
                          src={listing.images?.[0]}
                          alt={listing.title}
                          className="h-12 w-12 shrink-0 rounded-lg object-cover"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-1 block text-xs font-semibold text-slate-900">{listing.title}</span>
                          <span className="mt-0.5 block text-[11px] text-slate-500">
                            {[listing.condition, listing.location].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-extrabold text-brand-700">{formatTaka(listing.price)}</span>
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}

            {sending ? (
              <div className="flex items-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand-400 [animation-delay:-0.2s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand-500 [animation-delay:-0.1s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-brand-600" />
                  <span className="ml-1.5 text-xs font-medium text-slate-500">Searching live listings…</span>
                </div>
              </div>
            ) : null}
          </div>

          {messages.length <= 1 ? (
            <div className="flex flex-wrap gap-1.5 border-t border-slate-100 bg-white px-3 pt-3">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => sendMessage(suggestion)}
                  disabled={sending}
                  className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1.5 text-[11px] font-semibold text-brand-800 transition hover:bg-brand-100 disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          ) : null}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-100 bg-white p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="e.g. used bike under 8k in Dhaka"
              maxLength={600}
              aria-label="Message Bechedaw Assistant"
              className="input h-11 flex-1 rounded-full"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="btn-primary h-11 w-11 shrink-0 rounded-full !px-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      ) : (
        <div className="fixed right-3 bottom-3 z-[60] flex items-center gap-2 sm:right-5 sm:bottom-5">
          {showHint && !open ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="hidden rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-lg transition hover:border-brand-300 hover:text-brand-700 sm:block"
            >
              Need help finding something?
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open Bechedaw Assistant"
            className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-[0_12px_30px_-8px_rgba(21,105,75,0.7)] transition hover:scale-105 active:scale-95"
          >
            <Bot className="h-6 w-6" />
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-amber-950 ring-2 ring-white">
              <Sparkles className="h-2.5 w-2.5" />
            </span>
          </button>
        </div>
      )}
    </>
  );
}
