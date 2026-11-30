// 개념 목록과 선수 관계(docs/학습-설계.md §3). 한 개념 = 계단 6단(느끼기 → 말로 이해 → 식 읽기 → 연습 → 분해 기출 → 실전 기출)을 밟는 단위.
//  id   : 영문 소문자-하이픈. 연습 문제(data/drills.js)의 unit, 판서(data/core-notes)의 match가 이 id를 쓴다.
//  part : 이야기에서 처음 배우는 마디(0부 = 0-1~0-7, 1부 = 과목 번호-마디). 아직 대본이 없는 마디도 미리 적어 둔다.
//  subj : 기초 / 재료역학 / 기계열역학 / 기계유체역학 / 기계재료 및 유압기기 / 기계제작법 및 기계동력학
//  pre  : 이 개념을 배우기 전에 알아야 하는 개념 id. 점검 도구가 없는 id·순환을 잡는다.
//  s    : (1부만) 기사 기출의 과목 번호. 실전 기출(계단 6단)은 이 과목에서 고른다.
window.CONCEPTS=[
// ── 0부 「공구 다루기」 — 수학·물리 기초
{id:'unit-si',name:'기본 단위(m·kg·s·N)',part:'0-1',subj:'기초',pre:[]},
{id:'unit-prefix',name:'SI 접두어(k·M·G·m·μ)',part:'0-1',subj:'기초',pre:['unit-si']},
{id:'unit-convert',name:'단위 환산(길이·넓이·부피)',part:'0-1',subj:'기초',pre:['unit-prefix']},
{id:'pow10',name:'10의 거듭제곱',part:'0-1',subj:'기초',pre:['unit-prefix']},
{id:'algebra-move',name:'식 변형(이항)',part:'0-2',subj:'기초',pre:[]},
{id:'fraction',name:'분수식',part:'0-2',subj:'기초',pre:['algebra-move']},
{id:'proportion',name:'비례·반비례',part:'0-2',subj:'기초',pre:['fraction']},
{id:'power-root',name:'제곱·제곱근',part:'0-2',subj:'기초',pre:['pow10']},
{id:'circle',name:'원의 넓이와 π',part:'0-3',subj:'기초',pre:['power-root','unit-convert']},
{id:'volume',name:'원기둥의 부피',part:'0-3',subj:'기초',pre:['circle']},
{id:'trig',name:'삼각비(30°·45°·60°)',part:'0-3',subj:'기초',pre:['fraction']},
{id:'force-vector',name:'힘과 벡터',part:'0-4',subj:'기초',pre:['unit-si']},
{id:'force-resolve',name:'힘의 분해·합성',part:'0-4',subj:'기초',pre:['force-vector','trig']},
{id:'mass-weight',name:'질량과 무게(kg과 N)',part:'0-4',subj:'기초',pre:['unit-si']},
{id:'moment',name:'모멘트(지렛대)',part:'0-5',subj:'기초',pre:['force-vector']},
{id:'equilibrium',name:'평형(ΣF = 0, ΣM = 0)',part:'0-5',subj:'기초',pre:['moment','force-resolve']},
{id:'work-energy',name:'일과 에너지(J)',part:'0-6',subj:'기초',pre:['force-vector']},
{id:'power',name:'동력(W)',part:'0-6',subj:'기초',pre:['work-energy']},
{id:'pressure',name:'압력(Pa)',part:'0-6',subj:'기초',pre:['unit-convert','mass-weight']},
{id:'temperature',name:'온도와 열(K·℃)',part:'0-6',subj:'기초',pre:['unit-si']},
{id:'graph-slope',name:'그래프의 기울기',part:'0-7',subj:'기초',pre:['proportion']},
{id:'graph-area',name:'그래프의 넓이',part:'0-7',subj:'기초',pre:['graph-slope']},
{id:'calculator',name:'공학용 계산기',part:'0-7',subj:'기초',pre:['pow10','trig']},

// ── 1부 · 재료역학(골격)
{id:'stress',name:'응력',part:'1-1',subj:'재료역학',s:1,pre:['pressure','circle']},
{id:'strain',name:'변형률',part:'1-1',subj:'재료역학',s:1,pre:['fraction']},
{id:'hooke',name:'후크 법칙·탄성계수',part:'1-1',subj:'재료역학',s:1,pre:['stress','strain']},
{id:'poisson',name:'푸아송비',part:'1-1',subj:'재료역학',s:1,pre:['hooke']},
{id:'thermal-stress',name:'열응력',part:'1-2',subj:'재료역학',s:1,pre:['hooke','temperature']},
{id:'section',name:'단면의 성질(I·Z·Ip)',part:'1-2',subj:'재료역학',s:1,pre:['circle','power-root']},
{id:'torsion',name:'비틀림',part:'1-2',subj:'재료역학',s:1,pre:['section','moment']},
{id:'beam-reaction',name:'보의 반력',part:'1-3',subj:'재료역학',s:1,pre:['equilibrium']},
{id:'sfd-bmd',name:'전단력·굽힘모멘트 선도',part:'1-3',subj:'재료역학',s:1,pre:['beam-reaction','graph-area']},
{id:'bending-stress',name:'굽힘응력',part:'1-3',subj:'재료역학',s:1,pre:['sfd-bmd','section']},
{id:'deflection',name:'처짐',part:'1-3',subj:'재료역학',s:1,pre:['bending-stress','hooke']},
{id:'combined-stress',name:'조합응력·모어원',part:'1-4',subj:'재료역학',s:1,pre:['bending-stress','torsion','trig']},
{id:'buckling',name:'좌굴',part:'1-4',subj:'재료역학',s:1,pre:['section','hooke']},

// ── 1부 · 기계열역학(심장)
{id:'thermo-system',name:'계와 상태량',part:'2-1',subj:'기계열역학',s:2,pre:['pressure','temperature']},
{id:'work-heat',name:'일과 열',part:'2-1',subj:'기계열역학',s:2,pre:['thermo-system','work-energy','graph-area']},
{id:'first-law',name:'열역학 1법칙',part:'2-1',subj:'기계열역학',s:2,pre:['work-heat']},
{id:'ideal-gas',name:'이상기체(PV = mRT, cp·cv·k)',part:'2-2',subj:'기계열역학',s:2,pre:['first-law']},
{id:'gas-process',name:'4가지 상태 변화',part:'2-2',subj:'기계열역학',s:2,pre:['ideal-gas']},
{id:'second-law',name:'2법칙·카르노',part:'2-3',subj:'기계열역학',s:2,pre:['first-law']},
{id:'entropy',name:'엔트로피',part:'2-3',subj:'기계열역학',s:2,pre:['second-law']},
{id:'gas-cycle',name:'가스 사이클(오토·디젤·사바테·브레이턴)',part:'2-4',subj:'기계열역학',s:2,pre:['gas-process','second-law']},
{id:'steam',name:'증기(건도)·랭킨 사이클',part:'2-4',subj:'기계열역학',s:2,pre:['entropy']},
{id:'refrigeration',name:'냉동 사이클·COP',part:'2-4',subj:'기계열역학',s:2,pre:['steam']},

// ── 1부 · 기계유체역학(혈관)
{id:'density',name:'밀도·비중·비중량',part:'3-1',subj:'기계유체역학',s:3,pre:['mass-weight','volume']},
{id:'hydrostatic',name:'정수압·액주계',part:'3-1',subj:'기계유체역학',s:3,pre:['density','pressure']},
{id:'buoyancy',name:'부력',part:'3-1',subj:'기계유체역학',s:3,pre:['hydrostatic']},
{id:'continuity',name:'연속 방정식',part:'3-2',subj:'기계유체역학',s:3,pre:['circle','density']},
{id:'bernoulli',name:'베르누이 방정식',part:'3-2',subj:'기계유체역학',s:3,pre:['continuity','work-energy','hydrostatic']},
{id:'momentum',name:'운동량(분류의 힘)',part:'3-2',subj:'기계유체역학',s:3,pre:['continuity']},
{id:'viscosity',name:'점성·레이놀즈수',part:'3-3',subj:'기계유체역학',s:3,pre:['density']},
{id:'pipe-loss',name:'관마찰 손실',part:'3-3',subj:'기계유체역학',s:3,pre:['viscosity','bernoulli']},
{id:'similarity',name:'차원해석·상사',part:'3-3',subj:'기계유체역학',s:3,pre:['viscosity','unit-si']},

// ── 1부 · 기계재료 및 유압기기(피부·근육) — 계산보다 개념 식별 위주
{id:'crystal',name:'결정구조',part:'4-1',subj:'기계재료 및 유압기기',s:4,pre:[]},
{id:'fe-c',name:'철-탄소 상태도',part:'4-1',subj:'기계재료 및 유압기기',s:4,pre:['crystal','temperature']},
{id:'heat-treat',name:'열처리',part:'4-1',subj:'기계재료 및 유압기기',s:4,pre:['fe-c']},
{id:'alloy',name:'합금강·비철·비금속',part:'4-2',subj:'기계재료 및 유압기기',s:4,pre:['fe-c']},
{id:'material-test',name:'재료시험',part:'4-2',subj:'기계재료 및 유압기기',s:4,pre:['stress']},
{id:'pascal',name:'파스칼 원리',part:'4-3',subj:'기계재료 및 유압기기',s:4,pre:['pressure']},
{id:'pump',name:'유압 펌프',part:'4-3',subj:'기계재료 및 유압기기',s:4,pre:['pascal','power']},
{id:'valve',name:'유압 밸브',part:'4-3',subj:'기계재료 및 유압기기',s:4,pre:['pascal']},
{id:'actuator',name:'액추에이터',part:'4-3',subj:'기계재료 및 유압기기',s:4,pre:['pascal']},
{id:'circuit',name:'유압 회로·기호',part:'4-3',subj:'기계재료 및 유압기기',s:4,pre:['pump','valve','actuator']},

// ── 1부 · 기계제작법 및 기계동력학(손끝·걸음)
{id:'casting',name:'주조',part:'5-1',subj:'기계제작법 및 기계동력학',s:5,pre:[]},
{id:'forming',name:'소성가공',part:'5-1',subj:'기계제작법 및 기계동력학',s:5,pre:['stress']},
{id:'welding',name:'용접',part:'5-1',subj:'기계제작법 및 기계동력학',s:5,pre:[]},
{id:'cutting',name:'절삭(V = πDN/1000)',part:'5-2',subj:'기계제작법 및 기계동력학',s:5,pre:['circle','unit-convert']},
{id:'measuring',name:'측정',part:'5-2',subj:'기계제작법 및 기계동력학',s:5,pre:['unit-prefix']},
{id:'kinematics',name:'속도·가속도',part:'5-3',subj:'기계제작법 및 기계동력학',s:5,pre:['graph-slope']},
{id:'newton',name:'뉴턴 법칙',part:'5-3',subj:'기계제작법 및 기계동력학',s:5,pre:['kinematics','mass-weight']},
{id:'energy-momentum',name:'일·에너지·운동량',part:'5-3',subj:'기계제작법 및 기계동력학',s:5,pre:['newton','work-energy']},
{id:'rotation',name:'회전 운동',part:'5-4',subj:'기계제작법 및 기계동력학',s:5,pre:['energy-momentum','moment']},
{id:'vibration',name:'진동(ω = √(k/m))',part:'5-4',subj:'기계제작법 및 기계동력학',s:5,pre:['newton','power-root']},
];

// 마디 이름(장 제목과 맞춘다). 연습 문제 로비·공학 노트가 쓴다.
window.PARTS={
'0-1':'단위와 접두어','0-2':'식 정리와 비례','0-3':'원과 삼각비','0-4':'힘과 벡터','0-5':'지렛대와 평형','0-6':'일·에너지·압력·온도','0-7':'그래프와 계산기',
'1-1':'응력과 변형률','1-2':'열응력·단면·비틀림','1-3':'보','1-4':'조합응력과 좌굴',
'2-1':'1법칙','2-2':'이상기체','2-3':'2법칙과 엔트로피','2-4':'사이클',
'3-1':'유체 정역학','3-2':'흐름의 방정식','3-3':'점성과 손실',
'4-1':'철과 열처리','4-2':'합금과 시험','4-3':'유압기기',
'5-1':'주조·소성·용접','5-2':'절삭과 측정','5-3':'운동과 힘','5-4':'회전과 진동',
};
