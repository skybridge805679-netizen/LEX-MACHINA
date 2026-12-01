#!/usr/bin/env python3
"""계단 5·6단과 복습에 쓸 기출을 개념마다 배정한다(docs/학습-설계.md §5).

  python3 tools/plan_stairs.py   → data/plan.js, docs/계단표.md

읽는 것: data/concepts.js(개념·마디), data/qmap.js(문항→개념, tools/map_concepts.py가 만든다), data/stairs.js(계단 1~4단),
        레퍼런스의 기사·공기업 문항(풀이 단계 수 = 난이도 대용).
규칙
  · 예약 없음(2026.11.30 주인님: 실전 시험은 게임 밖 — 2부 시험용으로 아껴 둔 기사 2026-2회·공기업 P13·P14도 1부에 쓴다).
  · 5단 분해 기출은 한번 정하면 고정한다(data/bosses.js가 그 문항으로 손으로 만들어져 있다) — 지금 data/plan.js의 split을 그대로 읽어 잠근다.
  · 5단 분해 기출: 계산 개념은 풀이 단계가 가장 많은 기사 계산 문항 1개(같으면 최신 회차),
                   개념 식별 개념은 보기별 해설이 있는 공기업 문항 1개(보기 쪼개기 O/X), 없으면 기사.
  · 6단 실전: 남은 것에서 기사 최대 2 + 공기업 최대 1(단계 수가 중간쯤인 것부터). 0부 개념은 없음 — 0부에는 기출을 내지 않는다(그 기출은 1-1부터 복습 칸으로).
  · 0부 5단 보스는 새로 만든 연습 문제(SPLIT_OVERRIDE의 연습-470~500).
  · 복습: 남은 것을 그 개념 마디 뒤 +1·+3·+7 마디의 복습 칸에 1문항씩(간격 반복). 마지막 마디를 넘으면 2부 약점 보충으로.
  · 나머지: 남는 풀(복습 의뢰·커뮤 어울리기·재영창 원문).
  · 한 문항은 어디에도 한 번만 들어간다.
  · 검증에서 결함으로 뺀 문항(data/qs.js의 x:1, tools/qfix.json status excluded)은 배정하지 않는다.
"""
import json, os, re
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, '기계공부-학습사이트', 'site')
RESERVED_ROUND = None   # 예약 없음(2026.11.30)
RESERVED_SETS = set()
# 5단 분해 기출을 손으로 정한 개념(카드로 쪼갤 수 없는 문항 대신): 개념 → 문항 키
SPLIT_OVERRIDE = {
    # 0부: 자기 기출이 없어 생활 속 상황으로 새로 만든 연습 문제가 5단 보스(data/drills-t.js 끝, data/bosses.js)
    'arith': '연습-470',
    'unit-si': '연습-471',
    'pow10': '연습-472',
    'algebra-move': '연습-473',
    'fraction': '연습-474',
    'power-root': '연습-475',
    'proportion': '연습-476',
    'log-exp': '연습-477',
    'circle': '연습-478',
    'volume': '연습-479',
    'trig': '연습-480',
    'angle-rad': '연습-481',
    'mass-weight': '연습-482',
    'force-resolve': '연습-483',
    'friction': '연습-484',
    'work-energy': '연습-485',
    'pressure': '연습-486',
    'speed-accel': '연습-487',
    'newton-law': '연습-488',
    'graph-slope': '연습-489',
    'graph-area': '연습-490',
    'calculator': '연습-491',
    'unit-prefix': '연습-492',
    'unit-convert': '연습-493',
    'force-vector': '연습-494',
    'moment': '연습-495',
    'equilibrium': '연습-496',
    'centroid': '연습-497',
    'power': '연습-498',
    'temperature': '연습-499',
    'dimension': '연습-500',
    'strain-energy': '2025-2-16',   # 2024-1-14(원추 자중 에너지)는 적분이 필요해 카드로 쪼갤 수 없다
    'work-heat': '2026-1-39',       # 2026-1-23(비선형 스프링 일)은 적분이 필요하다
}


def concepts():
    s = open(os.path.join(ROOT, 'data', 'concepts.js'), encoding='utf-8').read()
    out = [dict(id=m[1], name=m[2], part=m[3], subj=m[4], kind=m[5], pre=re.findall(r"'([^']+)'", m[6]))
           for m in re.finditer(r"\{id:'([^']+)',name:'([^']+)',part:'([^']+)',subj:'([^']+)',kind:'([^']+)',pre:\[([^\]]*)\]", s)]
    parts = dict(re.findall(r"'(\d-\d)':'([^']+)'", s[s.index('window.PARTS'):]))
    return out, parts


def qmap():
    s = open(os.path.join(ROOT, 'data', 'qmap.js'), encoding='utf-8').read()
    return json.loads(s[s.index('{'):s.rindex('}') + 1])


def difficulty():
    """키 → (풀이 단계 수, kind, 보기별 해설 있음)"""
    d = {}
    for q in json.load(open(os.path.join(REF, 'engineer-data.json'), encoding='utf-8'))['questions']:
        e = q['explanation']
        d[f"{q['round']}-{q['number']}"] = (len(e.get('steps', [])), e.get('kind', 'calc'), False)
    s = open(os.path.join(REF, 'claude-explanations.js'), encoding='utf-8').read()
    for k, c in json.loads(s[s.index('{'):s.rindex('}') + 1]).items():
        d['P' + k] = (len(c.get('steps', [])), c.get('kind', 'calc'), bool(c.get('choices')))
    return d


def excluded():
    q = json.load(open(os.path.join(ROOT, 'tools', 'qfix.json'), encoding='utf-8'))
    return {k for k, v in q.items() if not k.startswith('_') and v.get('status') == 'excluded'}


def reserved(k):
    return bool(RESERVED_ROUND and k.startswith(RESERVED_ROUND + '-')) or (k[0] == 'P' and k[1:].split('-')[0] in RESERVED_SETS)


def locked_splits():
    """지금 배정표의 5단 분해 기출(보스가 이미 그 문항으로 만들어져 있다) — 다시 돌려도 바꾸지 않는다"""
    f = os.path.join(ROOT, 'data', 'plan.js')
    if not os.path.exists(f): return {}
    s = open(f, encoding='utf-8').read(); d = json.loads(s[s.index('{'):s.rindex('}') + 1])
    return {c: v['split'] for c, v in d.get('concepts', {}).items() if v.get('split')}


def round_key(k):  # 최신 회차 먼저 비교용
    if k[0] == 'P':
        a, b = k[1:].split('-'); return (0, -int(a), int(b))
    y, r, n = k.split('-'); return (1, int(y) * 10 + int(r), -int(n))


def main():
    cs, parts = concepts()
    order = sorted(parts, key=lambda p: [int(x) for x in p.split('-')])
    qm, diff = qmap(), difficulty()
    pool, ex = defaultdict(list), excluded()
    for k, c in qm.items():
        if not reserved(k) and k not in ex: pool[c].append(k)
    plan, review_slots, spare = {}, defaultdict(list), []
    lock = {**locked_splits(), **SPLIT_OVERRIDE}
    for c in cs:
        ks = pool.get(c['id'], [])
        eng = [k for k in ks if k[0] != 'P']; pub = [k for k in ks if k[0] == 'P']
        used = set()
        split = None
        if c['id'] in lock and (lock[c['id']] in ks or lock[c['id']].startswith('연습-')): split = lock[c['id']]   # 0부 보스는 연습 문제(1부 기출 쪼개기)
        if split: pass
        elif c['kind'] == 'concept':
            cand = [k for k in pub if diff.get(k, (0, '', False))[2]] or pub or eng
            if cand: split = max(cand, key=lambda k: (diff[k][0], round_key(k)))
        else:
            cand = [k for k in eng if diff[k][1] == 'calc'] or eng or [k for k in pub if diff[k][1] == 'calc'] or pub
            if cand: split = max(cand, key=lambda k: (diff[k][0], round_key(k)))
        if split: used.add(split)
        def mid_sorted(lst):
            lst = [k for k in lst if k not in used]
            if not lst: return []
            m = sorted(diff[k][0] for k in lst)[len(lst) // 2]
            return sorted(lst, key=lambda k: (abs(diff[k][0] - m), [-x for x in round_key(k)[1:]]))
        # 0부에는 기출을 내지 않는다(2026.11.30 「6 실전은 1부부터」, 2026.12.01 주인님: 0부에 기출이 나오면 어렵다) — 0부 개념의 기출은 1부 복습 칸으로
        zero = c['part'].startswith('0-')
        real = [] if zero else mid_sorted(eng)[:2]; used.update(real)
        r2 = [] if zero else mid_sorted(pub)[:1]; real += r2; used.update(r2)
        rest = sorted([k for k in ks if k not in used], key=lambda k: (k[0] == 'P', round_key(k)))
        i = order.index('1-1') - 1 if zero else order.index(c['part']); rev = []   # 0부 개념의 복습은 1-1부터 +1·+3·+7
        for off in (1, 3, 7):
            if not rest: break
            j = i + off
            at = order[j] if j < len(order) else '2부'
            k = rest.pop(0); rev.append([k, at]); review_slots[at].append(k)
        spare += rest
        plan[c['id']] = {'split': split, 'real': real, 'review': rev, 'spare': rest}
    out = {'reserved': None, 'excluded': sorted(ex), 'concepts': plan}
    open(os.path.join(ROOT, 'data', 'plan.js'), 'w', encoding='utf-8').write(
        '// 자동 생성: python3 tools/plan_stairs.py — 개념마다 계단 5단(split)·6단(real)·복습(review: [문항, 나오는 마디])·남은 풀(spare).\n'
        '// 예약 없음(2026.11.30 — 실전 시험은 게임 밖). 5단 분해 기출은 고정(보스 데이터가 그 문항으로 만들어져 있다).\nwindow.PLAN=' +
        json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    # 문서
    st = open(os.path.join(ROOT, 'data', 'stairs.js'), encoding='utf-8').read()
    L = ['# 계단표 (자동 생성)', '', '> `python3 tools/plan_stairs.py`가 `data/concepts.js`·`data/stairs.js`·`data/qmap.js`로 만든다. 손으로 고치지 않는다.',
         '> 계단 1~4단 내용은 `data/stairs.js`, 5·6단·복습 문항은 배정 규칙(`tools/plan_stairs.py` 머리말)대로.', '',
         "- 예약 없음(2026.11.30 — 실전 시험은 게임 밖). 5단 분해 기출은 고정.", '']
    tot = defaultdict(int)
    for p in order:
        L += [f"## {p} {parts[p]}", '']
        for c in [c for c in cs if c['part'] == p]:
            m = re.search(r"'" + re.escape(c['id']) + r"':\{can:'([^']*)',feel:'([^']*)',talk:'([^']*)',read:'([^']*)'(?:,lab:'(\w+)')?", st)
            pl = plan[c['id']]
            L.append(f"### {c['name']} `{c['id']}` · {c['kind']}")
            if c['pre']: L.append(f"- 먼저: {', '.join('`' + x + '`' for x in c['pre'])}")
            if m:
                L += [f"- **할 수 있게 되는 것** {m[1]}", f"- 1 느끼기: {m[2]}" + (f" (LAB `{m[5]}`)" if m[5] else ''), f"- 2 말로: {m[3]}", f"- 3 식 읽기: {m[4]}"]
            L.append(f"- 5 분해 기출: {pl['split'] or '— (다음 개념의 기출 단계로 확인)'}")
            L.append(f"- 6 실전 기출: {' '.join(pl['real']) or '—'}")
            if pl['review']: L.append(f"- 복습: {' · '.join(f'{k}→{a}' for k, a in pl['review'])}")
            if pl['spare']: L.append(f"- 남은 풀 {len(pl['spare'])}")
            L.append('')
            tot['split'] += bool(pl['split']) and not pl['split'].startswith('연습-'); tot['split0'] = tot.get('split0', 0) + bool(pl['split'] and pl['split'].startswith('연습-')); tot['real'] += len(pl['real']); tot['review'] += len(pl['review']); tot['spare'] += len(pl['spare'])
    L[6:6] = [f"- 배정: 5단 분해 {tot['split']} · 6단 실전 {tot['real']} · 복습 {tot['review']} · 남은 풀 {tot['spare']} · 0부 연습 보스 {tot.get('split0', 0)} (합 {sum(v for k, v in tot.items() if k != 'split0')} = 1,210 − 결함 제외 {len(ex)}: {' '.join(sorted(ex))})", '']
    open(os.path.join(ROOT, 'docs', '계단표.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print(dict(tot), '합', sum(v for k, v in tot.items() if k != 'split0'))


if __name__ == '__main__':
    main()
