"""The score, an independent legal move generator, and a frame-accurate edit."""

from dataclasses import dataclass
import json
from pathlib import Path


FPS = 30
FRAMES = 900
SCORE = (
    "e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 "
    "Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 "
    "Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#"
).split()
UCI = (
    "e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 "
    "f3b3 d8e7 b1c3 c7c6 c1g5 b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 "
    "d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8"
).split()
LAND = (
    33, 62, 91, 118, 145, 172, 195, 217, 240, 263, 288, 311, 338, 361,
    386, 408, 431, 452, 469, 486, 508, 529, 557, 577, 596, 614, 634, 651,
    670, 688, 708, 727, 750,
)
INITIAL = {
    (file, rank): symbol
    for rank, row in [(0, "RNBQKBNR"), (1, "PPPPPPPP"), (6, "pppppppp"), (7, "rnbqkbnr")]
    for file, symbol in enumerate(row)
}
DIAGONAL = ((-1, -1), (-1, 1), (1, -1), (1, 1))
ORTHOGONAL = ((0, -1), (0, 1), (-1, 0), (1, 0))
KNIGHT = ((1, 2), (2, 1), (-1, 2), (-2, 1), (1, -2), (2, -1), (-1, -2), (-2, -1))
KING = DIAGONAL + ORTHOGONAL


def name(square):
    return "abcdefgh"[square[0]] + str(square[1] + 1)


def inside(x, y):
    return 0 <= x < 8 and 0 <= y < 8


@dataclass(frozen=True)
class Move:
    src: tuple
    dst: tuple
    rook: tuple = ()
    ep: tuple = ()
    promotion: str = ""

    def uci(self):
        return name(self.src) + name(self.dst) + self.promotion.lower()


def candidates(board, white, rights=(), ep=(), attack=False):
    for src, piece in board.items():
        if piece.isupper() != white:
            continue
        x, y = src
        p = piece.upper()
        if p == "P":
            step = 1 if white else -1
            dests = []
            if not attack and inside(x, y + step) and (x, y + step) not in board:
                dests.append(((x, y + step), ()))
                if y == (1 if white else 6) and (x, y + 2 * step) not in board:
                    dests.append(((x, y + 2 * step), ()))
            for nx in (x - 1, x + 1):
                target = (nx, y + step)
                occupant = board.get(target)
                if inside(*target) and (attack or (occupant and occupant.isupper() != white) or target == ep):
                    dests.append((target, (nx, y) if target == ep else ()))
            for dst, capture in dests:
                for promo in ("QRBN" if not attack and dst[1] in (0, 7) else ("",)):
                    yield Move(src, dst, ep=capture, promotion=promo)
            continue

        vectors = {"N": KNIGHT, "B": DIAGONAL, "R": ORTHOGONAL, "Q": KING, "K": KING}[p]
        for dx, dy in vectors:
            nx, ny = x + dx, y + dy
            while inside(nx, ny):
                target = (nx, ny)
                occupant = board.get(target)
                if attack or not occupant or occupant.isupper() != white:
                    yield Move(src, target)
                if occupant or p in ("N", "K"):
                    break
                nx, ny = nx + dx, ny + dy

        if p == "K" and not attack and (x, y) == (4, 0 if white else 7):
            for queenside, right in [(True, "Q"), (False, "K")]:
                if (right if white else right.lower()) not in rights:
                    continue
                files = (1, 2, 3) if queenside else (5, 6)
                rook, transit, dest = (0, 3, 2) if queenside else (7, 5, 6)
                if board.get((rook, y)) != ("R" if white else "r") or any((f, y) in board for f in files):
                    continue
                intermediate = dict(board)
                intermediate[(transit, y)] = intermediate.pop(src)
                if not in_check(board, white) and not in_check(intermediate, white):
                    yield Move(src, (dest, y), rook=((rook, y), (transit, y)))


def in_check(board, white):
    square = next(sq for sq, piece in board.items() if piece == ("K" if white else "k"))
    return any(m.dst == square for m in candidates(board, not white, attack=True))


def apply(board, move):
    changed = dict(board)
    piece = changed.pop(move.src)
    changed[move.dst] = (move.promotion if piece.isupper() else move.promotion.lower()) or piece
    if move.ep:
        del changed[move.ep]
    if move.rook:
        changed[move.rook[1]] = changed.pop(move.rook[0])
    return changed


def legal(board, white, rights, ep):
    return [m for m in candidates(board, white, rights, ep)
            if board.get(m.dst, "").upper() != "K" and not in_check(apply(board, m), white)]


def context(board, move, rights):
    x, y = move.src
    piece = board[move.src]
    rights = set(rights)
    if piece.upper() == "K":
        rights.difference_update("KQ" if piece.isupper() else "kq")
    for corner, right in {(0, 0): "Q", (7, 0): "K", (0, 7): "q", (7, 7): "k"}.items():
        if corner in (move.src, move.dst):
            rights.discard(right)
    ep = (x, (y + move.dst[1]) // 2) if piece.upper() == "P" and abs(y - move.dst[1]) == 2 else ()
    return rights, ep


def notation(board, move, options, check, mate):
    piece = board[move.src].upper()
    capture = move.dst in board or bool(move.ep)
    if move.rook:
        body = "O-O-O" if move.dst[0] == 2 else "O-O"
    else:
        if piece == "P":
            body = name(move.src)[0] if capture else ""
        else:
            body = piece
            peers = [m for m in options if m.src != move.src and m.dst == move.dst and board[m.src].upper() == piece]
            if peers:
                if all(m.src[0] != move.src[0] for m in peers):
                    body += name(move.src)[0]
                elif all(m.src[1] != move.src[1] for m in peers):
                    body += name(move.src)[1]
                else:
                    body += name(move.src)
        body += ("x" if capture else "") + name(move.dst)
        if move.promotion:
            body += "=" + move.promotion
    return body + ("#" if mate else "+" if check else "")


def events():
    assert len(SCORE) == len(UCI) == len(LAND) == 33 and LAND[-1] == 25 * FPS
    board, rights, ep = dict(INITIAL), set("KQkq"), ()
    result = []
    for i, (expected, uci, frame) in enumerate(zip(SCORE, UCI, LAND)):
        white = i % 2 == 0
        options = legal(board, white, rights, ep)
        move, = (m for m in options if m.uci() == uci)
        updated = apply(board, move)
        rights, ep = context(board, move, rights)
        check = in_check(updated, not white)
        mate = check and not legal(updated, not white, rights, ep)
        san = notation(board, move, options, check, mate)
        assert san == expected, (i, san, expected)
        prev = result[-1]["frame"] if result else 0
        gap = frame - prev
        distance = max(abs(move.dst[k] - move.src[k]) for k in range(2))
        duration = min(gap - 5, max(11, min(19, round(gap * 0.59) + (distance >= 4))))
        if san == "O-O-O":
            duration = 21
        elif mate:
            duration = 20
        victim = (move.ep or move.dst) if move.ep or move.dst in board else None
        result.append(dict(
            number=i + 1, san=san, uci=uci, src=move.src, dst=move.dst, rook=move.rook,
            white=white, piece=board[move.src], victim=victim, frame=frame, start=frame-duration,
            check=next((s for s, p in updated.items() if check and p == ("k" if white else "K")), None),
            mate=mate, before=board, after=updated,
        ))
        board = updated
    assert result[-1]["mate"]
    return result


if __name__ == "__main__":
    moves = events()
    report = [{k: v for k, v in m.items() if k not in ("before", "after")} for m in moves]
    output = dict(fps=FPS, frames=FRAMES, moves=report,
                  final={name(s): p for s, p in sorted(moves[-1]["after"].items())})
    Path(__file__).with_name("timeline.json").write_text(json.dumps(output, indent=2) + "\n")
    for m in moves:
        print(f'{m["number"]:2} {m["san"]:6} {m["uci"]:4} frame {m["frame"]:3} ({m["frame"]/FPS:5.2f}s)')
    print("Final position:", output["final"])
