"""White-positive alpha-beta search. Every invocation owns its budget and cache."""
from dataclasses import dataclass, field
from math import inf
from time import monotonic

import chess
from bot.evaluation import material, piece_values, terminal_score


@dataclass
class Search:
    deadline: float
    table: dict = field(default_factory=dict)
    capacity: int = 8192

    def check_time(self):
        if monotonic() >= self.deadline:
            raise TimeoutError


def ordered(board, moves, preferred=None):
    def priority(move):
        victim = board.piece_type_at(move.to_square)
        if board.is_en_passant(move):
            victim = chess.PAWN
        capture = 10 * piece_values[victim] - piece_values[board.piece_type_at(move.from_square)] if victim else 0
        return move == preferred, piece_values.get(move.promotion, 0), capture
    return sorted(moves, key=priority, reverse=True)


def quiescence(board, alpha, beta, search, ply=0, depth=0):
    search.check_time()
    score = terminal_score(board, ply)
    if score is not None:
        return score
    maximizing = board.turn == chess.WHITE
    if board.is_check():
        # The king must evade check, even by a quiet move.
        moves = board.legal_moves
        best = -inf if maximizing else inf
    else:
        best = material(board)
        if depth >= 6:
            return best
        if maximizing:
            alpha = max(alpha, best)
        else:
            beta = min(beta, best)
        if alpha >= beta:
            return best
        moves = (m for m in board.legal_moves if m.promotion or board.is_capture(m))

    for move in ordered(board, moves):
        board.push(move)
        try:
            value = quiescence(board, alpha, beta, search, ply + 1, depth + 1)
        finally:
            board.pop()
        if maximizing:
            best = max(best, value)
            alpha = max(alpha, best)
        else:
            best = min(best, value)
            beta = min(beta, best)
        if beta <= alpha:
            break
    return best


def minimax(board, depth, alpha, beta, search, ply=0):
    search.check_time()
    if depth <= 0:
        return quiescence(board, alpha, beta, search, ply)
    terminal = terminal_score(board, ply)
    if terminal is not None:
        return terminal

    # Reversible history affects repetition. Ply affects distance-to-mate scores.
    reversible = tuple(board.move_stack[-board.halfmove_clock:]) if board.halfmove_clock else ()
    key = (board.fen(), reversible, ply)
    entry = search.table.get(key)
    if entry and entry[0] >= depth:
        _, score, bound, _ = entry
        if bound == "exact":
            return score
        if bound == "lower":
            alpha = max(alpha, score)
        else:
            beta = min(beta, score)
        if alpha >= beta:
            return score

    low, high = alpha, beta
    maximizing = board.turn == chess.WHITE
    best = -inf if maximizing else inf
    choice = None
    for move in ordered(board, board.legal_moves, entry[3] if entry else None):
        board.push(move)
        try:
            value = minimax(board, depth - 1, alpha, beta, search, ply + 1)
        finally:
            board.pop()
        if (value > best if maximizing else value < best):
            best, choice = value, move
        if maximizing:
            alpha = max(alpha, best)
        else:
            beta = min(beta, best)
        if beta <= alpha:
            break

    if entry or len(search.table) < search.capacity:
        bound = "upper" if best <= low else "lower" if best >= high else "exact"
        search.table[key] = (depth, best, bound, choice)
    return best


def find_best_move(board, depth=3, time_limit=0.6):
    if terminal_score(board) is not None:
        return None
    search = Search(monotonic() + time_limit)
    maximizing = board.turn == chess.WHITE
    completed = None
    for level in range(1, depth + 1):
        alpha, beta = -inf, inf
        best = -inf if maximizing else inf
        choice = None
        for move in ordered(board, board.legal_moves, completed):
            board.push(move)
            try:
                score = minimax(board, level - 1, alpha, beta, search, 1)
            except TimeoutError:
                return completed or choice
            finally:
                board.pop()
            if (score > best if maximizing else score < best):
                best, choice = score, move
            if maximizing:
                alpha = max(alpha, best)
            else:
                beta = min(beta, best)
        completed = choice
    return completed
