#!/usr/bin/env python3
"""NovelAI 이미지 생성(에셋용). 클라우드 세션에서는 네트워크 프록시가 Authorization 헤더를 넣고,
내 PC에서 돌릴 때는 환경 변수 NAI_TOKEN(pst-로 시작하는 Persistent API Token)을 쓴다.

python3 tools/nai.py OUT.png "장면 프롬프트" [--w 832 --h 1216 --seed N --model MODEL]
화풍·품질·네거티브는 tools/nai-style.json 에서 읽는다."""
import argparse, io, json, os, random, re, subprocess, sys, time, zipfile
from pathlib import Path

STYLE = json.loads((Path(__file__).with_name("nai-style.json")).read_text(encoding="utf-8"))
RULES = json.loads((Path(__file__).with_name("nai-rules.json")).read_text(encoding="utf-8"))


def sanitize_prompt(text, cast=None):
    """tools/nai-rules.json 설정에 따라 프롬프트에서 금지된 나이·비표준 표현을 제거하고,
    단부루 정식 태그로 치환하며, 인물(cast)의 스리사이즈 기준 5단계 가슴 크기 태그를 강제 동기화한다."""
    if not text:
        return text
    s = text
    for pat in RULES.get("forbidden_patterns", []):
        s = re.sub(pat + r",?\s*", "", s, flags=re.IGNORECASE)
    for bad, good in RULES.get("tag_replacements", {}).items():
        s = re.sub(r"\b" + re.escape(bad) + r"\b", good, s, flags=re.IGNORECASE)
    bmap = RULES.get("character_breast_map", {})
    loli_set = set(RULES.get("loli_characters", []))
    cid = cast if isinstance(cast, str) else (cast[0] if isinstance(cast, list) and len(cast) == 1 else None)
    if cid:
        parts = re.split(r"(-?\d+(?:\.\d+)?::[^:]+::)", s)
        if cid in loli_set:
            has_loli = any(re.search(r"\bloli\b", parts[idx], flags=re.IGNORECASE) for idx in range(0, len(parts), 2))
            if not has_loli:
                parts[0] = f"loli, {parts[0]}"
        else:
            for idx in range(0, len(parts), 2):
                parts[idx] = re.sub(r"\bloli\b,?\s*", "", parts[idx], flags=re.IGNORECASE)
        s = "".join(parts)
    if cid and cid in bmap:
        tier = bmap[cid]
        # 네거티브 가중치 블록(-3::...::) 바깥의 가슴 크기 태그를 해당 캐릭터의 구간 태그로 통일하고, 없으면 앞에 붙인다
        parts = re.split(r"(-?\d+(?:\.\d+)?::[^:]+::)", s)
        has_tier = False
        for idx in range(0, len(parts), 2):
            if re.search(r"\b(flat chest|small breasts|medium breasts|large breasts|huge breasts)\b", parts[idx]):
                parts[idx] = re.sub(r"\b(flat chest,?\s*small breasts|flat chest|small breasts|medium breasts|large breasts|huge breasts)\b", tier, parts[idx])
                has_tier = True
        s = "".join(parts)
        if not has_tier:
            s = f"{tier}, {s}"
    s = re.sub(r",\s*,+", ",", s)
    s = re.sub(r"\s+,", ",", s)
    s = re.sub(r",\s+", ", ", s).strip().strip(",").strip()
    return s


MEDIUM_UC = (
    "lowres, artistic error, film grain, scan artifacts, worst quality, bad quality, "
    "jpeg artifacts, very displeasing, chromatic aberration, dithering, halftone, "
    "screentone, multiple views, logo, too many watermarks, negative space, blank page"
)
SFW_GUARD_UC = "nsfw, explicit, nude, nipples, pussy, uncensored, underwear only, wardrobe malfunction"
SENS_GUARD_UC = "nsfw, explicit, nude, nipples, pussy, uncensored"
_NSFW_RE = re.compile(
    r"\b(nsfw|explicit|nude|completely nude|naked|topless|bottomless|nipples|areolae|pussy|penis|sex|vaginal|oral|fellatio|paizuri|anal|cum|uncensored)\b",
    re.IGNORECASE,
)
_SENS_RE = re.compile(
    r"\b(sensitive|ecchi|torn clothes|damaged clothes|damaged armor|cracked armor|shattered armor|bikini|lingerie|underwear|panties|bra|cleavage|sideboob|underboob)\b",
    re.IGNORECASE,
)


def _strip_neg_weights(s):
    return re.sub(r"-\d+(?:\.\d+)?::[^:]+::", "", s or "")


def resolve_rating(prompt, chars=None, rating=None, nsfw=None, item_id=None):
    """3단 수위 유동화: 'sfw'(평상복·갑주·배경) / 'sensitive'(반파·수영복·속옷·과충전) / 'nsfw'(전라·노출·HCG).
    - rating('sfw'|'sensitive'|'nsfw') 또는 nsfw(True|False) 명시 시 최우선 적용.
    - 생략 시 item_id 접미사(_nude, cg_h_, _dmg, _tamed, _overcharge 등)와 양수 프롬프트 태그로 자동 판별."""
    if rating in ("sfw", "sensitive", "nsfw"):
        return rating
    if nsfw is True:
        return "nsfw"
    if nsfw is False:
        return "sfw"
    iid = (item_id or "").lower()
    pos = " , ".join([_strip_neg_weights(prompt)] + [_strip_neg_weights(c.get("prompt", "")) for c in (chars or [])])
    if re.search(r"(_nude$|^cg_h_|_h\d+$|_t3$)", iid) or _NSFW_RE.search(pos):
        return "nsfw"
    if re.search(r"(_dmg$|_tamed$|_overcharge$|_d[12]$|_b[12]$|_t[12]$)", iid) or _SENS_RE.search(pos):
        return "sensitive"
    return "sfw"


def rating_prefix(mode):
    return "nsfw, " if mode == "nsfw" else ("sensitive, " if mode == "sensitive" else "general, ")


def rating_uc(mode):
    if mode == "nsfw":
        return MEDIUM_UC
    if mode == "sensitive":
        return f"{SENS_GUARD_UC}, {MEDIUM_UC}"
    return f"{SFW_GUARD_UC}, {MEDIUM_UC}"


def generate(prompt, w, h, seed, model, init=None, strength=0.6, noise=0.1, negative="", chars=None, style=None, rating=None, nsfw=None, item_id=None):
    """chars: [{"prompt": 인물 프롬프트, "uc": 인물 네거티브, "x": 0.1~0.9, "y": 0.1~0.9}] — NAI 멀티 캐릭터 프롬프트.
    인물마다 따로 적어서 머리색·옷이 서로 섞이지 않게 하고, x·y(5×5 격자)로 화면 위치를 정한다.
    동작은 source#/target#/mutual# 태그(예: source#carrying, target#carrying)로 누가 누구에게 하는지 적는다."""
    prompt = sanitize_prompt(prompt)
    chars = [dict(c, prompt=sanitize_prompt(c.get("prompt", ""), c.get("cast"))) for c in (chars or [])]
    mode = resolve_rating(prompt, chars, rating=rating, nsfw=nsfw, item_id=item_id)
    if style:
        full = f"{style}, {prompt}"
    else:
        full = f"{rating_prefix(mode)}{STYLE['style']}, {prompt}"
    is_v5 = model.startswith("nai-diffusion-5")
    is_medium = model.startswith("nai-diffusion-5-full-medium")
    if is_medium:
        base_uc = rating_uc(mode)
        neg = base_uc + (", " + negative if negative else "")
        steps = 14
        sampler = "k_euler_ancestral"
    else:
        extra_sf = "" if mode == "nsfw" else (f"{SENS_GUARD_UC}, " if mode == "sensitive" else f"{SFW_GUARD_UC}, ")
        neg = extra_sf + STYLE["negative"] + (", " + negative if negative else "")
        steps = STYLE["steps"]
        sampler = STYLE["sampler"]
    params = {
        "params_version": 4 if is_v5 else 3, "width": w, "height": h, "scale": STYLE["scale"], "sampler": sampler,
        "steps": steps, "n_samples": 1, "seed": seed, "ucPreset": 2 if is_medium else 3, "qualityToggle": STYLE.get("quality", True),
        "noise_schedule": "karras", "negative_prompt": neg,
        "v4_prompt": {"caption": {"base_caption": full, "char_captions": [
            {"char_caption": c["prompt"], "centers": [{"x": c.get("x", 0.5), "y": c.get("y", 0.5)}]} for c in chars]},
            "use_coords": any("x" in c for c in chars), "use_order": True, "legacy_uc": False},
        "v4_negative_prompt": {"caption": {"base_caption": neg, "char_captions": [
            {"char_caption": c.get("uc", ""), "centers": [{"x": c.get("x", 0.5), "y": c.get("y", 0.5)}]} for c in chars]},
            "use_coords": False, "use_order": False, "legacy_uc": False},
    }
    if is_v5:
        params["cfg_rescale"] = 0.0
        params["legacy_uc"] = False
        params["add_original_image"] = True
    if chars and not is_v5:
        params["characterPrompts"] = [{"prompt": c["prompt"], "uc": c.get("uc", ""),
                                       "center": {"x": c.get("x", 0.5), "y": c.get("y", 0.5)}, "enabled": True} for c in chars]
    action = "generate"
    if init:  # i2i: 기존 그림을 바탕으로 다시 그린다(strength가 클수록 많이 바뀜)
        import base64
        from PIL import Image
        buf = io.BytesIO(); Image.open(init).convert("RGBA").resize((w, h)).save(buf, "PNG")
        params.update({"image": base64.b64encode(buf.getvalue()).decode(), "strength": strength, "noise": noise, "extra_noise_seed": seed})
        action = "img2img"
    body = json.dumps({"input": full, "model": model, "action": action, "parameters": params})
    # 같은 계정으로 다른 생성(웹·다른 PC)이 돌고 있으면 429 "Concurrent generation is locked" — 기다렸다 다시 한다.
    for attempt in range(12):
        r = subprocess.run(["curl", "-sS", "-X", "POST", "https://image.novelai.net/ai/generate-image",
                            "-H", "Content-Type: application/json", "--data-binary", "@-", "-w", "\n%{http_code}"]
                           + (["-H", "Authorization: Bearer " + os.environ["NAI_TOKEN"]] if os.environ.get("NAI_TOKEN") else []),
                           input=body.encode(), capture_output=True, timeout=240)
        data, _, code = r.stdout.rpartition(b"\n")
        if code != b"429":
            break
        time.sleep(min(10 * (attempt + 1), 60))
    if code != b"200":
        sys.exit(f"HTTP {code.decode()}: {data[:400].decode(errors='replace')}")
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            return z.read(z.namelist()[0])
    except zipfile.BadZipFile:
        # 200인데 zip이 아닌 응답(검열·일시 오류) — 이 한 장만 실패로 넘긴다
        sys.exit(f"zip 아닌 응답: {data[:300].decode(errors='replace')}")

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("out"); ap.add_argument("prompt")
    ap.add_argument("--w", type=int, default=832); ap.add_argument("--h", type=int, default=1216)
    ap.add_argument("--seed", type=int, default=None); ap.add_argument("--model", default=STYLE["model"])
    ap.add_argument("--init", default=None, help="i2i 바탕 그림"); ap.add_argument("--strength", type=float, default=0.6)
    a = ap.parse_args()
    seed = a.seed if a.seed is not None else random.randint(1, 2**32 - 1)
    png = generate(a.prompt, a.w, a.h, seed, a.model, init=a.init, strength=a.strength)
    Path(a.out).write_bytes(png)
    print(f"{a.out} seed={seed}")
