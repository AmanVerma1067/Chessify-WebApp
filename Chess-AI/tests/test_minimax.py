import unittest
from math import inf

import chess
from bot.evaluation import evaluate_board
from bot.minimax import Search, find_best_move, minimax, quiescence


class SearchTests(unittest.TestCase):
    def test_mate_for_each_color_and_stack_restoration(self):
        for board in [chess.Board("7k/8/5KQ1/8/8/8/8/8 w - - 0 1"),
                      chess.Board("8/8/8/8/8/5kq1/8/7K b - - 0 1")]:
            original = board.fen()
            move = find_best_move(board, depth=2)
            self.assertEqual(board.fen(), original)
            board.push(move)
            self.assertTrue(board.is_checkmate())

    def test_draw_and_timeout(self):
        board = chess.Board()
        for move in ["Nf3", "Nf6", "Ng1", "Ng8"] * 2:
            board.push_san(move)
        self.assertIsNone(find_best_move(board))
        self.assertEqual(evaluate_board(board), 0)
        board.pop()
        original = board.fen(), list(board.move_stack)
        self.assertIsNone(find_best_move(board, time_limit=0))
        self.assertEqual((board.fen(), board.move_stack), original)
        self.assertEqual(evaluate_board(chess.Board("7k/8/8/8/8/8/8/R6K b - - 100 80")), 0)

    def test_quiet_evasions_are_searched(self):
        board = chess.Board("4k3/8/8/8/8/8/8/4R2K b - - 0 1")
        self.assertTrue(board.is_check())
        self.assertFalse(list(board.generate_legal_captures()))
        original = board.push
        pushed = []
        def record(move):
            pushed.append(move)
            original(move)
        board.push = record
        self.assertEqual(quiescence(board, -inf, inf, Search(inf)), 500)
        self.assertTrue(pushed)

    def test_cutoffs_are_bounds_and_table_is_bounded(self):
        for turn in [True, False]:
            board = chess.Board()
            board.turn = turn
            search = Search(inf, capacity=1)
            low, high = (-100, -50) if turn else (50, 100)
            minimax(board, 1, low, high, search)
            self.assertEqual(next(iter(search.table.values()))[2], "lower" if turn else "upper")
            score = minimax(board, 2, -inf, inf, search)
            self.assertEqual(score, minimax(board, 2, -inf, inf, Search(inf, capacity=0)))
            self.assertLessEqual(len(search.table), 1)
