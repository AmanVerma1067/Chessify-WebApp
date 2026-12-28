"use client"

import { Github, Linkedin } from "lucide-react"

export default function Footer() {
  return (
    <footer className="mt-auto w-full border-t border-line bg-surface-panel/70">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-start">
          <span className="font-medium text-foreground/80">© {new Date().getFullYear()} Chessify</span>
          <span aria-hidden="true">·</span>
          <span>Built by Aman Verma</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <a
            href="/stockfish-notice.txt"
            className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            Stockfish license and source
          </a>
          <div className="flex items-center gap-3">
            <a
              href="https://github.com/AmanVerma1067/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              <Github className="h-4 w-4" />
              <span className="sr-only">GitHub</span>
            </a>
            <a
              href="https://www.linkedin.com/in/amanverma1067/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              <Linkedin className="h-4 w-4" />
              <span className="sr-only">LinkedIn</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
