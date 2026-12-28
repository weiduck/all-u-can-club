# -*- coding: utf-8 -*-
"""幫一座新雪場把 設定.json 裡還沒寫的「建模」「預覽圖」「遊戲」補上可以用的預設值（已經寫的一律不動）。03 跑完之後、04 之前跑。
用法：python3 -I 流程/補設定.py <雪場名稱> [--重算相機]
補的東西：纜車站（端點旁邊已經有 OSM 建築就寫 null）、有名字的建築、五台相機（照「主視角方位」從雪場那一側的上空看，自動算到整塊地形剛好放進畫面）、太陽方位、六張預覽圖、跳台位置。
「主視角方位」＝相機在雪場的哪一邊（度，0＝北、90＝東）；沒寫就照主要滑道朝下的方向。
"""
import json, math, os, sys
sys.path.append("/Users/jerry/Library/Python/3.9/lib/python/site-packages")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import resort
av = [a for a in sys.argv[1:] if not a.startswith("--")]
R = resort.load(av[0] if av else None)
c = R.cfg
F = json.load(open(os.path.join(R.build, "圖徵.json"), encoding="utf-8"))
m = json.load(open(os.path.join(R.build, "meta.json"), encoding="utf-8"))
H = np.load(os.path.join(R.build, "height.npy"))
XMIN, XMAX, YMIN, YMAX, STEP = m["XMIN"], m["XMAX"], m["YMIN"], m["YMAX"], m["STEP"]


def zat(x, y):
    i = int(min(max((x - XMIN) / STEP, 0), H.shape[1] - 1)); j = int(min(max((y - YMIN) / STEP, 0), H.shape[0] - 1))
    return float(H[j, i])


def seg_dist(p, a, b):
    ax, ay, bx, by = a[0], a[1], b[0], b[1]
    L = (bx - ax) ** 2 + (by - ay) ** 2
    t = 0 if L == 0 else min(1, max(0, ((p[0] - ax) * (bx - ax) + (p[1] - ay) * (by - ay)) / L))
    return math.hypot(p[0] - ax - t * (bx - ax), p[1] - ay - t * (by - ay))


def inside(p, poly):
    r = False
    for a, b in zip(poly, poly[1:] + poly[:1]):
        if (a[1] > p[1]) != (b[1] > p[1]) and p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]:
            r = not r
    return r


B = c.setdefault("建模", {})
B.setdefault("標籤倍率", 1.3)
if "纜車站" not in B:
    st = {}
    for l in F["lifts"]:
        e = []
        for q in (l["pts"][0], l["pts"][-1]):
            near = any(inside(q, b["pts"]) or min(seg_dist(q, a, d) for a, d in zip(b["pts"], b["pts"][1:])) < 15 for b in F["buildings"] if len(b["pts"]) > 2)
            e.append(None if near else 0)
        if None in e:
            size = {"gondola": (30, 18, 9), "quad": (14, 9, 6), "pair": (10, 7, 5), "triple": (12, 8, 6), "six": (18, 11, 7), "single": (8, 6, 5), "ropeway": (34, 20, 12)}[l["kind"]]
            st[l["name"]] = [None if v is None else dict(zip(("長", "寬", "高"), size), 屋頂="白") for v in e]
    B["纜車站"] = st
    B["纜車站說明"] = "null＝那一端 15 m 內已經有 OSM 建築；沒列到的纜車兩端各蓋一個預設大小的站房。尺寸都是假設值"
bl = B.setdefault("建築", {})
for b in F["buildings"]:
    if b.get("name") and str(b["id"]) not in bl:
        bl[str(b["id"])] = {"名稱": b["name"], "高_m": 9.0 if any(k in b["name"] for k in ("ホテル", "Hotel", "HOTEL")) else 7.0, "屋頂": "白"}
B.setdefault("建築說明", "名稱取自 OSM；高度全部是假設值，沒列到的一律 6 m")
main = [k for k in F["courses"] if not k.get("sub")]
az = c.get("主視角方位")
if az is None:
    v = sum((np.array(k["pts"][-1][:2]) - np.array(k["pts"][0][:2]) for k in main), np.zeros(2))
    az = c["主視角方位"] = round(math.degrees(math.atan2(v[0], v[1])) % 360)
a = math.radians(az)
back = np.array([math.sin(a), math.cos(a)])                      # 從雪場往相機的水平方向（＝往山下）
if "太陽方位角" not in B:
    B["太陽方位角"] = float(min(max(az + 40 if az < 180 else az - 40, 115), 235))


def fit(el, lens, pts, margin=0.94):
    """相機仰角 el、鏡頭 lens：找最近的距離，讓 pts 全部在 2400×1500 的畫面裡。"""
    pts = np.array(pts, float); look = (pts.min(0) + pts.max(0)) / 2
    d = np.array([back[0] * math.cos(el), back[1] * math.cos(el), math.sin(el)])
    hx, hy = 18.0 / lens * margin, 18.0 / lens * 0.625 * margin
    for _ in range(40):
        lo, hi = 500.0, 60000.0
        def proj(dist):
            C = look + d * dist; f = -d; r = np.cross(f, [0, 0, 1.0]); r /= np.linalg.norm(r); u = np.cross(r, f)
            v = pts - C; dep = v @ f
            return dep, v @ r / dep, v @ u / dep, r, u
        for _ in range(50):
            mid = (lo + hi) / 2; dep, x, y, r, u = proj(mid)
            ok = dep.min() > 10 and x.max() - x.min() <= 2 * hx and y.max() - y.min() <= 2 * hy
            lo, hi = (lo, mid) if ok else (mid, hi)
        dep, x, y, r, u = proj(hi)
        sx, sy = (x.max() + x.min()) / 2, (y.max() + y.min()) / 2
        if abs(sx) < 1e-3 and abs(sy) < 1e-3:
            break
        look = look + r * sx * hi * 0.7 + u * sy * hi * 0.7
    return [round(float(v), 1) for v in look + d * hi], [round(float(v), 1) for v in look]


if "相機" not in B or "--重算相機" in sys.argv:
    cor = [[x, y, zat(x, y)] for x in (XMIN, XMAX) for y in (YMIN, YMAX)]
    P1, L1 = fit(math.radians(38), 50.0, cor + [q for k in F["courses"] for q in k["pts"][::10]])
    big = max(F["lifts"], key=lambda l: l["model_len"])
    b0, t0 = np.array(big["pts"][0][:2]), np.array(big["pts"][-1][:2])
    L = np.linalg.norm(t0 - b0); d = (t0 - b0) / L; s = np.array([-d[1], d[0]])
    def cam(name, p, up, q, uq, lens):
        return {"名稱": name, "位置": [round(float(p[0]), 1), round(float(p[1]), 1), round(zat(*p) + up, 1)], "看向": [round(float(q[0]), 1), round(float(q[1]), 1), round(zat(*q) + uq, 1)], "鏡頭": lens}
    B["相機"] = [{"名稱": "相機_全景", "位置": P1, "看向": L1, "鏡頭": 50.0, "主相機": True},
               {"名稱": "相機_正上方", "正上方": True, "正交寬_m": round(max(XMAX - XMIN, (YMAX - YMIN) / 0.625) * 1.05)},
               cam("相機_山麓近景", b0 - d * 520 + s * 200, 230, b0 + d * 420, 0, 32.0),
               cam("相機_山頂回望", t0 + d * 420 - s * 160, 330, t0 - d * L * 0.45, 0, 26.0),
               cam("相機_中段", (b0 + t0) / 2 + s * L * 0.55, 620, (b0 + t0) / 2, 0, 30.0)]
nm = c.get("全名", R.name)
src = c.get("官方規格", {}).get("網站", "")
c.setdefault("預覽圖", {
    "標題": "%s　3D 重建模型" % nm,
    "出處": "地形：国土地理院 標高タイル｜空照：国土地理院 シームレス空中写真｜滑道、纜車、建築：© OpenStreetMap contributors" + ("｜規格對照：" + src if src else ""),
    "視角": [{"鍵": "全景", "相機": "相機_全景", "檔名": "01_全景", "隱藏": [], "材質": "地形_冬季", "副標": "全景（冬季）", "圖例": True},
            {"鍵": "俯視", "相機": "相機_正上方", "檔名": "02_正上方俯視", "隱藏": [], "材質": "地形_冬季", "副標": "正上方俯視（上方是北）", "圖例": True},
            {"鍵": "山麓", "相機": "相機_山麓近景", "檔名": "03_山麓近景", "隱藏": ["纜車_示意線", "標籤", "滑道"], "材質": "地形_冬季", "副標": "山麓近景", "圖例": False},
            {"鍵": "山頂", "相機": "相機_山頂回望", "檔名": "04_山頂回望", "隱藏": ["標籤"], "材質": "地形_冬季", "副標": "從山頂上空往山麓看", "圖例": True},
            {"鍵": "中段", "相機": "相機_中段", "檔名": "05_中段", "隱藏": ["標籤"], "材質": "地形_冬季", "副標": "中段", "圖例": True},
            {"鍵": "空照", "相機": "相機_全景", "檔名": "06_全景_空照貼圖", "隱藏": ["樹", "標籤"], "材質": "地形_夏季空照", "副標": "全景：空照貼圖（對位檢查用）", "圖例": True}]})
G = c.setdefault("遊戲", {})
G.setdefault("出處", "地形：国土地理院 標高タイル。滑道、纜車、建築：© OpenStreetMap contributors。樹的位置、建築高度、跳台和遠山是遊戲自己加的。")
if "跳台" not in G:
    G["跳台"] = []
    for k in sorted(main, key=lambda k: -k["model_len"]):
        if k["model_len"] < 350 or k["model_avg"] > 21 or k["model_avg"] < 4.5:
            continue
        for j, f in enumerate((0.5,) if k["model_len"] < 800 else (0.3, 0.68) if k["model_len"] < 2000 else (0.15, 0.38, 0.62, 0.85)):
            G["跳台"].append([k["name"], f, 8 if (j + len(G["跳台"])) % 2 else -8])
    G["跳台說明"] = "滑道名、放在滑道的幾成處、離中心線幾公尺（正＝一邊、負＝另一邊）；位置是遊戲自己加的，不是真的"
json.dump(c, open(os.path.join(R.dir, "設定.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("已補 設定.json：主視角方位 %s°、纜車站 %d、建築名 %d、相機 %d、跳台 %d" % (az, len(B["纜車站"]), len(bl), len(B["相機"]), len(G["跳台"])))
