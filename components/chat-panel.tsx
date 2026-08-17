"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { ArrowUp, RotateCcw, Target, AlertTriangle } from "lucide-react"
import type { Exam } from "@/lib/exams"
import { MessageContent } from "@/components/message-content"
import { cn } from "@/lib/utils"

type Props = {
  exam: Exam
  weakArea: string
  onReset: () => void
}

export function ChatPanel({ exam, weakArea, onReset }: Props) {
  const [input, setInput] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)
  const startedRef = useRef(false)
  const ExamIcon = exam.icon

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { exam: exam.name, weakArea },
      }),
    [exam.name, weakArea],
  )

  const { messages, sendMessage, status, error, regenerate } = useChat({ transport })

  const isBusy = status === "submitted" || status === "streaming"

  // Kick off the session with a starter prompt so the coach opens with a vignette.
  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true
    sendMessage({
      text: `I'm preparing for the ${exam.name} exam and want to focus on ${weakArea}. Begin my coaching session.`,
    })
  }, [exam.name, weakArea, sendMessage])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }, [messages, status])

  function submit() {
    const text = input.trim()
    if (!text || isBusy) return
    sendMessage({ text })
    setInput("")
  }

  return (
    <div className="mx-auto flex h-[100dvh] w-full max-w-3xl flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-border bg-card/80 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ExamIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {exam.name} Coach
            </p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Target className="size-3 text-primary" />
              <span className="truncate">{weakArea}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <RotateCcw className="size-3.5" />
          New session
        </button>
      </header>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-6">
        {messages.map((message) => {
          const text = message.parts
            .map((p) => (p.type === "text" ? p.text : ""))
            .join("")
          if (!text) return null
          const isUser = message.role === "user"
          return (
            <div
              key={message.id}
              className={cn("flex", isUser ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-3",
                  isUser
                    ? "rounded-br-md bg-primary text-primary-foreground"
                    : "rounded-bl-md border border-border bg-card text-card-foreground",
                )}
              >
                {isUser ? (
                  <p className="text-sm leading-relaxed">{text}</p>
                ) : (
                  <MessageContent text={text} />
                )}
              </div>
            </div>
          )
        })}

        {isBusy && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3.5">
              <Dot delay="0s" />
              <Dot delay="0.15s" />
              <Dot delay="0.3s" />
            </div>
          </div>
        )}

        {error && (
          <div className="flex justify-start">
            <div className="max-w-[90%] rounded-2xl rounded-bl-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-foreground">
              <p className="flex items-center gap-2 font-medium text-destructive">
                <AlertTriangle className="size-4" />
                Coaching request failed
              </p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                The AI Gateway couldn&apos;t complete this request. This usually
                means the Vercel AI Gateway needs a valid payment method on file
                to unlock free credits.
              </p>
              <button
                type="button"
                onClick={() => regenerate()}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <RotateCcw className="size-3.5" />
                Try again
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-border bg-card/80 px-4 py-3 backdrop-blur">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="flex items-end gap-2 rounded-2xl border border-border bg-background p-1.5 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/30"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                e.keyCode !== 229
              ) {
                e.preventDefault()
                submit()
              }
            }}
            rows={1}
            placeholder="Type your answer or ask for a hint..."
            className="max-h-32 min-h-9 flex-1 resize-none bg-transparent px-2.5 py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
            aria-label="Your message"
          />
          <button
            type="submit"
            disabled={!input.trim() || isBusy}
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors",
              input.trim() && !isBusy
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "cursor-not-allowed bg-muted text-muted-foreground",
            )}
            aria-label="Send message"
          >
            <ArrowUp className="size-4" />
          </button>
        </form>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          CertiPulse coaches with questions, not answers. Think it through.
        </p>
      </div>
    </div>
  )
}

function Dot({ delay }: { delay: string }) {
  return (
    <span
      className="size-2 animate-bounce rounded-full bg-muted-foreground/60"
      style={{ animationDelay: delay }}
    />
  )
}
