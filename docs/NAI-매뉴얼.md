# NAI 그림 생성 매뉴얼

> 오르페이아-히스토리에서 정립한 NAI 운용 방식을 그대로 가져왔다(2026.11.29 주인님 지정 「동일하게 사용」).
> 가져온 파일: `tools/nai.py` · `tools/nai_batch.py` · `tools/nai-style.json` · `tools/nai-rules.json` · `tools/nai-log.json` · `tools/nai-assets.json` · `tools/upscale.py` · `tools/textfix.py` · `tools/text-fix.json` · `tools/stand_index.py` · `.github/workflows/nai-assets.yml` · `.github/workflows/upscale.yml`.
> 바꾼 것은 §6에 적었다.

## 1. 흐름

1. `tools/nai-assets.json`의 `items`에 주문을 적는다.
2. **`main`에 푸시**하면 Actions `nai-assets.yml`이 돈다: `assets/<id>.webp`가 **없는** 항목만 생성 → 원래 크기로 바로 커밋 → waifu2x 2배를 4개 작업이 나눠 키움 → 모아서 커밋.
   (작업 브랜치에 푸시해서는 돌지 않는다. 생성하려면 `main`에 합쳐야 한다.)
3. 다시 뽑기: Actions 화면에서 `NAI 에셋 생성`을 수동 실행하고 `ids`에 id를 적는다.
4. 키우기 보조: `upscale.yml`이 매시간 안 키운 그림(긴 변 1300px 이하)을 찾아 키운다.

- 토큰: 저장소 Settings → Secrets and variables → Actions의 **`NAI_TOKEN`**(pst-로 시작). 주인님이 등록해 두셨다.
- 내 PC에서: `NAI_TOKEN=pst-... python3 tools/nai_batch.py [id ...]` / 한 장만: `python3 tools/nai.py OUT.png "프롬프트"`.
- 원본 PNG는 `assets/gen/`(git 제외), 게임용은 `assets/<id>.webp`.

## 2. 주문 항목(`tools/nai-assets.json`)

| 키 | 뜻 |
|---|---|
| `id` | 파일 이름. 접두어: `bg_`(배경) `cg_`(이벤트 CG) `st_`(스탠딩) `sd_` `chr_` `title_` — 이 접두어만 키우기 대상 |
| `size` | `bg` 1216×832 · `stand` 832×1216 · `square` 1024×1024 |
| `cast` | 인물 id(`tools/nai-log.json`). 외형 태그와 고유 seed가 자동으로 붙는다. 없는 id면 멈춘다 |
| `outfit` | 인물의 옷 키(`nai-log.json`의 `outfits`) |
| `prompt` / `negative` | 장면 프롬프트 / 항목별 네거티브(**주인님이 지정한 것만** 쓴다) |
| `seed` · `init` · `strength` | 시드 고정 / img2img 바탕 그림(표정 차분은 기본 스탠딩을 init으로) / 바뀌는 정도 |
| `chars` | 멀티 캐릭터: `[{cast, outfit, prompt, uc, x, y}]`. 동작은 `source#`/`target#`/`mutual#` 태그 |
| `transparent` · `silhouette` | 투명 배경 / 모브용 검은 실루엣 |
| `model` · `style` | 공통 설정 덮어쓰기(보통 비움) |

## 3. 공통 설정(`tools/nai-style.json`)

- 모델 `nai-diffusion-5-full-medium` · `k_euler_ancestral` · steps 14 · scale 5 · quality 켬.
- 화풍(프롬프트 앞에 붙음)과 공통 네거티브는 파일 그대로. 바꿀 때는 주인님께 먼저 묻는다.

## 4. 프롬프트 규칙(`tools/nai-rules.json`, 생성 때 자동 적용)

1. 단부루 정식 태그로 쓰고, 모자란 이세계 복식·기계·구도는 자연어로 채운다.
2. 나이·세대 표현(`14 years old`, `adult woman` 등)은 쓰지 않는다(자동 삭제).
3. 가슴 크기는 프로필 BWH의 B 구간으로 5단계 중 하나만(`character_breast_map`, 자동 동기화).
4. **이 게임 인물은 모두 성인.** `loli`·`child`·`shota`는 프롬프트에서 자동 삭제되고 네거티브에 항상 들어간다.

새 인물을 만들면: 프로필(BWH) → `tools/nai-log.json`에 `seed`·`looks`·`outfits` → `tools/nai-rules.json`의 `character_breast_map`에 함께 등록.

## 5. 운용 원칙(오르페이아-히스토리에서 이어받음)

- **새 그림 주문은 주인님께 먼저 묻는다.** Anlas가 든다. 다시 뽑기도 주인님 허락이 있을 때만.
- **그림 검수는 가볍게.** 작은 흠은 다시 뽑지 않고 손으로 덧칠해 마무리(원본은 `tools/orig/`). 다시 뽑기는 몸이 뒤집히는 등 장면이 망가졌을 때만. 서명은 눈에 띄는 것만 지운다.
- **깨진 글자·서명**: `tools/text-fix.json`에 좌표와 새 글자 → `python3 tools/textfix.py [이름]`. 글꼴은 `tools/fonts/`(git 제외, 없으면 자동으로 받음).
- **그림 파일을 지우거나 이름을 바꿀 때는 주문 항목도 함께 정리**한다(지우면 봇이 「없는 것」으로 보고 다시 뽑는다).
- 그림을 손볼 때는 원본 크기 기준으로 하고 키우기는 봇에 맡긴다.
- `tools/stand_index.py`는 `data/profiles.js`가 생기면 쓴다(스탠딩 목록 → 프로필). 그 전에는 Actions에서 조용히 건너뛴다.

## 6. 오르페이아-히스토리와 다른 점

- **인물 데이터는 새로**: `nai-log.json`에는 오르페이아만 옮겼다(seed 161008233, 메이드복 `default`. 한복은 이 세계에 없어 뺐다). BWH는 이 게임 설정 92·58·85(구간은 그대로 large breasts). 히스토리 인물 45명은 가져오지 않았다.
- **주문서·글자 고치기 설정은 빈 상태**에서 시작한다(`nai-assets.json` · `text-fix.json`).
- **아동 태그 처리를 반대로 바꿨다**: 히스토리의 `loli` 자동 부여 규칙과 `loli_characters` 목록은 가져오지 않았고, 대신 위 §4의 4번(자동 삭제 + 상시 네거티브)을 넣었다.
- **`tools/nai_nsfw_gen.py`는 가져오지 않았다**(히스토리 장면 전용 성인 CG 주문 생성기이며, 아동 태그 인물을 대상에 포함한다).
- 히스토리의 `docs/캐릭터-NAI-프롬프트.md`(히스토리 인물 참고표)는 이 게임 인물이 생기면 같은 형식으로 새로 만든다.
