"use client"

import { useState, useEffect, useRef } from "react"
import { useGame } from "@/components/game-context"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Loader2, Bot, AlertCircle, Send, Users } from "lucide-react"
import { motion } from "framer-motion"

const replies = ["Interesting move.", "Let’s see where this goes.", "Thinking ahead…", "Your turn! Make it count.", "Let’s keep the game going."]

export default function BotChat() {
  const { botThinking, history, status, result, inCheck, gameType, pvpChatMessages, sendChat, connection, assignedColor, game } = useGame()
  const [sending, setSending] = useState(false)
  const [pvpInput, setPvpInput] = useState("")
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const messages = gameType === "pvp"
    ? pvpChatMessages.map(m => ({ ...m, sender: "pvp" }))
    : ["Hello! I’m Chessify AI. Ready to play?",
      ...history.filter(move => move.color === "b").map((move, index) => move.san + " — " + replies[index % replies.length]),
      ...(result ? [status] : inCheck ? [(game.turn() === "w" ? "White" : "Black") + " is in check."] : [])
    ].slice(-6).map((text, id) => ({ id, text, sender: "bot", timestamp: 0, color: "" }))

  // Auto-scroll
  useEffect(() => {
    const viewport = scrollAreaRef.current?.querySelector(
      "[data-radix-scroll-area-viewport]"
    ) as HTMLDivElement | null
    if (viewport) viewport.scrollTop = viewport.scrollHeight
  }, [messages.length, history, pvpChatMessages, botThinking])

  const getSenderLabel = (color?: string) => {
    if (color === "w") return "White"
    if (color === "b") return "Black"
    return "Spectator"
  }

  const handleSendChat = async () => {
    if (sending || !pvpInput.trim()) return
    setSending(true)
    if (await sendChat(pvpInput.trim())) setPvpInput(value => value === pvpInput ? "" : value)
    setSending(false)
  }

  return (
    <motion.div
      className="h-full flex flex-col"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="flex items-center mb-3">
        {gameType === "pvp" ? (
          <Users className="h-6 w-6 text-slate-300 mr-2" />
        ) : (
          <Bot className="h-6 w-6 text-slate-300 mr-2" />
        )}
        <h3 className="text-xl font-semibold text-slate-100">
          {gameType === "pvp" ? "Player Chat" : "AI Analysis"}
        </h3>
      </div>

      <ScrollArea
        ref={scrollAreaRef}
        className="flex-grow border rounded-md p-4 bg-slate-900/50 border-slate-800"
      >
        <div className="space-y-4">
          {messages.length === 0 && gameType === "pvp" && (
            <p className="text-slate-500 text-center text-sm py-4">
              Chat with your opponent here!
            </p>
          )}
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={`p-3 rounded-lg max-w-[90%] ${message.sender === "bot"
                ? "ml-auto bg-slate-800 border border-slate-700"
                : message.sender === "pvp"
                  ? message.color === assignedColor
                    ? "ml-auto bg-slate-700 border border-slate-600"
                    : "bg-slate-800 border border-slate-700"
                  : "bg-slate-800/80 border border-slate-700"
                }`}
            >
              <div className="flex items-start space-x-2">
                {message.sender === "pvp" ? (
                  <Users className="h-4 w-4 text-slate-400 mt-0.5 flex-shrink-0" />
                ) : message.sender === "bot" ? (
                  <Bot className="h-4 w-4 text-slate-400 mt-0.5 flex-shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-slate-500 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1">
                  {message.sender === "pvp" && (
                    <p className="text-xs text-slate-400 mb-0.5 font-medium">
                      {getSenderLabel(message.color)}
                    </p>
                  )}
                  <p className="text-base leading-relaxed text-slate-100">{message.text}</p>
                  <p className="text-xs text-slate-500 mt-1">{message.timestamp ? new Date(message.timestamp).toLocaleTimeString() : null}</p>
                </div>
              </div>
            </motion.div>
          ))}

          {botThinking && gameType === "ai" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center space-x-3 p-3 bg-slate-800/50 rounded-lg border border-slate-700"
            >
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              <span className="text-base text-slate-300">AI is thinking...</span>
            </motion.div>
          )}
        </div>
      </ScrollArea>

      {gameType === "pvp" ? (
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            placeholder={assignedColor === "spectator" ? "Spectating — type to chat..." : "Type a message..."}
            maxLength={500} disabled={connection !== "online"}
            value={pvpInput}
            onChange={(e) => setPvpInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
            className="flex-1 px-3 py-2 rounded-md bg-slate-800 border border-slate-700 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-slate-500"
          />
          <button
            onClick={handleSendChat}
            aria-label="Send message" disabled={sending || !pvpInput.trim() || connection !== "online"}
            className="px-3 py-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-slate-100 rounded-md transition-colors border border-slate-600"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="mt-3 p-2 bg-slate-800/50 rounded text-xs text-slate-400 text-center border border-slate-700">
          Chessify AI
        </div>
      )}
    </motion.div>
  )
}