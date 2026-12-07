'use strict';
// 본편 마법공학 왕도 아르카디아(제1구역 하층 거리·하숙집·별채 몬무스 온실·수문 배수로 ~ 제2구역 강철 광산 성채)
//  - 엔진 시험장 시작(MAPS._start)은 data/maps/side-test.js(횡스크롤 시험 맵), 새 모험(RPG.newStory)은 MAPS._storyStart에서 출발한다.
//  - WORLD.nodes는 앞서 읽힌 거점과 병합한다(시험장 월드맵 거점은 2026.12.04 탑뷰 시험 맵과 함께 없앴다).
window.MAPS = window.MAPS || {};
window.MAPS._storyStart = { map: 'arcadia-inn', x: 7, y: 7, dir: 'up', node: 'arcadia-d1', money: 100 };

// ── 1. 제1구역 하숙집 「부러진 지렛대」 1층 (16×11)
window.MAPS['arcadia-inn'] = { id: 'arcadia-inn', name: '하숙집 「부러진 지렛대」', bgm: 'bgm_daily',
  tiles: [
    '################',
    '#KKKK#wwww#KKKK#',
    '#wwwwwwwwwwwwww#',
    '#wwwwwwwwwwwwww#',
    '#wwwwwwwwwwwwww#',
    '#wwwwwwwwwwwwww#',
    '#wwwwwwwwwwwwwwD',
    '#wwwwwwwwwwwwww#',
    '#wwwwwwwwwwwwww#',
    '#wwwwwwwwwwwwww#',
    '#######D########',
  ],
  onEnter: [['if', '!arcArrived !chDone_ch00 !chDone_ch01', [['set', 'arcArrived', 1], ['vn', 'sc_arc_arrival']]]],
  events: [
    { id: 'save', kind: 'save', x: 10, y: 2 },
    { id: 'milly', kind: 'npc', x: 7, y: 3, name: '밀리', color: '#c96f4a', run: [
      ['if', 'slot:저녁',
        [['msg', '밀리|shy', '어머, 상철 씨. 저녁 바람이 꽤 차죠? 따뜻한 스튜 끓여 뒀는데… 쉬기 전에 잠깐 말동무라도 해 줄래요?'],
         ['choice', [
           ['침대에서 푹 잔다 (다음 날 낮으로)', [['sleep'], ['heal'], ['nextch'], ['msg', '밀리|smile', '잘 잤어요? 오늘도 다치지 말고 다녀와요!']]],
           ['밀리와 늦은 밤 단둘이 잔을 기울인다', [['vn', 'h_heroine_milly'], ['stat', 'talk', 1]]],
           ['별채 몬무스 온실을 증축한다', [['build', 'arcadia-sanctuary']]],
           ['그만둔다', []]], '밀리|smile', '이 밤엔 뭘 할까요, 우리 조율사님?']],
        [['msg', '밀리|smile', '어서 와요, 상철 씨! 오른쪽 안쪽 문은 별채 몬무스 온실이고, 왼쪽 현관문으로 나가면 제1구역 길드 거리예요.'],
         ['choice', [
           ['하숙집 가계부와 수도 요금표를 능숙하게 정산해 준다', [['set', 'stMillyLedger', 1], ['msg', '밀리|shy', '어머나, 제가 깜빡한 배관 누수 할증료까지 다정하게 짚어 주시다니! 아낀 은화 반절은 상철 씨 용돈이에요♥'], ['money', 45], ['stat', 'calc', 1]], '!stMillyLedger stat:talk>=1'],
           ['저녁까지 쉬며 시간을 보낸다', [['time', 1], ['heal']]],
           ['아침까지 푹 잔다', [['sleep'], ['heal'], ['nextch']]],
           ['별채 몬무스 온실을 증축한다', [['build', 'arcadia-sanctuary']]],
           ['괜찮아요', []]], '밀리|smile', '필요한 게 있으면 사양 말고 말해요♪']]]] },
    { id: 'meiri', kind: 'npc', x: 4, y: 4, name: '메이리', color: '#4fa37a', run: [
      ['msg', '메이리|smile', '주인님! 제 날개 눈금은 오늘도 주인님 호흡이랑 딱 맞춰 뒀어요!'],
      ['choice', [
        ['메이리와 어울린다 (유대 상승)', [['hangout', 'rul01']]],
        ['전투 속성 상성을 물어본다', [['msg', '메이리|smile', '저는 「율(律)」 속성이에요! 단위·기초 장벽을 첫 시도에 치면 WEAK가 터져서 한 번 더 움직일 수 있어요!']]],
        ['그만둔다', []]], '메이리|smile', '어디부터 손볼까요?']] },
    { id: 'desk', kind: 'sign', x: 2, y: 2, name: '상철의 작전 책상', run: [
      ['msg', '오르페이아|explain', '주인님의 현장 작전 책상이에요. 틀렸거나 오래된 문제를 복습해서 은화를 벌거나, 식어 가는 찻잔을 관찰할 수 있어요.'],
      ['if', 'slot:저녁 chDone_ch07',
        [['choice', [
          ['복습 의뢰판 열기 (은화 벌이)', [['review']]],
          ['식어 가는 찻잔 온도 관찰하기', [['observe', 'log-exp']]],
          ['오르페이아와 심야 점검 대화', [['vn', 'sc_arc_orpheia_talk']]],
          ['창문 두드리는 엘레나 맞아들이기 (심야 보충수업)', [['vn', 'h_heroine_elena'], ['stat', 'calc', 1]]],
          ['닫는다', []]], '오르페이아|pout', '어머, 밖에서 누가 다락방 창문을 똑똑 두드리는데요…?']],
        [['choice', [
          ['복습 의뢰판 열기 (은화 벌이)', [['review']]],
          ['식어 가는 찻잔 온도 관찰하기', [['observe', 'log-exp']]],
          ['오르페이아와 심야 점검 대화', [['vn', 'sc_arc_orpheia_talk']]],
          ['닫는다', []]], '오르페이아|smile', '무엇을 확인하실래요?']]]] },
    { id: 'door-gh', kind: 'door', x: 15, y: 6, run: [['go', 'arcadia-greenhouse', 1, 5, 'right']] },
    { id: 'door-out', kind: 'door', x: 7, y: 10, run: [['go', 'arcadia-d1', 4, 5, 'down']] },
  ],
  monsters: [],
};

// ── 2. 하숙집 별채 · 몬무스 온실 사육동 & 정밀 공방 (18×11)
window.MAPS['arcadia-greenhouse'] = { id: 'arcadia-greenhouse', name: '별채 · 몬무스 온실 & 공방', bgm: 'bgm_daily',
  tiles: [
    '##################',
    '#ssss#,,,,,,#ssss#',
    '#ssss,,,,,,,,ssss#',
    '#ssss,,,,,,,,ssss#',
    '#wwww,,,,,,,,wwww#',
    'Dwwwwwwwwwwwwwwww#',
    '#wwww,,,,,,,,wwww#',
    '#ssss,,,,,,,,ssss#',
    '#ssss,,,~~,,,ssss#',
    '#ssss,,,~~,,,ssss#',
    '##################',
  ],
  events: [
    { id: 'door-inn', kind: 'door', x: 0, y: 5, run: [['go', 'arcadia-inn', 14, 6, 'left']] },
    { id: 'gh-sign', kind: 'sign', x: 3, y: 5, name: '온실 안내판', run: [
      ['msg', '오르페이아|explain', '밀리 씨가 내어 준 별채 온실이에요! 왼쪽은 주인님의 실험 장치(LAB), 가운데 화단은 조율된 몬무스들의 보금자리, 오른쪽 끝은 정밀 가공 선반이에요.']] },
    // 현장 실험 장치(LAB) 3종 + 선반 공방
    { id: 'lab-mass', kind: 'lab', x: 2, y: 2, concept: 'mass-weight' },
    { id: 'lab-moment', kind: 'lab', x: 4, y: 2, concept: 'moment' },
    { id: 'lab-stress', kind: 'lab', x: 2, y: 8, concept: 'stress' },
    { id: 'craft-bench', kind: 'sign', x: 15, y: 2, name: '정밀 가공 선반', run: [
      ['choice', [
        ['축 깎기 — 선반 정밀 가공 (은화 60)', [['craft', 'c-shaft']]],
        ['스프링 감기 — 고유진동수 맞춤 (은화 40)', [['craft', 'c-spring']]],
        ['온실 · 조율실 증축하기', [['build', 'arcadia-sanctuary']]],
        ['그만둔다', []]], '오르페이아|smile', '정밀하게 깎을수록 더 높은 등급의 공구가 나와요!']] },
    // 사육동 입주 몬무스들(조율·사냥 조건 달성 시 입주, 심화 조율 시 전라 스탠딩 이벤트)
    { id: 'mon-npixie', kind: 'npc', x: 7, y: 3, name: '넘버 픽시', sprite: 'npixie', color: '#5ec48a', run: [
      ['msg', '넘버 픽시|tamed', '히히, 조율사님 손끝은 마력이 하나도 없어서 만져 주실 때마다 날개 열기가 살살 녹아요…♥'],
      ['choice', [
        ['과충전 잔열을 밀착 배출해 준다 (전라 조율)', [['vn', 'h_mon_npixie']]],
        ['날개 눈금 상태를 점검한다', [['msg', '넘버 픽시|nude', '앗, 거기 눈금은 민감한데…! 1000 kPa = 1 MPa, 이제 절대 안 헷갈리시죠?']]],
        ['그만둔다', []]], '넘버 픽시|tamed', '오늘도 저부터 조율해 주실 거죠?']] },
    { id: 'mon-mimic', kind: 'npc', x: 10, y: 3, name: '미믹 페어리', sprite: 'mimic', cond: 'hunt:unit-convert>=1|hunt:circle>=1', color: '#d4a24c', run: [
      ['msg', '미믹 페어리|tamed', '으으… 상자 뚜껑 경첩까지 기름칠해 주셔서 이제 안 삐걱거려요…♥'],
      ['choice', [
        ['상자 속살까지 정밀 점검한다 (전라 조율)', [['vn', 'h_mon_mimic']]],
        ['머리를 쓰다듬는다', [['msg', '미믹 페어리|nude', '히익♥ 자물쇠 구멍 건드리시면 저 진짜로 다 열려 버려요…!']]],
        ['그만둔다', []]], '미믹 페어리|tamed', '보물 대신 저를 가방에 넣어 가실래요?']] },
    { id: 'mon-islime', kind: 'npc', x: 7, y: 7, name: '아이언 슬라임걸', sprite: 'islime', cond: 'hunt:stress>=1', color: '#6b82a8', run: [
      ['msg', '아이언 슬라임걸|tamed', '주인님이 응력을 풀어 주신 덕분에… 딱딱하던 금속 점액이 이렇게 말랑해졌어요…♥'],
      ['choice', [
        ['점액 코어의 잔류 응력을 풀어 준다 (전라 조율)', [['vn', 'h_mon_islime']]],
        ['표면 장력을 확인한다', [['msg', '아이언 슬라임걸|nude', '하으읏…♥ 너무 세게 쥐시면 주인님 손가락 모양대로 변형률이 남아 버려요…!']]],
        ['그만둔다', []]], '아이언 슬라임걸|tamed', '더 말랑하게 반죽해 주세요…']] },
    { id: 'mon-tessa', kind: 'npc', x: 9, y: 7, name: '테사', sprite: 'tessa', cond: 'arcTessaJoined', color: '#c84b6a', run: [
      ['msg', '테사|dmg', '흥… 강철 성채의 여왕인 이 몸이 왜 평민 하숙집 온실에서 온수 샤워나 받고 있어야 하는 거냐고…!'],
      ['choice', [
        ['테사와 어울린다 (유대 상승)', [['hangout', 'c04']]],
        ['용린 갑주 아래의 열응력을 직접 식혀 준다 (전라 조율)', [['vn', 'h_mon_tessa']]],
        ['그만둔다', []]], '테사|dmg', '뭘 빤히 쳐다봐, 내 계약자…!']] },
    { id: 'mon-torca', kind: 'npc', x: 11, y: 7, name: '토르카', sprite: 'torca', cond: 'arcTorcaJoined', color: '#7a4b9e', run: [
      ['msg', '토르카|dmg', '후훗, 내 전갈 꼬리 독샘이 또 달콤하게 차올랐는데… 오늘 밤에도 직접 비틀림을 풀어 줄 거지, 조율사?♥'],
      ['choice', [
        ['토르카와 어울린다 (유대 상승)', [['hangout', 'c05']]],
        ['전갈 독샘에 고인 최음 잔열을 풀어 준다 (전라 조율)', [['vn', 'h_mon_torca']]],
        ['그만둔다', []]], '토르카|dmg', '사양하지 말고 이리 가까이 와 봐…♥']] },
    { id: 'mon-philia', kind: 'npc', x: 12, y: 7, name: '필리아', sprite: 'philia', cond: 'arcPhiliaJoined', color: '#6d788a', run: [
      ['msg', '필리아|dmg', '조, 조율사… 온실 수증기 덕분에 돌가죽이 한결 부드러워졌다만, 그대의 맨손 체온이 더 그립구나…'],
      ['choice', [
        ['필리아와 어울린다 (유대 상승)', [['hangout', 'c06']]],
        ['석조 날개 아래 굳은 가슴을 녹여 준다 (전라 조율)', [['vn', 'h_mon_philia']]],
        ['그만둔다', []]], '필리아|dmg', '내 날개 그늘 안으로 들어오거라…']] },
    { id: 'mon-calorie', kind: 'npc', x: 13, y: 7, name: '칼로리', sprite: 'calorie', cond: 'arcCalorieJoined', color: '#e86830', run: [
      ['msg', '칼로리|dmg', '야호, 계약자! 온실 온수조 물 데우는 건 내 꼬리 불꽃 하나로 충분한데, 내 속열은 네가 빼 줘야지!'],
      ['choice', [
        ['칼로리와 어울린다 (유대 상승)', [['hangout', 'c07']]],
        ['용암 문양이 달아오른 몸을 직접 식혀 준다 (전라 조율)', [['vn', 'h_mon_calorie']]],
        ['그만둔다', []]], '칼로리|dmg', '얼른 이리 와, 뜨끈하게 안아 줄게!']] },
    { id: 'mon-entro', kind: 'npc', x: 14, y: 7, name: '엔트로', sprite: 'entro', cond: 'arcEntroJoined', color: '#f09848', run: [
      ['msg', '엔트로|dmg', '주인님, 온실 유리 지붕 아래는 바람이 포근해서 깃털 손질하기 참 좋아요…♪'],
      ['choice', [
        ['엔트로와 어울린다 (유대 상승)', [['hangout', 'c08']]],
        ['불꽃 날개팔 아래 고인 잔열을 보듬어 준다 (전라 조율)', [['vn', 'h_mon_entro']]],
        ['그만둔다', []]], '엔트로|dmg', '제 날개 품에 쉬러 오신 건가요…?']] },
    { id: 'mon-vespa', kind: 'npc', x: 16, y: 7, name: '베스파', sprite: 'vespa', cond: 'arcVespaJoined', color: '#d85898', run: [
      ['msg', '베스파|dmg', '후훗, 서방님~ 차가운 꼬리로 부채질해 드릴까, 아니면 뜨거운 꼬리로 허리를 감아 드릴까?♥'],
      ['choice', [
        ['베스파와 어울린다 (유대 상승)', [['hangout', 'c09']]],
        ['서리와 여우불이 교차하는 나신을 열교환 조율한다 (전라 조율)', [['vn', 'h_mon_vespa']]],
        ['그만둔다', []]], '베스파|dmg', '오늘 밤은 어느 쪽 가슴부터 녹여 줄래…?♥']] },
    { id: 'mon-larmor', kind: 'npc', x: 6, y: 2, name: '리빙아머 걸', sprite: 'm_larmor', cond: 'hunt:force-vector>=1|hunt:section>=1|chDone_ch04', color: '#6fd8e8', run: [
      ['msg', '리빙아머 걸|tamed', '저, 저기… 빈 갑옷 밖으로 나오면 반투명한 알몸이 다 비쳐서 아직도 부끄러워요…♥'],
      ['choice', [
        ['에테르 영체의 흔들리는 파장을 밀착 고정한다 (전라 조율)', [['vn', 'h_mon_larmor']]],
        ['흑철 흉갑의 경첩을 닦아 준다', [['msg', '리빙아머 걸|nude', '히야앗…♥ 갑옷 안쪽 가죽 끈을 만지시면 제 영체 가슴까지 간질거려요…!']]],
        ['그만둔다', []]], '리빙아머 걸|tamed', '조율사님 손에 닿을 때만 진짜 체온이 느껴져요…']] },
    { id: 'mon-salamander', kind: 'npc', x: 12, y: 3, name: '살라만더 걸', sprite: 'salamander', cond: 'hunt:work-heat>=1|hunt:first-law>=1|chDone_ch07', color: '#f06a38', run: [
      ['msg', '살라만더 걸|tamed', '하아… 온실 연못 물에 꼬리를 담가도 뱃속 불씨는 주인님 아니면 안 꺼져요…♥'],
      ['choice', [
        ['달아오른 배 비늘과 속살의 열량을 빼 준다 (전라 조율)', [['vn', 'h_mon_salamander']]],
        ['화염 도마뱀 꼬리를 토닥인다', [['msg', '살라만더 걸|nude', '앗 뜨거♥ 꼬리 뿌리 쥐시면 입에서 뜨거운 김이 새어 나와 버려요…!']]],
        ['그만둔다', []]], '살라만더 걸|tamed', '오늘도 시원하게 안아 주실 거죠?♥']] },
    { id: 'mon-imp', kind: 'npc', x: 13, y: 4, name: '파이어 임프걸', sprite: 'm_imp', cond: 'hunt:thermo-system>=1|hunt:second-law>=1|chDone_ch08', color: '#e04888', run: [
      ['msg', '파이어 임프걸|tamed', '흥, 바보 인간~ 소악마한테 또 홀리러 온 거야? …아, 그렇게 무서운 눈으로 다가오진 말고…!♥'],
      ['choice', [
        ['건방진 소악마의 버릇을 끝까지 고쳐 놓는다 (전라 조율)', [['vn', 'h_mon_imp']]],
        ['화살표 꼬리 끝을 살짝 잡는다', [['msg', '파이어 임프걸|nude', '흐아앙?! 꼬, 꼬리 잡는 건 반칙이잖아… 다리 힘 풀린단 말이야…♥']]],
        ['그만둔다', []]], '파이어 임프걸|tamed', '다, 다음엔 안 질 거거든… 아마도…♥']] },
    { id: 'mon-sphinx', kind: 'npc', x: 8, y: 2, name: '스핑크스 걸', sprite: 'b_sphinx', cond: 'chDone_ch03', color: '#d8b048', run: [
      ['msg', '스핑크스 걸|tamed', '고르릉… 내 모든 수수께끼를 풀어낸 주인님 앞에서는 사자 발톱도 얌전히 접어 두마…♥'],
      ['choice', [
        ['배를 뒤집어 보인 스핑크스 여왕을 길들인다 (전라 조율)', [['vn', 'h_mon_sphinx']]],
        ['황금 귀 장식 아래 갈기를 빗겨 준다', [['msg', '스핑크스 걸|nude', '크흐으응…♥ 목덜미랑 귀 뒤를 긁어 주면 사자 꼬리가 절로 말려 올라가 버린다…']]],
        ['그만둔다', []]], '스핑크스 걸|tamed', '오늘 밤 수수께끼의 상은 내 몸으로 내리마…♥']] },
    { id: 'mon-minotaur', kind: 'npc', x: 6, y: 8, name: '미노타우로스 걸', sprite: 'b_minotaur', cond: 'chDone_ch04', color: '#b87458', run: [
      ['msg', '미노타우로스 걸|tamed', '음메에… 주인님, 오늘도 가슴에 마력이 너무 괴어서 무겁고 욱신거려요… 빨리 짜 주세요…♥'],
      ['choice', [
        ['불어난 폭유의 마력 모유를 남김없이 착유 조율한다 (전라 조율)', [['vn', 'h_mon_minotaur']]],
        ['코걸이 링과 뿔 밑동을 쓰다듬는다', [['msg', '미노타우로스 걸|nude', '하으우웅…♥ 코걸이 당기시면서 가슴 만지시면 그 자리에서 새어 나와 버려요…!']]],
        ['그만둔다', []]], '미노타우로스 걸|tamed', '갓 짜낸 따뜻한 우유, 주인님 몫으로 모아 뒀어요…♥']] },
    { id: 'mon-cerberus', kind: 'npc', x: 15, y: 8, name: '케르베로스 걸', sprite: 'b_cerberus', cond: 'chDone_ch07', color: '#c83838', run: [
      ['msg', '케르베로스 걸|tamed', '킁킁, 주인님 냄새다! 세 갈래 꼬리가 주인님 보자마자 멋대로 붕붕 돌아가요…♥'],
      ['choice', [
        ['목줄 사슬을 쥐고 충실한 마견으로 깊숙이 길들인다 (전라 조율)', [['vn', 'h_mon_cerberus']]],
        ['턱 밑과 검은 마견 귀를 긁어 준다', [['msg', '케르베로스 걸|nude', '깨갱…♥ 거, 거기 긁어 주시면 혀 내밀고 배까지 다 보여 주게 되잖아요…!']]],
        ['그만둔다', []]], '케르베로스 걸|tamed', '주인님 손길 기다리느라 목줄 물고 있었어요…♥']] },
  ],
  monsters: [],
};

// ── 3. 왕도 제1구역 · 하층 시장·길드 거리 (26×16)
window.MAPS['arcadia-d1'] = { id: 'arcadia-d1', name: '왕도 제1구역 · 하층 길드 거리', bgm: 'bgm_daily',
  tiles: [
    '##########################',
    '#,RRRRR,,,RRRRR,,,RRRRR,,#',
    '#,HHHHH,,,HHHHH,,,HHHHH,,#',
    '#,HHHHH,,,HHHHH,,,HHHHH,,#',
    '#,HHDHH,,,HHDHH,,,HHDHH,,#',
    '#,,,_,,,,,,,_,,,,,,,_,,,,#',
    '#________________________#',
    '#,,,_,,,,,,,_,,,,,,,_,,,,#',
    '#,ssss,,_____,_____,ssss,#',
    '#,ssss,,_,,,_,,,,,_,ssss,D',
    '#,,,,,,,_,,,~~~~,,_,,,,,,#',
    '#,,FF,,,_,,,~~~~,,_,,,FF,#',
    '#,,,,,,,_________,,,,,,,,#',
    '#,,,,,,,,,,,_,,,,,,,,,,,,#',
    '#,,,,,,,,,,,_,,,,,,,,,,,,#',
    '############_#############',
  ],
  events: [
    { id: 'door-inn', kind: 'door', x: 4, y: 4, run: [['go', 'arcadia-inn', 7, 9, 'up']] },
    { id: 'guild-sign', kind: 'door', x: 12, y: 4, run: [['msg', '왕립 공학 길드 현판', '「마법공학 왕도 아르카디아 제1지부 — 접수·의뢰·기초 각인 광장」']] },
    { id: 'shop-door', kind: 'door', x: 20, y: 4, run: [['shop', 'rul']] },
    { id: 'save', kind: 'save', x: 14, y: 7 },
    // 길드 접수원 리나(의뢰 연작 + 저녁 비밀 잔업 이벤트)
    { id: 'lina', kind: 'npc', x: 12, y: 5, name: '리나', color: '#7a4fa5', run: [
      ['if', '!arcLinaMet', [['set', 'arcLinaMet', 1], ['vn', 'sc_arc_lina_guild']]],
      ['if', 'slot:저녁 quest:q-arc-01',
        [['msg', '리나|shy', '앗, 상철 님…! 마감 시간 지났는데 서류 정리 도와주시러 오신 거예요? 지금 길드에 저희 둘뿐인데…'],
         ['choice', [
           ['의뢰 진행 상황을 확인한다', [['offer', 'q-arc-01']]],
           ['마감한 접수 창구 안쪽에서 단둘이 남는다', [['vn', 'h_heroine_lina'], ['stat', 'talk', 1]]],
           ['모험가 랭크를 묻는다', [['msg', '리나|smile', '지금 상철 님의 모험가 랭크는 {rank}예요! 첫 시도로 조율하시면 점수가 1.5배로 올라요!']]],
           ['인사만 하고 나온다', []]], '리나|shy', '어, 어떤 용무신가요…?']],
        [['choice', [
           ['접수 창구 도량형 환산 장부의 오기를 검산해 준다', [['set', 'stLinaAudit', 1], ['msg', '리나|shy', '세상에, 지부장님도 못 찾으신 소수점 오기였어요! 감사의 뜻으로 길드 예비 전술 패를 챙겨 드릴게요!'], ['tactic', 't_scan'], ['money', 40]], '!stLinaAudit stat:calc>=1'],
           ['길드 의뢰를 받거나 보고한다', [['offer', 'q-arc-01']]],
           ['모험가 랭크와 시험 안내를 듣는다', [['msg', '리나|smile', '현재 랭크는 {rank}예요! 길드 왼편 각인대에서 공식 카드를 새기면 오른쪽 끝 수문 배수로의 과충전 몬무스들을 조율하실 수 있어요!']]],
           ['괜찮아요', []]], '리나|smile', '왕립 공학 길드 제1지부에 오신 걸 환영해요, 상철 님!']]]] },
    { id: 'q-board', kind: 'sign', x: 10, y: 5, name: '길드 의뢰 게시판', run: [['qboard', 'arcadia']] },
    { id: 'merchant', kind: 'npc', x: 20, y: 5, name: '만물상 아저씨', color: '#a8742e', run: [
      ['msg', '만물상 아저씨', '버니어 캘리퍼스부터 보조 배터리, 애널라이저 조립까지! 제1구역 조율사 장비는 다 있소!'],
      ['shop', 'rul']] },
    // 길드 야외 각인 광장(제1개념 SI 접두어) — 나머지 개념은 동쪽 시장·수문 배수로 현장 지점에서 1개씩 배운다
    { id: 'rune-prefix', kind: 'rune', x: 2, y: 8, concept: 'unit-prefix' },
    { id: 'board-d1', kind: 'sign', x: 4, y: 9, name: '기초 공학 칠판', run: [
      ['choice', [
        ['SI 접두어 (k·M·G·m·μ) 판서 다시 읽기', [['note', 'unit-prefix']]],
        ['보조 기초 산수·거듭제곱 각인 (선택)', [['note', 'pow10'], ['engrave', 'pow10']], 'chDone_ch01'],
        ['닫는다', []]], '오르페이아|explain', '시장 좌판에서 본 SI 접두어 판서예요! 옆 각인대에서 공식 카드로 새긴 뒤 동쪽 거리로 나아가 봐요.']] },
    { id: 'ob-friction', kind: 'observe', x: 21, y: 8, concept: 'friction' },
    // 공작 영애 샤를로트(폭주 증기 마차 구조 + q-arc-02 + 심야 서재 호출)
    { id: 'charlotte', kind: 'npc', x: 8, y: 12, name: '샤를로트', color: '#e0a83a', run: [
      ['if', '!arcCharlotteSaved',
        [['set', 'arcCharlotteSaved', 1], ['vn', 'sc_arc_charlotte_rescue']],
        [['if', 'slot:저녁 quest:q-arc-02',
          [['msg', '샤를로트|shy', '흥, 밤중에 왜 기웃거리는 거예요…! 하인들이 잠든 뒤 서재로 부른 건 점검 보고를 받으려는 것뿐이니까 착각하지 마세요!'],
           ['choice', [
             ['당주의 체면을 세워 주며 특급 고문 수당을 교섭한다', [['set', 'stCharNegotiate', 1], ['msg', '샤를로트|shy', '흐, 흥…! 그렇게 어른스럽게 구슬리면 제가 거절을 못 하잖아요! 특급 수당이니까 감사히 받아요!'], ['money', 80], ['stat', 'nerve', 1]], '!stCharNegotiate stat:talk>=2'],
             ['공작저 비밀 서재에서 단둘이 무릎 예절을 가르친다', [['vn', 'h_heroine_charlotte'], ['stat', 'nerve', 1]]],
             ['다음 의뢰 진행을 확인한다', [['offer', 'q-arc-02']]],
             ['정중히 인사하고 물러난다', []]], '샤를로트|shy', '어, 어쩔 셈이에요…?']],
          [['if', 'quest:q-arc-01',
            [['offer', 'q-arc-02']],
            [['msg', '샤를로트|smug', '흥! 아까 구해 준 건 우연일지도 모르니까, 먼저 길드의 배수로 기초 의뢰부터 끝내고 제 앞에 서도록 하세요!']]]]]]]] },
    // 근위기사단장 레오나(성채 가도 통행 시험 + 야간 무기고 밀회)
    { id: 'leona', kind: 'npc', x: 13, y: 13, name: '레오나', color: '#3b6ea8', run: [
      ['if', 'slot:저녁 quest:q-arc-03',
        [['msg', '레오나|shy', '…야간 순찰 중에 마주치는군, 상철. 마력도 없는 사내가 제2구역 강철 성채까지 뚫어낼 줄은 몰랐다.'],
         ['choice', [
           ['근위대 야간 방위선 브리핑에 정면으로 의견을 개진한다', [['set', 'stLeonaBrief', 1], ['msg', '레오나|smile', '…호오, 기사단 참모들 앞에서도 눈 하나 깜짝 안 하는군. 좋다, 군용 보급금을 특별 집행하지.'], ['money', 90], ['tactic', 't_guard']], '!stLeonaBrief stat:nerve>=2'],
           ['제2구역 임무 보고 · 다음 지령 받기', [['offer', 'q-arc-03']]],
           ['초소 무기고에서 레오나의 갑주 조임쇠를 손봐 준다', [['vn', 'h_heroine_leona'], ['stat', 'nerve', 1]]],
           ['경례하고 물러난다', []]], '레오나|shy', '무슨 볼일이지?']],
        [['if', 'quest:q-arc-02',
          [['offer', 'q-arc-03']],
          [['msg', '레오나|serious', '거리 왼쪽 성문 너머는 북쪽 강철 광산 성채로 통하는 가도다. 성채에 도전할 생각이라면 기초 실력과 샤를로트 영애의 추천부터 받아 오도록.']]]]]] },
    { id: 'to-sluice', kind: 'door', x: 25, y: 9, run: [['go', 'arcadia-sluice', 1, 6, 'right']] },
    { id: 'to-world', kind: 'trigger', x: 12, y: 15, run: [['world', 'arcadia-d1']] },
  ],
  monsters: [],
};

// ── 4. 제1구역 외곽 · 수문 배수로 사냥터 (24×13)
window.MAPS['arcadia-sluice'] = { id: 'arcadia-sluice', name: '제1구역 외곽 · 수문 배수로', bgm: 'bgm_field',
  tiles: [
    '########################',
    '#,,,,,,;;;;,,,,~~,,,,,,#',
    '#,,,,,,;;;;,,,,~~,,,,,,#',
    '#,ssss,,,,,,,,,~~,,;;,,#',
    '#,ssss,,,,,,,,,~~,,;;,,#',
    '#,,,,,,,,,,,,,,==,,,,,,#',
    'D______________==______#',
    '#,,,,,,,,,,,,,,==,,,,,,#',
    '#,,,;;,,,,,,,,,~~,,,,,,#',
    '#,,,;;,,,,OO,,,~~,,ssss#',
    '#,,,,,,,,,,,,,,~~,,ssss#',
    '#,,,,,,,,,,,,,,~~,,,,,,#',
    '########################',
  ],
  events: [
    { id: 'back-d1', kind: 'door', x: 0, y: 6, run: [['go', 'arcadia-d1', 24, 9, 'left']] },
    { id: 'save', kind: 'save', x: 2, y: 4 },
    { id: 'lab-prefix', kind: 'lab', x: 3, y: 3, concept: 'unit-prefix' },
    { id: 'sluice-sign', kind: 'sign', x: 2, y: 7, run: [
      ['msg', '배수로 경고판', '「수문 배수로 — 고압 마력 역류 주의! 배관 명판과 지지대를 차례로 점검하며 안쪽 수차 밸브실로 진입할 것.」']] },
  ],
  monsters: [
    { id: 'sp1', pool: { concepts: ['unit-prefix'], n: [1, 2] }, x: 8, y: 2, move: 'wander', r: 1.8 },
    { id: 'sp2', pool: { concepts: ['algebra-move'], n: [1, 2] }, x: 7, y: 9, move: 'wander', r: 1.6 },
    { id: 'sp3', pool: { concepts: ['proportion'], n: [1, 2] }, x: 11, y: 4, move: 'wander', r: 1.6 },
    { id: 'sp4', pool: { concepts: ['circle', 'unit-convert'], n: [1, 2] }, x: 19, y: 3, move: 'wander', r: 1.8 },
    { id: 'sn1', pool: { concepts: ['angle-rad'], n: [1, 2] }, x: 18, y: 8, move: 'wander', r: 1.4 },
    { id: 'sboss', q: '연습-492', x: 20, y: 10, move: 'still' },
  ],
};

// ── 5. 왕도 제2구역 · 강철 광산 성채 (26×15)
window.MAPS['arcadia-d2'] = { id: 'arcadia-d2', name: '왕도 제2구역 · 강철 광산 성채', bgm: 'bgm_field',
  tiles: [
    '##########################',
    '#sssss,,,,######,,,,#####T',
    '#sssss,,,,#wwww#,,,,#sss#T',
    '#sssss,,,,#wwww#,,,,#sss#T',
    '#,,_,,,,,,##D###,,,,##_##T',
    '#,,___________________,__T',
    '___,______,,,,,,;;,,,,_,,T',
    '#,,,,,,,,_,,,,,,;;,,,,_,,T',
    '#,ssss,,,_,,,,,,,,,,,,_,,T',
    '#,ssss,,,_,,,,OO,,,,,,_,,T',
    '#,,,,,,,,_,,,,,,;;,,,,,,,T',
    '#,,,;;,,,_,,,,,,;;,,,ssssT',
    '#,,,;;,,,_,,,,,,,,,,,ssssT',
    '#,,,,,,,,_,,,,,,,,,,,,,,,T',
    '##########################',
  ],
  onEnter: [['if', '!arcD2Visited', [['set', 'arcD2Visited', 1], ['vn', 'sc_c04_tessa_meet']]]],
  events: [
    { id: 'to-world', kind: 'trigger', x: 0, y: 6, run: [['world', 'arcadia-d2']] },
    { id: 'save', kind: 'save', x: 3, y: 2 },
    { id: 'steel-shop-door', kind: 'door', x: 12, y: 4, run: [['shop', 'steel']] },
    { id: 'steel-smith', kind: 'npc', x: 12, y: 5, name: '성채 대장장이', color: '#8a6240', run: [
      ['msg', '성채 대장장이', '강철 성채 공방에 잘 왔네! 토크 렌치와 마이크로미터, 강철 속성 법구는 여기서만 취급하지!'],
      ['shop', 'steel']] },
    { id: 'brun', kind: 'npc', x: 10, y: 5, name: '브룬', sprite: 'brun', cond: 'chDone_ch06', color: '#c47a3b', run: [
      ['msg', '브룬|smile', '크하하, 상철 자네 왔구먼! 망루 기둥이 자네 약축 보강재 덕분에 비바람에도 끄떡없다네!'],
      ['choice', [
        ['미스릴 버니어 캘리퍼스의 영점 오차를 손끝 감각으로 교정한다', [['set', 'stBrunCalib', 1], ['msg', '브룬|shy', '허어, 내 눈으로도 못 잡던 0.02 밀리 오차를 단번에 잡다니…! 이 보강 패는 자네 거네!'], ['tactic', 't_s_gusset'], ['money', 65]], '!stBrunCalib stat:prec>=2'],
        ['대장간 안쪽 제도판에서 단둘이 도면을 본다', [['vn', 'h_heroine_brun'], ['stat', 'craft', 1]]],
        ['성채 공방 장비를 둘러본다', [['shop', 'steel']]],
        ['인사만 나누고 물러난다', []]], '브룬|shy', '무슨 볼일인가, 내 전용 기술자?']] },
    // 재료역학 학습·각인 구역
    { id: 'rune-stress', kind: 'rune', x: 2, y: 8, concept: 'stress' },
    { id: 'rune-vessel', kind: 'rune', x: 4, y: 8, concept: 'thin-vessel' },
    { id: 'lab-d2-stress', kind: 'lab', x: 2, y: 9, concept: 'stress' },
    { id: 'lab-d2-beam', kind: 'lab', x: 4, y: 9, concept: 'beam-reaction' },
    { id: 'steel-tablet', kind: 'sign', x: 5, y: 2, name: '강철 성채 각인 비석', run: [
      ['choice', [
        ['응력 (σ = P/A) 판서 & 각인', [['note', 'stress'], ['engrave', 'stress']]],
        ['변형률 · 후크 법칙 각인', [['engrave', 'strain'], ['engrave', 'hooke']]],
        ['푸아송비 · 안전율 각인', [['engrave', 'poisson'], ['engrave', 'safety-factor']]],
        ['열응력 · 부정정 봉 · 변형에너지 각인', [['engrave', 'thermal-stress'], ['engrave', 'indeterminate-bar'], ['engrave', 'strain-energy']]],
        ['얇은 압력용기 판서 & 각인', [['note', 'thin-vessel'], ['engrave', 'thin-vessel']]],
        ['닫는다', []]], '오르페이아|explain', '「응력의 테사」와 맞서려면 재료역학 전반부 술식을 여기서 단단히 새겨 두세요!']] },
    // 갈림길 던전: 강철 광산 갱도 입구
    { id: 'mine-gate', kind: 'sign', x: 21, y: 3, name: '강철 광산 갱도 입구', run: [
      ['msg', '갱도 표지판', '「제2구역 강철 광산 심층 갱도 — 고압 증기 보일러 및 아이언 슬라임 군락지」'],
      ['choice', [
        ['갱도로 진입한다 (갈림길 던전)', [['dungeon', 'arcadia-mine-dg']]],
        ['물러선다', []]], '오르페이아|worry', '안쪽 끝에 얇은 압력용기 보스가 도사리고 있어요. 들어가실래요?']] },
    // 결계 수호 보스 연전 비석(c04 결계 개방용 5단 분해 기출 보스 도전대)
    { id: 'seal-altar', kind: 'sign', x: 20, y: 11, name: '성채 봉인 수련석', run: [
      ['msg', '오르페이아|explain', '테사의 결계를 지탱하는 강철 수호 보스들의 파동이 모여 있는 수련석이에요. 아직 쓰러뜨리지 못한 수호 보스를 골라 바로 조율할 수 있어요!'],
      ['choice', [
        ['변형률 · 후크 수호자 (2024-1-2 / 2026-1-12)', [['battle', '2024-1-2', 1], ['battle', '2026-1-12', 1]]],
        ['푸아송 · 선도 · 안전율 수호자 (2026-1-10 / P2-5 / 2026-1-11)', [['battle', '2026-1-10', 1], ['battle', 'P2-5', 1], ['battle', '2026-1-11', 1]]],
        ['열응력 · 부정정 · 에너지 수호자 (2024-1-5 / 2026-1-19 / 2025-2-16)', [['battle', '2024-1-5', 1], ['battle', '2026-1-19', 1], ['battle', '2025-2-16', 1]]],
        ['물러선다', []]], '성채 봉인 수련석', '어느 봉인 기둥을 깰까?']] },
    // 제4율령 「응력의 테사」 결계의 문
    { id: 'tessa-duel', kind: 'npc', x: 23, y: 12, name: '응력의 테사', sprite: 'tessa', color: '#c84b6a', run: [
      ['if', 'arcTessaJoined',
        [['msg', '테사|dmg', '흥, 이미 내 핵까지 다 꿰뚫어 놓고선 또 재대결이라도 신청하러 온 거냐?'],
         ['choice', [
           ['다시 결전(부위 파괴)을 치른다', [['duel', 'c04', [['msg', '테사|shy', '으으… 몇 번을 해도 네 계산 손끝엔 못 당하겠어…!']], []]]],
           ['그만둔다', []]], '테사|dmg', '어쩔 셈이야, 계약자?']],
        [['msg', '테사|armor', '감히 마력 0의 맨손으로 내 강철 성채까지 기어오르다니! 내 용린 갑주가 몇 메가파스칼까지 버티는지 몸으로 부딪쳐 봐라!'],
         ['duel', 'c04',
           [['set', 'arcTessaJoined', 1], ['join', 'c04'], ['relic', 'r_gusset'],
            ['if', 'chMid_ch04', [['chresume', 'ch04', 'after_map']], [['vn', 'sc_c04_tessa_tamed']]]],
           [['msg', '오르페이아|explain', '결계가 남아 있다면 옆의 「성채 봉인 수련석」과 「강철 광산 갱도」, 마당의 응력 보스를 먼저 제압해 보세요!']]]]]] },
  ],
  monsters: [
    { id: 'd2m1', pool: { concepts: ['stress'], n: [1, 2] }, x: 14, y: 7, move: 'wander', r: 2 },
    { id: 'd2m2', pool: { parts: ['1-1'], n: [1, 3] }, x: 15, y: 11, move: 'wander', r: 2 },
    { id: 'd2m3', pool: { parts: ['1-2'], n: [1, 2] }, x: 19, y: 8, move: 'wander', r: 2 },
    { id: 'd2boss', q: '2025-3-18', x: 11, y: 12, move: 'still' },
  ],
};

// ── 왕도 아르카디아 월드맵 거점(기존 시험장 거점과 병합)
window.WORLD = { name: '마법공학 왕도 아르카디아', bgm: 'bgm_field', nodes: {
  ...(window.WORLD?.nodes || {}),
  'arcadia-d1': { name: '제1구역 · 하층 길드 거리', x: 22, y: 44, map: 'arcadia-d1', at: [12, 14, 'up'], links: ['arcadia-sluice', 'arcadia-d2'],
    note: '하숙집 「부러진 지렛대」·별채 몬무스 온실·왕립 공학 길드 지부가 모인 출발 거점.' },
  'arcadia-sluice': { name: '외곽 · 수문 배수로', x: 38, y: 58, map: 'arcadia-sluice', at: [1, 6, 'right'], links: ['arcadia-d1'],
    note: '마력 체증에 걸린 넘버 픽시와 미믹 페어리가 출몰하는 제1구역 수로.' },
  'arcadia-d2': { name: '제2구역 · 강철 광산 성채', x: 42, y: 32, map: 'arcadia-d2', at: [1, 6, 'right'], links: ['arcadia-d1', 'arcadia-d3'],
    note: '아이언 슬라임걸과 강철 광산 갱도, 「응력의 테사」·「토르카」·「필리아」가 잠든 성채.' },
  'arcadia-d3': { name: '제3구역 · 화산 용광로 기관구', x: 60, y: 24, links: ['arcadia-d2', 'arcadia-palace'], cond: 'chDone_ch06',
    note: '샐러맨더 걸과 열역학 용광로, 미망인 빅토리아의 살롱이 기다리는 제3구역(다음 확장 구역).', lockNote: '제2구역 강철 광산 성채의 세 위기를 모두 해결하고 초청장을 받으면 성문이 열린다.' },
  'arcadia-palace': { name: '왕성 · 마력추진 시계탑', x: 80, y: 18, links: ['arcadia-d3'], cond: 'arcFinalOpen',
    note: '제1왕녀 아리아나와 대신관 세레스티아, 그리고 왕도 심장부로 이어지는 최상층.', lockNote: '모든 구역의 법칙을 제패한 자만이 왕성 심장부에 오를 수 있다.' },
} };

// ── 횡스크롤 도트 맵으로 다시 짓기(2026.12.02 주인님: 「도트 배경에 도트 건물을 늘어놓은 횡스크롤 마을」)
//  위 탑뷰 정의의 이벤트·몬스터(대사·명령)는 그대로 두고, 자리(x·y)만 옮겨 side:true 맵으로 바꾼다. 다 옮긴 맵부터 차례로.
//  pos: {이벤트 id: x 또는 [x, y]} — 적지 않은 이벤트는 뺀다(drop). add: 새 이벤트. 그림은 도트(px_·pxb_·pxl_·pxg_), 원본 48px = 한 칸.
(function () {
  const M = window.MAPS;
  function side(id, def, pos, add = [], patch = {}) {
    const old = M[id], keep = (list) => (list || []).filter(e => pos[e.id] != null).map(e => { const p = pos[e.id], o = { ...e, ...(patch[e.id] || {}) }; o.x = Array.isArray(p) ? p[0] : p; if (Array.isArray(p) && p[1] != null) o.y = p[1]; else delete o.y; return o; });
    M[id] = { id, name: old.name, bgm: old.bgm, onEnter: old.onEnter, side: true, pixel: true, h: 10, ground: 9, ...def, events: [...keep(old.events), ...add], monsters: keep(old.monsters) };
  }
  // 도트 기준(엔진-설계 §11): 화면 높이 = 원본 336px(7칸), 인물 64px · 문 ≈ 76px · 탁자 ≈ 40px · 2층 건물 ≈ 320px. 바닥 윗면 y 6.4.
  // 하숙집 「부러진 지렛대」 1층 식당 + 계단 위 다락(작전 책상·침대) — 장이 끝나면 저녁에 돌아오는 곳
  side('arcadia-inn', { w: 24, h: 7, view: 280, ground: 6.4, wall: 'pxl_inn_wall', wallSink: 26, look: { floor: '#3a2416', ceil: '#2a1a10', under: '#24160c' },
    props: [['pxf_door', 1.6], ['pxf_window', 3.6, 4.7], ['pxf_shelf', 5.4], ['pxf_counter', 8], ['pxf_stool', 6.6], ['pxf_stool', 9.4], ['pxf_walllamp', 10.6, 4.3],
      ['pxf_window', 12.4, 4.7], ['pxf_table', 12.4], ['pxf_stool', 11.3], ['pxf_stool', 13.5, null, { flip: 1 }], ['pxf_frame', 14.9, 4.4],
      ['pxf_fireplace', 15.9], ['pxf_walllamp', 17, 4.3], ['pxf_door', 17.65], ['pxf_stairs', 19.95, null, { flip: 1, scale: 1.465 }], ['pxf_desk', 21.95, 4.05], ['pxf_window', 22.6, 2.9], ['pxf_bed', 23.25, 4.05]],
    // 계단 그림(오른쪽 위로 오르게 뒤집고 1.465배 — 꼭대기 디딤판이 다락 바닥 4.05에 닿게), 계단 선은 디딤판 코를 잇는다
    plats: [[21.4, 4.05, 2.6]], stairs: [[18.25, 6.4, 21.35, 4.05]] },
    { 'door-out': 1.6, milly: 10.2, meiri: 14.2, save: 16.85, desk: [21.95, 4.05], 'door-gh': 17.65 },
    [{ id: 'bed', kind: 'sign', hide: 1, x: 23.25, y: 4.05, name: '다락방 침대', run: [['choice', [['푹 잔다 (다음 날로)', [['sleep'], ['heal'], ['nextch']]], ['아직 안 잔다', []]], '', '삐걱거리는 다락방 침대다. 누울까?']] }],
    { desk: { hide: 1 }, 'door-out': { name: '거리로', run: [['go', 'arcadia-d1', 12.8, 6, 'right']] }, 'door-gh': { name: '별채 온실', run: [['go', 'arcadia-greenhouse', 2.8, 6.4, 'right']] } });
  // 제1구역 하층 길드 거리 — 역마차 정류장 · 집 · 하숙집 · 기초 각인 광장 · 길드 지부 · 시장 노점 · 만물상 → 오른쪽 끝 수문 배수로
  side('arcadia-d1', { w: 70, h: 7, ground: 6, bg: ['pxl_town_far'], bgNight: ['pxl_town_dusk'], floor: 'pxg_cobble',
    props: [['pxb_lamp', 2.6], ['pxb_house', 6.2], ['pxb_inn', 12.8], ['pxb_lamp', 16.6], ['pxb_guild', 28.6], ['pxb_lamp', 33], ['pxb_crates', 36.2],
      ['pxb_stall', 44], ['pxb_stall', 48.4, null, { flip: 1 }], ['pxb_crates', 51], ['pxb_shop', 56.6], ['pxb_house', 63.2, null, { flip: 1 }], ['pxb_lamp', 67.4]],
    exits: { left: ['arcadia-d2', 1, 6, 'right'], right: ['arcadia-sluice', 1, 6, 'right'] },
    exitLock: { left: ['chDone_ch04', '근위기사단의 지령서가 있어야 강철 광산 성채로 들어갈 수 있다.'], right: ['slot:낮', '해가 져서 수문 배수로로 내려가는 철문이 잠겼다. 날이 밝으면 다시 오자.'] } },
    { 'to-world': 1.4, 'door-inn': 12.8, 'board-d1': 18.4, 'rune-prefix': 19.9, lina: 24.4, 'guild-sign': 28.6, 'q-board': 32.2, save: 34.4,
      charlotte: 38.2, leona: 40.6, 'ob-friction': 50.4, merchant: 53, 'shop-door': 56.6 },
    [
      // 현장 학습 2단: 시장 노점 도량형 환산 검수대(관찰 → 판서 1장 → 즉석 각인 → 바로 옆 미믹 등장)
      { id: 'les-convert', kind: 'rune', x: 44.6, name: '좌판 도량형 환산 검수대', cond: 'chMid_ch01|chDone_ch01', run: [
        ['if', '!engraved:unit-convert',
          [['msg', '오르페이아|explain', '밧줄 상인이 급히 도망치며 두고 간 유리판과 철망 치수표예요! 길이(cm↔mm)는 열 배지만 넓이(cm²↔mm²)는 몇 배로 뛰는지 카메라로 먼저 비춰 볼까요?'],
           ['observe', 'unit-convert'],
           ['msg', '오르페이아|smile', '눈으로 확인하셨죠? 이제 판서 한 장으로 깔끔히 정리하고, 검수대 휴대 각인판에 바로 새겨 두어요!'],
           ['note', 'unit-convert'],
           ['engrave', 'unit-convert', [['msg', '메이리|excited', '야호, 단위 환산 카드 완성! 어랏, 바로 옆 노점 상자 틈에서 과충전 미믹이 튀어나왔어! 방금 새긴 술식으로 혼내 주자!']]]],
          [['choice', [
            ['넓이·길이 단위 환산 판서 다시 보기', [['note', 'unit-convert']]],
            ['현장 관찰 기록 다시 보기', [['observe', 'unit-convert']]],
            ['각인판 다시 연습하기', [['engrave', 'unit-convert']]],
            ['닫는다', []]], '오르페이아|smile', '단위 환산 검수대예요. 다시 확인해 보실래요?']]]] },
      // 현장 학습 3단: 배수로 입구 앞 배수관 단면 측정대(관찰 → 판서 1장 → 즉석 각인 → 입구 픽시 등장)
      { id: 'les-circle', kind: 'rune', x: 62.6, name: '배수관 단면 측정대', cond: 'chMid_ch01|chDone_ch01', run: [
        ['if', '!engraved:circle',
          [['msg', '오르페이아|explain', '수문 배수로 입구 앞에 교체용 둥근 주철 배수관이랑 권양 밧줄이 쌓여 있어요! 현장에선 반지름 대신 캘리퍼스로 바로 재는 『지름(d)』을 쓴다는 점부터 관찰해 봐요!'],
           ['observe', 'circle'],
           ['msg', '오르페이아|smile', '지름이 두 배면 단면적은 네 배! 원 넓이 술식 A = πd²/4 판서를 확인하고 바로 마도서에 새겨요!'],
           ['note', 'circle'],
           ['engrave', 'circle', [['msg', '오르페이아|excited', '완벽해요! 이제 동쪽 끝 철문을 지나 수문 배수로 안쪽으로 들어가면 돼요!']]]],
          [['choice', [
            ['원의 단면적 (πd²/4) 판서 다시 보기', [['note', 'circle']]],
            ['현장 관찰 기록 다시 보기', [['observe', 'circle']]],
            ['각인판 다시 연습하기', [['engrave', 'circle']]],
            ['닫는다', []]], '오르페이아|smile', '배수관 단면 측정대예요. 다시 확인해 보실래요?']]]] },
    ],
    { 'to-world': { kind: 'portal', name: '전이 포탈', run: undefined }, 'q-board': { img: 'pxf_noticeboard' }, 'board-d1': { img: 'pxf_blackboard' }, 'door-inn': { name: '하숙집', run: [['go', 'arcadia-inn', 2.6, 6.4, 'right']] }, 'guild-sign': { name: '길드 지부' }, 'shop-door': { name: '만물상' } });
  // 1장 진행 중 거리로 새어 나온 과충전 요정들 — 바로 앞 각인대에서 그 개념을 새긴 순간에만 모습을 드러낸다(Encounter 자동 연동)
  M['arcadia-d1'].monsters = [
    { id: 'd1m_prefix', pool: { concepts: ['unit-prefix'], n: [1, 2] }, x: 42.2, move: 'patrol', r: 1.0, cond: 'chMid_ch01' },
    { id: 'd1m_convert', pool: { concepts: ['unit-convert'], n: [1, 2] }, x: 47.8, move: 'patrol', r: 1.0, cond: 'chMid_ch01' },
    { id: 'd1m_circle', pool: { concepts: ['circle'], n: [1, 2] }, x: 65.8, move: 'patrol', r: 1.0, cond: 'chMid_ch01' },
  ];
  // 별채 · 몬무스 온실 & 공방 — 유리 벽 너머 저녁 하늘, 실험 장치(LAB) · 화단(조율된 요정들) · 수차 · 정밀 가공 선반
  side('arcadia-greenhouse', { w: 44, h: 7, view: 300, ground: 6.4, wall: 'pxl_gh_wall', look: { floor: '#4a4036', ceil: '#2a2620', under: '#2a221a' },
    props: [['pxf_door', 1.6], ['pxf_potted', 3], ['pxf_planter', 12.4], ['pxf_planter', 17.2, null, { flip: 1 }], ['pxf_planter', 22.4], ['pxf_planter', 27.6, null, { flip: 1 }], ['pxf_planter', 33.0], ['pxf_potted', 36.6], ['pxf_waterwheel', 38.4], ['pxf_lathe', 41.6]] },
    { 'door-inn': 1.6, 'gh-sign': 4.4, 'lab-mass': 6.2, 'lab-moment': 7.8, 'lab-stress': 9.4,
      'mon-npixie': 11.4, 'mon-mimic': 13.0, 'mon-islime': 14.8, 'mon-tessa': 16.6, 'mon-torca': 18.3, 'mon-philia': 20.0,
      'mon-calorie': 21.8, 'mon-entro': 23.5, 'mon-vespa': 25.2, 'mon-larmor': 26.9, 'mon-salamander': 28.6, 'mon-imp': 30.3,
      'mon-sphinx': 32.0, 'mon-minotaur': 33.8, 'mon-cerberus': 35.6, 'craft-bench': 41.6 },
    [], { 'door-inn': { name: '하숙집으로' }, 'craft-bench': { hide: 1 } });
  M._storyStart = { ...M._storyStart, map: 'arcadia-inn', x: 4, y: 6.4, dir: 'right', slot: '저녁' };
  // 위 탑뷰 맵에서 하숙집·제1구역으로 들어오던 길의 좌표도 새 자리로
  const fix = (mid, eid, cmd) => { const e = (M[mid]?.events || []).find(x => x.id === eid); if (e) e.run = cmd; };
  fix('arcadia-greenhouse', 'door-inn', [['go', 'arcadia-inn', 17.65, 6.4, 'left']]);
  fix('arcadia-sluice', 'back-d1', [['go', 'arcadia-d1', 68.8, 6, 'left']]);
  // 메트로바니아식 진행(2026.12.03 주인님 지정): 이야기에서는 월드맵 대신 맵 끝 출구·문·포탈로 잇는다 — 제2구역은 제1구역 왼쪽 끝(성채 쪽 성문)
  fix('arcadia-d2', 'to-world', [['go', 'arcadia-d1', 1.2, 6, 'right']]);
  const W = window.WORLD?.nodes || {}; if (W['arcadia-d1']) W['arcadia-d1'].at = [3, 6, 'right'];

  // ── 장 진행에 맞춰 맵 콘텐츠 열기(2026.12.02 주인님 지정: 「장 진행에 맞춰 열기」)
  //  맵 쪽 사건판(의뢰 q-arc·맵 장면·온실 몬무스·테사)은 장 대본과 같은 사건을 다룬다. 그 장을 끝내기(chDone_장) 전에는 나오지 않고,
  //  장에서 이미 본 사건의 맵 장면은 건너뛴다(_chapterAfter가 그 장면이 남기던 표시를 대신 남긴다). 대사·장면 자체는 고치지 않는다.
  const cond = (mid, eid, c) => { const e = (M[mid]?.events || []).find(x => x.id === eid); if (e) e.cond = c; };
  cond('arcadia-greenhouse', 'lab-mass', 'chMid_ch02|chDone_ch02');         // 2장에서 배우는 질량·모멘트 LAB
  cond('arcadia-greenhouse', 'lab-moment', 'chMid_ch02|chDone_ch02');
  cond('arcadia-greenhouse', 'lab-stress', 'chMid_ch04|chDone_ch04');       // 4장에서 배우는 응력 LAB
  cond('arcadia-greenhouse', 'craft-bench', 'chMid_ch02|chDone_ch02');
  cond('arcadia-greenhouse', 'mon-npixie', 'chDone_ch01');                  // 1장 수문 배관실에서 조율해 온실로 데려온다
  cond('arcadia-greenhouse', 'mon-mimic', 'chDone_ch01');
  cond('arcadia-greenhouse', 'mon-islime', 'chDone_ch04 hunt:stress>=1');   // 4장 강철 광산 뒤, 사냥터에서 한 마리 진정시키면
  cond('arcadia-d1', 'rune-prefix', 'chMid_ch01|chDone_ch01');              // 1장 수업·각인 안내 뒤 개방
  cond('arcadia-d1', 'board-d1', 'chMid_ch01|chDone_ch01');
  cond('arcadia-d1', 'ob-friction', 'chMid_ch02|chDone_ch02');
  cond('arcadia-d1', 'charlotte', 'chDone_ch03');                           // 3장 폭주 마차에서 처음 구한다
  if (M['arcadia-d1']?.exitLock) M['arcadia-d1'].exitLock.right = ['slot:낮 chMid_ch01|slot:낮 chDone_ch01', '수문 배수로는 길드의 도량형·배관 점검이 진행되는 낮 시간에만 들어갈 수 있다.'];
  if (W['arcadia-d2']) Object.assign(W['arcadia-d2'], { cond: 'chMid_ch04|chDone_ch04', lockNote: '근위기사단의 지령서가 있어야 강철 광산 성채로 들어갈 수 있다.' });
  // 장을 마치고 맵으로 돌아올 때: 그 장이 이미 보여 준 맵 장면의 표시 · 합류 안전망을 맵 쪽에도 남긴다
  M._chapterAfter = {
    ch00: [['set', 'arcLinaMet', 1]],                                     // 서장 길드 로비 = sc_arc_lina_guild
    ch03: [['set', 'arcCharlotteSaved', 1]],                              // 3장 마차 구출 = sc_arc_charlotte_rescue
    ch04: [['set', 'arcD2Visited', 1], ['set', 'arcTessaJoined', 1], ['join', 'c04']],   // 4장 성채·테사 = 결전 뒤 합류(안전망)
    ch05: [['set', 'arcTorcaJoined', 1], ['join', 'c05']],                // 5장 심층 권양기 갱도 · 데스스콜피온 토르카 합류
    ch06: [['set', 'arcPhiliaJoined', 1], ['join', 'c06']],               // 6장 북측 망루 · 가고일 필리아 합류 및 제1막 완결
    ch07: [['set', 'arcCalorieJoined', 1], ['join', 'c07']],              // 7장 화산 기관구 살롱 · 샐러맨더 칼로리 합류
    ch08: [['set', 'arcEntroJoined', 1], ['join', 'c08']],                // 8장 벨몬트 공작저 · 불사조 하피 엔트로 합류
    ch09: [['set', 'arcVespaJoined', 1], ['join', 'c09']],                // 9장 대극장 응축기실 · 구미호 베스파 합류 및 제2막 완결
  };
  // 장이 끝나는 시각(맵의 하루 칸) — 적지 않은 장은 저녁
  M._chapterSlot = { ch04: '낮' };
  // 필드 HUD 「다음 목적지」 한 줄 — 위에서부터 처음 맞는 것(장 도중 chMid_ 목표가 최우선, 끝나면 잠자리 안내)
  M._storyGoals = [
    ['chMid_ch09', '오페라 극장 「벨벳 기어」 무대 안쪽 — 전열의 베스파 결전 제압'],
    ['chMid_ch08', '벨몬트 공작저 지하 보일러실 — 비가역의 엔트로 결전 제압'],
    ['chMid_ch07', '제3구역 상회가 살롱 화로 — 열원의 칼로리 결전 제압'],
    ['chMid_ch06', '강철 성채 북측 망루 최상층 — 굽힘의 필리아 결전 제압'],
    ['chMid_ch05', '강철 성채 병영 지하 연병장 — 비틀림의 토르카 결전 제압'],
    ['chMid_ch04', '강철 성채 용광로 결계실 — 응력의 테사 결전 제압'],
    ['chMid_ch03 !engraved:speed-accel', '귀족가 비탈길 동쪽 파손된 이정표에서 「등가속도 운동」 각인'],
    ['chMid_ch03 !engraved:graph-slope', '분수대 앞 떨어진 주행기록계에서 「그래프 기울기」 실습·각인'],
    ['chMid_ch03 !engraved:graph-area', '대로 중앙 스키드 마크에서 「그래프 넓이」 실습·각인'],
    ['chMid_ch03 !engraved:newton-law', '서쪽 가로수 강철 와이어 앵커에서 「뉴턴 제2법칙」 각인'],
    ['chMid_ch03', '귀족가 대로 서쪽 끝 — 폭주 증기 마차 제동선(보스) 진압'],
    ['chMid_ch02 !engraved:mass-weight', '성벽 보수 현장 입구 계량대에서 「질량과 무게」 각인'],
    ['chMid_ch02 !engraved:force-resolve', '성벽 비계 인양 밧줄에서 「힘의 분해」 각인'],
    ['chMid_ch02 !engraved:friction', '진흙 하역장 수레에서 「마찰력」 관찰·각인'],
    ['chMid_ch02 !engraved:moment', '강철 지렛대 시험대에서 「모멘트」 실습·각인'],
    ['chMid_ch02 !engraved:equilibrium', '현무암 거석 앞 받침돌 자리에서 「평형」 각인'],
    ['chMid_ch02', '성벽 보수 현장 동쪽 끝 — 현무암 거석 지렛대 평형 돌파'],
    ['chMid_ch01 !engraved:unit-prefix', '길드 앞 각인대(왼편)에서 「SI 접두어」 각인 → 수문 배수로 진압'],
    ['chMid_ch01 !engraved:unit-convert', '동쪽 시장 좌판 검수대에서 「단위 환산」 관찰·각인 → 수문 배수로 진압'],
    ['chMid_ch01 !engraved:circle', '길드 거리 동쪽 끝 측정대에서 「원의 단면적」 각인 → 수문 배수로 진입'],
    ['chMid_ch01 !engraved:algebra-move', '수문 배수로 상단 배관 명판에서 「식 변형(이항)」 각인'],
    ['chMid_ch01 !engraved:proportion', '수문 배수로 중앙 배관 지지대에서 「비례·반비례」 각인'],
    ['chMid_ch01 !engraved:angle-rad', '수문 배수로 안쪽 수차 회전계에서 「회전수·각속도」 각인'],
    ['chMid_ch01', '수문 배수로 끝 배관실 — 폭주하는 감압 수차 보스 진압'],
    ['chDone_ch09', ''],
    ['chDone_ch08', '다락방 침대에서 쉬기 — 내일은 대극장 「벨벳 기어」 응축기실로'],
    ['chDone_ch07', '다락방 침대에서 쉬기 — 내일은 벨몬트 공작저 긴급 보일러 점검'],
    ['chDone_ch06', '다락방 침대에서 쉬기 — 내일은 제3구역 빅토리아 부인의 살롱으로'],
    ['chDone_ch05', '다락방 침대에서 쉬기 — 내일은 성채 북측 망루 보강 현장으로'],
    ['chDone_ch04', ''],
    ['chDone_ch03', '다락방 침대에서 쉬기 — 날이 밝으면 레오나의 부대와 강철 광산 성채로'],
    ['chDone_ch02', '다락방 침대에서 쉬기 — 내일은 길드 정식 F랭크 승급 심사'],
    ['chDone_ch01', '다락방 침대에서 쉬기 — 내일은 제2구역 외벽 공사장'],
    ['chDone_ch00', '다락방 침대에서 쉬기 — 내일 아침은 하층 시장 거리부터'],
  ];
})();
