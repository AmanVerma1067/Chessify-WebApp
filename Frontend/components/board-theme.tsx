"use client"

import { useSyncExternalStore } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"

export type BoardThemeId = "classic" | "ocean" | "walnut" | "slate"

export const BOARD_THEME_STORAGE_KEY = "chessify.boardTheme"

export const BOARD_THEMES: ReadonlyArray<{
  id: BoardThemeId
  label: string
  light: string
  dark: string
}> = [
  { id: "classic", label: "Classic Green", light: "#BBF7D0", dark: "#15803D" },
  { id: "ocean", label: "Ocean Blue", light: "#DCEAF5", dark: "#3977A5" },
  { id: "walnut", label: "Walnut", light: "#F0D9B5", dark: "#B58863" },
  { id: "slate", label: "Slate", light: "#D7DEE8", dark: "#64748B" },
]

function isValidTheme(value: unknown): value is BoardThemeId {
  return BOARD_THEMES.some((theme) => theme.id === value)
}

function readStoredTheme(): BoardThemeId {
  if (typeof window === "undefined") return "classic"
  try {
    const raw = window.localStorage.getItem(BOARD_THEME_STORAGE_KEY)
    return isValidTheme(raw) ? raw : "classic"
  } catch {
    return "classic"
  }
}

const listeners = new Set<() => void>()
let cachedTheme: BoardThemeId | null = null

function getSnapshot(): BoardThemeId {
  if (cachedTheme === null) cachedTheme = readStoredTheme()
  return cachedTheme
}

function getServerSnapshot(): BoardThemeId {
  return "classic"
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === BOARD_THEME_STORAGE_KEY || event.key === null) {
      cachedTheme = readStoredTheme()
      listener()
    }
  }
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage)
  }
  return () => {
    listeners.delete(listener)
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage)
    }
  }
}

export function setBoardTheme(next: BoardThemeId) {
  const valid: BoardThemeId = isValidTheme(next) ? next : "classic"
  cachedTheme = valid
  try {
    window.localStorage.setItem(BOARD_THEME_STORAGE_KEY, valid)
  } catch {
    // Ignore unavailable or quota-exceeded storage; keep active choice in memory.
  }
  listeners.forEach((listener) => listener())
}

export function useBoardTheme(): BoardThemeId {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

function ThemeSwatch({ light, dark }: { light: string; dark: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid h-4 w-4 shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-[3px] ring-1 ring-white/20"
    >
      <span style={{ backgroundColor: light }} />
      <span style={{ backgroundColor: dark }} />
      <span style={{ backgroundColor: dark }} />
      <span style={{ backgroundColor: light }} />
    </span>
  )
}

export function BoardThemeSelector({ compact = false }: { compact?: boolean }) {
  const activeId = useBoardTheme()
  const active = BOARD_THEMES.find((theme) => theme.id === activeId) ?? BOARD_THEMES[0]

  return (
    <Select
      value={active.id}
      onValueChange={(value) => {
        if (isValidTheme(value)) setBoardTheme(value)
      }}
    >
      <SelectTrigger
        aria-label="Board theme"
        className={
          compact
            ? "h-9 w-auto shrink-0 gap-1.5 whitespace-nowrap border-line bg-surface-elevated px-2 text-xs font-medium text-foreground hover:bg-surface-hover focus:ring-ring sm:gap-2 sm:px-2.5"
            : "h-9 w-[160px] shrink-0 gap-2 whitespace-nowrap border-line bg-surface-elevated px-2.5 text-xs font-medium text-foreground hover:bg-surface-hover focus:ring-ring"
        }
      >
        <div className="flex items-center gap-2 whitespace-nowrap">
          <ThemeSwatch light={active.light} dark={active.dark} />
          <span className={compact ? "hidden sm:inline" : "inline"}>{active.label}</span>
        </div>
      </SelectTrigger>
      <SelectContent
        align="end"
        className="min-w-[168px] border-line-strong bg-popover text-popover-foreground shadow-xl"
      >
        {BOARD_THEMES.map((theme) => (
          <SelectItem
            key={theme.id}
            value={theme.id}
            className="cursor-pointer py-2 text-xs font-medium focus:bg-surface-hover focus:text-foreground"
          >
            <span className="flex items-center gap-2.5">
              <ThemeSwatch light={theme.light} dark={theme.dark} />
              <span>{theme.label}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
