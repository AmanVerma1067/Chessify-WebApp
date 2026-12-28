"use client"

import { useSyncExternalStore } from "react"

export type ChessSound = "move" | "capture" | "castle" | "check" | "gameOver"

export const SOUND_MUTE_STORAGE_KEY = "chessify.soundMuted"

let audioCtx: AudioContext | null = null
let cachedMuted: boolean | null = null
const listeners = new Set<() => void>()

function readStoredMuted(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.localStorage.getItem(SOUND_MUTE_STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

function getSnapshot(): boolean {
  if (cachedMuted === null) cachedMuted = readStoredMuted()
  return cachedMuted
}

function getServerSnapshot(): boolean {
  return false
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === SOUND_MUTE_STORAGE_KEY || event.key === null) {
      cachedMuted = readStoredMuted()
      listener()
    }
  }
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage)
  }
}

export function isSoundMuted(): boolean {
  return getSnapshot()
}

export function setSoundMuted(muted: boolean) {
  cachedMuted = muted
  try {
    window.localStorage.setItem(SOUND_MUTE_STORAGE_KEY, String(muted))
  } catch {
    // Keep preference in memory when storage is unavailable.
  }
  listeners.forEach((listener) => listener())
}

export function toggleSoundMuted() {
  setSoundMuted(!getSnapshot())
}

export function useSoundMuted(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!audioCtx) {
    try {
      audioCtx = new Ctor()
    } catch {
      return null
    }
  }
  return audioCtx
}

/** Call from a user interaction handler to unlock audio on mobile browsers. */
export function unlockAudio() {
  const ctx = getAudioContext()
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {})
  }
}

function playTone(
  ctx: AudioContext,
  options: {
    type: OscillatorType
    freqStart: number
    freqEnd?: number
    gain: number
    delay?: number
    duration: number
    filterFreq?: number
  },
) {
  const start = ctx.currentTime + (options.delay ?? 0)
  const end = start + options.duration

  const osc = ctx.createOscillator()
  osc.type = options.type
  osc.frequency.setValueAtTime(options.freqStart, start)
  if (options.freqEnd && options.freqEnd !== options.freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.freqEnd), end)
  }

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(options.gain, start + Math.min(0.008, options.duration * 0.25))
  gain.gain.exponentialRampToValueAtTime(0.0001, end)

  if (options.filterFreq) {
    const filter = ctx.createBiquadFilter()
    filter.type = "lowpass"
    filter.frequency.setValueAtTime(options.filterFreq, start)
    osc.connect(filter)
    filter.connect(gain)
  } else {
    osc.connect(gain)
  }

  gain.connect(ctx.destination)
  osc.start(start)
  osc.stop(end + 0.01)
}

export function playChessSound(sound: ChessSound) {
  if (isSoundMuted()) return
  const ctx = getAudioContext()
  if (!ctx || ctx.state !== "running") return

  switch (sound) {
    case "move":
      playTone(ctx, {
        type: "triangle",
        freqStart: 250,
        freqEnd: 115,
        gain: 0.14,
        duration: 0.065,
        filterFreq: 900,
      })
      break

    case "capture":
      playTone(ctx, {
        type: "triangle",
        freqStart: 195,
        freqEnd: 78,
        gain: 0.19,
        duration: 0.095,
        filterFreq: 1100,
      })
      playTone(ctx, {
        type: "sine",
        freqStart: 540,
        freqEnd: 220,
        gain: 0.055,
        duration: 0.04,
      })
      break

    case "castle":
      playTone(ctx, {
        type: "triangle",
        freqStart: 225,
        freqEnd: 110,
        gain: 0.13,
        duration: 0.06,
        filterFreq: 850,
      })
      playTone(ctx, {
        type: "triangle",
        freqStart: 265,
        freqEnd: 130,
        gain: 0.12,
        delay: 0.085,
        duration: 0.065,
        filterFreq: 920,
      })
      break

    case "check":
      playTone(ctx, {
        type: "sine",
        freqStart: 660,
        freqEnd: 650,
        gain: 0.085,
        duration: 0.11,
      })
      playTone(ctx, {
        type: "sine",
        freqStart: 880,
        freqEnd: 870,
        gain: 0.055,
        delay: 0.055,
        duration: 0.11,
      })
      break

    case "gameOver":
      playTone(ctx, {
        type: "sine",
        freqStart: 392,
        gain: 0.08,
        duration: 0.18,
      })
      playTone(ctx, {
        type: "sine",
        freqStart: 493.88,
        gain: 0.075,
        delay: 0.09,
        duration: 0.2,
      })
      playTone(ctx, {
        type: "sine",
        freqStart: 587.33,
        gain: 0.07,
        delay: 0.18,
        duration: 0.28,
      })
      break
  }
}
