"use client"
import { Chess, type Color } from "chess.js"
import { useCallback, useEffect, useState } from "react"
import { pvpSocket as socket } from "@/lib/pvpSocket"
import { boardResult, expire, newMatch, remaining, resign, type MoveInput } from "@/lib/chess/game"

export function useRoom(roomId?: string) {
  const [match, setMatch] = useState(() => ({...newMatch("rapid",0), startedAt:null as number|null}))
  const [role,setRole] = useState<Color|"spectator">("spectator")
  const [connected,setConnected] = useState(false)
  const [count,setCount] = useState(0)
  const [messages,setMessages] = useState<{text:string;color:string;timestamp:number}[]>([])
  useEffect(() => {
    if (!roomId) return
    const onRole = (value:string) => setRole(value==="white"?"w":value==="black"?"b":"spectator")
    function sync(fen:string) {
      const game = new Chess(fen)
      const now = Date.now()
      setMatch(m=> {
        if (m.game.fen()===fen) return m
        const move = m.game.moves({verbose:true}).find(move => move.after===fen)
        const result = boardResult(game)
        return {...m, game, history:move?[...m.history,move]:[], result, times:remaining(m,now),startedAt:result?null:now}
      })
    }
    function opponent(input:MoveInput) {
      const game=new Chess(match.game.fen())
      game.move(input)
      sync(game.fen())
    }
    const confirmed=({fen}:{fen:string})=>sync(fen)
    const joined=()=>{setConnected(true);setMatch(m=>({...m,startedAt:m.startedAt??Date.now()}))}
    const left=()=>setConnected(false)
    const chat=(msg:typeof messages[number])=>setMessages(prev=>[...prev,msg])
    socket.on("role",onRole).on("sync-board",sync).on("opponent-joined",joined).on("opponent-move",opponent)
      .on("move-confirmed",confirmed).on("spectator-count",setCount).on("opponent-disconnected",left).on("chat-received",chat)

    return ()=>{
      socket.off("role",onRole).off("sync-board",sync).off("opponent-joined",joined).off("opponent-move",opponent)
        .off("move-confirmed",confirmed).off("spectator-count",setCount).off("opponent-disconnected",left).off("chat-received",chat)
    }
  },[roomId,match.game])
  useEffect(()=>{ if(roomId){socket.connect();socket.emit("join-room",roomId)} },[roomId])
  return { match,role,connected,count,messages,pending:false,
    move:(input:MoveInput)=>socket.emit("move",{roomId,...input}),
    resign:()=>{ if(role!=="spectator") setMatch(resign(match,role,Date.now())) },
    expireAt:useCallback((now:number)=>setMatch(m=>expire(m,now)),[]),
    sendChat:(text:string)=>{
      const msg={text,color:role,timestamp:Date.now()}
      socket.emit("chat",{roomId,msg})
      setMessages(prev=>[...prev,msg])
    }
  }
}
