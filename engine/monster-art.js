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
const SPECIES={
 npixie:{id:'npixie',name:'넘버 픽시',px:'npixie',stages:['st_npixie_overcharge','st_npixie_tamed','st_npixie_nude']},
 mimic:{id:'mimic',name:'미믹 페어리',px:'mimic',stages:['st_mimic_overcharge','st_mimic_tamed','st_mimic_nude']},
 islime:{id:'islime',name:'아이언 슬라임걸',px:'islime',stages:['st_islime_overcharge','st_islime_tamed','st_islime_nude']},
 tessa:{id:'tessa',name:'응력의 테사',px:'tessa',stages:['st_tessa_armor','st_tessa_dmg','st_tessa_nude']},
 salamander:{id:'salamander',name:'살라만더 걸',px:'salamander',stages:['st_salamander_overcharge','st_salamander_tamed','st_salamander_nude']},
 undine:{id:'undine',name:'운디네 슬라임걸',px:'undine',stages:['st_undine_overcharge','st_undine_tamed','st_undine_nude']},
 arachne:{id:'arachne',name:'크리스탈 아라크네',px:'arachne',stages:['st_arachne_overcharge','st_arachne_tamed','st_arachne_nude']},
 automata:{id:'automata',name:'태엽 오토마타 걸',px:'automata',stages:['st_automata_overcharge','st_automata_tamed','st_automata_nude']},
 harpy:{id:'harpy',name:'스톰 하피걸',px:'harpy',stages:['st_harpy_overcharge','st_harpy_tamed','st_harpy_nude']},
 raiju:{id:'raiju',name:'썬더 라이주걸',px:'raiju',stages:['st_raiju_overcharge','st_raiju_tamed','st_raiju_nude']},
};
const BY_ELEM={rul:'npixie',steel:'islime',fire:'salamander',water:'undine',crystal:'arachne',forge:'automata',wind:'harpy',thunder:'raiju'};
const MIMIC_CONCEPTS=new Set(['algebra-move','fraction','proportion','friction','moment','equilibrium','centroid','work-energy','power','speed-accel','newton-law','calculator']);

function kin(subj){return KIN[subj]||KIN['기초'];}
function speciesOf(key,{elem,concept,tier='mob'}={}){
 if(key==='2024-1-1'||(elem==='steel'&&tier==='boss'))return SPECIES.tessa;
 if(elem==='rul'&&MIMIC_CONCEPTS.has(concept))return SPECIES.mimic;
 return SPECIES[BY_ELEM[elem]||'npixie']||SPECIES.npixie;
}
function fb(img){
 const list=(img.dataset.fb||'').split('|').filter(Boolean);
 if(!list.length){img.onerror=null;return;}
 const next=list.shift();img.dataset.fb=list.join('|');
 img.src=typeof asset==='function'?asset(next+'.webp'):`assets/${next}.webp`;
}
function svg(key,{subj,elem,concept,tier='mob',hurt=0,tear=0}={}){
 const sp=speciesOf(key,{elem,concept,tier}),t=Math.max(0,Math.min(2,tear|0));
 const want=sp.stages[t]||sp.stages[0];
 const chain=[...new Set([sp.stages[Math.min(1,t)],sp.stages[0],t>=1?'st_npixie_tamed':'st_npixie_overcharge','st_npixie_overcharge'])].filter(x=>x&&x!==want);
 const src=typeof asset==='function'?asset(want+'.webp'):`assets/${want}.webp`;
 return `<img class="ma ma-girl ${tier} t${t}${hurt?' hurt':''}" src="${esc(src)}" alt="${esc(sp.name)}" data-fb="${esc(chain.join('|'))}" onerror="MonsterArt.fb(this)">`;
}
return {svg,kin,KIN,SPECIES,speciesOf,fb};
})();
