#!/usr/bin/env python3
"""일반기계기사 필기 기출(레퍼런스 사이트 engineer-data.json) → 게임 데이터.

  python3 tools/import_engineer.py

읽는 것: 기계공부-학습사이트/site/engineer-data.json, engineer-diagrams/*.svg
만드는 것(손으로 고치지 않는다 — 다시 돌리면 덮어쓴다):
  data/qs.js            window.QS                  문항(키 = 회차-번호, 예 2024-1-23)
  data/explanations.js  window.QUESTION_EXPLANATIONS 풀이(given·find·key·steps·mistakes·check …)
  data/figures.js       window.QUESTION_FIGURES    문제 그림(assets/qfig/eng/*.svg)

문항 한 줄: {r:'2024-1', n:23, subj:'기계열역학', s:2, sn:3, t:'제목', kind:'calc'|'concept',
            q:'문제', ch:['…'×4], a:1~4, step:6, audit?:'…'}
  · s = 과목 번호(1 재료역학 … 5 제작법·동역학), sn = 과목 안 번호(1~20), n = 시험지 번호(1~100)
  · step = 학습 계단 단(6 = 실전 기출). 연습 문제(data/drills.js)는 1~5.
  · audit = 레퍼런스가 정답을 의심했는데 아직 검증하지 않은 문항. 점검 도구가 경고로 보여 준다.
  · v = 검증 결과(tools/qfix.json): verified / restored(깨진 보기·수치를 되살림) / corrected(정답을 고침) / excluded(결함 — x:1)
    qfix.json의 stem_strip·stem_replace·choices·answer·steps를 레퍼런스 위에 덮어쓰고, note를 해설의 「주의」로 쓴다.
"""
import json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, '기계공부-학습사이트', 'site')
FIG_DIR = os.path.join(ROOT, 'assets', 'qfig', 'eng')
SUBJ_SHORT = {1: '재료역학', 2: '기계열역학', 3: '기계유체역학', 4: '기계재료 및 유압기기', 5: '기계제작법 및 기계동력학'}


SUP = str.maketrans('0123456789-', '⁰¹²³⁴⁵⁶⁷⁸⁹⁻')
# PDF 줄바꿈이 한글 낱말 가운데를 끊은 곳은 붙이고(기본), 실제 낱말 경계였던 곳만 띄운다. 2026.11.30 107곳을 읽고 정함.
SPACE_BREAKS = {
 '2024-1-68': ['회로는', '관계없이'], '2026-1-2': ['반력'], '2026-1-23': ['변하는'], '2026-1-37': ['온도는'],
 '2026-1-46': ['공기는', '탱크'], '2026-1-52': ['다음'], '2026-1-57': ['평균'], '2026-1-77': ['쪽으로'],
 '2026-1-86': ['움직인다면'], '2026-1-90': ['특수'], '2026-1-93': ['B점에'], '2026-1-96': ['때'], '2026-1-98': ['값이'],
 '2026-1-100': ['수직으로', '3m까지'], '2026-2-4': ['때 보'], '2026-2-9': ['상태에서의'], '2026-2-11': ['체적당'],
 '2026-2-16': ['43mm라면'], '2026-2-20': ['A이고'], '2026-2-24': ['공기의'], '2026-2-27': ['수증기의'],
 '2026-2-34': ['발생하고'], '2026-2-40': ['일은'], '2026-2-53': ['밑바닥에서'], '2026-2-56': ['옳은'], '2026-2-59': ['할'],
 '2026-2-60': ['유체는 축'], '2026-2-69': ['가공성이'], '2026-2-80': ['인정되는'], '2026-2-85': ['특수'],
 '2026-2-87': ['단위는'], '2026-2-88': ['x는'], '2026-2-94': ['K는'],
}
KEEP_BREAK = re.compile(r'[ⓐ-ⓩ㉠-㉻]|주어진 관계|[a-zA-Z]\(t\)=|u=0|물:')
PARTICLE = '이로은는을를의에과와'


PARTICLE_SPLIT = re.compile(r'(?<=[가-힣]) (은|는|을|를|의|에서|으로|이다|인가)(?=[?.,)\s])')
TYPO = {'굽힘강성 티는': '굽힘강성 EI는', '굽힘강성 El는': '굽힘강성 EI는', '굽힘 가성': '굽힘 강성', '방출도기': '방출되기',
        'm³kg,': 'm³/kg,', '단전자': '단진자', '약몇': '약 몇', '가 솔린': '가솔린', '소 성 충돌': '소성 충돌', '저항 력': '저항력',
        '속 도 v': '속도 v', '유입관호의': '유입 관로의', 'dislacement': 'displacement'}


def tidy_words(t):
    t = PARTICLE_SPLIT.sub(lambda m: m[1], t)
    for a, b in TYPO.items(): t = t.replace(a, b)
    return t


def tidy_chars(t):
    """첨자·가운뎃점·단위 지수만 고친다(줄바꿈·띄어쓰기는 그대로). 해설에 쓴다."""
    t = t.replace('ᆞ', '·').replace(' · ', '·') if 'ᆞ' in t else t
    t = re.sub(r'(?<=[A-Za-z])\?(?=[A-Za-z])', '·', t)
    t = re.sub(r'<sup>([^<]+)</sup>', lambda m: '^' + m[1], t)
    t = re.sub(r'(?<![\d.])10-(\d{1,2})(?![\d.])', lambda m: '10' + ('-' + m[1]).translate(SUP), t)
    t = re.sub(r'(?<![A-Za-z])(mm|cm|km|m)([234])(?![0-9.])', lambda m: m[1] + m[2].translate(SUP), t)
    t = re.sub(r'(?<=/)s2(?![0-9])', 's²', t)
    return t.replace('Fe3C', 'Fe₃C').replace('M3C', 'M₃C')


def tidy_deep(x):
    if isinstance(x, str): return tidy_chars(x)
    if isinstance(x, list): return [tidy_deep(i) for i in x]
    if isinstance(x, dict): return {k: tidy_deep(v) for k, v in x.items()}
    return x


def tidy_text(key, t):
    """레퍼런스 문제 글의 PDF 흔적 정리. 정답·뜻은 바꾸지 않는다."""
    t = t.replace('ᆞ', '·')
    t = re.sub(r'(?<=[A-Za-z])\?(?=[A-Za-z])', '·', t)                       # N?m → N·m
    t = re.sub(r'<sup>([^<]+)</sup>', lambda m: '^' + m[1], t)
    t = re.sub(r'(?<![\d.])10-(\d{1,2})(?![\d.])', lambda m: '10' + ('-' + m[1]).translate(SUP), t)   # 10-5 → 10⁻⁵
    t = re.sub(r'(?<![A-Za-z])(mm|cm|km|m)([234])(?![0-9.])', lambda m: m[1] + m[2].translate(SUP), t)  # m3 → m³
    t = re.sub(r'(?<=/)s2(?![0-9])', 's²', t)                                   # m/s2, rad/s2
    t = t.replace('Fe3C', 'Fe₃C').replace('M3C', 'M₃C')
    out, sp = [], SPACE_BREAKS.get(key, [])
    parts = t.split('\n')
    for i, part in enumerate(parts):
        if i == 0: out.append(part); continue
        prev, nxt = out[-1], part
        a, b = (prev.rstrip()[-1:] or ' '), (nxt.lstrip()[:1] or ' ')
        if KEEP_BREAK.match(nxt.lstrip()): out.append('\n' + nxt.lstrip()); continue
        han = lambda c: '가' <= c <= '힣'
        if han(a) and han(b) and not any(prev.rstrip().endswith(w) for w in sp): out.append(nxt.lstrip())
        elif not han(a) and a != ' ' and b in PARTICLE: out.append(nxt.lstrip())
        else: out.append(' ' + nxt.lstrip())
    t = ''.join(out)
    return tidy_words(re.sub(r'[ \t]{2,}', ' ', t).strip())


def js(name, obj, head):
    body = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    return f'{head}\nwindow.{name}=Object.freeze({body});\n'


def main():
    data = json.load(open(os.path.join(SRC, 'engineer-data.json'), encoding='utf-8'))
    fix = json.load(open(os.path.join(ROOT, 'tools', 'qfix.json'), encoding='utf-8'))
    meta_step = re.compile(r'원문 답안|원문 정답|정답 검증|검증 한계|다른 해석|원문의 추가')
    qs, ex, figs = [], {}, {}
    os.makedirs(FIG_DIR, exist_ok=True)
    for q in data['questions']:
        r, n = q['round'], q['number']
        key = f'{r}-{n}'
        e = q['explanation']
        item = {'r': r, 'n': n, 'subj': q['subject'], 's': q['subjectIndex'], 'sn': q['n'],
                't': q['title'], 'kind': e.get('kind', 'calc'), 'q': tidy_text(key, q['stem']), 'ch': [tidy_text(key, c) for c in q['choices']],
                'a': q['answer'], 'step': 6}
        ex[key] = {k: (e[k] if k == 'caution' else tidy_deep(e[k])) for k in ('given', 'find', 'key', 'conditions', 'terms', 'reason', 'steps', 'mistakes', 'check', 'caution') if e.get(k)}
        # 레퍼런스의 「원문 정답 N번: X — 원문 오류·조건 한계는 주의사항 확인」 → 「→ ③ X」 (2025-2·2025-3회 마지막 단계)
        def tidy(f):
            m = re.match(r'원문 정답 (\d)번:\s*(.*?)(\s*—\s*원문 오류.*)?$', f)
            return f'→ {"①②③④⑤"[int(m[1]) - 1]} {m[2]}'.rstrip() if m else f
        if ex[key].get('steps'):
            ex[key]['steps'] = [[*st[:2], tidy(st[2])] if len(st) > 2 else st for st in ex[key]['steps']]
        f = fix.get(key)
        st = (e.get('answerAudit') or {}).get('status')
        if f:
            if f.get('stem'): item['q'] = f['stem']
            if f.get('stem_strip') and item['q'].startswith(f['stem_strip']): item['q'] = item['q'][len(f['stem_strip']):]
            if f.get('stem_replace'):
                a, b = f['stem_replace']; assert a in item['q'], key; item['q'] = item['q'].replace(a, b)
            for n, t in (f.get('choices') or {}).items(): item['ch'][int(n) - 1] = t
            if f.get('answer'): item['a'] = f['answer']
            item['v'] = f['status']
            if f['status'] == 'excluded': item['x'] = 1
            x = ex[key]
            # 마지막 단계 「→ ④ …」가 되살리기 전 보기 문구를 들고 있으면 새 보기·정답으로 맞춘다
            for st in x.get('steps', []):
                m = re.match(r'→ ([①②③④⑤]) ', st[2]) if len(st) > 2 else None
                if m:
                    n = "①②③④⑤".index(m[1]) + 1
                    if f.get('answer'): n = f['answer']
                    st[2] = f'→ {"①②③④⑤"[n - 1]} {item["ch"][n - 1]}'
            if f['status'] != 'text':   # text = 첨자만 되살림, 해설은 그대로
                x['steps'] = f['steps'] if f.get('steps') else [s for s in x.get('steps', []) if not meta_step.search(s[0] + (s[1] if len(s) > 1 else ''))]
                x['caution'] = f['note']
                x['conditions'] = [c for c in x.get('conditions', []) if '원문' not in c]
        elif st in ('source_error', 'source-ambiguity-or-numerical-discrepancy', 'unverifiable'):
            item['audit'] = st
        qs.append(item)
        stem = [g for g in q['diagrams'] if g['field'] == 'stem']
        pics = sorted((g for g in q['diagrams'] if isinstance(g['field'], int)), key=lambda g: g['field'])
        expl = [g for g in q['diagrams'] if g['field'] == 'explanation']

        def copy(g):
            name = os.path.basename(g['src'])
            shutil.copyfile(os.path.join(SRC, g['src'].lstrip('/')), os.path.join(FIG_DIR, name))
            return f'assets/qfig/eng/{name}'
        f = {}
        if stem:
            f['src'] = copy(stem[0]); f['alt'] = stem[0].get('alt', '')
        if len(pics) == len(q['choices']):
            f['choices'] = [{'src': copy(g), 'name': g.get('alt', '')} for g in pics]
        if expl:
            f['exp'] = copy(expl[0]); f['expAlt'] = expl[0].get('alt', '')
        if f:
            figs[key] = f
    head = '// 자동 생성: python3 tools/import_engineer.py (원본 = 기계공부-학습사이트/site/engineer-data.json). 손으로 고치지 않는다.'
    open(os.path.join(ROOT, 'data', 'qs.js'), 'w', encoding='utf-8').write(
        head + '\n// 일반기계기사 필기 기출. 연습 문제는 data/drills.js가 이 뒤에 붙인다.\n'
        + 'window.QS=' + json.dumps(qs, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(ROOT, 'data', 'explanations.js'), 'w', encoding='utf-8').write(
        head + '\nwindow.QUESTION_EXPLANATIONS=' + json.dumps(ex, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(ROOT, 'data', 'figures.js'), 'w', encoding='utf-8').write(
        head + '\nwindow.QUESTION_FIGURES=' + json.dumps(figs, ensure_ascii=False, separators=(',', ':')) + ';\n')
    rounds = sorted({q['r'] for q in qs})
    from collections import Counter
    print(f'문항 {len(qs)} · 회차 {", ".join(rounds)} · 그림 {len(figs)} · 미검증 의심 {sum(1 for q in qs if "audit" in q)} · 검증 {dict(Counter(q["v"] for q in qs if "v" in q))}')
    missing = [k for k in fix if not k.startswith(('_', 'P')) and k not in {f"{q['r']}-{q['n']}" for q in qs}]
    if missing: print('qfix.json에 있는데 문항이 없음:', missing)


if __name__ == '__main__':
    sys.exit(main())
