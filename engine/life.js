'use strict';
// 생활 — 6단계 장치(작업 계획 6-1 ~ 6-5). 이야기와 무관한 틀만: 하루 칸 · 복습 의뢰판 · 커뮤 · 마을 발전 · 공방 제작. 수치·목록은 data/life.js.
//  맵 명령: ['time', n?](칸 넘김) · ['sleep'](다음 날 첫 칸) · ['review'](복습 의뢰판) · ['hangout', 대상?](어울리기) · ['build', 시설](마을 발전) · ['craft', 레시피](공방 제작)
//  조건 글: 'slot:낮' · 'day:3'(3일째 이상) · 'bond:rul01>=2' · 'town:시설>=1'
const Life=(()=>{
const G=()=>RPG.state(),L=()=>window.LIFE||{slots:['낮','저녁'],cost:{}};
// ── 6-3 하루 칸
const Day={
 now(){const d=G().day||(G().day={n:1,slot:L().slots[0]});return d;},
 label(){const d=Day.now();return `${d.n}일째 · ${d.slot}`;},
 async pass(n=1){const S=L().slots,d=Day.now(),d0=d.n,s0=d.slot;let newD=false,newS=false;
  for(let i=0;i<n;i++){const k=S.indexOf(d.slot);if(k+1<S.length){d.slot=S[k+1];newS=true;}else{d.n++;d.slot=S[0];newD=true;}}
  Field.hud?.();
  if(!G()?.training&&(newD||newS)&&typeof TransFX!=='undefined'&&TransFX.daySlide)await TransFX.daySlide({fromDay:d0,toDay:d.n,fromSlot:s0,toSlot:d.slot});
  if(newD)await Day.newDay();else if(newS)await Day.slotEvent();Field.hud?.();},
 async sleep(){const d=Day.now(),d0=d.n,s0=d.slot;d.n++;d.slot=L().slots[0];Party.healAll(G());Field.hud?.();
  if(!G()?.training&&typeof TransFX!=='undefined'&&TransFX.daySlide)await TransFX.daySlide({fromDay:d0,toDay:d.n,fromSlot:s0,toSlot:d.slot});
  await Day.newDay();Field.hud?.();},
 async slotEvent(){const g=G();if(g?.training)return;const done=g.dayDone||(g.dayDone={});for(const e of L().nightEvents||[]){if(e.once&&done[e.id])continue;if(!RPG.test(e.cond))continue;done[e.id]=1;await RPG.run(e.run||[],{id:'night:'+e.id});break;}},
 async newDay(){const g=G();if(g?.training)return;const done=g.dayDone||(g.dayDone={});for(const e of L().dayEvents||[]){if(e.once&&done[e.id])continue;if(!RPG.test(e.cond))continue;done[e.id]=1;await RPG.run(e.run||[],{id:'day:'+e.id});break;}},
 cost(kind,c){return Day.pass(c??(L().cost||{})[kind]??0);},
};
// ── 6-1 복습 의뢰판: 녹슨 종족 > 견습 종족 > 오래 안 만난 종족. 그 개념의 복습 기출(plan.review)이 아직이면 그것을, 아니면 잡몹 풀을
const Review={
 list(){const sk=records.skill||{},now=Date.now(),day=Day.now().n,out=[];
  for(const [c,r] of Object.entries(sk)){if(!(window.CONCEPTS||[]).some(x=>x.id===c))continue;
   const stale=r.day!=null?day-r.day:(now-(r.at||0))/864e5,why=r.rust?['rust','녹슬었다 — 달인에서 숙련으로']:r.st===0?['young','아직 견습']:stale>=(L().review?.staleDays||3)?['stale',`${Math.floor(stale)}일 동안 안 만났다`]:null;
   if(why)out.push({c,why,score:why[0]==='rust'?3:why[0]==='young'?2:1,stale});}
  return out.sort((a,b)=>b.score-a.score||b.stale-a.stale).slice(0,L().review?.show||5);},
 target(c){const p=(window.PLAN?.concepts||{})[c],ex=(p?.review||[]).map(x=>x[0]).find(k=>QBY[k]&&!G().defeated?.[k]);return ex?{k:ex,exam:1}:null;},
 async open(){const rows=Review.list();if(!rows.length)return RPG.msg('복습 의뢰판','지금은 붙은 의뢰가 없다. 배운 종족이 녹슬거나 오래 묵으면 여기 붙는다.');
  const name=c=>(window.CONCEPTS||[]).find(x=>x.id===c)?.name||c;
  const k=await RPG.choice([...rows.map(r=>`${name(r.c)} — ${r.why[1]}`),'그만둔다'],'복습 의뢰판','어느 의뢰를 받을까?');if(k<0||k>=rows.length)return;
  const c=rows[k].c,t=Review.target(c);let r;
  if(t)r=await Battle.start(t.k,{});else{const ks=Encounter.pick({concepts:[c],n:[1,2]});if(!ks.length)return RPG.msg('','지금은 그 종족을 찾을 수 없다.');r=await Battle.start(ks[0],{group:ks.slice(1),random:true});}
  if(r==='lose')return 'over';RPG.scene=G().map?'field':'world';if(G().map)Field.enter();else World.enter();
  if(r==='win'){const s=(records.skill||{})[c];if(s){s.rust=0;s.day=Day.now().n;save();}G().money=(G().money||0)+(L().review?.money||30);await RPG.msg('복습 의뢰판',`의뢰 완료 — 은화 ${L().review?.money||30}닢.`);}
  await Day.cost('review');},
};
// ── 6-2 커뮤: 점수 → 랭크(숙련 잠금) → 캐릭터별 고유 코옵 어빌리티(P-2a · P-2b)
const Bonds={
 get(id){const b=G().bonds||(G().bonds={});return b[id]||(b[id]={rank:1,pts:0});},
 skillsOf(id){return (window.BOND_SKILLS&&window.BOND_SKILLS[id])||window.BONDS?.skills||{};},
 skillAt(id,r){return Bonds.skillsOf(id)[r]||window.BONDS?.skills?.[r]||null;},
 mastered(elem){return (window.CONCEPTS||[]).filter(c=>Elements.of(c.id)===elem&&Mastery.stage(c.id)>=1).length;},
 nextNeed(id){const B=window.BONDS,b=Bonds.get(id),r=b.rank+1,elem=Party.def(id)?.elem;if(r>5)return null;return {r,pts:B.pts[r],gate:B.gate[r],have:Bonds.mastered(elem)};},
 // 점수를 더하고, 오를 수 있으면 오른다(점수는 쌓이고 숙련이 모자라면 랭크만 멈춘다)
 async add(id,n){const b=Bonds.get(id);b.pts+=n;const name=Party.def(id)?.name||id;
  for(let need=Bonds.nextNeed(id);need&&b.pts>=need.pts;need=Bonds.nextNeed(id)){if(need.have<need.gate){await RPG.msg(name,`${name}와의 사이가 더 깊어지려면 그 법칙을 더 익혀야 한다(숙련 개념 ${need.have}/${need.gate}).`);break;}
   b.rank=need.r;const sk=Bonds.skillAt(id,b.rank),label=sk?.name?`【${sk.name}】 ${sk.note||''}`:(sk?.note||'');
   if(typeof BondFX!=='undefined'){await BondFX.rankUp(id,b.rank,{note:label});if(sk?.awaken){await BondFX.awaken(id,{name:sk.name});
    for(const fu of window.BONDS?.fusions||[])if(fu.pair.includes(id)&&fu.pair.every(p=>Bonds.get(p).rank>=5))await BondFX.fusion(fu.pair[0],fu.pair[1],{name:fu.name});}}
   else{SFX.play('clear');await RPG.msg(name,`${name} — 커뮤 랭크 ${b.rank}! ${label}`);}
   const sc=window.BONDS?.scenes?.[id]?.[b.rank];if(sc&&!G()?.training)await RPG.vn(sc);}},
 // 그 멤버의 전투·코옵 보정(engine/battle.js mkAlly 및 전투 루프가 쓴다)
 fx(id){const b=(G()?.bonds||{})[id],sks=Bonds.skillsOf(id);
  const o={atk:1,def:1,sync:0,awaken:0,endure:0,batonPlus:0,followUp:0,trapWarn:0,startGuard:1,weakDef:0,guardHeal:0,reactSync:0,tacHeal:0,chainPow:0,winHeal:0,firstFocus:0,bossGauge:0,critBonus:0,forgePow:0,musulSync:0,firstSpd:0,benchExp:0.5,extraDraw:0,moneyMul:0,resistBurn:0,resistWeak:0,resistSlow:0,list:[]};
  if(!b)return o;
  for(const [r,s] of Object.entries(sks))if(b.rank>=+r){
   o.atk*=s.atk||1;o.def*=s.def||1;o.sync+=s.sync||0;o.awaken=o.awaken||s.awaken||0;
   if(s.endure)o.endure=1;if(s.batonPlus)o.batonPlus=1;if(s.followUp)o.followUp=Math.max(o.followUp,s.followUp);
   if(s.trapWarn)o.trapWarn=1;if(s.startGuard)o.startGuard=Math.max(o.startGuard,s.startGuard);
   if(s.weakDef)o.weakDef+=s.weakDef;if(s.guardHeal)o.guardHeal+=s.guardHeal;if(s.reactSync)o.reactSync+=s.reactSync;
   if(s.tacHeal)o.tacHeal+=s.tacHeal;if(s.chainPow)o.chainPow+=s.chainPow;if(s.winHeal)o.winHeal+=s.winHeal;
   if(s.firstFocus)o.firstFocus+=s.firstFocus;if(s.bossGauge)o.bossGauge+=s.bossGauge;if(s.critBonus)o.critBonus+=s.critBonus;
   if(s.forgePow)o.forgePow+=s.forgePow;if(s.musulSync)o.musulSync+=s.musulSync;if(s.firstSpd)o.firstSpd=Math.max(o.firstSpd,s.firstSpd);
   if(s.benchExp)o.benchExp=Math.max(o.benchExp,s.benchExp);if(s.extraDraw)o.extraDraw+=s.extraDraw;if(s.moneyMul)o.moneyMul+=s.moneyMul;
   if(s.resistBurn)o.resistBurn=1;if(s.resistWeak)o.resistWeak=1;if(s.resistSlow)o.resistSlow=1;
   if(b.rank===4&&id==='c08')o.winHeal+=0.06;if(b.rank>=5&&id==='c08')o.firstFocus+=1;
   o.list.push({r:+r,...s});}
  return o;},
 // 파티 전체(예비석 포함 효과인 benchExp·trapWarn 등) 코옵 합산
 partyFx(){const mem=Object.keys(G()?.party?.members||{});let benchExp=0.5,trapWarn=0,moneyMul=0;
  for(const id of mem){const f=Bonds.fx(id);benchExp=Math.max(benchExp,f.benchExp||0.5);if(f.trapWarn)trapWarn=1;moneyMul+=f.moneyMul||0;}
  return {benchExp,trapWarn,moneyMul};},
 // 두 율령 모두 랭크 5 달성 & 파티에 참전 중일 때 발동하는 법칙 융합 목록
 fusions(ids=[]){const bs=G()?.bonds||{};return (window.BONDS?.fusions||[]).filter(f=>f.pair.every(p=>(bs[p]?.rank||0)>=5)&&f.pair.some(p=>ids.includes(p)));},
 // 어울리기(P-2a): 일상 외출 대화·선택지(♪ 음표 호감도 연출) → 동행 조율 수련 또는 담소 마무리
 async hangout(who){const g=G(),ids=Object.keys(g.party?.members||{}).filter(x=>Party.def(x)?.elem);if(!ids.length)return RPG.msg('','함께 이야기할 동료가 없다.');
  let id=who;if(!id){const k=await RPG.choice(ids.map(x=>{const b=Bonds.get(x),n=Bonds.nextNeed(x);return `${Party.def(x).name} (랭크 ${b.rank}${n?` · ${b.pts}/${n.pts}`:' · MAX'})`;}),'어울리기','누구와 시간을 보낼까?');if(k<0)return;id=ids[k];}
  const d=Party.def(id),eps=(window.BOND_TALKS||{})[id]||[],hi=g.hangoutIdx||(g.hangoutIdx={});
  let talkPts=2;
  if(eps.length){
   const ep=eps[(hi[id]||0)%eps.length];hi[id]=(hi[id]||0)+1;
   await RPG.msg(`${d.name}|${ep.intro[0]}`,ep.intro[1]);
   const c=await RPG.choice(ep.opts.map(o=>o[0]),`${d.name}|${ep.intro[0]}`,ep.q);
   const pick=ep.opts[c>=0?c:0];talkPts=pick[1]||1;
   const stKey=pick[4],stLabel=stKey&&RPG.STAT_NAMES?.[stKey]?`${RPG.STAT_NAMES[stKey]} +1`:'';
   if(stKey){const S=g.stats||(g.stats={});S[stKey]=(S[stKey]||0)+1;}
   if(typeof BondFX!=='undefined'&&BondFX.notes)BondFX.notes(id,talkPts,stLabel);
   await RPG.msg(`${d.name}|${pick[2]}`,pick[3]);
  }
  const elem=d.elem,parts=Object.entries(window.PART_ELEMENT||{}).filter(([,v])=>v[0]===elem).map(([p])=>p),ks=Encounter.pick({parts,n:[1,1]});
  let sparBonus=0;
  if(ks.length){
   const mode=await RPG.choice(['가볍게 합동 조율 수련까지 한다 (승리 시 ♪ +3 추가)','오늘은 오붓하게 담소만 나누고 돌아간다'],`${d.name}|smile`,'이야기를 나누며 걸으니 몸도 가벼워졌다. 호흡을 맞춰 가벼운 조율 수련까지 해 볼까?');
   if(mode===0){const r=await Battle.start(ks[0],{arena:true,random:true});RPG.scene=g.map?'field':'world';if(g.map)Field.enter();else if(RPG.scene!=='dungeon')World.enter();if(r==='win'){sparBonus=window.BONDS?.bonus||3;if(typeof BondFX!=='undefined'&&BondFX.notes)BondFX.notes(id,sparBonus,'합동 조율 성공');}}
  }
  await Bonds.add(id,(window.BONDS?.hangout||5)+talkPts+sparBonus);const S=g.stats||(g.stats={});S.talk=(S.talk||0)+1;await Day.cost('hangout');},
};
// ── 6-4 마을 발전
const Town={
 lv(id){return G()?.town?.[id]||0;},
 async build(id){const T=(window.TOWN||{})[id];if(!T)return;const lv=Town.lv(id),L1=T.levels[lv];if(!L1)return RPG.msg('',`${T.name} — 더 지을 것이 없다.`);
  if(!RPG.test(L1.cond))return RPG.msg('',`${T.name}: ${L1.note} — 아직 조건이 안 된다.`);
  const k=await RPG.choice([`짓는다 (은화 ${L1.cost})`,'그만둔다'],T.name,`${L1.note}`);if(k!==0)return;const g=G();if((g.money||0)<L1.cost)return RPG.msg('','은화가 모자라다.');
  g.money-=L1.cost;(g.town||(g.town={}))[id]=lv+1;SFX.play('clear');await RPG.msg('',`${T.name} ${lv+1}단계 — ${L1.note}`);},
 // 상점이 더 파는 것(지은 단계까지)
 shopExtra(shop,kind){const out=[];for(const [id,T] of Object.entries(window.TOWN||{}))T.levels.slice(0,Town.lv(id)).forEach(L1=>out.push(...(L1.shop?.[shop]?.[kind]||[])));return out;},
};
// ── 6-5 공방 제작 = 가공 LAB
const Craft={
 async open(id){const C=(window.CRAFT||{})[id];if(!C)return;const g=G();
  const k=await RPG.choice([`만든다 (은화 ${C.cost})`,'그만둔다'],'공방',`${C.name} — 정밀할수록 좋은 물건이 나온다.`);if(k!==0)return;if((g.money||0)<C.cost)return RPG.msg('','은화가 모자라다.');
  g.money-=C.cost;const r=await Lab.open({...C.goal,title:C.name,manual:1,noGuess:1,guess:{q:'',ch:[''],a:1},calc:'',unit:'',explain:''});if(r!=='done'){g.money+=C.cost;return;}
  const fine=typeof RPG!=='undefined'&&RPG.hasOrpMod?RPG.hasOrpMod('c15'):!!(g?.flags?.duel_c15||(typeof records!=='undefined'&&records.duel?.c15?.done)),rawErr=Lab.last?.err??1,err=fine?rawErr*.7:rawErr;
  const gr=C.grades.find(x=>err<=x[0])||C.grades[C.grades.length-1],it=gr[1];
  g.items[it]=(g.items[it]||0)+1;const S=g.stats||(g.stats={});S[C.stat||'craft']=(S[C.stat||'craft']||0)+1;SFX.play('clear');
  await RPG.msg('공방',`오차 ${(err*100).toFixed(2)} %${fine?' (정밀 손끝 보정)':''} — 「${(window.EQUIP||{})[it]?.name||it}」이(가) 나왔다.`);await Day.cost('craft');},
};
return {Day,Review,Bonds,Town,Craft};
})();
const Bonds=Life.Bonds;
