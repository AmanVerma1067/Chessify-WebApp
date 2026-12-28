"use client"

import { useSyncExternalStore } from "react"

export type ChessSound =
  | "move"
  | "capture"
  | "castle"
  | "check"
  | "gameOver"
  | "victory"
  | "defeat"
  | "draw"

export const SOUND_MUTE_STORAGE_KEY = "chessify.soundMuted"

let audioCtx: AudioContext | null = null
let masterBus: AudioNode | null = null
let noiseBuffer: AudioBuffer | null = null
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

function getMasterBus(ctx: AudioContext): AudioNode {
  if (masterBus) return masterBus
  const gain = ctx.createGain()
  gain.gain.value = 0.9
  if (typeof ctx.createDynamicsCompressor === "function") {
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -10
    comp.knee.value = 12
    comp.ratio.value = 4
    comp.attack.value = 0.003
    comp.release.value = 0.12
    gain.connect(comp)
    comp.connect(ctx.destination)
  } else {
    gain.connect(ctx.destination)
  }
  masterBus = gain
  return masterBus
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer
  const length = Math.floor(ctx.sampleRate * 0.08)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    // Short decaying noise burst for crisp wooden contact transient.
    const env = Math.pow(1 - i / length, 2.2)
    data[i] = (Math.random() * 2 - 1) * env
  }
  noiseBuffer = buffer
  return noiseBuffer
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
  gain.gain.linearRampToValueAtTime(options.gain, start + Math.min(0.006, options.duration * 0.2))
  gain.gain.exponentialRampToValueAtTime(0.0001, end)

  const out = getMasterBus(ctx)
  if (options.filterFreq) {
    const filter = ctx.createBiquadFilter()
    filter.type = "lowpass"
    filter.frequency.setValueAtTime(options.filterFreq, start)
    osc.connect(filter)
    filter.connect(gain)
  } else {
    osc.connect(gain)
  }

  gain.connect(out)
  osc.start(start)
  osc.stop(end + 0.015)
}

function playWoodClick(
  ctx: AudioContext,
  options: {
    freq: number
    q?: number
    gain: number
    delay?: number
    duration: number
  },
) {
  const start = ctx.currentTime + (options.delay ?? 0)
  const src = ctx.createBufferSource()
  src.buffer = getNoiseBuffer(ctx)

  const filter = ctx.createBiquadFilter()
  filter.type = "bandpass"
  filter.frequency.setValueAtTime(options.freq, start)
  filter.Q.setValueAtTime(options.q ?? 2.2, start)

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(options.gain, start + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + options.duration)

  src.connect(filter)
  filter.connect(gain)
  gain.connect(getMasterBus(ctx))
  src.start(start)
  src.stop(start + options.duration + 0.01)
}

function playChimeNote(
  ctx: AudioContext,
  options: { freq: number; gain: number; delay?: number; duration: number },
) {
  // Fundamental + soft octave overtone for a warm bell/marimba feel.
  playTone(ctx, {
    type: "sine",
    freqStart: options.freq,
    gain: options.gain,
    delay: options.delay,
    duration: options.duration,
  })
  playTone(ctx, {
    type: "triangle",
    freqStart: options.freq * 2,
    gain: options.gain * 0.22,
    delay: options.delay,
    duration: options.duration * 0.48,
    filterFreq: 3200,
  })
}

export function playChessSound(sound: ChessSound) {
  if (isSoundMuted()) return
  const ctx = getAudioContext()
  if (!ctx || ctx.state !== "running") return

  switch (sound) {
    case "move":
      // Warm wooden tock clearly audible on phone and laptop speakers.
      playWoodClick(ctx, { freq: 1450, q: 2.0, gain: 0.28, duration: 0.022 })
      playTone(ctx, {
        type: "triangle",
        freqStart: 360,
        freqEnd: 165,
        gain: 0.42,
        duration: 0.085,
        filterFreq: 1350,
      })
      playTone(ctx, {
        type: "sine",
        freqStart: 620,
        freqEnd: 310,
        gain: 0.17,
        duration: 0.042,
      })
      break

    case "capture":
      // Crisp piece-collision clack with fuller body and settle tap.
      playWoodClick(ctx, { freq: 1950, q: 1.8, gain: 0.4, duration: 0.032 })
      playTone(ctx, {
        type: "triangle",
        freqStart: 290,
        freqEnd: 118,
        gain: 0.52,
        duration: 0.115,
        filterFreq: 1600,
      })
      playTone(ctx, {
        type: "sine",
        freqStart: 780,
        freqEnd: 290,
        gain: 0.22,
        duration: 0.048,
      })
      playWoodClick(ctx, { freq: 1220, q: 2.4, gain: 0.2, delay: 0.044, duration: 0.022 })
      break

    case "castle":
      // Distinct two-step wooden tap (king then rook).
      playWoodClick(ctx, { freq: 1350, q: 2.1, gain: 0.25, duration: 0.022 })
      playTone(ctx, {
        type: "triangle",
        freqStart: 320,
        freqEnd: 155,
        gain: 0.36,
        duration: 0.075,
        filterFreq: 1250,
      })
      playWoodClick(ctx, { freq: 1600, q: 2.0, gain: 0.27, delay: 0.095, duration: 0.022 })
      playTone(ctx, {
        type: "triangle",
        freqStart: 395,
        freqEnd: 185,
        gain: 0.38,
        delay: 0.095,
        duration: 0.08,
        filterFreq: 1400,
      })
      break

    case "check":
      // Clear, pleasant two-note chime (D5 -> A5) with subtle harmonic warmth.
      playChimeNote(ctx, { freq: 587.33, gain: 0.28, duration: 0.2 })
      playChimeNote(ctx, { freq: 880, gain: 0.22, delay: 0.07, duration: 0.24 })
      break

    case "victory":
    case "gameOver":
      // Tactile final placement + rich warm major resolution chord (D major).
      playWoodClick(ctx, { freq: 1500, q: 2.0, gain: 0.24, duration: 0.025 })
      playTone(ctx, {
        type: "triangle",
        freqStart: 293.66, // D4 warm bass foundation
        gain: 0.18,
        delay: 0.03,
        duration: 0.85,
        filterFreq: 900,
      })
      playChimeNote(ctx, { freq: 587.33, gain: 0.24, delay: 0.03, duration: 0.42 }) // D5
      playChimeNote(ctx, { freq: 739.99, gain: 0.22, delay: 0.12, duration: 0.46 }) // F#5
      playChimeNote(ctx, { freq: 880.0, gain: 0.24, delay: 0.21, duration: 0.56 }) // A5
      playChimeNote(ctx, { freq: 1174.66, gain: 0.26, delay: 0.31, duration: 0.78 }) // D6
      break

    case "draw":
      // Calm, balanced neutral resolution (soft G4 -> C5 fifth).
      playTone(ctx, {
        type: "triangle",
        freqStart: 261.63, // C4
        gain: 0.15,
        duration: 0.65,
        filterFreq: 850,
      })
      playChimeNote(ctx, { freq: 392.0, gain: 0.2, duration: 0.34 }) // G4
      playChimeNote(ctx, { freq: 523.25, gain: 0.2, delay: 0.11, duration: 0.46 }) // C5
      break

    case "defeat":
      // Dignified, soft descending minor cadence (A4 -> F4 -> D4).
      playTone(ctx, {
        type: "triangle",
        freqStart: 220.0, // A3 soft anchor
        gain: 0.14,
        delay: 0.18,
        duration: 0.7,
        filterFreq: 760,
      })
      playChimeNote(ctx, { freq: 440.0, gain: 0.2, duration: 0.26 }) // A4
      playChimeNote(ctx, { freq: 349.23, gain: 0.19, delay: 0.13, duration: 0.3 }) // F4
      playChimeNote(ctx, { freq: 293.66, gain: 0.21, delay: 0.27, duration: 0.58 }) // D4
      break
  }
}
