'use strict';
// 율령의 힘 · 빠른 이동 포탈(메트로바니아식 진행, 2026.12.03 — docs/엔진-설계.md §12, 데이터 data/powers.js).
//  · 힘: 율령이 파티에 들어오면(계약) 그 율령의 힘을 쓸 수 있다(플래그 pow_<id>로도). 조건 글 'power:id'.
//  · 방해물(맵 gates): 힘이 있으면 Z로 치운다 → G.opened['맵:id'] — 한번 치운 방해물은 다시 서지 않는다.
//  · 포탈(이벤트 kind 'portal' 또는 명령 ['portal']): 처음 만지면 공명(G.portals에 기록), 공명한 포탈끼리 오간다.
const Powers=(()=>{
const D=()=>window.POWERS||{};
const G=()=>RPG.state();
function has(id){const g=G(),p=D()[id];if(!g||!p)return false;if(g.flags?.['pow_'+id])return true;if(typeof RPG!=='undefined'&&RPG.unlocked&&!RPG.unlocked('powers'))return false;return !!(p.from&&g.party?.members?.[p.from]);}
function list(){return Object.entries(D()).filter(([id])=>has(id)).map(([id,p])=>({id,...p}));}
function from(memberId){return Object.entries(D()).filter(([,p])=>p.from===memberId).map(([id,p])=>({id,...p}));}
// 방해물
const gkey=(mapId,g)=>mapId+':'+g.id;
function opened(mapId,g){return !!G()?.opened?.[gkey(mapId,g)];}
function open(mapId,g){const s=G();(s.opened||(s.opened={}))[gkey(mapId,g)]=1;}
const LOOK_NOTE={crack:'금이 간 벽이다. 한 점에 힘을 모으면 부서질 것 같은데…',valve:'녹슬어 굳은 밸브 핸들이다. 맨손으로는 꿈쩍도 하지 않는다.',
 ice:'두껍게 얼어붙어 있다. 열을 가하면 풀릴 것 같다.',water:'깊은 물이다. 이대로 들어가면 가라앉는다.',seal:'낯선 술식이 걸린 봉인이다.',
 heat:'뜨거운 증기가 쉬지 않고 뿜어 나온다. 이대로 들어가면 데고 만다.',press:'무거운 압착문이다. 사람 힘으로는 한 치도 안 들린다.',
 gear:'톱니가 촘촘히 맞물린 자물쇠다. 맞물림을 정확히 읽어야 풀릴 것 같다.',bell:'수정처럼 맑은 벽이 낮게 웅웅 울린다. 같은 소리로 흔들면…?',arc:'방전되어 멈춘 장치다. 전기가 흐르면 움직일 것 같다.'};
const lookOf=g=>g.look||D()[g.need]?.look||'seal';
function note(g){return g.note||LOOK_NOTE[lookOf(g)]||'지금은 지나갈 수 없다.';}
// 방해물 앞에서 Z: 힘이 있으면 치우고 true, 없으면 힌트만 — fx(p)가 있으면 치운 직후 그것(무너짐 연출)을 기다린 뒤 대사
async function tryGate(mapId,g,fx){
 const p=D()[g.need];
 if(!has(g.need)||!RPG.test(g.cond)){SFX.play('wrong');await RPG.msg('',note(g));return false;}
 const who=p?.from?Party.def(p.from).name:'';
 SFX.play('vb_hit');open(mapId,g);
 if(fx)await fx(p);   // 무너짐 연출(side.js — 빛 균열·파편, 연출 에셋 설계 §4 F)
 await RPG.msg(who,g.say||`「${p?.name||g.need}」!`);
 if(g.run)await RPG.run(g.run,{id:gkey(mapId,g)});
 return true;}
// 합류 때 알림: 그 율령이 주는 힘
async function announce(memberId){for(const p of from(memberId)){if(typeof TransFX!=='undefined'&&TransFX.power)await TransFX.power({kind:p.kind,el:Party.def(memberId)?.elem,name:p.name,desc:p.desc,key:p.key,icon:p.icon});else SFX.play('card');await RPG.msg('',`율령의 힘 「${p.name}」을(를) 쓸 수 있게 되었다! — ${p.desc}${p.key?` (${p.key})`:''}`);}}
// 포탈
async function portal(ev){
 const s=G(),mapId=s.map,key=mapId+':'+(ev?.id||'portal');s.portals=s.portals||{};
 const name=ev?.name||((window.MAPS||{})[mapId]?.name)||'포탈';
 if(!s.portals[key]){s.portals[key]={map:mapId,x:ev?.x??s.x,y:ev?.y??null,name};SFX.play('clear');await RPG.msg('',`포탈 「${name}」과(와) 공명했다. 이제 공명한 포탈끼리 오갈 수 있다.`);}
 const others=Object.entries(s.portals).filter(([k])=>k!==key);
 if(!others.length){await RPG.msg('','아직 공명한 다른 포탈이 없다. 다른 마을의 포탈을 찾아 만지면 이어진다.');return;}
 const k=await RPG.choice([...others.map(([,p])=>p.name),'그만두기'],'','어느 포탈로 건너갈까?');
 if(k<0||k>=others.length)return;
 const p=others[k][1],m=(window.MAPS||{})[p.map];if(!m){toast('맵이 없어요: '+p.map);return;}
 SFX.play('confirm');
 // 소용돌이가 화면을 덮은 뒤 맵을 바꾸고, 새 맵 위로 걷힌다(연출 에셋 설계 §4 G)
 const pf=typeof TransFX!=='undefined'&&TransFX.portal?await TransFX.portal({el:ev?.el}):null;
 Field.go(p.map,p.x,p.y??(m.side?(m.ground??m.h-1):p.y),'right');pf?.out();return 'moved';}
return {has,list,from,opened,open,tryGate,note,lookOf,announce,portal};
})();
