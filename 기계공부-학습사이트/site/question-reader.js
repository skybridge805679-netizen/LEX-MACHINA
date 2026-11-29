import {questionText} from './question-text.js?v=20261002-math1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function questionHTML(q){
  const text=questionText[q.id];
  if(!text)throw new Error('문제 텍스트를 찾을 수 없습니다: '+q.id);
  return `<div class="question-text" data-question-text="${esc(q.id)}"><p class="question-stem">${text.stem}</p>${text.body}</div>`;
}
export function choicesHTML(q,choice,result){
  return `<div class="choice-row text-choice-row" role="group" aria-label="답안 선택">${questionText[q.id].options.map(o=>`<button type="button" class="choice choice-text ${choice===o.n?'chosen':''} ${result&&o.n===q.correctChoice?'correct':''} ${result&&!result.correct&&o.n===result.choice?'wrong':''}" data-choice="${o.n}" aria-label="${esc('보기 '+o.n+'. '+(o.readText||o.text))}" aria-pressed="${choice===o.n}" ${result?'disabled':''}><span class="choice-marker">${'①②③④⑤'[o.n-1]}</span><span class="option-copy">${o.html}</span></button>`).join('')}</div>`;
}
export function questionSearch(id){const q=questionText[id];return q?[q.stemText,q.bodyText,...q.options.map(o=>o.text)].join(' '):''}

let diagramOpener;
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-diagram-src]');if(!button)return;
 let dialog=document.getElementById('diagramDialog');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='diagramDialog';dialog.setAttribute('aria-labelledby','diagramTitle');dialog.innerHTML='<header><h2 id="diagramTitle">문제 그림 확대</h2><button type="button" class="outline" data-close-diagram>닫기</button></header><p>작은 화면에서는 그림을 좌우로 이동할 수 있어요.</p><div class="diagram-large-scroll" tabindex="0" role="region" aria-label="확대한 문제 그림"><img alt=""></div>';document.body.append(dialog);dialog.querySelector('[data-close-diagram]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>diagramOpener?.isConnected&&diagramOpener.focus());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});}
 diagramOpener=button;const image=dialog.querySelector('img');image.src=button.dataset.diagramSrc;image.alt=button.closest('figure').querySelector('img').alt;dialog.showModal();
});

export function normalizeSearch(value){return String(value??'').normalize('NFKC').toLowerCase().replace(/sqrt/g,'√').replace(/[\s()[\]{}^_]/g,'').replace(/[−–]/g,'-');}

export function questionMetaHTML(q){
  const marks=questionText[q.id]?.difficulty?.match(/난이도\s*([●◐○]{5})\s*출제\s*빈도\s*([★☆]{5})/);
  if(!marks)return '';
  const difficulty=[...marks[1]].reduce((sum,c)=>sum+(c==='●'?1:c==='◐'?.5:0),0);
  const frequency=[...marks[2]].filter(c=>c==='★').length;
  return `<div class="question-ratings" aria-label="원본 교재의 난이도와 출제빈도"><span class="question-rating"><span>교재 난이도</span><span class="rating-marks difficulty-marks" role="img" aria-label="5단계 중 ${difficulty}">${marks[1]}</span></span><span class="question-rating"><span>출제빈도</span><span class="rating-marks frequency-marks" role="img" aria-label="별 5개 중 ${frequency}개">${marks[2]}</span></span></div>`;
}

export function questionDifficulty(id){
  const marks=questionText[id]?.difficulty?.match(/난이도\s*([●◐○]{5})/)?.[1];
  return {marks:marks||'',value:marks?[...marks].reduce((sum,c)=>sum+(c==='●'?1:c==='◐'?.5:0),0):Infinity};
}
