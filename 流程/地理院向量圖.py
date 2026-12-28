# 國土地理院「最適化ベクトルタイル」：抓一座雪場範圍裡的建物外框、道路中心線、水面、索道（OpenStreetMap 沒有畫建築的小雪場用）
# 用法：python3 流程/地理院向量圖.py <雪場名稱>     → 雪場/<名稱>/data/bvmap/向量圖.json（座標是經緯度）
# 01_下載地形.py 看到 設定.json 寫 "建築來源": "國土地理院向量圖" 會自己叫這支。
# 條款：國土地理院コンテンツ利用規約（公共データ利用規約 PDL1.0），不是基本測量成果；要寫出處「国土地理院最適化ベクトルタイル」和「有加工」（2026-12-28 讀 GitHub gsi-cyberjapan/optimal_bvmap 的說明）。
# 檔案是一個很大的 PMTiles（zoom 4–16），只用 Range 抓需要的那幾塊，不整包下載。
import gzip, json, math, os, struct, sys, urllib.request
sys.path.append("/Users/jerry/Library/Python/3.9/lib/python/site-packages")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

URL = "https://cyberjapandata.gsi.go.jp/xyz/optimal_bvmap-v1/optimal_bvmap-v1.pmtiles"
Z = 16
WANT = {"BldA": "建物", "RdCL": "道路", "WA": "水面", "RailCL": "鐵道索道"}


def rng(o, n):
    req = urllib.request.Request(URL, headers={"User-Agent": "terrain-model-script/1.0", "Range": "bytes=%d-%d" % (o, o + n - 1)})
    with urllib.request.urlopen(req, timeout=30) as f:
        if f.status != 206:
            raise RuntimeError("伺服器不給分段下載（HTTP %s），不整包抓" % f.status)
        return f.read()


def vi(b, p):
    s = r = 0
    while True:
        x = b[p]; p += 1; r |= (x & 127) << s
        if x < 128:
            return r, p
        s += 7


# ---------- PMTiles v3 ----------
def directory(b):
    n, p = vi(b, 0); ids = []; last = 0; runs = []; lens = []; offs = []
    for _ in range(n):
        v, p = vi(b, p); last += v; ids.append(last)
    for _ in range(n):
        v, p = vi(b, p); runs.append(v)
    for _ in range(n):
        v, p = vi(b, p); lens.append(v)
    for i in range(n):
        v, p = vi(b, p); offs.append(offs[-1] + lens[i - 1] if v == 0 and i else v - 1)
    return list(zip(ids, runs, lens, offs))


def tile_id(z, x, y):
    n = 1 << z; d = 0; s = n // 2
    while s > 0:
        rx = 1 if x & s else 0; ry = 1 if y & s else 0
        d += s * s * ((3 * rx) ^ ry)
        if ry == 0:
            if rx == 1:
                x, y = n - 1 - x, n - 1 - y
            x, y = y, x
        s //= 2
    return sum(4 ** i for i in range(z)) + d


# ---------- Mapbox Vector Tile ----------
def msg(b):
    p = 0
    while p < len(b):
        k, p = vi(b, p); w = k & 7
        if w == 0:
            v, p = vi(b, p)
        elif w == 2:
            n, p = vi(b, p); v = b[p:p + n]; p += n
        else:
            n = 4 if w == 5 else 8; v = b[p:p + n]; p += n
        yield k >> 3, v


def value(b):
    for f, v in msg(b):
        return v.decode("utf-8") if f == 1 else struct.unpack("<f", v)[0] if f == 2 else struct.unpack("<d", v)[0] if f == 3 else (v >> 1) ^ -(v & 1) if f == 6 else v


def ints(b):
    p = 0; out = []
    while p < len(b):
        v, p = vi(b, p); out.append(v)
    return out


def layers(b):
    for f, v in msg(b):
        if f != 3:
            continue
        name, keys, vals, ext, feats = "", [], [], 4096, []
        for g, w in msg(v):
            if g == 1: name = w.decode("utf-8")
            elif g == 2: feats.append(w)
            elif g == 3: keys.append(w.decode("utf-8"))
            elif g == 4: vals.append(value(w))
            elif g == 5: ext = w
        if name not in WANT:
            continue
        for w in feats:
            tags, geo = {}, []
            for g, q in msg(w):
                if g == 2:
                    a = ints(q); tags = {keys[a[i]]: vals[a[i + 1]] for i in range(0, len(a), 2)}
                elif g == 4:
                    geo = ints(q)
            parts, cur, x, y, i = [], None, 0, 0, 0
            while i < len(geo):
                c, n = geo[i] & 7, geo[i] >> 3; i += 1
                if c == 7:
                    continue
                for _ in range(n):
                    x += (geo[i] >> 1) ^ -(geo[i] & 1); y += (geo[i + 1] >> 1) ^ -(geo[i + 1] & 1); i += 2
                    if c == 1:
                        cur = []; parts.append(cur)
                    cur.append((x / ext, y / ext))
            yield name, tags, parts


def download(R):
    from shapely.geometry import LineString, Polygon, box
    from shapely.ops import linemerge, unary_union
    out = os.path.join(R.data, "bvmap", "向量圖.json")
    if os.path.exists(out) and os.path.getsize(out) > 0:
        print("地理院向量圖已經有了，不重抓：", out); return out
    S, N, W, E = R.bbox()
    n = 2 ** Z
    tx = lambda lo: int((lo + 180) / 360 * n)
    ty = lambda la: int((1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n)
    h = rng(0, 127)
    if h[:7] != b"PMTiles" or h[7] != 3:
        sys.exit("最適化ベクトルタイル的檔案格式變了，要改 流程/地理院向量圖.py")
    ro, rl, _, _, lo, _, to, _ = struct.unpack("<8Q", h[8:72])
    un = lambda b, c: gzip.decompress(b) if c == 2 else b
    root, cache = directory(un(rng(ro, rl), h[97])), {}
    def find(t):
        d = root
        for _ in range(4):
            hit = None
            for e in d:
                if e[0] > t:
                    break
                hit = e
            if hit is None:
                return None
            if hit[1]:
                return hit if t < hit[0] + hit[1] else None
            if hit[3] not in cache:
                cache[hit[3]] = directory(un(rng(lo + hit[3], hit[2]), h[97]))
            d = cache[hit[3]]
    got = {v: {} for v in WANT.values()}; nt = 0      # 圖層 → {屬性: [幾何]}；每塊先切到自己的格子裡，再把同屬性的接起來
    for x in range(tx(W), tx(E) + 1):
        for y in range(ty(N), ty(S) + 1):
            e = find(tile_id(Z, x, y))
            if e is None:
                continue
            nt += 1
            for name, tags, parts in layers(un(rng(to + e[3], e[2]), h[98])):
                key = json.dumps(tags, ensure_ascii=False, sort_keys=True)
                for q in parts:
                    q = [(x + a, y + b) for a, b in q]
                    if name in ("BldA", "WA"):
                        if len(q) < 3:
                            continue
                        g = Polygon(q).buffer(0)
                    elif len(q) < 2:
                        continue
                    else:
                        g = LineString(q)
                    g = g.intersection(box(x, y, x + 1, y + 1))
                    if not g.is_empty:
                        got[WANT[name]].setdefault(key, []).append(g)
    def ll(p):
        return [round(math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * p[1] / n)))), 7), round(p[0] / n * 360 - 180, 7)]      # [緯度, 經度]
    res = {}
    for name, groups in got.items():
        rows = []
        for key, gs in groups.items():
            if name in ("建物", "水面"):
                g = unary_union([v.buffer(1e-4) for v in gs]).buffer(-1e-4)      # 1e-4 格＝約 5 cm：把切在格子邊的兩半接回來
                for q in getattr(g, "geoms", [g]):
                    if q.geom_type == "Polygon" and not q.is_empty:
                        q = q.simplify(2e-4)
                        rows.append({"屬性": json.loads(key), "點": [ll(v) for v in q.exterior.coords]})
            else:
                ls = [q for v in gs for q in getattr(v, "geoms", [v]) if q.geom_type == "LineString" and q.length > 0]
                g = unary_union(ls) if ls else None
                if g is not None and g.geom_type == "MultiLineString":
                    g = linemerge(g)
                for q in (getattr(g, "geoms", [g]) if g is not None else []):
                    rows.append({"屬性": json.loads(key), "點": [ll(v) for v in q.coords]})
        res[name] = rows
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump({"出處": "国土地理院最適化ベクトルタイル（optimal_bvmap-v1）を加工", "zoom": Z, **res}, open(out, "w", encoding="utf-8"), ensure_ascii=False)
    print("地理院向量圖 %d 塊：%s" % (nt, "、".join("%s %d" % (k, len(v)) for k, v in res.items())))
    return out


if __name__ == "__main__":
    import resort
    download(resort.arg())
