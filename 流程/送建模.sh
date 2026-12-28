#!/bin/bash
# 把幾座雪場的「04 建模＋05 出圖」送雲端 Colab 算（Jerry 2026-12-29：「建 Blender 模型用 Colab」；這台 Mac 不跑 Blender）。
# 從雲端硬碟抓檔很慢（約每秒 1 MB）：只要圖就加 PARTS=img，模型之後再收。
# 用法：bash 流程/送建模.sh <雪場名稱> [雪場名稱…]           先跑完 01–03、補設定、排標籤再送
#       bash 流程/送建模.sh --收 <工作ID> <雪場名稱> [...]    算完後把模型和圖收回各雪場資料夾，再在本機加標題、圖例（06，輕量）
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PY() { python3 -I "$@"; }
code() { PY -c "import json,sys; print(json.load(open(sys.argv[1], encoding='utf-8'))['代號'])" "$ROOT/雪場/$1/設定.json"; }
if [ "${1:-}" = "--收" ]; then
  ID="$2"; shift 2; SRC=""; for d in "$HOME/Library/CloudStorage/"GoogleDrive-*/我的雲端硬碟/ColabJobs/"$ID"; do [ -f "$d/summary.json" ] && SRC="$d"; done      # 帳號名稱不寫進檔案（這個專案是公開的）
  [ -f "$SRC/summary.json" ] || { echo "雲端硬碟還沒有 $ID 的結果"; exit 1; }
  for n in "$@"; do ( c=$(code "$n"); D="$ROOT/雪場/$n"
    for part in ${PARTS:-img blend}; do PY -c "
import sys, zipfile
z = zipfile.ZipFile(sys.argv[1])
for m in z.namelist():
    assert not m.startswith('/') and '..' not in m
z.extractall(sys.argv[2])" "$SRC/${c}_$part.zip" "$D"; done            # 包裡的路徑就是雪場資料夾裡的位置：模型、build/算圖/、build/建模紀錄.json
    (cd /tmp && PY "$ROOT/流程/06_合成.py" "$n" > /dev/null); echo "$n 收好：$(ls "$D/預覽圖" | wc -l | tr -d ' ') 張預覽圖" ) & done; wait; exit 0
fi
[ $# -ge 1 ] || { sed -n 2,6p "$0"; exit 1; }
J=$(mktemp -d /tmp/aycr_model.XXXX)
cp "$ROOT/流程/雲端建模/job.py" "$J/"
PY - "$ROOT" "$J" "$@" <<'P'
import sys; sys.path.append("/Users/jerry/Library/Python/3.9/lib/python/site-packages")
import io, json, os, zipfile
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
root, J, names = sys.argv[1], sys.argv[2], sys.argv[3:]; rs = []
z = zipfile.ZipFile(J + "/pack_code.zip", "w", zipfile.ZIP_DEFLATED)       # 用 Python 打包：mac 的 zip 指令會讓中文檔名在 Colab 變亂碼
for f in ("resort.py", "整理滑道.py", "04_建模.py", "05_出圖.py"): z.write(root + "/流程/" + f, "流程/" + f)
z.close()
for n in names:
    d = "%s/雪場/%s" % (root, n); c = json.load(open(d + "/設定.json", encoding="utf-8"))["代號"]; rs.append({"name": n, "code": c})
    z = zipfile.ZipFile("%s/pack_%s.zip" % (J, c), "w", zipfile.ZIP_DEFLATED)
    for f in ("設定.json", "特例.py", "build/meta.json", "build/圖徵.json", "build/height.npy", "build/trees.npy", "build/冬季貼圖.png"):
        if os.path.exists(d + "/" + f): z.write(d + "/" + f, f)
    b = io.BytesIO(); Image.open(d + "/build/空照圖.png").convert("RGB").save(b, "JPEG", quality=92); z.writestr("build/空照圖.jpg", b.getvalue(), zipfile.ZIP_STORED); z.close()
    s = os.path.getsize("%s/pack_%s.zip" % (J, c)); print("%s %.1f MB" % (n, s / 1e6)); assert s < 9e7, "超過單檔 90 MB"
json.dump({"resorts": rs, "width": 2400, "views": "all"}, open(J + "/job.json", "w", encoding="utf-8"), ensure_ascii=False)
P
cd /tmp && timeout 480 colab-remote submit "$J" --gpu T4 --max-min "${MAXMIN:-40}" --name "${NAME:-ski-models}"
rm -rf "$J"
