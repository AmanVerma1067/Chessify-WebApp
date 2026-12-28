"use client"

import MoveHistory from "@/components/move-history"
import BotChat from "@/components/bot-chat"
import GameControls from "@/components/game-controls"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useGame } from "@/components/game-context"

export default function RightPanel() {
  const { gameType } = useGame()

  return (
    <Card className="flex h-full min-h-[320px] flex-col border-line bg-surface-panel p-3 shadow-[0_14px_38px_rgba(0,0,0,0.35)] sm:p-4 lg:min-h-0">
      <Tabs defaultValue="moves" className="flex min-h-0 flex-1 flex-col">
        <TabsList className="grid h-10 w-full shrink-0 grid-cols-[1fr_1.25fr_1fr] border border-line bg-background p-1">
          <TabsTrigger
            value="moves"
            className="px-2 text-xs font-medium text-muted-foreground data-[state=active]:bg-surface-elevated data-[state=active]:text-foreground data-[state=active]:shadow-none sm:text-sm"
          >
            Moves
          </TabsTrigger>
          <TabsTrigger
            value="chat"
            className="px-2 text-xs font-medium text-muted-foreground data-[state=active]:bg-surface-elevated data-[state=active]:text-foreground data-[state=active]:shadow-none sm:text-sm"
          >
            {gameType === "pvp" ? "Player Chat" : "Chat with Ami"}
          </TabsTrigger>
          <TabsTrigger
            value="controls"
            className="px-2 text-xs font-medium text-muted-foreground data-[state=active]:bg-surface-elevated data-[state=active]:text-foreground data-[state=active]:shadow-none sm:text-sm"
          >
            Controls
          </TabsTrigger>
        </TabsList>

        <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden">
          <TabsContent value="moves" className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
            <MoveHistory />
          </TabsContent>

          <TabsContent value="chat" className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
            <BotChat />
          </TabsContent>

          <TabsContent value="controls" className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
            <GameControls />
          </TabsContent>
        </div>
      </Tabs>
    </Card>
  )
}
