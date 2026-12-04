'use strict';
// 톡(상철의 스마트폰 메신저) — 데이터 data/talks.js(CONTACTS·TALKS, 형식은 그 파일 머리말), 화면은 폰의 「톡」 앱(engine/phone.js).
//  도착: 조건(cond)이 참이 되면(필드 HUD를 그릴 때마다 살핀다) 또는 이벤트 명령 ['talk', id] — 도착하면 화면 위 알림 + 필드의 폰 배지.
//  재생: 대화방을 열면 읽지 않은 대화를 한 줄씩(상대는 「입력 중…」 뒤에), 답장 칸에서는 상철의 답을 고른다.
//  대화는 끝까지 읽어야 끝난다 — 끝나면 기록(log)을 남기고 do·after 명령을 모아 두었다가 폰을 닫을 때 실행한다(flush).
//  진행 상태 G.talk = {got:{대화 id:{at:{n,slot}, seq, done, log:[[누가, 글]…]}}, seq}
const Talk=(()=>{
const T=()=>window.TALKS||{},C=()=>window.CONTACTS||{};
const st=()=>{const g=RPG.state();if(!g)return null;return g.talk||(g.talk={got:{},seq:0});};
let pending=[];          // 폰을 닫을 때 실행할 명령(끝까지 읽은 대화의 do·after)
const name=id=>id==='me'?'상철':C()[id]?.name||(window.PARTY_DEFS||{})[id]?.name||id;
const color=id=>C()[id]?.color||'#5f8fd6';
function avatar(id,cls='tk-av'){const p=RPG.portrait(C()[id]?.face||id,'smile');
 return p?`<span class="${cls} art"><img src="${esc(p.src)}" style="--py:${p.py}" alt=""></span>`:`<span class="${cls}" style="--av:${color(id)}">${esc(name(id).slice(0,1))}</span>`;}
const roomKey=t=>Array.isArray(t.with)?'g:'+t.with.join('+'):t.with;
const roomName=k=>{if(!k.startsWith('g:'))return name(k);const t=Object.values(T()).find(x=>roomKey(x)===k);return t?.room||k.slice(2).split('+').map(name).join(', ');};
const roomVia=k=>k.startsWith('g:')?'':C()[k]?.via||'';
const dayTxt=at=>at?`${at.n}일째 · ${at.slot}`:'';

// ── 도착
function deliver(id,silent){const s=st(),t=T()[id];if(!s||!t||s.got[id])return false;const g=RPG.state();
 s.got[id]={at:{n:g.day?.n||1,slot:g.day?.slot||'낮'},seq:++s.seq,done:0};if(!silent)notify(id);badge();return true;}
function check(){const s=st(),g=RPG.state();if(!s||g.training)return;
 for(const [id,t] of Object.entries(T())){if(s.got[id]||!t.cond||(t.test&&g.storyMode))continue;if(RPG.test(t.cond))deliver(id);}
 badge();}
const unreadIds=()=>{const s=st();return s?Object.keys(s.got).filter(id=>!s.got[id].done&&T()[id]):[];};
const unread=k=>unreadIds().filter(id=>!k||roomKey(T()[id])===k).length;
// 첫 줄(미리 보기): 답장 칸 앞의 첫 상대 글
const firstLine=t=>{for(const l of t.lines||[])if(Array.isArray(l)&&l[0]!=='reply'&&l[0]!=='do'&&l[0]!=='me'&&l[0]!=='sys')return l;return null;};

// 화면 위 알림 띠(폰 알림처럼 위에서 내려왔다 올라간다)
let noteQ=[],noteOn=false;
function notify(id){noteQ.push(id);if(!noteOn)nextNote();}
function nextNote(){const id=noteQ.shift();if(!id){noteOn=false;return;}noteOn=true;const t=T()[id],k=roomKey(t),l=firstLine(t);
 const host=document.querySelector('.rpg')||document.querySelector('#main');if(!host){noteOn=false;return;}
 const el=document.createElement('div');el.className='tk-note';
 el.innerHTML=`${avatar(l?.[0]||k,'tk-av sm')}<div><small>TALK · ${esc(roomName(k))}</small><b>${l?`${k.startsWith('g:')?esc(name(l[0]))+': ':''}${esc(l[1])}`:'새 메시지'}</b></div>`;
 el.onclick=()=>{el.remove();if(RPG.scene==='field'&&!RPG.handler?.phone)RPG.menu('talk');};
 host.appendChild(el);if(typeof SFX!=='undefined')SFX.play('select');
 setTimeout(()=>{el.classList.add('out');setTimeout(()=>{el.remove();nextNote();},380);},3200);}
// 필드 구석 폰 배지(읽지 않은 대화 수) — 누르면 톡 앱
function badge(){const host=document.querySelector('.rpg');let b=document.getElementById('phoneBadge');
 if(!host||!RPG.state()||!['field','world'].includes(RPG.scene)){b?.remove();return;}
 if(!b){b=document.createElement('button');b.id='phoneBadge';b.className='tk-badge';b.title='폰(Esc)';b.onclick=()=>{if(!RPG.handler)RPG.menu(unread()?'talk':null);};host.appendChild(b);}
 const n=unread();b.innerHTML=`<i></i>${n?`<b>${n}</b>`:''}`;b.classList.toggle('has',!!n);}

// ── 대화방 목록(톡 앱 첫 화면): 마지막으로 온 대화 순
function rooms(){const s=st();if(!s)return [];const m={};
 for(const [id,x] of Object.entries(s.got)){const t=T()[id];if(!t)continue;const k=roomKey(t),r=m[k]||(m[k]={k,seq:0,last:null,un:0});
  if(x.seq>r.seq){r.seq=x.seq;const L=x.done?x.log?.[x.log.length-1]:firstLine(t);r.last=L;r.at=x.at;}if(!x.done)r.un++;}
 return Object.values(m).sort((a,b)=>b.seq-a.seq);}
function listHtml(sel){const R=rooms();
 if(!R.length)return `<div class="tk-empty">아직 온 메시지가 없어요.</div>`;
 return `<div class="tk-list">${R.map((r,i)=>`<button class="tk-room${i===sel?' cur':''}" data-room="${esc(r.k)}">${avatar(r.k.startsWith('g:')?r.k.slice(2).split('+')[0]:r.k)}<div><b>${esc(roomName(r.k))}</b><small>${r.last?esc((r.last[0]==='me'?'나: ':'')+r.last[1]):''}</small></div><em>${esc(dayTxt(r.at))}</em>${r.un?`<i>${r.un}</i>`:''}</button>`).join('')}</div>`;}

// ── 대화방: 끝난 대화의 기록 + 읽지 않은 대화 재생
function bubble(who,text,group){
 if(who==='sys')return `<div class="tk-sys">${esc(text)}</div>`;
 if(who==='me')return `<div class="tk-row me"><p>${esc(text)}</p></div>`;
 return `<div class="tk-row">${avatar(who)}<div>${group?`<small>${esc(name(who))}</small>`:''}<p>${esc(text)}</p></div></div>`;}
// 방 하나를 연다: host에 그리고, 조작기 {key(e), stop()}를 돌려준다. onEnd = 읽을 대화가 다 끝났을 때
function open(k,host,onEnd){const s=st(),group=k.startsWith('g:');
 const ids=Object.keys(s.got).filter(id=>T()[id]&&roomKey(T()[id])===k).sort((a,b)=>s.got[a].seq-s.got[b].seq);
 let html='',curDay='';
 for(const id of ids){const x=s.got[id];if(!x.done)continue;const d=dayTxt(x.at);if(d!==curDay){html+=`<div class="tk-day">${esc(d)}</div>`;curDay=d;}for(const [w,t] of x.log||[])html+=bubble(w,t,group);}
 host.innerHTML=`<div class="tk-chat">${html}</div><div class="tk-input"></div>`;
 const chat=host.querySelector('.tk-chat'),inp=host.querySelector('.tk-input');
 const scroll=()=>{chat.scrollTop=chat.scrollHeight;};scroll();
 let alive=true,skip=null,ask=null;
 const sleep=ms=>new Promise(ok=>{const t=setTimeout(()=>{skip=null;ok();},ms);skip=()=>{clearTimeout(t);skip=null;ok();};});
 const add=h=>{chat.insertAdjacentHTML('beforeend',h);scroll();};
 const typing=async who=>{add(`<div class="tk-row tk-typing">${avatar(who)}<div><p><i></i><i></i><i></i></p></div></div>`);};
 const choose=opts=>new Promise(ok=>{let i=0;const draw=()=>{inp.innerHTML=`<div class="tk-replies">${opts.map((o,j)=>`<button class="${j===i?'cur':''}" data-r="${j}">${esc(o)}</button>`).join('')}</div>`;
   inp.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>fin(+b.dataset.r));scroll();};
  const fin=j=>{ask=null;inp.innerHTML='';ok(j);};
  ask=e=>{if(e.key==='ArrowUp'||e.key==='w'||e.key==='ArrowLeft'){i=(i+opts.length-1)%opts.length;draw();}else if(e.key==='ArrowDown'||e.key==='s'||e.key==='ArrowRight'){i=(i+1)%opts.length;draw();}else if(RPG.isOk(e)&&!e.repeat)fin(i);else if(/^[1-9]$/.test(e.key)&&+e.key<=opts.length)fin(+e.key-1);};draw();});
 // 대화 하나를 재생 — 끝까지 가면 true
 async function playOne(id){const t=T()[id],log=[],dos=[];
  const x=s.got[id],d=dayTxt(x.at);if(d!==curDay){add(`<div class="tk-day">${esc(d)}</div>`);curDay=d;}
  async function walk(lines){for(const l of lines||[]){if(!alive)return false;const [w,a]=l;
    if(w==='reply'){const j=await choose(a.map(o=>o[0]));if(!alive)return false;const [txt,sub]=a[j];add(bubble('me',txt));log.push(['me',txt]);if(typeof SFX!=='undefined')SFX.play('select');await sleep(260);if(!(await walk(sub)))return false;continue;}
    if(w==='do'){dos.push(...(a||[]));continue;}
    if(w==='me'){await sleep(380);add(bubble('me',a));log.push(['me',a]);continue;}
    if(w==='sys'){await sleep(300);add(bubble('sys',a));log.push(['sys',a]);continue;}
    await typing(w);await sleep(Math.min(1500,420+String(a).length*22));chat.querySelector('.tk-typing')?.remove();if(!alive)return false;add(bubble(w,a,group));log.push([w,a]);}
   return true;}
  const ok=await walk(t.lines);if(!ok||!alive)return false;
  x.done=1;x.log=log;pending.push(...dos,...(t.after||[]));badge();return true;}
 (async()=>{for(const id of ids)if(!s.got[id].done){if(!(await playOne(id)))return;await sleep(250);}if(alive){inp.innerHTML='';onEnd?.();}})();
 return {key(e){if(ask)return ask(e),true;if(skip&&RPG.isOk(e)&&!e.repeat){skip();return true;}return false;},stop(){alive=false;skip?.();}};}

function flush(){const p=pending;pending=[];return p;}
return {deliver,check,unread,rooms,listHtml,open,flush,badge,roomName,roomVia,name,roomKey};
})();
