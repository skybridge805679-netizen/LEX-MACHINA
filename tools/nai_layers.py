#!/usr/bin/env python3
"""율령 그림 차분(층) 만들기 — NAI는 층을 주지 않으므로 「한 장 + 인페인트」로 만든다(2026.11.30 시험으로 확인).

python3 tools/nai_layers.py tools/nai-layers/<이름>.json          # 전부
python3 tools/nai_layers.py tools/nai-layers/<이름>.json --only faces armor   # 일부(base·clean·armor·faces·tears)
본체는 먼저 뽑아 보고 마음에 드는 것을 baseImage로 고정한 뒤 좌표(마스크)를 그 그림에 맞춰 적는 것이 안전하다.

순서와 요령(시험에서 얻은 것):
 1. base  : 갑주 **없는** 본체를 txt2img로(흰 배경, 본체에만 baseExtra — 예: 옷을 다 갖춰 입은 상태. 화풍에 nsfw가 있어 적지 않으면 노출될 수 있다). 갑주는 나중에 덧그린다 — 인페인트로 갑주를 「지우면」 주변 맥락 때문에 다시 그려진다.
 2. clean : 서명·글자 같은 군더더기를 인페인트로 지운다(선택).
 3. armor : 부위마다 본체 위에 갑주를 덧그려(각각 따로) 그 영역만 층으로 → armor_<부위>.webp
 4. faces : 얼굴 영역만 표정마다 다시 그려 층으로 → face_<표정>.webp (기준 표정 = 본체 그대로)
 5. tears : 본체에 찢어짐을 차례로 쌓는다 → body_t0~t3.webp(얼굴 영역은 건드리지 않는다)
 · 인페인트 모델은 nai-diffusion-5-full-medium-inpainting(일반 모델은 infill을 거절).
 · **마스크는 8px 격자에 맞춘다** — 격자에 걸친 칸은 반투명 초록으로 돌아온다(이 도구가 자동으로 맞춤).
 · **인페인트 프롬프트는 그림 전체의 설명**으로(부위 설명만 넣으면 그 칸 안에 작은 그림을 통째로 그린다). 부위 프롬프트는 전체 설명에 더한다.
 · **처음부터 투명 배경으로 뽑는다**(프롬프트 맨 앞 transparent background — NAI가 진짜 알파를 준다). 인페인트에도 투명 그림을 그대로 보내면
   마스크 안의 배경은 투명으로 남고 그린 것만 불투명하게 돌아온다 → 배경 따기 공정이 필요 없다(2026.11.30 확인).
   흰 배경 본체(옛 방식)를 넣었을 때만 테두리에서 이어진 흰 칸을 따서 투명으로 만든다(fg).
 · 결과는 원본과 부드러운 마스크로 직접 합성한다(경계 자국 없음).
 · 같은 캔버스·같은 원점이라 engine/lawart.js가 그대로 겹쳐 쌓는다. 끝나면 data/named-art.js에 목록을 적는다.
"""
import argparse, base64, io, json, random, subprocess, sys, time, zipfile
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
sys.path.insert(0, str(Path(__file__).parent))
from nai import STYLE, generate, rating_prefix, rating_uc, resolve_rating, sanitize_prompt, caption_params

ROOT = Path(__file__).resolve().parents[1]
INPAINT = "nai-diffusion-5-full-medium-inpainting"
CAST = None   # 주문서의 cast(tools/nai-log.json id) — 캐릭터 칸 sanitize(가슴 구간·loli 규칙)에 쓴다
NEG_EXTRA = "text, sign, signboard, label, sticker, english text, japanese text, speech bubble, frame, border, signature"


def b64(im):
    b = io.BytesIO(); im.save(b, "PNG"); return base64.b64encode(b.getvalue()).decode()


def infill(img, mask, prompt, seed, rating=None, item_id=None):
    """prompt = (프롬프트 칸 장면, 캐릭터 칸 인물) 짝 — 프롬프트 칸엔 수위·작화·장면만, 인물 외형·표정·갑주는 캐릭터 칸(tools/nai.py 머리말)."""
    W, H = img.size
    scene, char = prompt
    scene, char = sanitize_prompt(scene), sanitize_prompt(char, CAST)
    mode = resolve_rating(f"{scene}, {char}", rating=rating, item_id=item_id)
    full = f"{rating_prefix(mode)}{STYLE['style']}, {scene}"
    neg = rating_uc(mode) + ", " + NEG_EXTRA
    p = {"params_version": 4, "width": W, "height": H, "scale": STYLE["scale"], "sampler": "k_euler_ancestral", "steps": 14, "n_samples": 1, "seed": seed,
         "ucPreset": 2, "qualityToggle": True, "noise_schedule": "karras", **caption_params(full, neg, [{"prompt": char}]),
         "image": b64(img), "mask": b64(mask.convert("L")), "strength": 1.0, "noise": 0.0, "add_original_image": False,
         "cfg_rescale": 0, "legacy_uc": False, "extra_noise_seed": seed}
    body = json.dumps({"input": full, "model": INPAINT, "action": "infill", "parameters": p})
    for k in range(6):
        r = subprocess.run(["curl", "-sS", "-X", "POST", "https://image.novelai.net/ai/generate-image", "-H", "Content-Type: application/json",
                            "--data-binary", "@-", "-w", "\n%{http_code}"], input=body.encode(), capture_output=True, timeout=240)
        data, _, code = r.stdout.rpartition(b"\n")
        if code == b"200":
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                time.sleep(3); return Image.open(io.BytesIO(z.read(z.namelist()[0]))).convert("RGBA")
        print("  다시:", code.decode(), data[:120]); time.sleep(10 * (k + 1))
    sys.exit("인페인트 실패")


def mask(size, shapes):
    """shapes: [[x0,y0,x1,y1] 사각형 | [[x,y],…] 다각형] → 8px 격자에 맞춘 마스크"""
    W, H = size; m = Image.new("L", size, 0); d = ImageDraw.Draw(m)
    for s in shapes:
        if isinstance(s[0], (int, float)): d.rectangle(s, fill=255)
        else: d.polygon([tuple(p) for p in s], fill=255)
    small = m.resize((W // 8, H // 8), Image.BOX).point(lambda v: 255 if v > 0 else 0)
    return small.resize(size, Image.NEAREST)


def soft(m, r): return m.filter(ImageFilter.GaussianBlur(r))


def fg(img):
    """흰 배경 따기: 테두리에서 이어진 거의 흰 칸(세 채널 ≥ 240)을 배경으로"""
    rgb = img.convert("RGB"); W, H = rgb.size
    r, g, b = [c.point(lambda v: 255 if v >= 240 else 0) for c in rgb.split()]
    m = ImageChops.multiply(ImageChops.multiply(r, g), b)
    for s in [(0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1), (W // 2, 0), (W // 2, H - 1), (0, H // 2), (W - 1, H // 2)]:
        if m.getpixel(s) == 255: ImageDraw.floodfill(m, s, 128)
    bg = m.point(lambda v: 255 if v == 128 else 0)
    return ImageChops.invert(bg.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2)))


TRANSPARENT = True   # 본체에 진짜 알파가 있으면 True(main에서 정한다)


def alpha_of(img):
    """그림의 알파: 투명 배경으로 뽑았으면 그대로, 흰 배경이면 배경을 따서"""
    return img.getchannel("A") if TRANSPARENT and img.mode == "RGBA" else fg(img)


def save_layer(img, mask_alpha, path):
    im = img.convert("RGBA"); im.putalpha(ImageChops.multiply(mask_alpha, alpha_of(img))); im.save(path, "WEBP", quality=90)


def save_body(img, path):
    im = img.convert("RGBA"); im.putalpha(alpha_of(img)); im.save(path, "WEBP", quality=90)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("spec"); ap.add_argument("--only", nargs="*")
    a = ap.parse_args(); S = json.loads(Path(a.spec).read_text(encoding="utf-8"))
    out = ROOT / S["out"]; work = ROOT / "assets/gen" / S["id"]; out.mkdir(parents=True, exist_ok=True); work.mkdir(parents=True, exist_ok=True)
    do = lambda k: not a.only or k in a.only
    seed = S.get("seed") or random.randint(1, 2**32 - 1)
    # 프롬프트 칸 = 투명 배경 + 장면(scene: 인원수) + 구도(tail) · 캐릭터 칸 = 인물 외형(prompt) + 덧그릴 것(갑주·찢어짐) + 표정
    global CAST
    CAST = S.get("cast")
    scene = lambda: ", ".join(x for x in ["transparent background" if TRANSPARENT else "", S.get("scene", "1girl, solo"), S.get("tail", "")] if x)   # 투명 배경 태그는 맨 앞에
    P = lambda extra="", face=None: (scene(), ", ".join(x for x in [S["prompt"], extra, face or S.get("face", "")] if x))
    W, H = S.get("size", [832, 1216])
    base_p = work / "base.png"
    if S.get("baseImage"):   # 이미 뽑아 둔 본체를 쓴다(고른 그림을 고정)
        Image.open(ROOT / S["baseImage"]).convert("RGBA").save(base_p)
    elif do("base") or not base_p.exists():
        bp = ", ".join(x for x in ["transparent background" if S.get("transparent", True) else "", S.get("scene", "1girl, solo"), S.get("tail", "")] if x)   # 프롬프트 칸: 투명 배경을 맨 앞에
        bc = ", ".join(x for x in [S.get("baseExtra", ""), S["prompt"], S.get("face", "")] if x)   # 캐릭터 칸: 옷차림 지시를 맨 앞에(뒤에 두면 약하다)
        base_p.write_bytes(generate(bp, W, H, seed, STYLE["model"], rating=S.get("baseRating", "sfw"), item_id=f"{S['id']}_base", chars=[{"prompt": bc, "cast": CAST}])); print("본체", seed)
    global TRANSPARENT
    body = Image.open(base_p).convert("RGBA")
    TRANSPARENT = body.getchannel("A").getextrema()[0] < 10   # 진짜 투명 배경인가(아니면 흰 배경을 따는 옛 방식)
    print("본체:", "투명 배경" if TRANSPARENT else "흰 배경 → 배경을 따서 투명으로")
    if S.get("clean") and (do("clean") or not (work / "clean.png").exists()):
        m = mask(body.size, S["clean"]); body = Image.composite(infill(body, m, P(), seed, rating=S.get("baseRating", "sfw")), body, soft(m, 6)); body.save(work / "clean.png"); print("군더더기 지움")
    elif (work / "clean.png").exists(): body = Image.open(work / "clean.png").convert("RGBA")
    if do("armor"):
        for s, (shapes, p) in S.get("armor", {}).items():
            m = mask(body.size, shapes); save_layer(infill(body, m, P(p), seed, rating="sfw", item_id=f"armor_{s}"), soft(m, 5), out / f"armor_{s}.webp"); print("갑주", s)
    if do("faces"):
        fm = mask(body.size, S["faceBox"]); sm = soft(fm, 8)
        save_layer(body, sm, out / f"face_{S.get('baseFace', 'smug')}.webp")
        for f, p in S.get("faces", {}).items():
            save_layer(infill(body, fm, P("", p), seed, rating=S.get("baseRating", "sfw"), item_id=f"face_{f}"), sm, out / f"face_{f}.webp"); print("표정", f)
    if do("tears"):
        t = body; t.save(work / "body_t0.png"); save_body(t, out / "body_t0.webp")
        for n, (shapes, p) in enumerate(S.get("tears", []), 1):
            m = mask(t.size, shapes); t = Image.composite(infill(t, m, P(p), seed + n, item_id=f"body_t{n}"), t, soft(m, 6))
            save_body(t, out / f"body_t{n}.webp"); print("찢어짐", n)
    print("끝 →", out, "(data/named-art.js에 목록을 적는다)")


if __name__ == "__main__":
    main()
