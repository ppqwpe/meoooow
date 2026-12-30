"""Bakes town/seoul.js: Seoul's 25 districts, the Han river and the subway network.

  python tools/seoul.py topo.json subway.json

topo.json    southkorea/seoul-maps  kostat/2013/json/seoul_municipalities_topo_simple.json  (KOSTAT census boundaries)
subway.json  korea-mcp (npm)        data/subway.json   (c) OpenStreetMap contributors, ODbL 1.0
"""
import json, sys, os
topo = json.load(open(sys.argv[1], encoding='utf-8')); sub = json.load(open(sys.argv[2], encoding='utf-8'))
sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']
def arc(i):
    a = topo['arcs'][~i if i < 0 else i]; x = y = 0; out = []
    for dx, dy in a:
        x += dx; y += dy; out.append((round(x * sx + tx, 4), round(y * sy + ty, 4)))
    return out[::-1] if i < 0 else out
SOUTH = set('강서구 양천구 구로구 금천구 영등포구 동작구 관악구 서초구 강남구 송파구 강동구'.split())
gu, use = [], {}
for g in list(topo['objects'].values())[0]['geometries']:
    name = g['properties']['name']; polys = g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]
    rings = []
    for p in polys:
        ring = []
        for i in p[0]:
            use.setdefault(~i if i < 0 else i, set()).add(name in SOUTH)
            pts = arc(i); ring += pts if not ring else pts[1:]
        rings.append([c for pt in ring for c in pt])
    gu.append([name, 1 if name in SOUTH else 0, rings])
# the Han: every boundary shared by a district north of it and one south of it
river = [[c for pt in arc(i) for c in pt] for i, s in sorted(use.items()) if len(s) == 2]
def inside(lon, lat):
    for _, _, rings in gu:
        for r in rings:
            c = False; n = len(r) // 2
            for k in range(n):
                xa, ya, xb, yb = r[2*k], r[2*k+1], r[(2*k+2) % (2*n)], r[(2*k+3) % (2*n)]
                if (ya > lat) != (yb > lat) and lon < xa + (lat - ya) / (yb - ya) * (xb - xa): c = not c
            if c: return True
    return False
lines = [[l['id'], l['ko'], l['colour']] for l in sub['lines']]; li = {l[0]: k for k, l in enumerate(lines)}
st, idx = [], {}
for s in sub['stations']:
    if inside(s['lon'], s['lat']):
        idx[s['ko']] = len(st); st.append([s['ko'], round(s['lat'], 5), round(s['lon'], 5), [li[x] for x in s['lines'] if x in li]])
ed = sorted({(min(idx[e['from']], idx[e['to']]), max(idx[e['from']], idx[e['to']]), li[e['line']]) for e in sub['edges'] if e['from'] in idx and e['to'] in idx and e['line'] in li})
used = {e[2] for e in ed}
out = dict(src='KOSTAT 2013 census boundaries via southkorea/seoul-maps; subway (c) OpenStreetMap contributors, ODbL 1.0, via korea-mcp', gu=gu, river=river, ln=lines, st=st, ed=[list(e) for e in ed])
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'town', 'seoul.js')
open(p, 'w', encoding='utf-8').write('window.SEOUL=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(gu), 'districts', len(river), 'river arcs', len(st), 'stations', len(ed), 'links', len(used), 'lines', os.path.getsize(p) // 1024, 'KB')
print([s for s in st if s[0] in ('내방', '양재', '강남', '서울역', '홍대입구')])
