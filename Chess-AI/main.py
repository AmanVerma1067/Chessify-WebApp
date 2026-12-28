import chess
from flask import Flask, request, jsonify
from flask_cors import CORS

from bot.minimax import find_best_move
from bot.opening_book import OpeningBook
from bot.stockfish_bot import get_stockfish_move

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 128 * 1024
CORS(app)
book = OpeningBook()


def error(code, status):
    return jsonify(error={"code": code}), status


@app.errorhandler(413)
def too_large(_):
    return error("request_too_large", 413)


def position(data):
    if not isinstance(data, dict) or not isinstance(data.get("fen"), str):
        raise ValueError
    fen = data["fen"]
    if len(fen) > 128 or len(fen.split()) != 6:
        raise ValueError
    board = chess.Board(fen)
    if not board.is_valid() or board.fen(en_passant="fen") != fen:
        raise ValueError
    if "moves" not in data:
        return board
    moves = data["moves"]
    if not isinstance(moves, list) or len(moves) > 12000:
        raise ValueError
    replay = chess.Board()
    for uci in moves:
        if not isinstance(uci, str) or len(uci) not in (4, 5) or uci == "0000":
            raise ValueError
        replay.push_uci(uci)
    if replay.fen() != board.fen():
        raise ValueError
    return replay


@app.post("/get_bot_move")
def get_bot_move():
    try:
        data = request.get_json(silent=True)
        board = position(data)
        difficulty = data.get("difficulty", "Balanced")
        presets = {"Easy": 1320, "Balanced": 1700, "Challenge": 2000}
        if not isinstance(difficulty, str) or difficulty not in presets:
            return error("invalid_difficulty", 400)
    except (TypeError, ValueError, IndexError, OverflowError):
        return error("invalid_position", 400)
    if board.is_game_over() or board.is_fifty_moves() or board.is_repetition(3):
        return error("game_over", 422)

    candidates = []
    if board.fullmove_number <= 10:
        candidates.append(("book", book.get_move))
    candidates.extend([
        ("stockfish", lambda b: get_stockfish_move(b, elo=presets[difficulty])),
        ("minimax", lambda b: find_best_move(b, depth=2, time_limit=0.6)),
    ])
    for name, choose in candidates:
        try:
            move = choose(board.copy())
            if move and move in board.legal_moves:
                board.push(move)
                return jsonify(move=move.uci(), new_fen=board.fen(), source=name)
        except Exception:
            app.logger.exception("Move generation failed in %s", name)
    return error("engine_unavailable", 503)


if __name__ == "__main__":
    app.run()
