# Chessify Python AI

From Chess-AI, create a Python virtual environment, activate it, run `python -m pip install -r requirements.txt` and start `python main.py`. The Flask fallback listens locally on port 5000. Configure the Next.js server with FLASK_URL=http://127.0.0.1:5000.

POST /get_bot_move accepts a JSON object containing a six-field FEN and optionally moves, an ordered list of UCI strings from the initial position. Include moves to preserve repetition history. A successful response returns move, new_fen and source (book, stockfish or minimax). Invalid positions return 400, finished games 422 and unavailable engines 503 with a structured error code.

The PGN book is loaded relative to this project. Native Stockfish starts lazily. Set STOCKFISH_PATH to a compatible executable on your platform or use the bundled Linux x86-64 binary. The service requests limited strength with a short search budget. The custom Minimax fallback uses iterative deepening, alpha-beta bounds, check-aware quiescence and a bounded request-local table. Its public entry point retains a default depth of 3 while the service uses depth 2.

Run `python -m unittest discover -s tests -v`. Set REQUIRE_NATIVE=1 to require a native result. Missing-binary recovery is tested separately.

For the optional standalone GUI install pygame separately and run `python chess_gui.py` from this directory. Native Stockfish licensing and source are in [stockfish](stockfish/README.md).
