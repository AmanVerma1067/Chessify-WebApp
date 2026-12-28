"use client"

import { useState, useEffect, useRef } from "react"
import { useGame } from "@/components/game-context"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Bot, Loader2, Send, Users } from "lucide-react"
import { cn } from "@/lib/utils"

const replies = [
  "Interesting move.",
  "Let’s see where this goes.",
  "Thinking ahead…",
  "Your turn! Make it count.",
  "Let’s keep the game going.",
]

function getSenderLabel(color?: string) {
  if (color === "w") return "White"
  if (color === "b") return "Black"
  return "Spectator"
}

export default function BotChat() {
  const {
    botThinking,
    history,
    status,
    result,
    inCheck,
    gameType,
    pvpChatMessages,
    sendChat,
    connection,
    assignedColor,
    game,
  } = useGame()
  const [sending, setSending] = useState(false)
  const [pvpInput, setPvpInput] = useState("")
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  const messages =
    gameType === "pvp"
      ? pvpChatMessages.map((m) => ({ ...m, sender: "pvp" as const }))
      : [
          "Hello! I’m Chessify AI. Ready to play?",
          ...history
            .filter((move) => move.color === "b")
            .map((move, index) => `${move.san} — ${replies[index % replies.length]}`),
          ...(result
            ? [status]
            : inCheck
              ? [`${game.turn() === "w" ? "White" : "Black"} is in check.`]
              : []),
        ]
          .slice(-6)
          .map((text, id) => ({ id, text, sender: "bot" as const, timestamp: 0, color: "" }))

  useEffect(() => {
    const viewport = scrollAreaRef.current?.querySelector(
      "[data-radix-scroll-area-viewport]",
    ) as HTMLDivElement | null
    if (viewport) viewport.scrollTop = viewport.scrollHeight
  }, [messages.length, history.length, pvpChatMessages.length, botThinking])

  const handleSendChat = async () => {
    const trimmed = pvpInput.trim()
    if (sending || !trimmed) return
    const submitted = pvpInput
    setSending(true)
    if (await sendChat(trimmed)) {
      setPvpInput((value) => (value === submitted ? "" : value))
    }
    setSending(false)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-2 flex items-center gap-2 px-1">
        {gameType === "pvp" ? (
          <Users className="h-4 w-4 text-muted-foreground" />
        ) : (
          <Bot className="h-4 w-4 text-muted-foreground" />
        )}
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {gameType === "pvp" ? "Room Chat" : "AI Commentary"}
        </h2>
      </div>

      <ScrollArea
        ref={scrollAreaRef}
        className="h-[220px] min-h-0 flex-1 rounded-lg border border-line bg-background/70 p-3 lg:h-auto"
      >
        <div className="space-y-2.5">
          {messages.length === 0 && gameType === "pvp" && (
            <div className="flex min-h-[140px] items-center justify-center text-center">
              <p className="text-xs text-muted-foreground">
                No messages yet. Say hello to the room.
              </p>
            </div>
          )}

          {messages.map((message) => {
            const isOwnPvp = message.sender === "pvp" && message.color === assignedColor
            return (
              <div
                key={message.id}
                className={cn(
                  "max-w-[92%] rounded-lg border px-3 py-2 text-sm",
                  message.sender === "bot"
                    ? "border-line bg-surface-elevated text-foreground/90"
                    : isOwnPvp
                      ? "ml-auto border-primary/30 bg-emerald-950/35 text-foreground"
                      : "border-line bg-surface-elevated text-foreground/90",
                )}
              >
                {message.sender === "pvp" && (
                  <div className="mb-1 flex items-center justify-between gap-3">
                    <span
                      className={cn(
                        "text-[11px] font-semibold",
                        message.color === "w"
                          ? "text-foreground"
                          : message.color === "b"
                            ? "text-muted-foreground"
                            : "text-emerald-400",
                      )}
                    >
                      {getSenderLabel(message.color)}
                    </span>
                    {message.timestamp > 0 && (
                      <span className="text-[10px] text-muted-foreground tabular-nums">
                        {new Date(message.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}
                  </div>
                )}
                <p className="break-words leading-relaxed">{message.text}</p>
              </div>
            )
          })}

          {botThinking && gameType === "ai" && (
            <div className="flex items-center gap-2 rounded-lg border border-line bg-surface-elevated px-3 py-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              <span>AI is thinking…</span>
            </div>
          )}
        </div>
      </ScrollArea>

      {gameType === "pvp" && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void handleSendChat()
          }}
          className="mt-2.5 flex gap-2"
        >
          <label htmlFor="pvp-chat-input" className="sr-only">
            Chat message
          </label>
          <input
            id="pvp-chat-input"
            type="text"
            placeholder={
              assignedColor === "spectator"
                ? "Spectating — type to chat..."
                : "Type a message..."
            }
            maxLength={500}
            disabled={connection !== "online"}
            value={pvpInput}
            onChange={(e) => setPvpInput(e.target.value)}
            className="h-10 min-w-0 flex-1 rounded-md border border-line bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={sending || !pvpInput.trim() || connection !== "online"}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line-strong bg-surface-elevated text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  )
}
