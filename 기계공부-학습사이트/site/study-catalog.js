import {deep as reviewed} from './deep-explanations.js?v=20260930-deep1';
import {claudeDraft} from './claude-explanations.js?v=20261001-coach1';

// User-supplied Claude review; independent source checks remain separately tracked.
const revisedChecks = new Set(["4-13", "6-20", "7-25", "8-6", "10-39", "10-50", "12-39", "13-33"]);
export const deep = Object.fromEntries(Object.entries(claudeDraft).map(([id,d])=>[id,{
  imported:true,version:revisedChecks.has(id)?102:101,sourceChecked:false,
  given:d.read.given.map(([symbol,value,phrase])=>[phrase,`${symbol} = ${value}`]),
  find:d.read.find.join(' · '),key:d.read.key,reason:d.why,
  conditions:[d.cond],terms:d.symbols,formula:'',
  steps:d.steps.map(s=>[s.t,s.b,s.m]),
  options:d.choices?.map(c=>[c.n,c.ok?'옳은 설명':'틀린 설명',c.note]),
  mistakes:d.pitfalls.map(p=>[p.c,p.t]),
  check:{prompt:d.blank.q,choices:d.blank.options,answer:d.blank.answer,explain:d.blank.why},
  math:d.math,tables:d.tables,figure:d.figure,flag:d.flag
}]));
Object.assign(deep,reviewed);
// Preserve the reviewed explanation while retaining the question's authored type.
for (const [id,e] of Object.entries(deep)) e.kind=claudeDraft[id].kind;
export const lessonLabels={
 calc:{intro:'문제의 말에서 첫 식까지',start:'주어진 것과 구할 것',find:'구할 것',conditions:'먼저 확인할 조건',terms:'기호·용어를 말로 읽기',method:'첫 식을 고르는 이유',steps:'계산을 한 단계씩 따라가기',check:'마지막 한 단계, 직접 확인하기'},
 concept:{intro:'핵심 개념으로 보기 판단하기',start:'문제의 단서와 판단할 내용',find:'판단할 내용',conditions:'판단에 필요한 전제와 예외',terms:'핵심 용어와 뜻 구별하기',method:'이 개념으로 판단하는 이유',steps:'개념을 보기에 적용하기',check:'개념을 구별할 수 있는지 확인하기'},
 select:{intro:'분류 기준으로 보기 구별하기',start:'분류할 대상과 선택할 내용',find:'선택할 내용',conditions:'분류 기준과 주의할 범위',terms:'대상의 이름과 특징 구별하기',method:'보기를 나누는 기준',steps:'대상별로 기준에 대조하기',check:'분류 기준을 직접 적용하기'}
};
export const reviewedIds=Object.keys(reviewed);
export function searchExplanation(id){const e=deep[id];return e?[e.key,e.reason,e.find,...e.given.flat(),...e.terms.flat(),...e.steps.flat(),...(e.options||[]).flat(),...e.mistakes.flat()].join(' '):''}
