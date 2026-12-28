# -*- coding: utf-8 -*-
"""水上高原的特例：OpenStreetMap 的滑道名寫在 piste:name，而且有錯字；照官方 2026-27 滑道圖的位置對上 12 條。
ももんがコース OSM 沒有，照官方滑道圖的說法（クワッド山頂站到第2山麓站）和空照圖上的空地描（推定）。"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "流程"))
import 整理滑道

MOMONGA = 1                    # 自己加的線，不是 OSM way
MAIN = [
    ("トップオブみなかみコース", [503238158], "OSM: 同名（piste:name）"),
    ("熊ぼっこすコース", [503238156], "OSM: 熊ぼっくすコース（錯字）"),
    ("グランドコンコース", [503238155], "OSM: 同名"),
    ("まさかりコース", [568836636], "OSM: まさきりコース（錯字）"),
    ("すいすいファミリーコース", [503238160], "OSM: 同名；官方 1,400 m 從第2山頂站附近算起，OSM 只畫到クワッド山頂站"),
    ("のんびりカタツムリコース", [503238148], "OSM: 同名"),
    ("ダンダン畑コース", [568836639], "OSM: 同名"),
    ("かもしかコース", [503238153], "OSM 未命名；繞左邊最外圈、長度接近官方 1,400 m（推定）"),
    ("モンキーダンスコース", [503238151], "OSM 未命名；在かもしか和熊つっとす中間（推定）"),
    ("熊つっとすコース", [503238150], "OSM 未命名；第2ロマンスリフト左邊（推定）"),
    ("ももんがコース", [MOMONGA], "OSM 沒有；照官方滑道圖的位置和空照圖描的（推定）"),
    ("おっきりこみコース", [503238163], "OSM: 同名"),
]
SUB = {503238157: ("まさかりコース", None)}


def features(f, cfg, tools):
    z = tools["zat"]
    p = [(188, 116), (177, 164), (140, 189), (90, 184), (63, 208), (33, 248), (-13, 278), (-47, 304), (-93, 316), (-127, 334), (-176, 314)]
    f["pistes"].append({"id": MOMONGA, "name": "ももんがコース", "difficulty": "advanced", "pts": [[x, y, round(float(z(x, y)), 2)] for x, y in p], "nodes": None})
    return f


def courses(pistes, stations, cfg):
    return 整理滑道.compose(pistes, MAIN, SUB)
