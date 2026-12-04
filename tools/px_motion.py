#!/usr/bin/env python3
"""필드 도트 동작 프레임 만들기 — 기준 옆모습 한 장 + NAI 인페인트(2026.12.02).

python3 tools/px_motion.py tools/px-motion/sangcheol.json                 # 전부(후보 n장씩 → assets/gen/motion/)
python3 tools/px_motion.py tools/px-motion/sangcheol.json --only walk run   # 일부 동작만
python3 tools/px_motion.py tools/px-motion/sangcheol.json --pick walk1=1 walk2=0 …   # 고른 후보를 게임 그림으로(assets/px_<id>_<프레임>.webp)

요령(docs/엔진-설계.md §11-2 「인물 필드 도트 규격」):
 · 기준 그림은 투명 배경 원본(assets/gen/px_<id>_side.png, 384×512 = 게임 48×64의 8배)이다. 모든 프레임이 같은 캔버스·같은 발 바닥선을 쓴다.
 · 머리는 마스크에서 빼서 그대로 둔다 — 얼굴·머리색이 프레임마다 흔들리지 않게. 다리만(걷기) · 머리 아래 몸(달리기) · 몸 + 앞쪽 위(휘두르기)를 다시 그린다.
 · 프롬프트 칸(scene: 인원수·옆모습·전신)과 캐릭터 칸(prompt 외형 + 그 프레임의 자세)을 나눈다(tools/nai.py 머리말). 캐릭터 칸은 그림 전체 설명 + 그 프레임의 자세(부위 설명만 넣으면 그 칸 안에 작은 그림을 통째로 그린다 — nai_layers.py 경험).
 · 화풍은 도트 전용(style) — 주인님 인물용 작가 화풍은 쓰지 않는다. 네거티브는 기준 도트 항목(tools/nai-assets.json)의 것을 그대로.
 · 마스크는 8px 격자에 맞춘다. 결과는 원본과 부드러운 마스크로 합성한 뒤 최근접(NEAREST)으로 게임 크기로 줄인다.
"""
import argparse, base64, io, json, subprocess, sys, time, zipfile
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
sys.path.insert(0, str(Path(__file__).parent))
from nai import sanitize_prompt, caption_params

ROOT = Path(__file__).resolve().parents[1]
INPAINT = "nai-diffusion-5-full-medium-inpainting"


def b64(im):
    b = io.BytesIO(); im.save(b, "PNG"); return base64.b64encode(b.getvalue()).decode()


def infill(img, mask, scene, char, seed, style, negative, strength=1.0):
    """프롬프트 칸 = 수위·투명 배경·도트 화풍·장면(scene), 캐릭터 칸 = 인물 외형 + 이 프레임의 자세(char) — tools/nai.py 머리말."""
    W, H = img.size
    full = ", ".join(x for x in ("general, transparent background", style, sanitize_prompt(scene)) if x)
    p = {"params_version": 4, "width": W, "height": H, "scale": 5, "sampler": "k_euler_ancestral", "steps": 14, "n_samples": 1, "seed": seed,
         "ucPreset": 2, "qualityToggle": True, "noise_schedule": "karras", **caption_params(full, negative, [{"prompt": sanitize_prompt(char)}]),
         "image": b64(img), "mask": b64(mask.convert("L")), "strength": strength, "noise": 0.0, "add_original_image": False,
         "cfg_rescale": 0, "legacy_uc": False, "extra_noise_seed": seed}
    body = json.dumps({"input": full, "model": INPAINT, "action": "infill", "parameters": p})
    for k in range(5):
        r = subprocess.run(["curl", "-sS", "-X", "POST", "https://image.novelai.net/ai/generate-image", "-H", "Content-Type: application/json",
                            "--data-binary", "@-", "-w", "\n%{http_code}"], input=body.encode(), capture_output=True, timeout=240)
        data, _, code = r.stdout.rpartition(b"\n")
        if code == b"200":
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                time.sleep(2); return Image.open(io.BytesIO(z.read(z.namelist()[0]))).convert("RGBA")
        print("  다시:", code.decode(), data[:120]); time.sleep(8 * (k + 1))
    sys.exit("인페인트 실패")


def mask(size, shapes):
    W, H = size; m = Image.new("L", size, 0); d = ImageDraw.Draw(m)
    for s in shapes:
        if isinstance(s[0], (int, float)): d.rectangle(s, fill=255)
        else: d.polygon([tuple(p) for p in s], fill=255)
    small = m.resize((W // 8, H // 8), Image.BOX).point(lambda v: 255 if v > 0 else 0)
    return small.resize(size, Image.NEAREST)


def compose(base, new, m):
    soft = m.filter(ImageFilter.GaussianBlur(3))
    out = Image.composite(new, base, soft)
    a = Image.composite(new.getchannel("A"), base.getchannel("A"), m)   # 마스크 안은 새 알파, 밖은 원래 알파
    out.putalpha(a); return out


def fit_of(base, size, body):
    """규격 몸 높이(body px)에 맞추는 변환: 기준 그림의 몸(알파 bbox)을 기준으로 배율·발바닥·가운데를 정한다 — 모든 프레임에 같은 변환."""
    if not body: return None
    bb = base.getchannel("A").point(lambda v: 255 if v > 110 else 0).getbbox()
    k = base.size[1] / size[1]                        # 원본 ÷ 게임(보통 8)
    s_ = body * k / (bb[3] - bb[1])
    return (s_, (bb[0] + bb[2]) / 2, bb[3])


def to_game(im, size, fit=None):
    if fit:
        s_, cx, foot = fit; W, H = im.size
        big = im.resize((round(W * s_), round(H * s_)), Image.LANCZOS)
        canvas_ = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        canvas_.alpha_composite(big, (round(W / 2 - cx * s_), round(H - 1 - foot * s_)))   # 발바닥 = 맨 아랫줄, 몸 가운데 = 가운데
        im = canvas_
    a = im.getchannel("A").point(lambda v: 255 if v > 110 else 0)   # 반투명 가장자리를 끊어 도트답게
    im = im.copy(); im.putalpha(a)
    return im.resize(tuple(size), Image.NEAREST)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("spec"); ap.add_argument("--only", nargs="*"); ap.add_argument("--pick", nargs="*"); a = ap.parse_args()
    S = json.loads(Path(a.spec).read_text(encoding="utf-8"))
    items = {i["id"]: i for i in json.loads((ROOT / "tools/nai-assets.json").read_text(encoding="utf-8"))["items"]}
    ref = items[S["ref"]]; style, neg = S.get("style") or ref["style"], ref.get("negative", "")
    base = Image.open(ROOT / S["base"]).convert("RGBA")
    out = ROOT / "assets/gen/motion" / S["id"]; out.mkdir(parents=True, exist_ok=True)
    fit = fit_of(base, S["size"], S.get("body"))   # 규격 몸 높이(tools/px_spec.py) — 적으면 맞춘다
    if a.pick:
        side = next((kv for kv in a.pick if kv.startswith("idle1=")), None)   # 서기: 고른 idle1이 있으면 그것, 없으면 기준 그림(같은 변환)
        src = Image.open(out / f"idle1_{side.split('=')[1]}.png").convert("RGBA") if side else base
        to_game(src, S["size"], fit).save(ROOT / f"assets/px_{S['id']}_side.webp", "WEBP", lossless=True)
        a.pick = [kv for kv in a.pick if not kv.startswith("idle1=")]
        for kv in a.pick:
            fr, k = kv.split("="); im = Image.open(out / f"{fr}_{k}.png").convert("RGBA")
            dst = ROOT / f"assets/px_{S['id']}_{fr}.webp"; to_game(im, S["size"], fit).save(dst, "WEBP", lossless=True); print("골랐다", dst.name)
        return
    for anim, A in S["anims"].items():
        if a.only and anim not in a.only: continue
        m = mask(base.size, A["mask"])
        for i, pose in enumerate(A["frames"], 1):
            for k in range(S.get("n", 2)):
                seed = S.get("seed", 5100) + list(S["anims"]).index(anim) * 1000 + i * 37 + k * 7919
                new = infill(base, m, S.get("scene", "1boy, solo, side view, full body"), f"{S['prompt']}, {pose}", seed, style, neg)
                im = compose(base, new, m); im.save(out / f"{anim}{i}_{k}.png"); print("생성", anim, i, k)


if __name__ == "__main__":
    main()
