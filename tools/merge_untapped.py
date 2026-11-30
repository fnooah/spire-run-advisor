import re, json, sys
import os
SRC=os.path.join(os.path.dirname(__file__),'..','web')+'/'
U=os.path.join(os.path.dirname(__file__),'untapped')+'/'
def load(fn):
    out={}
    for part in open(U+fn).read().strip().split(';'):
        if '=' not in part: continue
        nm, v = part.rsplit('=',1)
        v = v.split('|')[0]
        new = '!NEW' in v; v = v.replace('!NEW','')
        small = v.endswith('~'); v = v.rstrip('~')
        if v in ('','?'): continue
        out[norm(nm)] = ((('~' if small else '') + str(int(v))), new, nm)
    return out
def norm(s): return re.sub(r'[^a-z0-9]','', s.lower())
files = {'data-silent.js':[('silent','silent.txt'),('colorless','colorless.txt')], 'data-ironclad.js':[('ironclad','ironclad.txt')],
         'data-defect.js':[('defect','defect.txt')], 'data-regent.js':[('regent','regent.txt')], 'data-necrobinder.js':[('necrobinder','necrobinder.txt')],
         'data-relics.js':[('relics','relics.txt')]}
report = {}
for fn, blocks in files.items():
    s = open(SRC+fn).read()
    for key, ufile in blocks:
        data = load(ufile)
        m = re.search(r'(SA_DATA\.%s = `\n)(.*?)(\n`)' % key, s, re.S)
        lines = m.group(2).split('\n'); changed=[]; seen=set(); missing=[]
        for i,l in enumerate(lines):
            if not l.strip() or l.startswith('//'): continue
            f = l.split('|')
            if len(f) < 5: continue
            n = norm(f[0]); d = data.get(n)
            if not d:
                if 'special' not in l and f[4].strip(): missing.append(f[0])
                continue
            seen.add(n)
            if f[4] != d[0]:
                changed.append((f[0], f[4], d[0])); f[4] = d[0]; lines[i] = '|'.join(f)
        notin = [v[2] for k,v in data.items() if k not in seen and not v[1]]
        s = s[:m.start(2)] + '\n'.join(lines) + s[m.end(2):]
        report[key] = {'changed':len(changed), 'big':[c for c in changed if abs(int(c[2].strip('~') or 0)-int((c[1].strip('~') or '0')))>=3], 'not_on_site':missing, 'site_only':notin}
    open(SRC+fn,'w').write(s)
for k,v in report.items():
    print(f"== {k}: {v['changed']} updated; big moves: {v['big']}")
    print("   in advisor with data but not on site:", v['not_on_site'][:30])
    print("   on site but not in advisor:", v['site_only'])
