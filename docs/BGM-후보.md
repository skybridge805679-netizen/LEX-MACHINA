# 새 BGM 후보 목록(2026.12.03, Suno)

주인님 지정: 「새 게임엔 새 브금」, 전투곡은 페르소나처럼 **보컬 있는 전투곡**으로 특별하게. Suno 작업 공간 「공학 오르페이아 BGM」에 노래 100곡, 효과음 12개는 라이브러리에. 한 번 주문에 두 판씩 나온다(판 A·B) — 마음에 드는 판을 골라 받아 `assets/bgm/<파일 이름>.mp3`로 넣으면 엔진 연결은 오르페이아가 한다(효과음은 `assets/se/`). 아직 게임에 연결하지 않았다 — 지금 게임은 옛 곡(`bgm_challenge`·`bgm_tension` 등)을 그대로 튼다.

가사는 모두 오르페이아가 새로 쓴 영어 가사(마법공학·무술사·율령 주제).

## 먼저 들어 볼 판(Suno 듣기 평가, 2026.12.03)

Suno의 듣기 평가(곡을 듣고 점수·문제점을 답하는 기능)로 두 판씩 비교했다. 점수는 10점 만점, 평가가 후한 편이라 8은 「무난」, 9는 「눈에 띄게 좋음」으로 읽는다. 전투곡은 인트로 길이(보컬·훅이 나오기까지)를, 연주곡은 루프 적합·대사 밑에서 거슬리지 않음을 함께 봤다. 「줄」은 아래 표에서 같은 파일 이름이 두 줄일 때(앞 줄 = 1, 뒷줄 = 2).

| 파일 | 먼저 들을 판 | 점수(그 판 / 다른 판) | 이유 |
|---|---|---|---|
| `bgm_battle` | 2줄 B → 2줄 A → 1줄 A | 9 · 9 · 9 / 1줄 B 8 | 2줄 B는 인트로 6초로 바로 터짐(브라스가 빽빽해 반복 피로 주의), 2줄 A·1줄 A는 완성도 같고 인트로 15·26초 |
| `bgm_battle_m` | B | 8 / 8 | A는 살짝 클리핑, B가 믹스 깔끔(인트로 38초로 김) |
| `bgm_battle_late` | B | 8 / 8 | A는 훅이 54초에야 나옴 |
| `bgm_battle2` | A | 8 / 6 | 인트로 12초, 그루브 강함 |
| `bgm_battle_first` | B | 8 / 8 | A는 호른이 보컬을 가림 |
| `bgm_boss` | 1줄 A | 8(강도 9) / 나머지 7~8 | 인트로 13초, 2줄 판들은 인트로 43~48초 |
| `bgm_duel` | 2줄 B → 2줄 A | 8 / 8(웅장함 9) | 2줄 B 인트로 26초로 가장 짧음, 2줄 A가 가장 웅장 |
| `bgm_final` | A | 9 / 8 | 훅·보컬 9, 인트로 44초 |
| `bgm_duel_rul` | B | 8 / 8 | 장르 적합 9, 인트로 26초 |
| `bgm_duel_steel` | A | 8 / 8 | 비슷함, A가 장르 적합 9 |
| `bgm_duel_fire` | B (다시 뽑기 권장) | 7 / 6 | 둘 다 인트로 72·87초 — 결전곡으로 너무 늦게 터짐 |
| `bgm_duel_water` | A (다시 뽑기 권장) | 6 / 3 | 둘 다 위협감 없이 잔잔함, A는 클리핑 |
| `bgm_duel_wind` | A | 9 / 5 | 훅·믹스·적합 9(인트로 55초), B는 켈틱 악기가 안 들어감 |
| `bgm_duel_thunder` | A | 8 / 7 | 인트로 15초 |
| `bgm_duel_crystal` | B | 7 / 7 | A는 고음이 뭉치고 끝이 급히 잘림 |
| `bgm_duel_forge` | B | 8 / 6 | 훅 9 |
| `bgm_title` | A | 8 / 6 | B는 끝에 보컬 애드리브가 섞임. A도 끝이 급해 루프 손질 필요 |
| `bgm_op` | A | 8 / 7 | 장르 적합 9, B는 유로비트 쪽 |
| `bgm_town` | A | 7 / 4 | B는 카니발풍·대사를 가리는 브라스 |
| `bgm_field` | B (다시 뽑기 권장) | 6 / 3 | B도 허밍 보컬이 크고 직선형이라 루프가 어려움, A는 어둡고 날카로움 |
| `bgm_dungeon` | B (다시 뽑기 권장) | 5 / 2 | B는 루프는 좋지만 긴장감이 낮은 다운템포, A는 오페라 보컬 |
| `bgm_dungeon_deep` | B | 8 / 4 | 분위기 9, 대사 밑에서도 무난 |
| `bgm_reactor` | B (다시 뽑기 권장) | 5 / 4 | B는 분위기 9인데 합창이 크고 끝이 급함, A는 믹스가 탁함 |
| `bgm_region_steel` | B | 6 / 4 | A는 전투곡 같은 메탈, B는 밝은 신스라 강철 느낌이 약함 |
| `bgm_region_fire` | B (다시 뽑기 권장) | 6 / 4 | 둘 다 라틴·열대풍이라 보일러 도시와 안 맞음 |
| `bgm_region_water` | B | 8 / 7 | 대사 밑 9, A는 보컬 패드 |
| `bgm_region_wind` | A · B 둘 다 | 8 / 8 | A가 적합 9·루프 7, B가 덜 산만 |
| `bgm_region_thunder` | A (다시 뽑기 권장) | 5 / 4 | 둘 다 클럽 비트라 탐험곡으로 피곤함 |
| `bgm_region_crystal` | B | 7 / 6 | A는 소프라노 허밍이 큼 |
| `bgm_region_forge` | A | 8 / 7 | 적합 9 |
| `bgm_daily` | B | 8 / 8 | 분위기 9·대사 밑 8, A는 라운지 재즈 |
| `bgm_daily_vocal` | A · B 둘 다 | 8 / 8 | 거의 같음, B 인트로 12초 |
| `bgm_night` | A | 8 / 6 | 피아노, 대사 밑 9. B는 끝이 무음으로 페이드 |
| `bgm_orpheia` | B → A | 8 / 8 | B가 캐릭터 적합 9(피아노 + 디지털 반짝임), A는 기타가 앞서고 루프 9 |
| `bgm_study` | A | 8 / 8 | B는 끝 무음(잘라 내면 같은 급) |
| `bgm_bond` | A | 8 / 7 | B는 끝이 페이드 |
| `bgm_shop` | A | 9 / 8 | 믹스·적합·대사 밑 모두 9 |
| `bgm_workshop` | B | 8 / 5 | A는 힙합 보컬 찹 |
| `bgm_tension` | B (다시 뽑기 권장) | 6 / 3 | B는 분위기 9인데 타악이 대사를 가리고 끝이 크레셴도로 끊김 |
| `bgm_ominous` | B (다시 뽑기 권장) | 5 / 3 | 둘 다 오페라 합창이 커서 대사 밑에 못 깜 |
| `bgm_comedy` | A | 8 / 7 | 끝 효과음만 잘라 루프 |
| `bgm_romance` | A | 7 / 7 | 대사 밑 8, B는 영화식 고조 |
| `bgm_sad` | A | 7 / 6 | B는 피아노가 앞으로 나옴 |
| `bgm_contract` | — (다시 뽑기 권장) | 3 / 3 | 둘 다 군가풍, 의식의 신비로움이 없음 |
| `bgm_result` | A | 9 / 8 | 훅·믹스 9 |
| `bgm_gameover` | A | 8 / 2 | B는 댄스팝. A는 피크가 클리핑 가까움 |
| `bgm_ending` | B → A | 8 / 8 | B 감정 9, A는 클라이맥스 뒤 급히 끝남 |
| `se_victory` | B | 9 / 9 | 둘 다 좋음, B가 4.8초로 짧음 |
| `se_allout` | — (다시 뽑기 권장) | 2 / 3 | 둘 다 충격음이 아니라 팡파르 |
| `se_weak` | — (다시 뽑기 권장) | 2 / 3 | A는 둔탁, B는 둥근 차임 |
| `se_levelup` | B | 8 / 6 | 앞뒤 무음만 잘라 쓰기 |
| `se_save` | B | 8 / 6 | A는 금속성·꼬리 잘림 |
| `se_engrave` | B | 7 / 4 | 「새기는」 질감은 약함 |

다시 뽑기 권장이 많은 쪽의 공통점: 연주곡 주문에 choir·epic·cinematic을 넣은 것은 오페라 보컬과 크게 고조되는 구성이 나와 대사 밑에 깔기 어려웠다. 다시 뽑을 때는 「minimal, ambient, no choir, steady loop」 쪽으로.

## 전투(보컬)

| 넣을 파일 | 곡 | 쓰임 | 판 A | 판 B |
|---|---|---|---|---|
| `bgm_battle` | Zero Mana (Battle) | 잡몹전 기본 — 애시드 재즈 펑크 록, 여성 보컬 | [A](https://suno.com/song/d62004c1-a1ee-41fc-ba73-f81e7489022d) | [B](https://suno.com/song/20e2e91d-fe90-4a34-96f3-ce6f01edb670) |
| `bgm_battle` | Zero Mana (Battle) B | 같은 가사, 재즈 퓨전·J-펑크 편곡 | [A](https://suno.com/song/2b7376d9-81a4-42a9-913a-ff669ea9170c) | [B](https://suno.com/song/e2371563-f099-422a-aa70-083723f3cc4d) |
| `bgm_battle_m` | Zero Mana (Battle) Male Vocal | 남성 보컬·랩 판 | [A](https://suno.com/song/da033b21-0811-4f09-bfad-d9fe7c15384d) | [B](https://suno.com/song/18e9bc03-5f90-470b-8b68-7450a6fb0931) |
| `bgm_battle_late` | Zero Mana (Battle) Late Game | 후반부 잡몹전 — 단조·더 거친 편곡, 가사 1절 바뀜 | [A](https://suno.com/song/bb5dbfe0-5b2b-4a3b-a650-d77eb149c369) | [B](https://suno.com/song/b5cf633c-dc56-4209-af60-591ed43cb2ef) |
| `bgm_battle2` | Check Your Units (Battle 2) | 잡몹전 두 번째 곡 — 라틴 재즈·색소폰, 단위 함정 가사 | [A](https://suno.com/song/e1fedcd8-a804-438a-aef0-6b47bbfab1dc) | [B](https://suno.com/song/6ced4ee4-eb63-4a66-8b3a-55e500c5be46) |
| `bgm_battle_first` | First Strike (Advantage Battle) | 선제공격(공구로 치고 시작)·총공격 분위기 | [A](https://suno.com/song/3de3d9f2-c258-4a7e-9bf4-ae9e6b668777) | [B](https://suno.com/song/d17ccb6b-6b7b-4362-87b1-063466e3790b) |
| `bgm_boss` | Load Path (Boss Battle) | 던전 보스 — 하드 펑크 록, 여성 보컬 + 남성 랩 | [A](https://suno.com/song/aa4cbdf6-8445-43d3-8f62-f677e79586de) | [B](https://suno.com/song/7c9f0f40-605d-48fc-a90e-720213f6196b) |
| `bgm_boss` | Load Path (Boss Battle) B | 같은 가사, 프로그레시브 재즈 메탈 | [A](https://suno.com/song/13854bdd-a8dc-4bfa-89b1-b2e97263d72c) | [B](https://suno.com/song/e195f04e-3de4-4905-95c1-66ec786513cb) |
| `bgm_duel` | Lawbreaker's Contract (Ritsuryo Duel) | 율령 결전 공통 — 심포닉 재즈 록·합창 | [A](https://suno.com/song/74c99ffa-3291-4985-9d1f-c5821e707563) | [B](https://suno.com/song/a22f836e-a4bf-43e9-84ed-f83497a057fe) |
| `bgm_duel` | Lawbreaker's Contract (Ritsuryo Duel) B | 같은 가사, 재즈 피아노 브레이크다운 판 | [A](https://suno.com/song/c0437bcd-b323-4a9e-aec6-82983960af2e) | [B](https://suno.com/song/9682c0f5-ba52-40c0-badf-389744ce109c) |
| `bgm_final` | Infinite Engineer (Final Battle) | 최종전 — 재즈 록 오페라, 남녀 듀엣 | [A](https://suno.com/song/c359c6fd-3a23-4568-8cf0-ed50cb6393a0) | [B](https://suno.com/song/37b3de3c-0367-403e-b8ad-80f59604ab0b) |

## 지역별 율령 결전(보컬)

| 넣을 파일 | 곡 | 쓰임 | 판 A | 판 B |
|---|---|---|---|---|
| `bgm_duel_rul` | Measure of All Things (Rul Ritsuryo Duel) | 율 — 하프시코드 바로크 펑크, 단위·평형 | [A](https://suno.com/song/6e5905ff-52b5-487d-b9a0-a7dd94faa21b) | [B](https://suno.com/song/bdd41cf1-31ba-471a-8bc9-8e3839849877) |
| `bgm_duel_steel` | Steel Will (Steel Ritsuryo Duel) | 강 — 인더스트리얼 재즈 메탈, 응력·변형 | [A](https://suno.com/song/3f4c33ab-683e-40a7-bccb-dc6eaac8bcea) | [B](https://suno.com/song/1bd8f88a-53b1-44f2-964f-c4f2aa788114) |
| `bgm_duel_fire` | Heat of the Furnace (Fire Ritsuryo Duel) | 화 — 플라멩코 라틴 록, 열·엔트로피 | [A](https://suno.com/song/381455e0-54ab-49c8-9a44-c4db89500382) | [B](https://suno.com/song/ed24703c-96ed-413a-8da8-7c6064ab425c) |
| `bgm_duel_water` | Under Pressure Flow (Water Ritsuryo Duel) | 수 — 리퀴드 펑크 드럼앤베이스, 압력·연속 방정식 | [A](https://suno.com/song/5da030b6-ea5f-43fd-b357-3d5ee03d0e2e) | [B](https://suno.com/song/8959760d-86bf-4a5e-83b3-167a0289ac9d) |
| `bgm_duel_wind` | Resonance (Wind Ritsuryo Duel) | 풍 — 켈틱 록, 진동·공진 | [A](https://suno.com/song/aad99dd7-1900-47e7-b142-b2ac65c36d6a) | [B](https://suno.com/song/9b551ac1-0554-45ef-bd64-facab08cad49) |
| `bgm_duel_thunder` | Overcharge (Thunder Ritsuryo Duel) | 뇌 — 일렉트로 스윙 록, 동력·기어비 | [A](https://suno.com/song/53a797d2-9e11-41c1-881e-47afd75aa871) | [B](https://suno.com/song/3acfc723-d65a-4bbc-a7ed-3a39aaf55897) |
| `bgm_duel_crystal` | Lattice Heart (Crystal Ritsuryo Duel) | 정 — 심포닉 드림 록, 결정 구조·열처리 | [A](https://suno.com/song/c7a8beee-591b-46a9-bbbc-03a49219fd1c) | [B](https://suno.com/song/a31f260e-b1e9-4062-b6b1-dfd98be35616) |
| `bgm_duel_forge` | Tolerance (Forge Ritsuryo Duel) | 단 — 빅밴드 스윙 메탈, 공차·가공 | [A](https://suno.com/song/2aeb140d-f38a-4efe-9829-fe10362924d1) | [B](https://suno.com/song/51079d92-fc6d-4461-9739-e14a6b447ed3) |

## 타이틀·필드·지역(연주곡, 오프닝·일상 하나씩만 보컬)

| 넣을 파일 | 곡 | 쓰임 | 판 A | 판 B |
|---|---|---|---|---|
| `bgm_title` | Orpheia Engineering (Title) | 타이틀 — 오르골로 시작하는 메인 테마 | [A](https://suno.com/song/3898f85a-0107-4025-85b2-c5bf31632358) | [B](https://suno.com/song/078171c6-d6ba-4a84-89bd-7c0493a5e668) |
| `bgm_op` | Orpheia Engineering (Title) Vocal | 오프닝 노래(보컬) — 타이틀이나 첫 장 연출용 | [A](https://suno.com/song/0e0ce08c-3cea-4910-a74b-6550fb7e7a0a) | [B](https://suno.com/song/6a9e511d-0594-4ea0-bafb-137211a13fdd) |
| `bgm_town` | Royal Capital Arcadia (Town) | 왕도 아르카디아 마을 | [A](https://suno.com/song/6544f922-b5fa-4a47-bccd-3c30f188ab73) | [B](https://suno.com/song/0492b80e-014c-46b3-9a2e-50b3b3dedffe) |
| `bgm_field` | Gauge Meadow (Field) | 들판·사냥터 | [A](https://suno.com/song/c249545b-8c64-41f9-a8e9-97cafb2ce1d1) | [B](https://suno.com/song/4a76ef60-f7fc-4065-8bcb-68ce6d12d75a) |
| `bgm_dungeon` | Rust and Rune (Dungeon) | 던전 | [A](https://suno.com/song/5c058531-5b42-4593-96a7-521e72ff62e2) | [B](https://suno.com/song/48ba8303-dcf6-4896-9f4e-ccb783f754e7) |
| `bgm_dungeon_deep` | Rust and Rune (Dungeon) Deep Layer | 던전 깊은 층 | [A](https://suno.com/song/2a7dec59-890d-40e4-88ef-36f581a51a9c) | [B](https://suno.com/song/ae64cea1-c8fd-4799-9c40-e785da6a89a7) |
| `bgm_reactor` | Great Mana Reactor (Final Area) | 마지막 지역(대마력로) | [A](https://suno.com/song/6557eea4-91bf-494a-8e3f-3497418acef0) | [B](https://suno.com/song/8a34cf11-8ad8-4d97-9b14-ef7e2226755f) |
| `bgm_region_steel` | Iron Mine Citadel (Steel Region) | 강 지역 · 광산 성채 | [A](https://suno.com/song/2dce9217-5323-4e62-942e-d6a8a5d262ae) | [B](https://suno.com/song/c88fe62f-076f-4213-9524-8e4fb1455388) |
| `bgm_region_fire` | Volcanic Engine City (Fire Region) | 화 지역 · 화산 기관 도시 | [A](https://suno.com/song/0d34a36d-2c40-4ac6-96cd-59b4d19c193e) | [B](https://suno.com/song/95ebb3ae-6d5a-456f-bd21-b6872adae06e) |
| `bgm_region_water` | Canal City Waterways (Water Region) | 수 지역 · 운하 도시 | [A](https://suno.com/song/7674e81d-5935-45ba-acbb-823044ed53f9) | [B](https://suno.com/song/1608bbf1-8ccb-4b59-beb5-f58f606d5d80) |
| `bgm_region_wind` | Airship Plateau (Wind Region) | 풍 지역 · 비행선 고원 | [A](https://suno.com/song/bb35091a-b6b0-4458-b892-bd4d64b68ebe) | [B](https://suno.com/song/1ced4a42-647c-49fb-bbfa-53ea2b216848) |
| `bgm_region_thunder` | Royal Machine Tower (Thunder Region) | 뇌 지역 · 왕도 기계탑 | [A](https://suno.com/song/f1a090c0-9a44-43aa-9d9e-d65b547161d2) | [B](https://suno.com/song/5b5cdfd6-6995-4b27-ba04-b2c39e8ee820) |
| `bgm_region_crystal` | Crystal Forest Smithy (Crystal Region) | 정 지역 · 결정 숲 | [A](https://suno.com/song/d59212b2-7d83-4adf-8fd1-af696f3da7d6) | [B](https://suno.com/song/b95710bc-9055-4a23-9603-e845f685a796) |
| `bgm_region_forge` | Artisan Forge City (Forge Region) | 단 지역 · 공방 도시 | [A](https://suno.com/song/85c9e733-055d-47ca-84ee-b94b72c7b93f) | [B](https://suno.com/song/8f83db6f-51bc-4de4-b22c-feba1be80b15) |

## 생활·이벤트

| 넣을 파일 | 곡 | 쓰임 | 판 A | 판 B |
|---|---|---|---|---|
| `bgm_daily` | Guild Hall Afternoon (Daily) | 낮 일상·길드 | [A](https://suno.com/song/5d09b9de-2c93-437b-b376-207d45aa69cf) | [B](https://suno.com/song/f905a29f-1e54-4891-a620-5a63a3d4d427) |
| `bgm_daily_vocal` | Blueprint Days (Daily Vocal) | 일상 보컬곡(네오 소울) | [A](https://suno.com/song/dd387d29-ecfc-43e1-a790-720d0e77b63b) | [B](https://suno.com/song/30fb535f-c3af-43ed-8103-9897dd800806) |
| `bgm_night` | Lamplight Boarding House (Night) | 저녁·하숙집 | [A](https://suno.com/song/8b6116d5-9296-414f-a747-4eb386ef9f35) | [B](https://suno.com/song/96f13036-ea17-483f-a151-48b37b302db8) |
| `bgm_orpheia` | Orpheia's Theme | 오르페이아 테마 | [A](https://suno.com/song/e396e353-62ee-49f8-88c7-81b7b205c6f0) | [B](https://suno.com/song/917cfd79-4867-4b62-b538-89f810e6aa93) |
| `bgm_study` | Rune Board Lecture (Study) | 판서·각인대·수업 | [A](https://suno.com/song/c9b5a121-1287-4d2e-9162-a0068ff5ea50) | [B](https://suno.com/song/5e381e25-bed3-45a3-8588-a4af1a39d574) |
| `bgm_bond` | Sync Rising (Bond / Party Theme) | 커뮤·동료와 어울리기 | [A](https://suno.com/song/3d303f84-265a-4558-bfb7-6ac2705bc47b) | [B](https://suno.com/song/55467011-f963-4264-9999-2854efb1ba04) |
| `bgm_shop` | Gears and Coins (Shop) | 상점 | [A](https://suno.com/song/bcc72d8b-24b1-447c-984e-7be4b7e05244) | [B](https://suno.com/song/1aa58b03-326c-4a98-8a83-78a66b74912b) |
| `bgm_workshop` | Workbench Blueprint (Workshop) | 공방·작업대·LAB | [A](https://suno.com/song/9d687cae-1dfd-47a9-adf4-256dfd1c1dec) | [B](https://suno.com/song/3ae2ad8a-7a6a-4ed9-aadf-6fd5b3aaac7d) |
| `bgm_tension` | Pressure Rising (Tension) | 긴장 | [A](https://suno.com/song/c3a56787-f9fc-4e06-a9be-1b831a95cabd) | [B](https://suno.com/song/6c905e64-ca13-48cd-8c51-4e13139b225e) |
| `bgm_ominous` | The Ritsuryo Awaken (Ominous Event) | 율령 등장·불길한 사건 | [A](https://suno.com/song/78f97c5a-90f2-4b35-8342-ac94e8cd6843) | [B](https://suno.com/song/87efbb17-6e0d-4b89-ba50-c84a728fa704) |
| `bgm_comedy` | Misread the Crystal (Comedy) | 개그(오해 소동) | [A](https://suno.com/song/0d3c40fc-afd7-48a7-8f3e-5c0022fd3526) | [B](https://suno.com/song/5d118332-cc6c-4013-b85c-fcb65754fa14) |
| `bgm_romance` | Heartbeat Calibration (Romance) | 설렘 | [A](https://suno.com/song/56450cbc-9443-408f-8ac1-0a0ef895816c) | [B](https://suno.com/song/49f8f35f-265f-45bf-8d2f-4bc47396e3e8) |
| `bgm_sad` | Broken Gear (Sad) | 슬픔 | [A](https://suno.com/song/a65d2976-1c01-47fd-a86b-878f0ebc91e1) | [B](https://suno.com/song/51b5257f-2362-41b9-a8c3-d1ba0b04b428) |
| `bgm_contract` | Contract Signed (Recruit / Triumph) | 율령 계약·합류(90초) | [A](https://suno.com/song/2f2e23df-e5e4-448b-ab67-5aa5f6a908ff) | [B](https://suno.com/song/f5c1ce2e-1874-44e3-80f9-f1c0b5c75b7c) |
| `bgm_result` | Calculation Complete (Victory Results) | 전투 정산 | [A](https://suno.com/song/6b7682ff-3ee5-4f01-8c46-a8e0098824fb) | [B](https://suno.com/song/d23a7e95-caa4-4547-b6cc-635b2d32c5e3) |
| `bgm_gameover` | Error in the Equation (Game Over) | 게임 오버(60초) | [A](https://suno.com/song/fb910364-8895-4fc4-b1f6-072e491dd0b7) | [B](https://suno.com/song/ad45965e-72b8-4188-9f59-83b2dd8e484d) |
| `bgm_ending` | A Body for You (Ending) | 엔딩 노래(보컬) | [A](https://suno.com/song/54ae3e28-1010-4dab-b597-18d4cf80c206) | [B](https://suno.com/song/251f6301-b35c-448a-941e-99866419678d) |

## 짧은 효과음(Sounds — 작업 공간이 아니라 라이브러리에 있음)

| 넣을 파일 | 곡 | 쓰임 | 판 A | 판 B |
|---|---|---|---|---|
| `se_victory` | Victory Jingle | 승리 팡파르 | [A](https://suno.com/song/235faa56-0832-47fd-9718-43948ea881e8) | [B](https://suno.com/song/e8eda85c-2e18-4ce7-b511-fbc01822a561) |
| `se_allout` | All-Out Attack Sting | 총공격 | [A](https://suno.com/song/3c68d57b-5b6a-4350-a78f-8feaa6fa4a41) | [B](https://suno.com/song/a41d5c37-d2e1-4143-bf25-92752bbbddc8) |
| `se_weak` | Weak Knockdown Sting | WEAK·넉다운 | [A](https://suno.com/song/da88413f-0933-4642-a542-03b290c9eb11) | [B](https://suno.com/song/c52e60b1-51a4-4bc1-a2ef-6a2287de5c05) |
| `se_levelup` | Level Up Jingle | 레벨 업 | [A](https://suno.com/song/03146a0f-8f9e-4bad-88f2-80b4378749ed) | [B](https://suno.com/song/0b59ffdf-6b9c-4f09-ac2b-bd5260e5238b) |
| `se_save` | Save Point Chime | 세이브 포인트 | [A](https://suno.com/song/7c9700c2-d67a-4a77-8ab6-27a711909bb4) | [B](https://suno.com/song/288915ea-a23d-4afe-bcdf-0184643a7ba5) |
| `se_engrave` | Rune Engrave Success | 각인 성공 | [A](https://suno.com/song/ad4eb43c-e347-4844-83e1-f9182aa2b665) | [B](https://suno.com/song/1f7033dd-a991-409e-be00-03b1448e06cd) |
