'use strict';
// 몬무스 전투 일러스트 조립기 — 모든 몬스터(잡몹·네임드·보스)는 몬무스 스탠딩(assets/st_<종족>_<상태>.webp)으로 무대에 선다.
//  - 상태 3단계(tear): 0 = 과충전·완전 무장(overcharge/armor) → 1 = 의상 반파·해방(tamed/dmg) → 2 = 완전 탈의·전라(nude)
//  - 아직 생성 중인 종족·단계 파일이 있으면 data-fb 폴백 체인을 따라 이미 생성된 몬무스 스탠딩으로 자연스럽게 표시한다.
const MonsterArt=(()=>{
const KIN={
 '재료역학':{body:['#5d6f8a','#2e3a4f'],glow:'#7fd4ff',name:'아이언 슬라임걸'},
 '기계열역학':{body:['#c2562a','#5a1d0e'],glow:'#ffcf5a',name:'살라만더 걸'},
 '기계유체역학':{body:['#2a87b8','#0d3550'],glow:'#8ff3ff',name:'운디네 슬라임걸'},
 '기계재료 및 유압기기':{body:['#7b5cc4','#2c1d55'],glow:'#e3b8ff',name:'크리스탈 아라크네'},
 '기계제작법 및 기계동력학':{body:['#a8742e','#4a2f0e'],glow:'#ffd98a',name:'태엽 오토마타 걸'},
 '기계설계':{body:['#8f9a3a','#3a4012'],glow:'#f2ff8a',name:'썬더 라이주걸'},
 '기초':{body:['#4fa37a','#174a33'],glow:'#b8ffd9',name:'넘버 픽시'},
};
const st3=id=>[`st_${id}_overcharge`,`st_${id}_tamed`,`st_${id}_nude`];
const cut2=id=>[`cut_strip_${id}_t1`,`cut_strip_${id}_t2`];
const SPECIES={
 // 하급 잡몹 몬무스 13종 (문제 유형·속성별 배정)
 npixie:    {id:'npixie',name:'넘버 픽시',px:'npixie',elem:'rul',tier:'mob',stages:st3('npixie'),cuts:cut2('npixie')},
 mimic:     {id:'mimic',name:'미믹 페어리',px:'mimic',elem:'rul',tier:'mob',stages:st3('mimic'),cuts:cut2('mimic')},
 m_sylph:   {id:'m_sylph',name:'실프 픽시',px:'m_sylph',elem:'wind',tier:'mob',stages:st3('m_sylph'),cuts:cut2('m_sylph')},
 islime:    {id:'islime',name:'아이언 슬라임걸',px:'islime',elem:'steel',tier:'mob',stages:st3('islime'),cuts:cut2('islime')},
 m_larmor:  {id:'m_larmor',name:'리빙아머 걸',px:'m_larmor',elem:'steel',tier:'mob',stages:st3('m_larmor'),cuts:cut2('m_larmor')},
 salamander:{id:'salamander',name:'살라만더 걸',px:'salamander',elem:'fire',tier:'mob',stages:st3('salamander'),cuts:cut2('salamander')},
 m_imp:     {id:'m_imp',name:'파이어 임프걸',px:'m_imp',elem:'fire',tier:'mob',stages:st3('m_imp'),cuts:cut2('m_imp')},
 undine:    {id:'undine',name:'운디네 슬라임걸',px:'undine',elem:'water',tier:'mob',stages:st3('undine'),cuts:cut2('undine')},
 m_alraune: {id:'m_alraune',name:'오일 알라우네걸',px:'m_alraune',elem:'water',tier:'mob',stages:st3('m_alraune'),cuts:cut2('m_alraune')},
 arachne:   {id:'arachne',name:'크리스탈 아라크네',px:'arachne',elem:'crystal',tier:'mob',stages:st3('arachne'),cuts:cut2('arachne')},
 automata:  {id:'automata',name:'태엽 오토마타 걸',px:'automata',elem:'forge',tier:'mob',stages:st3('automata'),cuts:cut2('automata')},
 harpy:     {id:'harpy',name:'스톰 하피걸',px:'harpy',elem:'wind',tier:'mob',stages:st3('harpy'),cuts:cut2('harpy')},
 raiju:     {id:'raiju',name:'썬더 라이주걸',px:'raiju',elem:'thunder',tier:'mob',stages:st3('raiju'),cuts:cut2('raiju')},
 // 5단 분해 기출 중보스 몬무스 8종 (속성별 수문장)
 b_sphinx:   {id:'b_sphinx',name:'스핑크스 걸',px:'b_sphinx',elem:'rul',tier:'boss',stages:st3('b_sphinx'),cuts:cut2('b_sphinx')},
 b_minotaur: {id:'b_minotaur',name:'미노타우로스 걸',px:'b_minotaur',elem:'steel',tier:'boss',stages:st3('b_minotaur'),cuts:cut2('b_minotaur')},
 b_cerberus: {id:'b_cerberus',name:'케르베로스 걸',px:'b_cerberus',elem:'fire',tier:'boss',stages:st3('b_cerberus'),cuts:cut2('b_cerberus')},
 b_scylla:   {id:'b_scylla',name:'스킬라 걸',px:'b_scylla',elem:'water',tier:'boss',stages:st3('b_scylla'),cuts:cut2('b_scylla')},
 b_basilisk: {id:'b_basilisk',name:'바실리스크 라미아',px:'b_basilisk',elem:'crystal',tier:'boss',stages:st3('b_basilisk'),cuts:cut2('b_basilisk')},
 b_oni:      {id:'b_oni',name:'용광로 오니걸',px:'b_oni',elem:'forge',tier:'boss',stages:st3('b_oni'),cuts:cut2('b_oni')},
 b_manticore:{id:'b_manticore',name:'맨티코어 걸',px:'b_manticore',elem:'wind',tier:'boss',stages:st3('b_manticore'),cuts:cut2('b_manticore')},
 b_centaur:  {id:'b_centaur',name:'기갑 센타우로스 걸',px:'b_centaur',elem:'thunder',tier:'boss',stages:st3('b_centaur'),cuts:cut2('b_centaur')},
 tessa:      {id:'tessa',name:'응력의 테사',px:'tessa',elem:'steel',tier:'named',stages:['st_tessa_armor','st_tessa_dmg','st_tessa_nude']},
};
const BY_ELEM={rul:'npixie',steel:'islime',fire:'salamander',water:'undine',crystal:'arachne',forge:'automata',wind:'harpy',thunder:'raiju'};
const BOSS_BY_ELEM={rul:'b_sphinx',steel:'b_minotaur',fire:'b_cerberus',water:'b_scylla',crystal:'b_basilisk',forge:'b_oni',wind:'b_manticore',thunder:'b_centaur'};
const MIMIC_CONCEPTS=new Set(['algebra-move','fraction','power-root','proportion','log-exp','graph-slope','graph-area','calculator','dimension']);
const LARMOR_CONCEPTS=new Set(['force-vector','stress-strain-diagram','section','beam-reaction','sfd-bmd','combined-stress','buckling']);
const IMP_CONCEPTS=new Set(['thermo-system','second-law','entropy','thermo-relations','refrigeration']);
const ALRAUNE_CONCEPTS=new Set(['pascal','hydraulic-fluid','hyd-pump','hyd-valve','actuator','hyd-accessory','hyd-circuit']);
const SYLPH_CONCEPTS=new Set(['speed-accel','newton-law','kinematics','circular-motion']);

function kin(subj){return KIN[subj]||KIN['기초'];}
function speciesOf(key,{elem,concept,tier='mob'}={}){
 if(SPECIES[key])return SPECIES[key];
 if(tier==='boss')return SPECIES[BOSS_BY_ELEM[elem]||'b_sphinx']||SPECIES.b_sphinx;
 if(elem==='rul'&&MIMIC_CONCEPTS.has(concept))return SPECIES.mimic;
 if(elem==='steel'&&LARMOR_CONCEPTS.has(concept))return SPECIES.m_larmor;
 if(elem==='fire'&&IMP_CONCEPTS.has(concept))return SPECIES.m_imp;
 if(elem==='water'&&ALRAUNE_CONCEPTS.has(concept))return SPECIES.m_alraune;
 if(elem==='wind'&&SYLPH_CONCEPTS.has(concept))return SPECIES.m_sylph;
 return SPECIES[BY_ELEM[elem]||'npixie']||SPECIES.npixie;
}
function fb(img){
 const list=(img.dataset.fb||'').split('|').filter(Boolean);
 if(!list.length){img.onerror=null;return;}
 const next=list.shift();img.dataset.fb=list.join('|');
 img.classList.toggle('is-st',next.startsWith('st_'));
 img.src=typeof asset==='function'?asset(next+'.webp'):`assets/${next}.webp`;
}
function svg(key,{subj,elem,concept,tier='mob',hurt=0,tear=0}={}){
 const sp=speciesOf(key,{elem,concept,tier}),t=Math.max(0,Math.min(2,tear|0));
 const want=sp.stages[t]||sp.stages[0];
 const chain=[...new Set([sp.stages[Math.min(1,t)],sp.stages[0],t>=1?'st_npixie_tamed':'st_npixie_overcharge','st_npixie_overcharge'])].filter(x=>x&&x!==want);
 const src=typeof asset==='function'?asset(want+'.webp'):`assets/${want}.webp`;
 return `<img class="ma ma-girl ${tier} t${t}${hurt?' hurt':''}" src="${esc(src)}" alt="${esc(sp.name)}" data-fb="${esc(chain.join('|'))}" onerror="MonsterArt.fb(this)">`;
}
return {svg,kin,KIN,SPECIES,BOSS_BY_ELEM,speciesOf,fb};
})();
