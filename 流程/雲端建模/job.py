# Colab 端（經 流程/送建模.sh → colab-remote 送件；在 /content/job/ 執行）：替幾座雪場跑 04 建模、05 出圖。
# 工作夾：pack_code.zip（流程/ 的腳本）、pack_<代號>.zip（設定.json、特例.py、build/ 的中間檔；空照圖用 JPEG 傳）、job.json。
# 成品：/content/out/<代號>_img.zip（build/算圖/*.png、build/建模紀錄.json）、<代號>_blend.zip（模型）、summary.json、<代號>_04.log、_05.log（成品夾裡的子資料夾會被攤平，所以不開子資料夾）。沒用到 GPU 就不出圖（不用 CPU 硬跑）。
import glob, json, os, re, subprocess, sys, time, urllib.request, zipfile
JOB, W, OUT = '/content/job', '/content/work', '/content/out'
REL = 'https://download.blender.org/release/Blender5.2/'
CFG = json.load(open(JOB + '/job.json', encoding='utf-8'))
t0 = time.time()
def say(*a): print(time.strftime('%H:%M:%S'), *a, flush=True)
def sh(c, t=900):
    r = subprocess.run(c, shell=True, capture_output=True, text=True, timeout=t); return r.returncode, (r.stdout + r.stderr).strip()
os.makedirs(W, exist_ok=True); os.makedirs(OUT, exist_ok=True)
S = dict(started=time.strftime('%F %T'), ok=False, config=CFG, resorts={})
def save():
    S['seconds'] = round(time.time() - t0, 1); json.dump(S, open(OUT + '/summary.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
code = 1
try:
    rc, S['gpu'] = sh('nvidia-smi --query-gpu=name,driver_version --format=csv,noheader', 60); say('GPU', S['gpu'])
    assert rc == 0, '沒有 GPU'
    v = '5.2.2'
    rc, o = sh(f'cd /content && wget -q {REL}blender-{v}-linux-x64.tar.xz -O b.tar.xz')
    if rc:
        v = sorted(set(re.findall(r'blender-(5\.2\.\d+)-linux-x64\.tar\.xz', urllib.request.urlopen(REL, timeout=60).read().decode())), key=lambda s: int(s.split('.')[2]))[-1]
        rc, o = sh(f'cd /content && wget -q {REL}blender-{v}-linux-x64.tar.xz -O b.tar.xz')
    assert rc == 0, 'Blender 下載失敗 ' + o[-200:]
    rc, o = sh(f'cd /content && tar xf b.tar.xz && mv blender-{v}-linux-x64 blender && rm b.tar.xz'); assert rc == 0, o[-200:]
    sh('apt-get install -y -qq libxi6 libxxf86vm1 libxfixes3 libxrender1 libgl1 libxkbcommon0 libsm6 libegl1 libgles2 fonts-noto-cjk', 600)
    S['font'] = os.path.exists('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'); assert S['font'], '中文字型沒裝起來'
    E = '/usr/share/glvnd/egl_vendor.d/10_nvidia.json'; os.makedirs(os.path.dirname(E), exist_ok=True)
    if not os.path.exists(E):
        open(E, 'w').write('{"file_format_version":"1.0.0","ICD":{"library_path":"libEGL_nvidia.so.0"}}\n')
    env = dict(os.environ, __EGL_VENDOR_LIBRARY_FILENAMES=E, __GLX_VENDOR_LIBRARY_NAME='nvidia'); env.pop('DISPLAY', None)
    S['blender'] = v; S['install_sec'] = round(time.time() - t0); say('Blender', v, '裝好', S['install_sec'], '秒')
    zipfile.ZipFile(JOB + '/pack_code.zip').extractall(W)
    BL = ['/content/blender/blender', '-b', '--gpu-backend', 'opengl', '--python-exit-code', '1', '-P']
    bad = 0
    for r in CFG['resorts']:
        n, c = r['name'], r['code']; d = f'{W}/雪場/{n}'; R = S['resorts'][n] = {}
        try:
            zipfile.ZipFile(f'{JOB}/pack_{c}.zip').extractall(d)
            for step, cmd in (('04', [W + '/流程/04_建模.py', '--', n]), ('05', [W + '/流程/05_出圖.py', '--', n, CFG.get('views', 'all'), str(CFG.get('width', 2400))])):
                t = time.time(); p = subprocess.run(BL + cmd, capture_output=True, text=True, env=env, cwd='/tmp', timeout=1200)
                log = p.stdout + p.stderr; open(f'{OUT}/{c}_{step}.log', 'w').write(log[-200000:]); R[step + '_sec'] = round(time.time() - t, 1)
                assert p.returncode == 0, f'{step} 失敗 ' + log[-600:]
                if step == '05':
                    R['renderer'] = ''.join(x for x in log.splitlines() if x.startswith('GPU_RENDERER'))
                    assert 'nvidia' in R['renderer'].lower() or 'tesla' in R['renderer'].lower(), '沒用到 GPU：' + R['renderer']
            for part, fs in (('img', glob.glob(d + '/build/算圖/*.png') + [d + '/build/建模紀錄.json']), ('blend', glob.glob(d + '/*.blend'))):     # 圖和模型分兩包，圖先收
                z = zipfile.ZipFile(f'{OUT}/{c}_{part}.zip', 'w', zipfile.ZIP_STORED)
                for f in fs:
                    z.write(f, os.path.relpath(f, d))
                z.close(); R[part + '_mb'] = round(os.path.getsize(f'{OUT}/{c}_{part}.zip') / 1e6, 1)
            say(n, '完成', R['04_sec'], R['05_sec'], R['renderer'])
        except Exception as ex:
            bad += 1; R['error'] = str(ex)[-800:]; say(n, '失敗', R['error'])
        save()
    S['ok'] = bad == 0; code = 0 if bad == 0 else 5
except Exception as ex:
    S['error'] = str(ex)[-800:]; say('停下', S['error'])
save(); sys.exit(code)
