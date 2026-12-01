'use strict';
// 의뢰(퀘스트) 데이터 — 엔진은 engine/quest.js. 이야기 의뢰(의뢰인·사정·연작)는 스토리 확정 뒤에 쓴다. 지금은 엔진 시험용 연작 하나뿐.
// 형식:
//  QUESTS[id] = {
//   name, giver?(의뢰인 이름 — 표시용), text(받을 때 보여 주는 사정), cond?(받을 수 있는 조건 글 — RPG.test),
//   board?(이 의뢰가 붙는 게시판 id — 맵 명령 ['qboard', 게시판]), next?(끝내면 이어지는 의뢰 id — 같은 의뢰인에게 ['offer', 첫 의뢰]면 연작을 따라간다),
//   goals:[목표…], rewards?:[맵 명령…](보고할 때 실행 — money·item·tactic·relic·card·stat·set …), reward?(보상 미리보기 글 — 없으면 rewards에서 만든다),
//   accept?:[명령…](받을 때) · done?:[명령…](보고 대사 — 보상 앞) · remind?(아직일 때 의뢰인의 말) }
// 목표(t = 종류) — 상황에 맞는 것을 골라 쓸 수 있다. label을 주면 그 글로 보인다.
//  {t:'hunt', c:개념, n}      받은 뒤로 그 종족 잡몹을 n마리(G.hunt 증가분)
//  {t:'lab'|'observe'|'engraved', c:개념}  LAB 목표 달성 · 현장 관찰 · 각인(학습 기록 — 받기 전에 해 두었으면 이미 된 것)
//  {t:'beat', k:문항 키}      그 몬스터(보스)를 쓰러뜨림
//  {t:'item', id, n?, take?}  장비·물건을 n개 가지고 있기(take면 보고할 때 건넨다)
//  {t:'money', n, take?}      돈 n냥(take면 건넨다)
//  {t:'dungeon', id}          그 던전의 끝 칸까지
//  {t:'flag', f, n?, label}   플래그가 n 이상(대화·조사 같은 이야기 쪽 목표 — 맵 이벤트가 ['set', f]로 세운다)
//  {t:'cond', cond, label}    아무 조건 글(위로 안 되는 것)
window.QUESTS = {
  'q-test-1': { name: '저울 눈금 맞추기', giver: '저울 가게 주인', board: 'test', next: 'q-test-2',
    text: '접두어를 헷갈리는 손님이 많아서 저울 눈금이 엉망이에요. 밖의 접두어 무리를 좀 정리하고, 저울도 1 kN에 맞춰 봐 주세요.',
    remind: '아직이에요? 들판의 접두어 무리, 그리고 저울이요.',
    goals: [{ t: 'hunt', c: 'unit-prefix', n: 2 }, { t: 'lab', c: 'mass-weight' }],
    done: [['msg', '저울 가게 주인', '눈금이 딱 맞네요! 이거 받아 주세요.']],
    rewards: [['money', 120], ['tactic', 't_scan']] },
  'q-test-2': { name: '갱도 끝의 저울추', giver: '저울 가게 주인', cond: 'quest:q-test-1',
    text: '시험 갱도 끝에 옛 저울추가 굴러떨어졌대요. 끝까지 가 보고, 오는 길에 마이크로미터도 하나 구해다 주실래요?',
    goals: [{ t: 'dungeon', id: 'test-dg' }, { t: 'item', id: 'w_micro', n: 1, take: 1 }],
    done: [['msg', '저울 가게 주인', '이걸로 가게가 다시 살았어요. 고마워요, 모험가님.']],
    rewards: [['money', 200], ['stat', 'craft', 2]] },
};
