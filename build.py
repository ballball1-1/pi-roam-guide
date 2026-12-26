"""Compile a self-contained Chinese edition. Python 3.9+, standard library only."""
from pathlib import Path
from html import escape
from io import BytesIO
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from collections import Counter
import base64, json, re, sys, math
ROOT=Path(__file__).resolve().parent
SITE=ROOT/'site'
def read(path): return (ROOT/path).read_text(encoding='utf-8')
def dump(data): return json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
book=json.loads(read('book.json'))
evidence=json.loads(read('evidence/sources.json'))
assert evidence['commit']==book['sha']
def project_files(folder):
    return [p for p in sorted((ROOT/folder).rglob('*')) if p.is_file() and
        not any(x.startswith('.') or x in ['node_modules','__pycache__','coverage','dist'] for x in p.relative_to(ROOT).parts)]
def archive(files):
    buf=BytesIO()
    with ZipFile(buf,'w') as z:
        for name,raw in sorted(files.items()):
            zi=ZipInfo(str(name),(2026,12,25,0,0,0))
            zi.create_system=3
            zi.external_attr=0o100644<<16
            z.writestr(zi,raw,compress_type=ZIP_DEFLATED,compresslevel=9)
    return buf.getvalue()
examples=project_files('examples')
labs_zip=archive({p.relative_to(ROOT).as_posix():p.read_bytes() for p in examples})
esc=lambda s:escape(s,quote=True)
token=re.compile(r'`([^`]+)`|\*\*(.+?)\*\*|\[\[(\d\d|lab|map|resources)\|([^\]]+)\]\]|\[([^\]]+)\]\((https://[^\s)]+)\)')
# Keep identifiers, explicit links and headings intact when linking prose.
token=re.compile(token.pattern+r'|第\s*(\d{1,2})\s*章|第\s*(\d+)\s*行')
def fmt(text,num=None,blocks=None):
    result=[]; i=0
    for t in token.finditer(text):
        result.append(esc(text[i:t.start()])); i=t.end()
        code,b,anchor,name,label,url,chapter,line=t.groups()
        if code: result.append('<code>'+esc(code)+'</code>')
        elif b: result.append('<strong>'+fmt(b,num,blocks)+'</strong>')
        elif chapter or line:
            target=None
            if num and chapter and int(chapter)!=int(num):
                dest=chapter.zfill(2)
                assert 1<=int(dest)<=len(book['chapters'])
                nearby=text[t.end():t.end()+22]
                idx=next((j for j,(d,pattern,_) in enumerate(book['sectionLinks']) if dest==d and re.search(pattern,nearby)),None)
                target=dest+(('/@'+str(idx)) if idx is not None else '')
            if num and line and blocks:
                for idx in range(len(blocks)-1,max(-1,len(blocks)-4),-1):
                    prev=blocks[idx]
                    if prev['k'] in ('file','code') and prev['a']<=int(line)<=prev['b']:
                        prev.setdefault('focus',[]).append(int(line))
                        target=num+'/'+str(idx)+'/L'+line
                        break
            result.append(('<a class="xref" href="#'+target+'">'+esc(t[0])+'</a>') if target else esc(t[0]))
        elif anchor: result.append('<a href="#'+esc(anchor)+'">'+esc(name)+'</a>')
        else: result.append('<a target="_blank" rel="noreferrer noopener" href="'+esc(url)+'">'+esc(label)+' ↗</a>')
    return ''.join(result)+esc(text[i:])
sourcefiles={}; used=set()
def parse(row):
    num,part,title,tag,deps=row
    lines=read('chapters/'+num+'.md').splitlines()
    assert lines[0]=='# '+title,(num,lines[0])
    blocks=[]; toc=[]; prose=[]; i=1; stats=Counter()
    def add(k,**props):
        blocks.append(dict(k=k,**props));stats[k]+=1
    def capture(s,links=True):
        prose.append(s);return fmt(s,num if links else None,blocks)
    while i<len(lines):
        line=lines[i].strip();i+=1
        if not line: continue
        if line.startswith('```'):
            start=i
            while lines[i].strip()!='```':i+=1
            add('pre',lang=line[3:] or 'text',raw='\n'.join(lines[start:i])); i+=1
        elif line.startswith(('@file ','@source ','@code ')):
            ref,caption=line.split(' | ',1); kind,path,span=ref.split()
            if kind=='@file':
                text=read('examples/'+path)
                sourcefiles[path]=text
                file=text.splitlines()
                a,b=(1,len(file)) if span=='*' else map(int,span.split('-'))
                assert 1<=a<=b<=len(file),(num,ref)
                raw='\n'.join(file[a-1:b])
            else:
                a,b=map(int,span.split('-'))
                key=path+'#'+span;used.add(key)
                raw=evidence['excerpts'][key]
            assert b-a+1==len(raw.split('\n')),(num,ref)
            add(kind[1:],path=path,a=a,b=b,caption=caption,raw=raw)
        elif line.startswith('@flow '):
            cap,*steps=line[6:].split(' | ')
            pairs=[s.split('~',1) for s in steps]
            assert all(len(p)==2 for p in pairs),pairs
            add('flow',caption=cap,pairs=pairs)
        elif line.startswith('@diagram '):
            name,caption=line[9:].split(' | ',1)
            assert re.fullmatch('[a-z-]+',name) and caption
            add('diagram',name=name,caption=caption)
        elif line.startswith('@lab '):add('lab',name=line.split()[1])
        elif line.startswith(('## ','### ')):
            depth,heading=line.split(' ',1)
            toc.append([len(blocks),len(depth),heading])
            add('h'+str(len(depth)),html=capture(heading,False))
        elif line.startswith('|'):
            rows=[]
            while True:
                r=[t.strip() for t in line.strip('|').split('|')]
                if len(rows)==1:
                    assert all(re.fullmatch(':?-+:?',x) for x in r),(num,i,r)
                assert not rows or len(rows[0])==len(r),(num,i,r)
                rows.append(r)
                if i==len(lines) or not lines[i].startswith('|'):break
                line=lines[i].strip();i+=1
            add('table',rows=[[capture(cell) for cell in r] for j,r in enumerate(rows) if j!=1])
        elif line.startswith('? '):
            assert lines[i].startswith('= '),(num,i)
            add('qa',q=capture(line[2:]),a=capture(lines[i][2:]),n=stats['qa']+1);i+=1
        elif line.startswith('> '):add('quote',html=capture(line[2:]))
        elif re.match(r'\d+\. ',line):
            values=[line.split(' ',1)[1]]
            while i<len(lines) and re.match(r'\d+\. ',lines[i]):
                values.append(lines[i].split(' ',1)[1]);i+=1
            add('ol',items=[capture(v) for v in values])
        else:
            assert not line.startswith(('@','#','= ')),(num,i,line)
            add('p',html=capture(line))
    count=len(re.findall(r'[\u3400-\u9fff]', ''.join(prose)))
    assert stats['qa']==3 and stats['h2']>3 and count>=2000,(num,stats)
    return dict(id=num,part=part,title=title,tag=tag,deps=deps,blocks=blocks,toc=toc,stats=stats,
                chars=count,minutes=math.ceil(count/310+stats['code']*0.8+stats['lab']*2))
def compile_book():
    cs=[parse(row) for row in book['chapters']]
    seen=set()
    for c in cs:
        assert set(book['related'].get(c['id'],[]))<=seen
        assert set(c['deps'])<=seen and c['id'] not in seen,c['id']
        seen.add(c['id'])
    stats=sum((c['stats'] for c in cs),Counter())
    assert used==set(evidence['excerpts']), 'Refresh evidence with snapshot.py'
    fieldwork=json.loads(read('fieldwork.json'))
    by_id={c['id']:c for c in cs}
    anchors={}
    for ix,(chapter,_,part) in enumerate(book['sectionLinks']):
        hits=[i for i,depth,heading in by_id[chapter]['toc'] if part in heading]
        assert len(hits)==1,(chapter,part,hits)
        anchors[chapter+'/@'+str(ix)]=chapter+'/'+str(hits[0])
    def resolve(v):
        if isinstance(v,list): return [resolve(x) for x in v]
        if not isinstance(v,str): return v
        return re.sub(r'(?<=href="#)\d+/@\d+(?=")',lambda m:anchors[m[0]],v)
    for c in cs:
        for b in c['blocks']:
            for k in ('q','a','html','rows','items'):
                if k in b:b[k]=resolve(b[k])
            if 'focus' in b:assert all(b['a']<=n<=b['b'] for n in b['focus'])
    ends=[c['id'] for i,c in enumerate(cs) if i==len(cs)-1 or cs[i+1]['part']!=c['part']]
    assert [f['chapter'] for f in fieldwork]==ends
    for case in fieldwork:
        assert len(case['questions'])==4
        for q in case['questions']:
            assert len(q[3])==3 and sum(choice[2:]==[True] for choice in q[3])==1, q[0]
            labels=[(i,h) for i,d,h in by_id[q[1]]['toc'] if d==2 and q[2] in h]
            assert len(labels)==1,(q[1],q[2],labels)
            q[2]=labels[0][0]
            q.append(labels[0][1])
    legacy=json.loads(read('evidence/edition-2-locations.json'))
    assert all(all(0<=i<len(c['blocks']) for i in legacy[c['id']]) for c in cs)
    data=dict(book,legacy=legacy,fieldwork=fieldwork,chapters=cs,stats=stats,sourceCount=len(used),sourceFiles=len(evidence['blobs']),
        chars=sum(c['chars'] for c in cs),files=sourcefiles,cover=read('ui/cover.svg'),
        lab=read('ui/lab.html'),license=read('evidence/UPSTREAM-LICENSE.txt'),
        cases=json.loads(read('examples/16-incident/cases.json')),
        labs=base64.b64encode(labs_zip).decode('ascii'))
    css=read('ui/style.css')+'\n'+read('ui/illustrations.css')
    scripts='\n'.join(read('ui/'+fn) for fn in ['diagrams.js','labs.js','graph.js','reader.js'])
    assert '</script' not in scripts.lower()
    html=read('ui/index.html').replace('/*STYLE*/',css).replace('/*APP*/',scripts).replace('/*DATA*/',dump(data))
    SITE.mkdir(exist_ok=True)
    (SITE/'index.html').write_bytes(html.encode('utf-8'))
    print(len(cs),'chapters,',data['chars'],'Chinese prose characters,',len(used),'distinct upstream excerpts,',len(html.encode()),'bytes')
    print(dict(stats))
def package():
    target=ROOT.parent
    (target/'Pi-Roam-Book-v2.1.html').write_bytes((SITE/'index.html').read_bytes())
    (target/'Pi-Roam-Labs-v2.1.zip').write_bytes(labs_zip)
    (target/'Pi-Roam-Site-v2.1.zip').write_bytes(archive({'index.html':(SITE/'index.html').read_bytes()}))
    inputs=[ROOT/name for name in ['book.json','fieldwork.json','build.py','snapshot.py','test.cjs','README.md','VERIFICATION.md']]
    for directory in ('ui','chapters','evidence','examples','site'):inputs+=project_files(directory)
    (target/'Pi-Roam-Book-v2.1.zip').write_bytes(archive({'roam-book-v2.1/'+p.relative_to(ROOT).as_posix():p.read_bytes() for p in inputs}))
if __name__=='__main__':
    compile_book()
    if '--package' in sys.argv:package()
