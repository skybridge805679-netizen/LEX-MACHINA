#!/usr/bin/env python3
"""몬스터 레벨과 모험가 랭크 기준(docs/배틀-설계.md §2).

  python3 tools/monster_levels.py   → data/levels.js

레벨(1~99) = 3 + 5.5 × 개념 깊이 + 4 × (풀이 단계 수 − 2) + 등급 보정 + 계통 보정
  · 개념 깊이: 선수 관계를 거슬러 올라가는 가장 긴 사슬 길이(0~13). 늦게 배우는 개념일수록 높다.
  · 풀이 단계 수: 기사 = 레퍼런스 해설 steps, 공기업 = claude-explanations steps, 연습 문제 = 4단 1단계.
  · 등급: 4단 잡몹 0, 5단 보스(분해 기출) +6, 6단 네임드(실전) +3, 복습 재출몰 +2, 2부 시험장 +8.
  · 계통: 계산형 +2, 혼합 +1, 식별형 0.
모험가 랭크: 처음 쓰러뜨린 개체의 레벨 합(첫 시도에 쓰러뜨리면 ×1.5)이 포인트. 기준은 1부 전체 포인트의 비율.
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, '기계공부-학습사이트', 'site')
TIER = {'wave': 0, 'boss': 6, 'named': 3, 'review': 2, 'exam': 8, 'spare': 0}
LINE = {'calc': 2, 'mixed': 1, 'concept': 0}
RANKS = [('F', 0), ('E', .03), ('D', .10), ('C', .22), ('B', .38), ('A', .58), ('S', .80)]


def jsobj(path, name):
    s = open(path, encoding='utf-8').read()
    i = s.index(name + '=') + len(name) + 1
    return json.loads(s[i:s.rindex(';')])


def main():
    s = open(os.path.join(ROOT, 'data', 'concepts.js'), encoding='utf-8').read()
    cs = {m[1]: dict(kind=m[5], pre=re.findall(r"'([^']+)'", m[6]))
          for m in re.finditer(r"\{id:'([^']+)',name:'([^']+)',part:'([^']+)',subj:'([^']+)',kind:'([^']+)',pre:\[([^\]]*)\]", s)}
    depth = {}
    def d(c):
        if c not in depth: depth[c] = 0 if not cs[c]['pre'] else 1 + max(d(p) for p in cs[c]['pre'])
        return depth[c]
    for c in cs: d(c)
    qmap = jsobj(os.path.join(ROOT, 'data', 'qmap.js'), 'window.QMAP')
    plan = jsobj(os.path.join(ROOT, 'data', 'plan.js'), 'window.PLAN')
    steps = {f"{q['round']}-{q['number']}": len(q['explanation'].get('steps', []))
             for q in json.load(open(os.path.join(REF, 'engineer-data.json'), encoding='utf-8'))['questions']}
    t = open(os.path.join(REF, 'claude-explanations.js'), encoding='utf-8').read()
    steps.update({'P' + k: len(v.get('steps', [])) for k, v in json.loads(t[t.index('{'):t.rindex('}') + 1]).items()})
    tier = {}
    for c, p in plan['concepts'].items():
        if p['split']: tier[p['split']] = 'boss'
        for k in p['real']: tier[k] = 'named'
        for k, _ in p['review']: tier[k] = 'review'
        for k in p['spare']: tier[k] = 'spare'
    lv = lambda c, st, tr: max(1, min(99, round(3 + 5.5 * depth[c] + 4 * (st - 2) + TIER[tr] + LINE[cs[c]['kind']])))
    q = {}
    for k, c in qmap.items():
        tr = tier.get(k) or ('exam' if k not in plan['excluded'] else 'spare')
        q[k] = lv(c, max(1, steps.get(k, 3)), tr)
    # 연습 문제(4단 잡몹): data/drills.js의 unit·step
    # drills.js + drills-t.js(줄인 문법 T(...))를 node로 읽어 번호·개념·단을 얻는다
    import subprocess, json as _json
    js = "global.window={};require('./data/drills.js');require('./data/drills-t.js');console.log(JSON.stringify(window.QS.filter(q=>q.r==='연습').map(q=>[q.n,q.unit,q.step])))"
    for n_, unit_, step_ in _json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT, text=True)):
        q[f'연습-{n_}'] = lv(unit_, 1, 'wave' if step_ == 4 else 'boss')
    total = sum(v for k, v in q.items() if k in tier or k.startswith('연습-')) * 1.5
    ranks = [[r, round(total * f)] for r, f in RANKS]
    conc = {c: {'depth': depth[c], 'base': lv(c, 2, 'wave')} for c in cs}
    open(os.path.join(ROOT, 'data', 'levels.js'), 'w', encoding='utf-8').write(
        '// 자동 생성: python3 tools/monster_levels.py — 몬스터 레벨(문항 키 → 1~99), 종족(개념) 기본 레벨, 모험가 랭크 기준 포인트.\n'
        'window.LEVELS=' + json.dumps({'concepts': conc, 'q': q, 'ranks': ranks}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    vals = sorted(v for k, v in q.items() if not k.startswith('연습-'))
    print(f'몬스터 {len(q)} · 레벨 최저 {vals[0]} · 중앙 {vals[len(vals)//2]} · 최고 {vals[-1]} · 랭크 {ranks}')


if __name__ == '__main__':
    main()
