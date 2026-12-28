"""One lazy native UCI process per Flask process, with exclusive play calls."""
import atexit
import logging
import os
from pathlib import Path
from threading import Lock

import chess
import chess.engine

BUNDLED = Path(__file__).resolve().parents[1] / "stockfish" / "stockfish-ubuntu-x86-64"
_lock = Lock()
_engine = None


def _close():
    global _engine
    if _engine is not None:
        _engine.close()
        _engine = None


atexit.register(_close)


def get_stockfish_move(board: chess.Board, time_limit=0.35, elo=1320):
    global _engine
    if not _lock.acquire(timeout=1.0):
        return None
    try:
        if _engine is None:
            path = os.environ.get("STOCKFISH_PATH") or str(BUNDLED)
            _engine = chess.engine.SimpleEngine.popen_uci(path, timeout=1.5)
        options = {}
        if "UCI_LimitStrength" in _engine.options and "UCI_Elo" in _engine.options:
            value = _engine.options["UCI_Elo"]
            options = {"UCI_LimitStrength": True, "UCI_Elo": max(value.min, min(elo, value.max))}
        elif "Skill Level" in _engine.options:
            options = {"Skill Level": 1}
        result = _engine.play(board, chess.engine.Limit(time=time_limit, depth=7),
                              options=options, game=object())
        if result.move and result.move in board.legal_moves:
            return result.move
        _close()
    except (OSError, chess.engine.EngineError, ValueError, RuntimeError) as exc:
        logging.warning("Native Stockfish unavailable (%s), using Minimax", type(exc).__name__)
        _close()
    finally:
        _lock.release()
    return None
