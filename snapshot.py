"""Regenerate the source excerpts from a pinned checkout and its full git tree."""
import hashlib, json, re, sys
from pathlib import Path
BASE = Path(__file__).resolve().parent
read = lambda p: p.read_text(encoding="utf-8")
book = json.loads(read(BASE/'book.json'))
commit = book['sha']
root = Path(sys.argv[1]) if len(sys.argv)>1 else BASE.parent/'editorial/work/upstream'
tree_file = Path(sys.argv[2]) if len(sys.argv)>2 else BASE.parent/'editorial/tree.json'
tree = json.loads(read(tree_file))
assert tree['sha']==commit and not tree.get('truncated')
index = {item['path']:item['sha'] for item in tree['tree'] if item['type']=='blob'}
def checked(file):
    raw = (root/file).read_bytes()
    blob = hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
    assert index[file]==blob, (file,blob,index[file])
    return raw.decode('utf-8')
license_text=(BASE/'evidence/UPSTREAM-LICENSE.txt').read_bytes()
assert hashlib.sha1(b'blob '+str(len(license_text)).encode()+b'\0'+license_text).hexdigest()==index['LICENSE']
for primitive in ['remote-http.ts','remote-socket.ts']:
    assert checked('apps/roam/plugins/radius/'+primitive)==read(BASE/'examples/14-window/fixture'/primitive)
protocol = checked('apps/roam/plugins/radius/remote-protocol.ts').splitlines()
for n in (15,45):
    assert protocol[n-1] in read(BASE/'examples/14-window/fixture/remote-protocol.ts').splitlines()
verified = {}
pieces = {}
errors = []
for md in sorted((BASE/'chapters').glob('*.md')):
    for row in read(md).splitlines():
        if not row.startswith(('@source ','@code ','@file ')): continue
        typ,path,span = row.split(' | ',1)[0].split()
        if typ=='@file':
            src = read(BASE/'examples'/path).splitlines()
        else:
            if path not in verified: verified[path]=checked(path).splitlines()
            src = verified[path]
        a,b = (1,len(src)) if span=='*' else map(int,span.split('-'))
        if not 1<=a<=b<=len(src):
            errors.append((md.name,path,span,len(src)))
        if typ!='@file':
            pieces[path+'#'+span] = '\n'.join(src[a-1:b])
if errors: raise ValueError(errors)
snapshot = {'commit':commit,'blobs':{p:index[p] for p in sorted(verified)},'excerpts':pieces}
(BASE/'evidence/sources.json').write_text(json.dumps(snapshot,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Verified',len(verified),'blobs and',len(pieces),'excerpts against',commit)
