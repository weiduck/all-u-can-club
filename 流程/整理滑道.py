# -*- coding: utf-8 -*-
"""共用：照一張對照表，把 OpenStreetMap 零碎的滑道線接成官方的滑道。給 雪場/<名稱>/特例.py 的 courses() 用。

    import 整理滑道
    def courses(pistes, stations, cfg):
        return 整理滑道.compose(pistes, MAIN, SUB, 不要=[...])

MAIN = [(官方名稱, [一段, 一段, …], 依據), …]    由上往下接；一段＝way id，或 (way id, 從幾公尺, 到幾公尺)（沿線由高往低量，None＝頭或尾）
SUB  = {way id 或 (way id, 從, 到): (名稱, 難度 或 None)}   支線、連絡道；沒列到的 way 自動當「未命名滑道」
不要 = 不畫的 way id
每一段一律先轉成由高往低；第一個數寫負的 way id＝反過來（由低往高的連絡道）。
"""
import math


def _len(p):
    return sum(math.dist(a[:2], b[:2]) for a, b in zip(p, p[1:]))


def _cut(p, a, b):
    """沿線取第 a 到第 b 公尺（水平距離）。"""
    a = 0.0 if a is None else float(a); tot = _len(p); b = tot if b is None else min(float(b), tot)
    out, s = [], 0.0
    def at(p0, p1, t):
        return [p0[k] + (p1[k] - p0[k]) * t for k in range(3)]
    for p0, p1 in zip(p, p[1:]):
        d = math.dist(p0[:2], p1[:2])
        if d > 0 and s + d > a and s < b:
            if not out:
                out.append(at(p0, p1, max(0.0, (a - s) / d)))
            out.append(at(p0, p1, min(1.0, (b - s) / d)))
        s += d
    return out


def piece(by, spec):
    i, a, b = spec if isinstance(spec, tuple) else (spec, None, None)
    p = by[abs(i)]["pts"]
    p = p if p[0][2] >= p[-1][2] else p[::-1]
    if i < 0:
        p = p[::-1]
    return [list(q) for q in (p if a is None and b is None else _cut(p, a, b))]


def join(name, parts):
    """由上往下接。頭尾相接就直接接；對不上就從兩段最靠近的那一對點接過去。"""
    out = parts[0]
    for w in parts[1:]:
        if math.dist(out[-1][:2], w[0][:2]) > 12:
            d, i, j = min((math.dist(a[:2], b[:2]), i, j) for i, a in enumerate(out) for j, b in enumerate(w))
            if d < 0.6 * math.dist(out[-1][:2], w[0][:2]):
                out, w = out[:i + 1], w[j:]
            print("  接線 %s：中間差 %.0f m" % (name, math.dist(out[-1][:2], w[0][:2])))
        out = out + (w[1:] if math.dist(out[-1][:2], w[0][:2]) < 0.5 else w)
    return out


def compose(pistes, MAIN, SUB=None, 不要=()):
    SUB = SUB or {}
    by = {p["id"]: p for p in pistes}
    used, out = set(不要), []
    ids = lambda s: abs(s[0] if isinstance(s, tuple) else s)
    for name, specs, why in MAIN:
        out.append({"name": name, "pts": join(name, [piece(by, s) for s in specs]),
                    "note": "OSM way %s；%s" % ("＋".join(str(ids(s)) for s in specs), why)})
        used.update(ids(s) for s in specs)
    for s, (name, diff) in SUB.items():
        p = by.get(ids(s))
        if p is None:
            print("  注意：支線 way %d 不在範圍裡，略過" % ids(s)); continue
        used.add(ids(s))
        out.append({"name": name, "pts": piece(by, s), "diff": diff or p.get("difficulty") or "easy", "sub": True, "note": "OSM way %d（%s）" % (ids(s), p["name"] or "未命名")})
    for p in pistes:
        if p["id"] in used:
            continue
        out.append({"name": "未命名滑道", "pts": p["pts"], "diff": p.get("difficulty") or "easy", "sub": True,
                    "note": "OSM way %d（%s）%s" % (p["id"], p["name"] or "未命名", "" if p.get("difficulty") else "；OSM 沒標難度，當初級（假設）")})
    return out
