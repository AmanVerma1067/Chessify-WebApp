import chess

piece_values = {
    chess.PAWN: 100, chess.KNIGHT: 320, chess.BISHOP: 330,
    chess.ROOK: 500, chess.QUEEN: 900, chess.KING: 0,
}
MATE = 100_000


def terminal_score(board, ply=0):
    if board.is_checkmate():
        return (MATE - ply) * (-1 if board.turn else 1)
    if (board.is_stalemate() or board.is_insufficient_material()
            or board.is_fifty_moves() or board.is_repetition(3)):
        return 0
    return None


def material(board):
    return sum(value * (len(board.pieces(piece, chess.WHITE))
                        - len(board.pieces(piece, chess.BLACK)))
               for piece, value in piece_values.items())


def evaluate_board(board):
    score = terminal_score(board)
    return material(board) if score is None else score
