"""Minimal independent chess rules engine: parses SAN, verifies legality, annotates moves for animation."""
import json, sys

GAME = ("1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 Nf6 7.Qb3 Qe7 8.Nc3 c6 9.Bg5 b5 "
        "10.Nxb5 cxb5 11.Bxb5+ Nbd7 12.O-O-O Rd8 13.Rxd7 Rxd7 14.Rd1 Qe6 15.Bxd7+ Nxd7 16.Qb8+ Nxb8 17.Rd8#")
FILES = "abcdefgh"
KN = [(1, 2), (2, 1), (-1, 2), (-2, 1), (1, -2), (2, -1), (-1, -2), (-2, -1)]
KG = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)]
ROOKD = [(1, 0), (-1, 0), (0, 1), (0, -1)]
BISD = [(1, 1), (1, -1), (-1, 1), (-1, -1)]


def sqname(s):
    return FILES[s[0]] + str(s[1] + 1)


def parse_sq(t):
    return (FILES.index(t[0]), int(t[1]) - 1)


class Pos:
    def __init__(self):
        self.b = {}
        self.ids = {}
        back = "RNBQKBNR"
        for f in range(8):
            for color, r0, pr in (("w", 0, 1), ("b", 7, 6)):
                self.b[(f, r0)] = (color, back[f])
                self.ids[(f, r0)] = f"{color}{back[f]}_{FILES[f]}{r0 + 1}"
                self.b[(f, pr)] = (color, "P")
                self.ids[(f, pr)] = f"{color}P_{FILES[f]}{pr + 1}"
        self.turn = "w"
        self.moved = set()

    def copy(self):
        p = Pos.__new__(Pos)
        p.b = dict(self.b); p.ids = dict(self.ids); p.turn = self.turn; p.moved = set(self.moved)
        return p

    def attacked(self, sq, by):
        for (f, r), (c, t) in self.b.items():
            if c != by:
                continue
            dx, dy = sq[0] - f, sq[1] - r
            if t == "P":
                if dy == (1 if c == "w" else -1) and abs(dx) == 1:
                    return True
            elif t == "N":
                if (dx, dy) in KN:
                    return True
            elif t == "K":
                if max(abs(dx), abs(dy)) == 1:
                    return True
            else:
                dirs = ROOKD if t == "R" else BISD if t == "B" else ROOKD + BISD
                for d in dirs:
                    x, y = f + d[0], r + d[1]
                    while 0 <= x < 8 and 0 <= y < 8:
                        if (x, y) == sq:
                            return True
                        if (x, y) in self.b:
                            break
                        x += d[0]; y += d[1]
        return False

    def king(self, c):
        return next(s for s, v in self.b.items() if v == (c, "K"))

    def in_check(self, c):
        return self.attacked(self.king(c), "b" if c == "w" else "w")

    def pseudo(self, c):
        out = []
        for (f, r), (cc, t) in list(self.b.items()):
            if cc != c:
                continue
            if t == "P":
                d = 1 if c == "w" else -1
                if (f, r + d) not in self.b:
                    out.append(((f, r), (f, r + d), None))
                    if r == (1 if c == "w" else 6) and (f, r + 2 * d) not in self.b:
                        out.append(((f, r), (f, r + 2 * d), None))
                for dx in (-1, 1):
                    t2 = (f + dx, r + d)
                    if t2 in self.b and self.b[t2][0] != c:
                        out.append(((f, r), t2, None))
            elif t in "NK":
                for d in (KN if t == "N" else KG):
                    t2 = (f + d[0], r + d[1])
                    if 0 <= t2[0] < 8 and 0 <= t2[1] < 8 and (t2 not in self.b or self.b[t2][0] != c):
                        out.append(((f, r), t2, None))
            else:
                for d in (ROOKD if t == "R" else BISD if t == "B" else ROOKD + BISD):
                    x, y = f + d[0], r + d[1]
                    while 0 <= x < 8 and 0 <= y < 8:
                        if (x, y) in self.b:
                            if self.b[(x, y)][0] != c:
                                out.append(((f, r), (x, y), None))
                            break
                        out.append(((f, r), (x, y), None))
                        x += d[0]; y += d[1]
        # castling
        r0 = 0 if c == "w" else 7
        opp = "b" if c == "w" else "w"
        ks = (4, r0)
        if self.b.get(ks) == (c, "K") and ks not in self.moved and not self.in_check(c):
            for rf, path, kto, tag in ((0, [(1, r0), (2, r0), (3, r0)], (2, r0), "O-O-O"), (7, [(5, r0), (6, r0)], (6, r0), "O-O")):
                if self.b.get((rf, r0)) == (c, "R") and (rf, r0) not in self.moved and all(p not in self.b for p in path):
                    through = [(3, r0), (2, r0)] if tag == "O-O-O" else [(5, r0), (6, r0)]
                    if not any(self.attacked(p, opp) for p in through):
                        out.append((ks, kto, tag))
        return out

    def apply(self, mv):
        fr, to, tag = mv
        p = self.copy()
        info = {"capture": None, "castle": None}
        if to in p.b:
            info["capture"] = (p.ids[to], p.b[to])
            del p.b[to]; del p.ids[to]
        p.b[to] = p.b.pop(fr); p.ids[to] = p.ids.pop(fr)
        p.moved.add(fr); p.moved.add(to)
        if tag:
            r0 = fr[1]
            rf, rt = ((0, r0), (3, r0)) if tag == "O-O-O" else ((7, r0), (5, r0))
            info["castle"] = (p.ids[rf], rf, rt)
            p.b[rt] = p.b.pop(rf); p.ids[rt] = p.ids.pop(rf); p.moved.add(rf)
        p.turn = "b" if p.turn == "w" else "w"
        return p, info

    def legal(self, c):
        res = []
        for mv in self.pseudo(c):
            p, _ = self.apply(mv)
            if not p.in_check(c):
                res.append(mv)
        return res


def parse_game(text=GAME):
    toks = []
    for t in text.split():
        toks.append(t.split(".")[-1] if "." in t else t)
    pos = Pos()
    moves = []
    for i, san in enumerate(toks):
        c = pos.turn
        core = san.rstrip("+#")
        cands = []
        for mv in pos.legal(c):
            fr, to, tag = mv
            t = pos.b[fr][1]
            if core in ("O-O", "O-O-O"):
                if tag == core:
                    cands.append(mv)
                continue
            if tag:
                continue
            body = core.replace("x", "")
            piece = body[0] if body[0] in "NBRQK" else "P"
            if piece != t:
                continue
            rest = body[1:] if piece != "P" else body
            dest = parse_sq(rest[-2:])
            dis = rest[:-2]
            if dest != to:
                continue
            is_cap = to in pos.b
            if ("x" in core) != is_cap:
                continue
            if piece == "P" and "x" in core and core[0] != FILES[fr[0]]:
                continue
            if piece != "P" and dis and not (dis in (FILES[fr[0]], str(fr[1] + 1), sqname(fr))):
                continue
            cands.append(mv)
        assert len(cands) == 1, f"move {i + 1} {san}: {len(cands)} candidates"
        mv = cands[0]
        mover_id = pos.ids[mv[0]]
        mover = pos.b[mv[0]]
        npos, info = pos.apply(mv)
        opp = "b" if c == "w" else "w"
        chk = npos.in_check(opp)
        mate = chk and not npos.legal(opp)
        assert (san.endswith("#") and mate) or (san.endswith("+") and chk and not mate) or (not san.endswith(("+", "#")) and not chk), f"check flag mismatch at {san}"
        moves.append(dict(n=i + 1, san=san, color=c, id=mover_id, kind=mover[1], frm=mv[0], to=mv[1],
                          capture=info["capture"][0] if info["capture"] else None,
                          capture_kind=info["capture"][1][1] if info["capture"] else None,
                          castle=info["castle"], check=chk, mate=mate,
                          king_sq=npos.king(opp) if chk else None, king_id=npos.ids[npos.king(opp)] if chk else None))
        pos = npos
    return moves, pos


if __name__ == "__main__":
    mv, final = parse_game()
    assert len(mv) == 33
    for m in mv:
        print(m["n"], m["color"], m["san"].ljust(7), m["id"].ljust(7), sqname(m["frm"]) + "-" + sqname(m["to"]),
              "x" + m["capture"] if m["capture"] else "", "castle" if m["castle"] else "", "CHECK" if m["check"] else "", "MATE" if m["mate"] else "")
    print("captures:", sum(1 for m in mv if m["capture"]))
    print("final:", sorted((sqname(s), v[0] + v[1]) for s, v in final.b.items()))
    print("ALL 33 HALF-MOVES LEGAL AND MATCH THE LIST; final position is checkmate:", mv[-1]["mate"])
