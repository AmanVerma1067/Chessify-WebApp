"use client"

import { useEffect, useRef, useState } from "react"
import type { Socket } from "socket.io-client"
import { newMatch, replay, type Match, type MoveInput } from "@/lib/chess/game"
import {
  roomSocket,
  sessionToken,
  validRoom,
  type ActionResponse,
  type ChatMessage,
  type JoinResponse,
  type Role,
  type Snapshot,
} from "@/lib/pvpSocket"

type Connection = "connecting" | "online" | "reconnecting" | "failed"
type RoomState = { match: Match; snapshot?: Snapshot; role: Role; messages: ChatMessage[] }

export function useRoom(roomId?: string) {
  const [room, setRoom] = useState<RoomState>(() => ({
    match: { ...newMatch("rapid", 0), startedAt: null },
    role: "spectator",
    messages: [],
  }))
  const [connection, setConnection] = useState<Connection>("connecting")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const session = useRef<{ socket: Socket; sync: () => void; busy: boolean } | null>(null)

  useEffect(() => {
    if (!roomId) return
    let socket: Socket
    let token: string
    let closed = false
    let missedAcks = 0
    function fail(message: string) {
      closed = true
      setError(message)
      setConnection("failed")
      socket?.disconnect()
    }
    try {
      if (!validRoom(roomId)) throw Error("Enter a six-character room code")
      socket = roomSocket()
      token = sessionToken(roomId)
    } catch (e) {
      queueMicrotask(() => {
        if (!closed) fail(e instanceof Error ? e.message : "Cannot open room")
      })
      return () => {
        closed = true
      }
    }

    function apply(snapshot: Snapshot, join?: Exclude<JoinResponse, { error: string }>, latency = 0) {
      if (closed || snapshot.roomId !== roomId) return
      const received = Date.now()
      setRoom((prev) => {
        const old = prev.snapshot
        if (
          old &&
          (old.gameId !== snapshot.gameId ||
            snapshot.revision < old.revision ||
            (snapshot.revision === old.revision && snapshot.serverNow < old.serverNow))
        )
          return prev
        const same = old?.revision === snapshot.revision
        const position = same
          ? { game: prev.match.game, history: prev.match.history }
          : replay(snapshot.moves)
        const match: Match = {
          ...prev.match,
          ...position,
          times: snapshot.times,
          startedAt: snapshot.phase === "active" ? received - latency : null,
          result: same ? prev.match.result : snapshot.result,
        }
        return { match, snapshot, role: join?.role ?? prev.role, messages: join?.messages ?? prev.messages }
      })
    }

    async function sync(join = false) {
      const id = socket.id
      if (!id || closed) return
      const start = Date.now()
      try {
        const response: JoinResponse = await socket
          .timeout(8000)
          .emitWithAck(join ? "join-room" : "sync-game", join ? { roomId, token } : { roomId })
        if (closed || socket.id !== id) return
        if ("error" in response) return fail(response.error)
        apply(response.state, response, Math.max(0, (Date.now() - start) / 2))
        missedAcks = 0
        setConnection("online")
        if (join) setError("")
      } catch {
        if (closed || socket.id !== id) return
        if (++missedAcks >= 2) return fail("The room server did not respond. Please retry.")
        setConnection("reconnecting")
        socket.disconnect().connect()
      }
    }
    const active = { socket, sync: () => void sync(), busy: false }
    session.current = active
    function lost() {
      if (closed) return
      setConnection("reconnecting")
      setPending(false)
      active.busy = false
    }
    function onChat(message: ChatMessage) {
      setRoom((prev) =>
        prev.messages.some((m) => m.id === message.id)
          ? prev
          : { ...prev, messages: [...prev.messages.slice(-99), message] },
      )
    }
    const unavailable = () => fail("Could not reconnect. Check your network and retry.")
    socket.io.on("reconnect_failed", unavailable)
    const join = () => void sync(true)
    const visible = () => {
      if (document.visibilityState === "visible") active.sync()
    }
    socket
      .on("connect", join)
      .on("disconnect", lost)
      .on("connect_error", lost)
      .on("game-state", apply)
      .on("chat-received", onChat)
      .on("room-closed", fail)
    document.addEventListener("visibilitychange", visible)
    socket.connect()
    return () => {
      closed = true
      session.current = null
      document.removeEventListener("visibilitychange", visible)
      socket.io.off("reconnect_failed", unavailable)
      socket
        .off("connect", join)
        .off("disconnect", lost)
        .off("connect_error", lost)
        .off("game-state", apply)
        .off("chat-received", onChat)
        .off("room-closed", fail)
      socket.disconnect()
    }
  }, [roomId])

  async function send(
    action: "move" | "resign" | "chat",
    data: MoveInput | { text: string } | Record<string, never>,
  ) {
    const current = session.current
    if (!current?.socket.connected || connection !== "online" || !room.snapshot) return false
    const id = current.socket.id
    const gameplay = action !== "chat"
    if (gameplay && current.busy) return false
    if (gameplay) {
      current.busy = true
      setPending(true)
    }
    setError("")
    const { gameId, revision } = room.snapshot
    try {
      const reply: ActionResponse = await current.socket
        .timeout(5000)
        .emitWithAck(action, { roomId, gameId, revision, ...data })
      if (session.current !== current || current.socket.id !== id) return false
      if ("error" in reply) {
        setError(reply.error)
        if (gameplay) current.sync()
        return false
      }
      return true
    } catch {
      if (session.current === current && current.socket.id === id) {
        setError("No confirmation received. Refreshing game state.")
        current.sync()
      }
      return false
    } finally {
      if (gameplay && session.current === current && current.socket.id === id) {
        current.busy = false
        setPending(false)
      }
    }
  }

  const peers = room.snapshot?.connected
  const connected =
    peers && (room.role === "spectator" ? peers.w && peers.b : room.role === "w" ? peers.b : peers.w)
  return {
    ...room,
    connection,
    error,
    pending,
    connected: !!connected,
    phase: room.snapshot?.phase ?? "waiting",
    count: room.snapshot?.spectatorCount ?? 0,
    move: (input: MoveInput) => send("move", input),
    resign: () => send("resign", {}),
    sendChat: (text: string) => send("chat", { text }),
  }
}
