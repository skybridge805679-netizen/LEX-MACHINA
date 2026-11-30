'use strict';
// 공용 도우미. 오르페이아(Orphiey) 철도 ADV의 app.js에서 이야기 엔진이 쓰던 것만 남겼다.
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asset=name=>`assets/${name}`;
const figSrc=src=>src;
// 저장 키는 역사판(orpheia-history)과 같은 GitHub Pages 출처를 쓰므로 반드시 다르게 둔다.
const KEY='orpheia-mech-v1';
let records={textSpeed:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:28,quiz:{}};
try{const raw=JSON.parse(localStorage.getItem(KEY)||'null');if(raw&&typeof raw==='object')records={...records,...raw};}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify(records));}catch{}}
function toast(t){const n=$('#toast');n.textContent=t;n.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>n.style.display='none',2600);}
// 문항별 기록: 푼 횟수, 첫 시도 정답, 최근 정답 여부.
function logAnswer(key,ok,first){const r=records.quiz[key]||(records.quiz[key]={t:0,c:0,last:false});r.t++;if(ok&&first)r.c++;r.last=ok&&first;save();}
// 문항 키: 기출 = 회차-시험지번호(2024-1-23), 연습 문제 = 연습-N.
const qKey=q=>q.r+'-'+q.n, isQKey=t=>/^(\d{4}-\d|P\d+|연습)-\d+$/.test(t);
const QBY=Object.fromEntries((window.QS||[]).map(q=>[qKey(q),q]));
