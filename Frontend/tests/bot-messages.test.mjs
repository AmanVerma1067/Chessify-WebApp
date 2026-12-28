import test from "node:test"
import assert from "node:assert/strict"
import { Chess } from "chess.js"
import { buildBotMessages, buildBotResultMessage } from "../lib/bot-messages.ts"

test("contextual bot commentary detects captures, castling, check, and promotion", () => {
  const game = new Chess()
  game.move("e4")
  game.move("e5")
  game.move("Nf3")
  game.move("Nc6")
  game.move("Bb5")
  game.move("a6")
  game.move("Ba4")
  game.move("Nf6")
  game.move("O-O")
  game.move("Nxe4")

  const msgs = buildBotMessages(game.history({ verbose: true }), null, game.turn(), game.inCheck())
  assert.ok(msgs.some((m) => m.id === "intro"))
  assert.ok(msgs.some((m) => m.text.includes("Nxe4") && m.tag === "Capture" && m.text.includes("pawn")))

  // Castling kingside
  const castleGame = new Chess("r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 4 4")
  castleGame.move("O-O")
  const castleMsgs = buildBotMessages(
    castleGame.history({ verbose: true }),
    null,
    castleGame.turn(),
    castleGame.inCheck(),
  )
  assert.ok(castleMsgs.some((m) => m.tag === "Castling" && m.text.includes("kingside")))

  // Check
  const checkSource = new Chess("4k3/8/8/8/8/8/5r2/4K3 b - - 0 1")
  checkSource.move("Re2+")
  const checkMsgs = buildBotMessages(
    checkSource.history({ verbose: true }),
    null,
    checkSource.turn(),
    checkSource.inCheck(),
  )
  assert.ok(checkMsgs.some((m) => m.tag === "Check" && m.text.includes("Re2+")))

  // Promotion
  const promoGame = new Chess("7k/8/8/8/8/8/3p4/7K b - - 0 1")
  promoGame.move({ from: "d2", to: "d1", promotion: "q" })
  const promoMsgs = buildBotMessages(
    promoGame.history({ verbose: true }),
    null,
    promoGame.turn(),
    promoGame.inCheck(),
  )
  assert.ok(promoMsgs.some((m) => m.tag === "Promotion" && m.text.includes("queen")))
})

test("result messages match outcome reason and winner accurately", () => {
  assert.match(buildBotResultMessage({ reason: "checkmate", winner: "w" }), /well played/i)
  assert.match(buildBotResultMessage({ reason: "checkmate", winner: "b" }), /Checkmate/i)
  assert.match(buildBotResultMessage({ reason: "resignation", winner: "b" }), /Resignation/i)
  assert.match(buildBotResultMessage({ reason: "timeout", winner: "w" }), /clock/i)
  assert.match(buildBotResultMessage({ reason: "stalemate", winner: null }), /Stalemate/i)
  assert.match(buildBotResultMessage({ reason: "threefold_repetition", winner: null }), /repetition/i)
  assert.match(buildBotResultMessage({ reason: "fifty_move_rule", winner: null }), /fifty-move/i)
  assert.match(buildBotResultMessage({ reason: "insufficient_material", winner: null }), /material/i)
})

test("messages are deterministic and bounded without duplicates", () => {
  const game = new Chess()
  for (const san of ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6"]) {
    game.move(san)
  }
  const hist = game.history({ verbose: true })
  const first = buildBotMessages(hist, null, game.turn(), game.inCheck())
  const second = buildBotMessages(hist, null, game.turn(), game.inCheck())
  assert.deepEqual(first, second)
  const ids = first.map((m) => m.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.ok(first.length <= 8)
})
