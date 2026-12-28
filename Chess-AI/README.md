# ♟️ Chessify: Python Chess Bot, Flask Fallback & GUI

A Python chess backend built with **Flask** and **python-chess**, featuring a PGN opening book, lazy native **Stockfish 17.1**, a bounded custom alpha-beta **Minimax** fallback, and an optional standalone **Pygame GUI**.

---

## 🚀 Features

- 🌐 Optional Flask fallback API (`POST /get_bot_move`) for the Chessify web app
- 📘 Opening moves from a local PGN opening book (`assets/openings.pgn`, first 10 full moves)
- ⚙️ Lazy native **Stockfish 17.1** integration (`UCI_LimitStrength=True`, `UCI_Elo=1320/1700/2000`, `depth=7`, `0.35s` limit)
- 🤖 Custom Minimax fallback with iterative deepening, alpha-beta pruning, check-aware quiescence search, and bounded cache (`depth=2` / `0.6s` in Flask; public default `depth=3`)
- 🖥️ Standalone Pygame GUI (`chess_gui.py`) with legal-move highlighting, material balance, animations, and endgame detection

---

## 🖼️ GUI Screenshots

<div align="center">
  <table>
    <tr>
      <td align="center">
        <img src="assets/screenshots/gameplay.png" width="300" alt="Gameplay Screenshot">
        <br>
        <em>Main Gameplay</em>
      </td>
      <td align="center">
        <img src="assets/screenshots/move_highlight.png" width="300" alt="Move Highlight">
        <br>
        <em>Legal Move Highlighting</em>
      </td>
      <td align="center">
        <img src="assets/screenshots/endgame.png" width="300" alt="Endgame Detection">
        <br>
        <em>Endgame Detection</em>
      </td>
    </tr>
  </table>
</div>

---

## 📁 Project Structure

```bash
Chess-AI/
├── assets/
│   ├── images/          # GUI piece images
│   ├── screenshots/     # Pygame GUI screenshots
│   └── openings.pgn     # Opening book in PGN format
├── bot/
│   ├── evaluation.py    # Position evaluation logic
│   ├── minimax.py       # Alpha-beta Minimax search
│   ├── opening_book.py  # PGN opening book reader
│   └── stockfish_bot.py # Lazy native Stockfish 17.1 wrapper
├── stockfish/           # Native Stockfish source, license & binary
├── tests/               # Python unittest suite
├── main.py              # Flask server (/get_bot_move)
├── chess_gui.py         # Standalone Pygame GUI
├── requirements.txt
├── render.yaml
└── README.md
```

---

## 🔧 Installation & Running

### Flask Fallback Server
```bash
cd Chess-AI
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python main.py
```
Listens on `http://127.0.0.1:5000`. Configure `FLASK_URL=http://127.0.0.1:5000` in `Frontend/.env.local`. Set `STOCKFISH_PATH` if the bundled Linux x86-64 binary is unsuitable.

### Standalone Pygame GUI
Install `pygame` separately and run:
```bash
python chess_gui.py
```

### Tests
```bash
python -m unittest discover -s tests -v
```
Set `REQUIRE_NATIVE=1` to require a native Stockfish result.

---

## 🔌 API Contract (`POST /get_bot_move`)

Accepts `{ "fen": "<6-field FEN>", "difficulty": "Balanced", "moves": ["e2e4", ...] }` (`moves` optional, preserves repetition history). Returns `{ "move", "new_fen", "source" }` where `source` is `"book"`, `"stockfish"`, or `"minimax"`. Errors return `{ "error": { "code": "..." } }` with `400` (invalid position), `422` (game over), or `503` (engine unavailable).

---

## 📜 Licensing

Native Stockfish licensing and source are in [stockfish/](stockfish/README.md) (GPLv3).


The optional difficulty is case-sensitive. Easy sets UCI_Elo 1320, Balanced (default) 1700 and Challenge 2000. Other values return HTTP 400 before the opening book is consulted. These settings are engine limits with no verified human rating equivalence. The native engine receives per-request options under the existing lock. Missing strength controls or an unsupported range allow Minimax to take over. Neither the opening book nor Minimax varies with difficulty. Coaching and review use browser WASM only.
