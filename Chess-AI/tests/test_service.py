import os
import unittest
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch

import chess

import main
from bot import stockfish_bot as native


def request(board):
    with main.app.test_client() as client:
        response = client.post("/get_bot_move", json={"fen": board.fen()})
        assert response.status_code == 200, response.data
        data = response.json
        board.push_uci(data["move"])
        assert board.fen() == data["new_fen"]
        return data["source"]


class ServiceTests(unittest.TestCase):
    def test_input_and_terminal_guards(self):
        client = main.app.test_client()
        for body in [None, [], {}, {"fen": "garbage"}, {"fen": chess.STARTING_FEN, "moves": ["0000"]},
                     {"fen": chess.STARTING_FEN, "moves": ["e2e4"]}, {"fen": "8/8/8/8/8/8/8/8 w - - 0 1"}]:
            self.assertEqual(client.post("/get_bot_move", json=body).status_code, 400)
        self.assertEqual(client.post("/get_bot_move", json={"fen":"7k/8/6K1/8/8/8/8/8 b - - 0 1"}).status_code, 422)
        moves = ["g1f3","g8f6","f3g1","f6g8"] * 2
        board = chess.Board()
        for uci in moves:
            board.push_uci(uci)
        self.assertEqual(client.post("/get_bot_move", json={"fen":board.fen(),"moves":moves}).status_code, 422)

    def test_difficulty(self):
        client = main.app.test_client()
        body = {"fen": chess.STARTING_FEN, "difficulty": "Hard"}
        self.assertEqual(client.post("/get_bot_move", json=body).status_code, 400)
        with patch.object(main.book, "get_move", return_value=None), patch.object(
                main, "get_stockfish_move", return_value=chess.Move.from_uci("e2e4")) as choose:
            for name, elo in [("Easy", 1320), ("Balanced", 1700), ("Challenge", 2000)]:
                body["difficulty"] = name
                self.assertEqual(client.post("/get_bot_move", json=body).status_code, 200)
                self.assertEqual(choose.call_args.kwargs["elo"], elo)

    def test_book(self):
        self.assertEqual(request(chess.Board()), "book")

    def test_missing_engine_and_invalid_reply(self):
        board = chess.Board()
        board.push_san("a3")
        native._close()
        with patch.dict(os.environ, {"STOCKFISH_PATH": "/missing/chessify-stockfish"}):
            self.assertEqual(request(board.copy()), "minimax")
        with patch.object(main, "get_stockfish_move", return_value=chess.Move.from_uci("a1a8")):
            self.assertEqual(request(board.copy()), "minimax")
        with patch.object(main, "get_stockfish_move", return_value=None), patch.object(main, "find_best_move", return_value=None):
            response = main.app.test_client().post("/get_bot_move", json={"fen":board.fen()})
            self.assertEqual(response.status_code, 503)

    def test_concurrent_positions(self):
        boards = []
        for san in ["a3", "b3", "h4", "g4"]:
            board = chess.Board()
            board.push_san(san)
            boards.append(board)
        with ThreadPoolExecutor(4) as pool:
            sources = list(pool.map(request, boards))
        self.assertTrue(set(sources) <= {"stockfish", "minimax"})
        if os.getenv("REQUIRE_NATIVE") == "1":
            self.assertIn("stockfish", sources)
