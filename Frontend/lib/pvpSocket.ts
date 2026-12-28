import { io } from "socket.io-client"
import type { Color } from "chess.js"
import type { Result, Times } from "./chess/game"

export type Role = Color | "spectator"
export type ChatMessage = { id: string; text: string; color: Role; timestamp: number }
export type Snapshot = {
  roomId: string
  gameId: string
  revision: number
  phase: "waiting" | "active" | "finished"
  moves: string[]
  fen: string
  lastMove: string | null
  result: Result | null
  times: Times
  serverNow: number
  connected: Record<Color, boolean>
  spectatorCount: number
}
export type JoinResponse = { error: string } | { role: Role; state: Snapshot; messages: ChatMessage[] }
export type ActionResponse = { error: string; state?: Snapshot } | { ok: true; revision?: number }

export const validRoom = (id: string) => /^[A-Z0-9]{6}$/.test(id)
const endpoint =
  process.env.NEXT_PUBLIC_PVP_URL || (process.env.NODE_ENV === "development" ? "http://localhost:3001" : "")
export function roomSocket() {
  if (!endpoint) throw Error("Multiplayer server is not configured")
  return io(endpoint, { autoConnect: false, forceNew: true, timeout: 8000, reconnectionAttempts: 6 })
}

function newToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) => n.toString(16).padStart(2, "0")).join(
    "",
  )
}

export function sessionToken(roomId: string, initial?: string) {
  const key = "chessify.session." + roomId
  const token = initial ?? sessionStorage.getItem(key) ?? newToken()
  sessionStorage.setItem(key, token)
  return token
}

export async function createRoom() {
  const socket = roomSocket()
  const token = newToken()
  try {
    socket.connect()
    const response: { roomId?: string; error?: string } = await socket
      .timeout(10000)
      .emitWithAck("create-room", { token })
    if (!response.roomId || !validRoom(response.roomId))
      throw Error(response.error || "Could not create room")
    sessionToken(response.roomId, token)
    return response.roomId
  } finally {
    socket.disconnect()
  }
}
