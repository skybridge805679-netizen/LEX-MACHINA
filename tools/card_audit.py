#!/usr/bin/env python3
"""카드 누락 점검: 기출 1,210문항(기사 600 + 공기업 610)의 풀이식이 영창 카드로 표현되는지 1차 대조한다.

  python3 tools/card_audit.py [--all]   → docs/카드-누락-점검.md

· 풀이 단계의 식 칸에서 「기호 = 기호식」 꼴(숫자만 넣은 줄은 뺌)을 뽑는다.
· 식에 나온 기호(σ, P, A, …)의 집합이 그 문항 개념(또는 선수 개념)의 카드 하나의 기호 집합에 거의 들어가면 「덮임」.
· 개념형 문항(보기 고르기)은 그 개념 진명 카드 이름의 낱말(2자 이상)이 문제·보기 글에 나오는지 본다(진명 점검).
· 덮이지 않은 식·문항만 문서에 남긴다 → 사람이 읽고 카드를 더하거나, 「카드가 필요 없음」(정의 풀어 쓰기·대수 정리 등)으로 판정해
  아래 REVIEWED에 적는다. 다시 돌리면 판정한 것은 빠진다.
"""
import json, os, re, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, '기계공부-학습사이트', 'site')
UNITS = r'(?<![A-Za-z])(?:kN|MN|N|mm|cm|km|m|kg|g|s|min|h|Pa|kPa|MPa|GPa|J|kJ|W|kW|MW|PS|rpm|rev|K|℃|°C|L|cc|rad|Hz|cal|kcal|atm|bar|mmHg|St|P|cP|RT|kgf)(?:[²³⁴]|\^?\d)?(?![A-Za-z])'
GREEK = 'αβγδεζηθικλμνξοπρστυφχψωΓΔΘΛΞΠΣΦΨΩ'
# 사람이 판독을 끝낸 문항: tools/card_audit_reviewed.json(문항 키 → 판정 메모). 2026.11.30 517줄 전수 판독 →
# 빠진 공식 약 75장을 cards.js에 더하고, 남은 줄은 「대입·대수 정리·적분 유도·정의 풀어 쓰기 — 카드 불필요(또는 이미 카드로 덮임)」로 판정.
_RV = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'card_audit_reviewed.json')
REVIEWED = json.load(open(_RV, encoding='utf-8')) if os.path.exists(_RV) else {}


def jsobj(path, name):
    s = open(path, encoding='utf-8').read(); i = s.index(name + '=') + len(name) + 1
    return json.loads(s[i:s.rindex(';')])


def norm_sym(t):
    t = t.translate(str.maketrans('₀₁₂₃₄₅₆₇₈₉ₐₑₒₓₚₘₙₜ', '0123456789aeoxpmnt'))
    return t


def symbols(expr):
    """식에 나온 기호 글자 집합. 교재식은 PL·EI처럼 붙여 쓰므로 글자 하나씩(아래첨자 숫자는 버림). 한글·단위는 뺀다."""
    e = norm_sym(expr)
    e = re.sub(r'(sin|cos|tan|ln|log|exp|sqrt|max|min|√|π|pi)', ' ', e)
    e = re.sub(UNITS, ' ', e)
    return set(re.findall(r'[A-Za-z' + GREEK + r']', e))


def card_syms(c):
    out = set()
    for v in c.get('sym', {}).values():
        lab = norm_sym(v['label'])
        m = re.search(r'[A-Za-z' + GREEK + r']', lab)
        if m: out |= set(re.findall(r'[A-Za-z' + GREEK + r']', lab)[:2]) if len(lab) <= 3 else {m.group(0)}
    return out


def main():
    s = open(os.path.join(ROOT, 'data', 'concepts.js'), encoding='utf-8').read()
    pre = {m[1]: re.findall(r"'([^']+)'", m[3]) for m in re.finditer(r"\{id:'([^']+)',name:'([^']+)'.*?pre:\[([^\]]*)\]", s)}
    kind = dict(re.findall(r"\{id:'([^']+)',name:'[^']+',part:'[^']+',subj:'[^']+',kind:'([^']+)'", s))
    cards = open(os.path.join(ROOT, 'data', 'cards.js'), encoding='utf-8').read()
    import subprocess
    out = subprocess.run(['node', '-e', "global.window={};eval(require('fs').readFileSync('data/cards.js','utf8'));console.log(JSON.stringify(window.CARDS))"], cwd=ROOT, capture_output=True, text=True).stdout
    ALL = json.loads(out)
    CARDS = [c for c in ALL if c['type'] in ('spell', 'convert')]
    TN = defaultdict(list)
    STOP = {'순서', '회로', '밸브', '기호', '특징', '영향', '종류', '측정', '시험', '가공', '작업'}
    for c in ALL:
        if c['type'] == 'truename': TN[c['concept']] += [w for w in re.split(r'[ ()·,]+', c['name']) if len(w) >= 2 and w not in STOP]
    by_con = defaultdict(list)
    for c in CARDS: by_con[c['concept']].append(c)
    def ancestors(c, seen=None):
        seen = seen or set()
        for p in pre.get(c, []):
            if p not in seen: seen.add(p); ancestors(p, seen)
        return seen
    qmap = jsobj(os.path.join(ROOT, 'data', 'qmap.js'), 'window.QMAP')
    E = jsobj(os.path.join(ROOT, 'data', 'explanations.js'), 'window.QUESTION_EXPLANATIONS')
    QS = {f"{q['r']}-{q['n']}": q for q in jsobj(os.path.join(ROOT, 'data', 'qs.js'), 'window.QS')}
    t = open(os.path.join(REF, 'claude-explanations.js'), encoding='utf-8').read(); CL = json.loads(t[t.index('{'):t.rindex('}') + 1])
    items = []
    for k, st in ((k, E[k].get('steps', [])) for k in E):
        if QS[k].get('kind') == 'calc': items.append((k, [x[2] for x in st if len(x) > 2]))
    for k, v in CL.items():
        if v.get('kind') == 'calc': items.append(('P' + k, [x.get('m', '') for x in v.get('steps', [])]))
    report = defaultdict(list); total = covered = 0
    for k, forms in items:
        c = qmap.get(k)
        if not c or k in REVIEWED: continue
        pool = [cd for cc in [c, *ancestors(c)] for cd in by_con.get(cc, [])]
        pool_all = CARDS
        for f in forms:
            for part in re.split(r'[;；]|→|,\s(?=[A-Za-z' + GREEK + r'])', f):
                part = part.strip()
                if '=' not in part: continue
                lhs, rhs = part.split('=', 1); rhs = rhs.split('=')[0]
                syms = symbols(lhs) | symbols(rhs)
                if len(symbols(rhs)) == 0 or len(syms) < 2: continue   # 숫자 대입·한 기호짜리는 뺀다
                total += 1
                best = max((len(syms & card_syms(cd)) / len(syms) for cd in pool_all), default=0)
                if best >= 0.75: covered += 1; continue
                report[c].append((k, part[:90], round(best, 2)))
    qt = open(os.path.join(REF, 'question-text.js'), encoding='utf-8').read(); QT = json.loads(qt[qt.index('{'):qt.rindex('}') + 1])
    tn_total, tn_miss = 0, defaultdict(list)
    for k, c in qmap.items():
        if kind.get(c) == 'calc' or 'tn:' + k in REVIEWED: continue
        if k[0] == 'P':
            if CL[k[1:]].get('kind') == 'calc': continue
            x = QT[k[1:]]; text = ' '.join([x['stemText'], x['bodyText']] + [o['text'] for o in x['options']])
        else:
            if QS[k].get('kind') == 'calc': continue
            text = QS[k]['q'] + ' ' + ' '.join(QS[k]['ch'])
        tn_total += 1
        if not any(w in text for w in TN.get(c, [])): tn_miss[c].append((k, text[:80]))
    L = ['# 카드 누락 점검 (자동 생성 1차 대조)', '', f'> `python3 tools/card_audit.py`. 판독 끝난 문항 {len(REVIEWED)}개를 뺀 기출 풀이의 기호식 {total}줄 중 카드 기호와 75% 이상 겹치는 {covered}줄을 「덮임」으로 보고, 나머지만 개념별로 적는다.',
         '> 사람이 읽고 카드를 더하거나 「카드 불필요」로 판정해 도구의 `REVIEWED`에 적는다.', '']
    for c in sorted(report, key=lambda x: -len(report[x])):
        L.append(f'## {c} ({kind.get(c)}) — {len(report[c])}줄'); L += [f'- {k}: `{p}` ({b})' for k, p, b in report[c]]; L.append('')
    L += ['# 진명 점검(개념형 문항)', '', f'> 개념형 문항 {tn_total}개 중 그 개념의 진명 카드 낱말이 문제·보기에 하나도 안 나오는 {sum(map(len, tn_miss.values()))}개. 읽고 카드를 더하거나 판정을 `tn:문항키`로 적는다.', '']
    for c in sorted(tn_miss, key=lambda x: -len(tn_miss[x])):
        L.append(f'## {c} — {len(tn_miss[c])}문항'); L += [f'- {k}: {t}' for k, t in tn_miss[c]]; L.append('')
    open(os.path.join(ROOT, 'docs', '카드-누락-점검.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    if '--mark' in sys.argv:   # 지금 남은 문항을 판독 완료로 기록(직접 다 읽은 뒤에만)
        for c, rows in report.items():
            for k, _, _ in rows: REVIEWED.setdefault(k, sys.argv[sys.argv.index('--mark') + 1])
    if '--mark-tn' in sys.argv:
        for c, rows in tn_miss.items():
            for k, _ in rows: REVIEWED.setdefault('tn:' + k, sys.argv[sys.argv.index('--mark-tn') + 1])
    if '--mark' in sys.argv or '--mark-tn' in sys.argv:
        json.dump(REVIEWED, open(_RV, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
    print(f'기호식 {total} · 덮임 {covered} · 남은(판독 필요) {total - covered} · 판독 끝난 문항 {len(REVIEWED)} · 개념 {len(report)}')
    print(f'진명: 개념형 문항 {tn_total} · 진명 낱말 없음 {sum(map(len, tn_miss.values()))}')


if __name__ == '__main__':
    main()
