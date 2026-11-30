"""Build site/ta.html: the real site/index.html plus an in-memory stub of window.claude
(db + user) loaded from db-export/. Lets you run the full site and admin offline.

Usage (from repo root):  python3 tools/mkta.py && (cd site && python3 -m http.server 8765)
Open http://localhost:8765/ta.html#sush1adm  (login: admin e-mail + password, see docs/ADMIN_AND_MARGIN.md)
Never deploy ta.html: it embeds ALL private data (salaries, costs, recipes).
"""
import json, os, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB = os.path.join(ROOT, 'db-export')
def coll(name):
    o = {}
    for f in glob.glob(os.path.join(DB, name, '*.json')):
        o[os.path.basename(f)[:-5]] = json.load(open(f, encoding='utf-8'))
    return o
C = {n: coll(n) for n in ['ingredients','recipes','sales','costs','items','cats','settings']}
C['inquiries'] = {}
stub = '''<script>(()=>{const C=%s;const snap=(id,v)=>({id,exists:v!==undefined,data:()=>v});
const docRef=p=>{const [c,i]=p.split('/');return{get:async()=>snap(i,(C[c]||{})[i]),set:async v=>{(C[c]=C[c]||{})[i]=v},update:async v=>{(C[c]=C[c]||{})[i]={...(C[c]||{})[i],...v}},delete:async()=>{delete C[c][i]},onSnapshot:(f)=>{setTimeout(()=>f(snap(i,(C[c]||{})[i])),10);return()=>{}}}};
const db={doc:docRef,collection:n=>({doc:i=>docRef(n+'/'+i),onSnapshot:f=>{const d=Object.entries(C[n]||{}).map(([i,v])=>snap(i,v));setTimeout(()=>f({docs:d,empty:!d.length}),10);return()=>{}}})};
window.claude={use:async k=>k==='db'?db:k==='user'?{id:async()=>'u1',canEdit:async()=>true}:null}})()</script>''' % json.dumps(C, ensure_ascii=False)
s = open(os.path.join(ROOT, 'site', 'index.html'), encoding='utf-8').read()
i = s.find('<script>')
open(os.path.join(ROOT, 'site', 'ta.html'), 'w', encoding='utf-8').write('<meta charset=utf-8>' + s[:i] + stub + s[i:])
print('site/ta.html written')
