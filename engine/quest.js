'use strict';
// 의뢰(퀘스트) 엔진 — 받기 → 목표 추적 → 보고 → 보상 → 연작. 데이터 형식은 data/quests.js 머리말. 이야기 의뢰는 스토리 뒤.
//  진행 상태 G.qs[id] = {st:'active'|'done', base:{hunt:{개념:받을 때 수}}, at:받은 날, rd:목표 달성 알림을 띄웠는지}
//  끝낸 의뢰는 G.quests[id] = 1 도 세운다(조건 글 'quest:id'와 옛 ['quest', id] 명령이 그대로 읽는다).
//  맵 명령: ['offer', id](의뢰인 — 연작을 따라가며 받기·독촉·보고를 알아서) · ['report', id](보고만) · ['qboard', 게시판](게시판: 받을 것 + 보고할 것)
//  조건 글: 'qactive:id'(받아서 하는 중) · 'qready:id'(목표를 다 채워 보고만 남음) · 'quest:id'(끝냄)
//  필드 HUD에 추적 중인 의뢰 한 건(G.qtrack, 없으면 가장 먼저 받은 것), 메뉴 「의뢰」 탭에서 고른다.
const Quest=(()=>{
const G=()=>RPG.state(),Q=()=>window.QUESTS||{};
const def=id=>Q()[id];
const qs=()=>{const g=G();return g.qs||(g.qs={});};
const st=id=>qs()[id]?.st||(G()?.quests?.[id]?'done':null);
const cname=c=>(window.CONCEPTS||[]).find(x=>x.id===c)?.name||c;
const iname=id=>(window.EQUIP||{})[id]?.name||id;
// ── 목표 하나의 진행: {label, cur, need, ok}
function goal(id,o){const g=G(),s=qs()[id]||{};let cur=0,need=1,label='';
 switch(o.t){
  case 'hunt':need=o.n||1;cur=Math.max(0,(g.hunt?.[o.c]||0)-(s.base?.hunt?.[o.c]||0));label=`${cname(o.c)} 무리 쓰러뜨리기`;break;
  case 'lab':cur=records.lab?.[o.c]?.done?1:0;label=`현장 장치 — ${cname(o.c)}`;break;
  case 'observe':cur=records.observe?.[o.c]?1:0;label=`현장 관찰 — ${cname(o.c)}`;break;
  case 'engraved':cur=typeof Engrave!=='undefined'&&Engrave.done(o.c)?1:0;label=`각인 — ${cname(o.c)}`;break;
  case 'beat':cur=g.defeated?.[o.k]?1:0;label='표적 쓰러뜨리기';break;
  case 'item':need=o.n||1;cur=Math.min(need,g.items?.[o.id]||0);label=`「${iname(o.id)}」${o.take?' 가져오기':' 가지고 있기'}`;break;
  case 'money':need=o.n||0;cur=Math.min(need,g.money||0);label=`은화 ${need}닢${o.take?' 내기':' 모으기'}`;break;
  case 'dungeon':cur=RPG.flag('dg_'+String(o.id).replace(/\W/g,'_'))?1:0;label=`${(window.DUNGEONS||{})[o.id]?.name||o.id} 끝까지`;break;
  case 'flag':need=o.n||1;cur=Math.min(need,RPG.flag(o.f));break;
  case 'cond':cur=RPG.test(o.cond)?1:0;break;
 }
 return {label:o.label||label||'목표',cur:Math.min(cur,need),need,ok:cur>=need};}
const goals=id=>(def(id)?.goals||[]).map(o=>goal(id,o));
const ready=id=>st(id)==='active'&&goals(id).every(x=>x.ok);
const canTake=id=>!!def(id)&&!st(id)&&RPG.test(def(id).cond);
const active=()=>Object.keys(qs()).filter(id=>qs()[id].st==='active'&&def(id));
const done=()=>Object.keys(Q()).filter(id=>st(id)==='done');
// 보상 미리보기: reward 글이 없으면 rewards 명령에서
function rewardText(id){const D=def(id);if(D.reward)return D.reward;
 return (D.rewards||[]).map(([op,...a])=>op==='money'?`은화 ${a[0]}닢`:op==='item'?`「${iname(a[0])}」`:op==='tactic'?`전술 카드 「${(window.TACTICS||{})[a[0]]?.name||a[0]}」`:op==='relic'?`유물 「${(window.RELICS||{})[a[0]]?.name||a[0]}」`:op==='card'?'영창 카드':op==='stat'?`${RPG.STAT_NAMES[a[0]]||a[0]} +${a[1]??1}`:'').filter(Boolean).join(' · ')||'—';}
const goalLine=x=>`${x.ok?'✓':'·'} ${x.label}${x.need>1?` ${x.cur}/${x.need}`:''}`;

// ── 받기
async function accept(id){const D=def(id),g=G();if(!D)return;
 const base={hunt:{}};for(const o of D.goals||[])if(o.t==='hunt')base.hunt[o.c]=g.hunt?.[o.c]||0;
 qs()[id]={st:'active',base,at:typeof Life!=='undefined'?Life.Day.now().n:1};if(!g.qtrack)g.qtrack=id;
 SFX.play('card');await RPG.run(D.accept||[],{id:'quest:'+id});await RPG.msg('',`의뢰 「${D.name}」을(를) 받았다.`);Field.hud?.();}
// 받을지 묻기(사정 + 목표 + 보상)
async function ask(id){const D=def(id);
 const k=await RPG.choice(['받는다','다음에'],D.giver||'의뢰',`${D.text||D.name}\n\n목표: ${goals(id).map(x=>x.label+(x.need>1?` ×${x.need}`:'')).join(' · ')}\n보상: ${rewardText(id)}`);
 if(k===0){await accept(id);return 'accepted';}return 'declined';}
// ── 보고: 건넬 것을 건네고, 보상, 끝냄, 연작이면 다음 의뢰를 내민다
async function report(id,{chain=true}={}){const D=def(id),g=G();if(!D||st(id)!=='active')return 'none';
 if(!ready(id)){await RPG.msg(D.giver||'',D.remind||`아직이에요 — ${goals(id).filter(x=>!x.ok).map(goalLine).join(' ')}`);return 'notyet';}
 for(const o of D.goals||[]){if(!o.take)continue;if(o.t==='item'){g.items[o.id]=Math.max(0,(g.items[o.id]||0)-(o.n||1));if(!g.items[o.id])delete g.items[o.id];}if(o.t==='money')g.money=Math.max(0,(g.money||0)-(o.n||0));}
 qs()[id].st='done';(g.quests||(g.quests={}))[id]=1;if(g.qtrack===id)g.qtrack=active()[0]||null;
 SFX.play('clear');const r1=await RPG.run(D.done||[],{id:'quest:'+id});if(r1)return r1;
 await RPG.msg('',`의뢰 「${D.name}」 완료!`);const r2=await RPG.run(D.rewards||[],{id:'quest:'+id});if(r2)return r2;Field.hud?.();
 if(chain&&D.next&&canTake(D.next))await ask(D.next);return 'done';}
// ── 의뢰인: 연작을 따라가 지금 할 일을 알아서(받기 / 독촉 / 보고 / 다음 편)
async function offer(id){let cur=id;const seen=new Set();while(st(cur)==='done'&&def(cur)?.next&&!seen.has(cur)){seen.add(cur);cur=def(cur).next;}
 const D=def(cur);if(!D)return;const s=st(cur);
 if(s==='active')return report(cur);
 if(s==='done')return RPG.msg(D.giver||'','덕분에 잘 지내고 있어요.');
 if(!RPG.test(D.cond))return 'locked';
 return ask(cur);}
// ── 게시판: 그 게시판의 보고할 것·받을 것
async function board(bid){for(;;){const list=Object.entries(Q()).filter(([id,D])=>D.board===bid);
  const rep=list.filter(([id])=>ready(id)),take=list.filter(([id])=>canTake(id));
  if(!rep.length&&!take.length)return RPG.msg('의뢰 게시판','지금 붙은 의뢰가 없다.');
  const opts=[...rep.map(([,D])=>`★ 보고 — ${D.name}`),...take.map(([,D])=>`${D.name}${D.giver?` (${D.giver})`:''}`),'그만둔다'];
  const k=await RPG.choice(opts,'의뢰 게시판','어느 의뢰를 볼까?');if(k<0||k>=rep.length+take.length)return;
  const r=k<rep.length?await report(rep[k][0],{chain:false}):await ask(take[k-rep.length][0]);if(r==='over'||r==='moved')return r;}}
// ── 목표 달성 알림(필드 HUD를 그릴 때 부른다): 처음 채웠을 때 한 번
function check(){if(!G())return;for(const id of active()){const s=qs()[id];if(ready(id)){if(!s.rd){s.rd=1;SFX.play('clear');toast(`의뢰 「${def(id).name}」 목표 달성 — ${def(id).giver?def(id).giver+'에게':'게시판에'} 보고하러 가요`);}}else s.rd=0;}}
// 추적 중인 의뢰(HUD 한 건)
function tracked(){const g=G();if(!g)return null;const a=active();if(g.qtrack&&a.includes(g.qtrack))return g.qtrack;return a[0]||null;}
function track(id){G().qtrack=id;}
function hudHtml(){const id=tracked();if(!id)return '';const r=ready(id);
 return `<div class="rpg-quest${r?' ready':''}"><b>${r?'★ ':'◇ '}${esc(def(id).name)}</b>${r?`<span>보고하러 가자${def(id).giver?' — '+esc(def(id).giver):''}</span>`:goals(id).map(x=>`<span class="${x.ok?'ok':''}">${esc(goalLine(x))}</span>`).join('')}</div>`;}
// 메뉴 「의뢰」 탭
function menuHtml(){const a=active(),d=done(),tr=tracked();
 const card=(id,on)=>{const D=def(id),r=ready(id);return `<div class="pm-quest${r?' ready':''}${on?' on':''}"><header><b>${esc(D.name)}</b>${D.giver?`<small>${esc(D.giver)}</small>`:''}${r?'<em>보고만 남음</em>':''}</header><p>${esc(D.text||'')}</p><ul>${goals(id).map(x=>`<li class="${x.ok?'ok':''}">${esc(goalLine(x))}</li>`).join('')}</ul><footer>보상: ${esc(rewardText(id))}${on?' · <b>추적 중</b>':` <button data-qt="${esc(id)}">추적</button>`}</footer></div>`;};
 return `<h2>의뢰 <small>하는 중 ${a.length} · 끝낸 것 ${d.length}</small></h2>${a.length?a.map(id=>card(id,id===tr)).join(''):'<p class="pm-note">받은 의뢰가 없어요. 의뢰인이나 게시판에서 받을 수 있어요.</p>'}
  ${d.length?`<h3 class="pm-h3">끝낸 의뢰</h3><ul class="pm-qdone">${d.map(id=>`<li>${esc(def(id).name)}</li>`).join('')}</ul>`:''}
  <p class="pm-note">의뢰에는 기한이 없어요. 목표를 다 채우면 의뢰인이나 게시판에 보고해요.</p>`;}
function menuWire(box,draw){box.querySelectorAll('[data-qt]').forEach(b=>b.onclick=()=>{track(b.dataset.qt);SFX.play('select');draw();});}
return {def,st,goals,ready,canTake,active,done,accept,ask,report,offer,board,check,tracked,track,hudHtml,menuHtml,menuWire,rewardText};
})();
