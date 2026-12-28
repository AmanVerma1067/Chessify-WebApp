from pathlib import Path
import chess
import chess.pgn

class OpeningBook:
    def __init__(self, pgn_path=None):
        self.moves = {}
        try:
            path = pgn_path or Path(__file__).resolve().parents[1] / "assets" / "openings.pgn"
            with open(path, encoding="utf-8") as f:
                while True:
                    game = chess.pgn.read_game(f)
                    if game is None:
                        break
                    board = game.board()
                    for move in game.mainline_moves():
                        fen = board.fen()
                        if fen not in self.moves:
                            self.moves[fen] = move
                        board.push(move)
        except (OSError, UnicodeError):
            print("Opening book unavailable.")

    def get_move(self, board):
        return self.moves.get(board.fen(), None)