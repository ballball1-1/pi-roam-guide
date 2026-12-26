const B=JSON.parse(document.getElementById('book-data').textContent);
const all=B.chapters, chapters=new Map(all.map(c=>[c.id,c])), get=id=>chapters.get(id);
const $=(q,node=document)=>node.querySelector(q), $$=(q,node=document)=>[...node.querySelectorAll(q)];
const content=$('#content'),modal=$('#panel'),html=document.documentElement;
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const repo='https://github.com/earendil-works/pi/',ref=repo+'tree/'+B.sha;
const icons={
 book:'M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 0-4-2-9 0ZM12 6v14',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',menu:'M3 6h18M3 12h18M3 18h18',
 mark:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z',moon:'M21 14A9.2 9.2 0 0 1 10 3a9.1 9.1 0 1 0 11 11Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 close:'m5 5 14 14M5 19 19 5',check:'m4 12 5 5L20 6',right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',up:'m5 12 7-7 7 7M12 5v15',next:'m9 6 6 6-6 6',
 map:'M3 4h6v5H3zm12 0h6v5h-6zM9 16h6v5H9zM6 9v3h12V9m-6 3v4',focus:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',copy:'M8 8h12v13H8zM4 16V3h12',time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
 flask:'M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 14h8',list:'M4 6h.5M8 6h12M4 12h.5M8 12h12M4 18h.5M8 18h12',
 external:'M5 19 19 5M7 5h12v12',save:'M4 3h12l4 4v14H4ZM8 21v-8h8v8M9 3v5h6V3',edit:'m4 16 12-12 4 4-12 12-5 1Zm10-10 4 4'
};
function ic(n,size=18,fill=false){return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[n]}"/></svg>`}
function act(action,label,icon='',cl='',data=''){return `<button class="${cl}" data-act="${action}" ${data} aria-label="${esc(label)}" title="${esc(label)}">${icon?ic(icon):''}${cl.includes('icononly')?'':esc(label)}</button>`}
const briefs=[
 '移动断网时刻，区分手机上的文字、服务端的接收记录和测试结果。',
 '在独立目录启动本机实例，让一个不需要模型账号的回声站回答。',
 '复现 25 毫米变成 0.25 厘米的错误，设计一条能识别特判的测试。',
 '手写一个工具循环，处理坏参数、重复编号和永不作答的模型。',
 '让两个会话指向同一目录，重现一次旧副本覆盖新修复的事故。',
 '从输入框跟到 Durable，对照收件人、忙时策略和请求去重。',
 '用两条真实的 Chord 内存链路，观察旧值、在途调用与重连。',
 '读懂角色与具体权限，用 SQLite 验证撤权和版本冲突的处理顺序。',
 '把浏览器窗口数和进程数分开，计算 Worker 与主服务各自的重试时间。',
 '检查模型真正收到的消息，追踪提示词与工具清单的增减。',
 '故意让子进程退出六次，用独立台账检查漏写、重写和安全重试。',
 '创建有依赖的读站任务，在南站失败后保留北站的结果。',
 '手动压缩对话，按条目找回摘要漏掉的校准记录。',
 '关掉发问页面，换一块屏幕取回原答复，再拆解几种远程入口。',
 '用十个字节观察流量控制，分清主机通道和实时配对通道。',
 '沿着工作目录找到命令真正执行的位置，拆开进程退出与链路失败。',
 '从六份故障单里逐条取证，决定何时补发，何时先查台账。',
 '在练习实例中检查、装载和移除插件，逐个认识它的入口。',
 '定义可追加的观测记录，处理并发、同号重送和只读界面。',
 '通过 Code Mode 读取雨量合计，验证撤权后不会把失败写成零。',
 '让旧代码生成数据，用新代码写入并重启，最后还原升级前的副本。'
];
function labIndex(c){
 const entries=c.blocks.map((b,i)=>b.k==='lab'?`<a href="#${c.id}/${i}"><span>${c.id}</span>${esc(Labs.title(b.name))}${ic('next',14)}</a>`:'').filter(Boolean);
 return entries.length?entries.join(''):`<a href="#${c.id}"><span>${c.id}</span>启动回声站 · 实机练习${ic('next',14)}</a>`
}
const legacyKey='roam-guide-edition-2',key=legacyKey+'.1';
let storageOK=true,themeMedia=matchMedia('(prefers-color-scheme:dark)');
function parseState(data={},legacy=false){
 if(!data||typeof data!=='object')data={};
 const valid=x=>typeof x==='string'&&chapters.has(x);
 const ids=x=>Array.isArray(x)?[...new Set(x.filter(valid))]:[];
 const pos={},notes={},answers={},selfChecks={};
 const within=(v,n,d=-1)=>Number.isInteger(v)&&v>=0&&v<n?v:d;
 const previous=data.incident||{};
 const saved=data.dag||{},fail=saved.fail!==false;
 const dag={east:saved.east===true,fail,n:within(saved.n,6,0),view:within(saved.view,3,0)};
 if(!fail&&dag.n===4)dag.n=3;
 const wait={policy:within(data.wait?.policy,3,0),at:within(data.wait?.at,4,1),edge:within(data.wait?.edge,3,0)};
 const incident={index:within(previous.index,B.cases.length,0),
   levels:B.cases.map((c,i)=>within(previous.levels?.[i],c.clues.length+1,1)||1),
   picks:B.cases.map((c,i)=>within(previous.picks?.[i],c.options.length))};
 for(const ex of B.fieldwork){
  answers[ex.chapter]=ex.questions.map((q,i)=>{
   const n=data.answers?.[ex.chapter]?.[i];
   return Number.isInteger(n)&&n>=0&&n<q[3].length?n:-1
  });
 }
 for(const c of all){
   selfChecks[c.id]=Array.from({length:c.stats.qa},(_,i)=>data.selfChecks?.[c.id]?.[i]===true);
   const t=data.pos?.[c.id];
   const loc=legacy?B.legacy?.[c.id]?.[t?.i]:t?.i;
   if(t&&Number.isInteger(loc)&&loc>=0&&loc<c.blocks.length&&Number.isFinite(t.r))pos[c.id]={i:loc,exercise:!!t.exercise,opened:!!t.opened,r:Math.min(1,Math.max(0,t.r))};
   if(typeof data.notes?.[c.id]==='string')notes[c.id]=data.notes[c.id].slice(0,4000);
 }
 return {selfChecks,incident,dag,wait,includeRelated:data.includeRelated===true,done:ids(data.done),marks:ids(data.marks),pos,notes,answers,last:valid(data.last)?data.last:null,goal:valid(data.goal)?data.goal:'all',theme:['day','night','auto'].includes(data.theme)?data.theme:'auto',font:[16,17,18,19,20,21,22].includes(data.font)?data.font:18,serif:!!data.serif,wrap:!!data.wrap};
}
let state=parseState(),here='',current,quiet=false,toastTimer,raf=0,scrollTimer=0,shifting=false,routeSerial=0;
try {const raw=localStorage.getItem(key);state=parseState(JSON.parse(raw||localStorage.getItem(legacyKey)||'{}'),!raw)}catch{storageOK=false}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));storageOK=true}catch{if(storageOK)toast('当前浏览器限制存储，请使用导出进度。');storageOK=false}
}
function toast(txt){const t=$('#toast');t.textContent=txt;t.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.className='',2600)}
function night(){return state.theme==='auto'?themeMedia.matches:state.theme==='night'}
function syncStyle(){
 html.classList.toggle('night',night());html.classList.toggle('serif',state.serif);html.classList.toggle('wrap',state.wrap);
 html.classList.toggle('quiet',!!current&&quiet);
 html.style.setProperty('--body-size',state.font+'px');
 queueMeasure();
 const f=$('#arch');if(f?.contentWindow)f.contentWindow.postMessage(night()?'night':'day','*');
}
let labReturn='home',lastRoute='home';
function toLab(bookLab,value,terms=[]){$('#arch')?.contentWindow?.postMessage({bookLab,value,terms},'*')}
function labRail(){
 const id=labReturn.split('/')[0],back=chapters.has(id)?'第 '+Number(id)+' 章':({map:'学习地图',resources:'配套资源',home:'目录'})[id]||'目录';
 return `<div class="rail studio">
 <a href="#${esc(labReturn)}" class="lab-back">${ic('left',17)}回${back}</a>
 <strong>架构实验室</strong><small>本地模拟</small>
 <div class="tools">
 ${act('sources','源码索引','list','studio-action')}${act('archfile','另存独立版','download','studio-action')}
 ${act('search','搜索全书','search','icononly')}${act('theme',night()?'浅色模式':'深色模式',night()?'sun':'moon','icononly themebtn')}
 </div></div>`
}
function mast(){
 if(here==='lab'){$('#mast').innerHTML=labRail();return}
 const logo=`<a href="#home" class="brand"><span>${ic('book',22)}</span>Pi Roam <b>漫游指南</b></a>`;
 const tab=(k,label)=>`<a href="#${k}" ${here===k?'aria-current="page"':''}>${label}</a>`;
 $('#mast').innerHTML=`<div class="rail">${act('menu','全书导航','menu','icononly tiny-nav')}${logo}<nav>${tab('home','目录')}${tab('map','学习地图')}${tab('lab','架构实验室')}${tab('resources','配套资源')}</nav><div class="tools"><button class="searchbtn" data-act="search" aria-label="搜索全书">${ic('search',17)}<span>搜索全书</span><kbd>/</kbd></button>${act('shelf','书签与笔记','mark','icononly desktopmark')}${act('settings','阅读设置','','sizebtn').replace('>阅读设置<','>Aa<')}${act('theme',night()?'浅色模式':'深色模式',night()?'sun':'moon','icononly themebtn')}</div></div>`+
 (current?`<div class="mobilebar">${act('menu','全书','list')}<span>${current.id} / ${esc(current.tag)}</span>${act('toc','本章目录','menu')}</div>`:'');
}
const done=id=>state.done.includes(id), marked=id=>state.marks.includes(id), brief=c=>briefs[Number(c.id)-1];
const pill=c=>done(c.id)?`<span class="read">${ic('check',15)} 已读</span>`:`<span class="minutes">${c.minutes} 分钟</span>`;
function line(c,select=false){
 return `<div class="chapterline ${done(c.id)?'done':''}">${select?`<label class="tick"><input type="checkbox" data-done="${c.id}" aria-label="已掌握第 ${Number(c.id)} 章" ${done(c.id)?'checked':''}><span>${ic('check',15)}</span></label>`:''}<a href="#${c.id}"><span class="idnum">${c.id}</span><span class="linetitle"><b>${esc(c.title)}</b><small>${esc(brief(c))}</small></span>${pill(c)}${ic('next',16)}</a></div>`
}
const heroLink=(target,txt,primary=true)=>`<a class="btn ${primary?'primary':''}" href="#${target}">${txt} ${ic('right',17)}</a>`;
function footer(){
 return `<footer><span>独立中文读物　·　Pi Roam ${B.version}　·　<a href="${ref}" target="_blank" rel="noreferrer">${B.sha.slice(0,7)} ↗</a></span><div>${act('shelf','书签与笔记')}<a href="#resources">版本与引用</a>${act('top','回到顶部','up','icononly')}</div></footer>`
}
function meter(){
 return `<div class="meter"><div>阅读进度 <b>${state.done.length} / ${all.length}</b></div><progress aria-label="已读章节" value="${state.done.length}" max="${all.length}"></progress></div>`;
}
const partNums='一二三四五六七八九';
function home(){
 const last=get(state.last),start=last&&!done(last.id)?last:all.find(c=>!done(c.id))||get('01');
 const hero=`<section class="hero"><div><div class="eyebrow"><i></i>中文交互书　／　<a class="edition" href="#resources/revision" aria-label="查看 2.1 修订导读">${B.edition} ${ic("right",14)}</a></div><h1>Pi Roam <em>漫游指南</em></h1><p>手机断网以后，家里的 Mac 还在跑测试吗？<br>从一座雨量站的换算错误开始，读懂一次请求的来回，再亲手写出能安装、能测试、能升级的插件。</p>
 <div class="buttons">${heroLink(start.id+(start===last&&!done(start.id)?'/resume':''),last?'继续阅读 · '+start.id:'从第 1 章开始')}<a class="btn" href="#map">${ic('map')}定制路线</a></div>
 <div class="hero-facts"><span>${all.length} 章</span><span>${(B.chars/10000).toFixed(1)} 万汉字</span><span>${B.stats.lab} 个交互实验</span><span>${B.sourceCount} 段源码与文档</span></div></div>
 <a class="cover" href="#lab" aria-label="进入架构实验室">${B.cover}<span>打开架构实验室 ${ic('external',13)}</span></a></section>`;
 const side=`<aside class="home-side">${meter()}<h3>全书目录</h3>${B.parts.map(([name],i)=>`<a href="#home/${i+1}" class="side-section" data-part="${i+1}"><span>${pad(i+1)}</span>${name}</a>`).join('')}<hr>${act('download','下载随书实验包','download','filebtn')}<a class="filebtn" href="#resources/challenges">${ic('check',17)}五组篇末实战</a><a class="filebtn" href="#resources">${ic('book',17)}术语表与版本说明</a></aside>`;
 const parts=B.parts.map(([name,desc],i)=>`<section class="part" id="part${i+1}"><div class="parthead"><span>第${partNums[i]}篇</span><h2>${name}</h2></div><p>${desc}</p>${all.filter(c=>c.part===i+1).map(c=>line(c)).join('')}${handOver(B.fieldwork[i])}</section>`).join('');
 return `<div class="page">${!storageOK?limitedStorage():''}${hero}<div class="catalog">${side}<div class="main-list"><div class="start-hint"><b>第一次读？</b> ${esc('先做第 1 章的断网实验，再修第 3 章的第一条测试。前五章不要求会读 TypeScript。')} <a href="#resources">如何动手 ${ic('right',14)}</a></div>${parts}</div></div>${footer()}</div>`
}
function chapterList(active){
 return B.parts.map(([name],i)=>`<details class="chaptergroup" ${!active||i===active.part-1?'open':''}><summary><span>${pad(i+1)}</span>${name}</summary>${all.filter(c=>c.part===i+1).map(c=>`<a href="#${c.id}" ${c===active?'aria-current="page"':''}><span>${done(c.id)?ic('check',13):c.id}</span>${esc(c.title)}</a>`).join('')}</details>`).join('')
}
function outline(c){
 return `<nav class="outline">${c.toc.filter(t=>t[1]===2).map(([i,depth,h])=>`<a data-heading="${i}" href="#${c.id}/${i}">${esc(h.replaceAll('`',''))}</a>`).join('')}${state.answers[c.id]?`<a data-heading="challenge" href="#${c.id}/challenge">篇末实战</a>`:''}</nav>`
}
function syntax(line,lang){
 if(!['ts','js','tsx','mjs','cjs','typescript','javascript','sh','bash','json','shell','zsh','rs'].includes(lang))return esc(line);
 const pieces=/\/\/.*|^\s*# .*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`[^`]*`|\b(?:const|let|var|return|throw|async|await|import|export|for|if|else|function|new|from|typeof|as|true|false|null|undefined|try|catch|finally|class|extends|type|interface|readonly|in|of|void|node|npm|cd)\b|\b\d[\d_.]*\b|\b[A-Za-z_]\w*(?=\()/g;
 let out='',pos=0;
 for(const m of line.matchAll(pieces)){
   const x=m[0];const k=/^\s*(\/\/|# )/.test(x)?'comment':/^['"`]/.test(x)?'string':/^\d/.test(x)?'number':line[m.index+x.length]==='('?'fn':'word';
   out+=esc(line.slice(pos,m.index))+'<span class="tok-'+k+'">'+esc(x)+'</span>';pos=m.index+x.length
 }
 return out+esc(line.slice(pos));
}
function measureCode(){
  const boxes=$$('.codebox pre',content).map(pre=>[pre.closest('.codebox'),pre.clientWidth,pre.scrollWidth,pre.scrollLeft]);
  for(const [box,width,total,x] of boxes){
    box.classList.toggle('wide-code',!!width&&total>width+2);
    box.classList.toggle('scrolled-end',x+width>=total-1);
    box.querySelector('[data-act=wrap]').setAttribute('aria-pressed',String(state.wrap));
  }
}
let sizing;
function queueMeasure(){cancelAnimationFrame(sizing);sizing=requestAnimationFrame(measureCode)}
function markRightEdge(pre){pre.closest('.codebox').classList.toggle('scrolled-end',pre.scrollLeft+pre.clientWidth>=pre.scrollWidth-1)}
addEventListener('resize',queueMeasure);
content.addEventListener('scroll',e=>{if(e.target.matches('.codebox pre'))markRightEdge(e.target)},true);
content.addEventListener('toggle',e=>{if(e.target.matches('details.excerpt')&&e.target.open)queueMeasure()},true);
function code(b,i){
 const own=b.k==='file',pre=b.k==='pre';
 const lang=pre?b.lang:b.path.split('.').pop();
 const link=!pre&&!own?repo+'blob/'+B.sha+'/'+b.path+'#L'+b.a+'-L'+b.b:'';
 const data='data-idx="'+i+'"';
 const copyBar=`<div class="codebar"><span>${pre?esc(lang):esc(b.path)}</span><div>${link?`<a href="${link}" target="_blank" rel="noreferrer" title="在 GitHub 打开固定提交">L${b.a}–${b.b} ↗</a>`:''}${own?act('file','保存完整文件','download','icononly',data):''}${act('wrap','切换代码折行','','soft',data).replace('>切换代码折行<','>折行<')}${act('copy','复制代码','copy','icononly',data)}</div></div>`;
 const body=`<div class="codebox">${copyBar}<div class="scrollcue" aria-hidden="true">左右滑动查看完整行，或开启折行</div><pre tabindex="0" aria-label="${esc(b.path||b.lang)}"><code>${b.raw.split('\n').map((line,j)=>`<span class="cline${b.focus?.includes(b.a+j)?' keyline':''}" data-no="${(b.a||1)+j}">${syntax(line,lang)||'&#8203;'}</span>`).join('\n')}</code></pre></div>`;
 if(pre)return body;
 const short=b.path.split('/').pop();
 return `<details class="excerpt" ${b.k==='code'||(own&&!B.extraFiles.includes(b.path))?'open':''}><summary><span class="tag">${own?'随书代码':b.k==='code'?'读源码':'查原文'}</span><span>${esc(b.caption)}<small>${esc(short)}　L${b.a}–${b.b}${b.focus?'　重点 L'+b.focus.join('、L'):own&&B.extraFiles.includes(b.path)?'　可选全文 · 展开查看':''}</small></span></summary>${body}</details>`
}
function display(b,i) {
 switch(b.k){
  case 'p':return `<p>${b.html}</p>`;
  case 'h2':return `<h2><a href="#${current.id}/${i}">${b.html}</a></h2>`;
  case 'h3':return `<h3>${b.html}</h3>`;
  case 'quote':return `<blockquote>${b.html}</blockquote>`;
  case 'ol':return '<ol>'+b.items.map(x=>'<li>'+x+'</li>').join('')+'</ol>';
  case 'table':return '<div class="tablebox" tabindex="0"><table>'+b.rows.map((r,j)=>'<tr>'+r.map(x=>j?'<td>'+x+'</td>':'<th scope="col">'+x+'</th>').join('')+'</tr>').join('')+'</table></div>';
  case 'qa':{
    const ix=b.n-1,list=state.selfChecks[current.id],checked=list[ix];
    return (b.n===1?`<div class="qa-meter">先口头作答，再打开对照。<span id="qa-count" role="status">已自检 ${list.filter(Boolean).length} / ${list.length}</span></div>`:'')+
     `<details class="qa" data-number="${b.n}"><summary><span>Q${b.n}</span><b>${b.q}</b><small class="checked-tag" ${checked?'':'hidden'}>已自检</small></summary><div>${b.a}<label class="check-qa"><input type="checkbox" data-self-check="${ix}" ${checked?'checked':''}>我已核对这道题</label></div></details>`
  }
  case 'diagram':return Diagrams.figure(b.name,b.caption);
  case 'flow':return `<figure class="flow${b.pairs.some(p=>p.some(x=>/[a-zA-Z._]{13}/.test(x)))?' flow-wide':''}"><figcaption>${esc(b.caption)}</figcaption><ol>${b.pairs.map(([a,d])=>`<li><b>${esc(a)}</b><span>${esc(d)}</span></li>`).join('')}</ol></figure>`;
  case 'lab':return `<section class="lab" aria-label="${esc(Labs.title(b.name))}" data-lab="${b.name}"></section>`;
  case 'pre':case 'code':case 'file':case 'source':return code(b,i);
  default:throw Error('Unknown content '+b.k)
 }
}
function finishText(c){return done(c.id)?'已读完 · 取消标记':'标记本章已读'}
function prevNext(c){
 const next=all[Number(c.id)],prev=all[Number(c.id)-2];
 return `<div class="flip">${prev?`<a href="#${prev.id}"><small>${ic('left',14)} 上一章 · ${prev.id}</small>${esc(prev.title)}</a>`:'<a href="#home">返回全书目录</a>'}${next?`<a href="#${next.id}"><small>下一章 · ${next.id} ${ic('right',14)}</small>${esc(next.title)}</a>`:'<a href="#map">回到学习地图 →</a>'}</div>`
}
function chapter(c){
 const title=`<div class="chaptertitle"><div class="crumb"><a href="#home/${c.part}">第${partNums[c.part-1]}篇　${B.parts[c.part-1][0]}</a> <span>／</span> 第 ${Number(c.id)} 章</div><h1>${esc(c.title)}</h1>
 <div class="meta"><span>${ic('time',15)} 约 ${c.minutes} 分钟</span><span>${(c.stats.code||0)+(c.stats.source||0)} 处原文</span><span>${c.stats.qa} 道自测</span>${act('bookmark',marked(c.id)?'已收藏':'收藏本章','mark',marked(c.id)?'is-saved':'')}${act('note','笔记','edit')}</div></div>`;
 const blocks=c.blocks.map((b,i)=>`<div id="b${i}" data-index="${i}" class="block b-${b.k}">${display(b,i)}</div>`).join('');
 const folders=[...new Set(c.blocks.filter(b=>b.k==='file').map(b=>b.path.split('/')[0]))];
 const sample=folders.length?`<details class="sample-hint"><summary>${ic('book',15)} 第 ${Number(c.id)} 章随书文件　<code>${esc(folders[0])}</code>${folders.length>1?' 等 '+folders.length+' 组':''}</summary><p>解压后进入 <code>examples</code>。下面的数字是实验目录编号，与章号分开。点击文件名可跳到正文的代码。</p>${c.blocks.map((b,i)=>b.k==='file'?`<a href="#${c.id}/${i}">${esc(b.path)}　L${b.a}–${b.b}</a>`:'').join('')}${act('download','下载随书实验包','download','filebtn')}</details>`:'';
 const deps=c.deps.map(id=>`<a href="#${id}">${id}　${get(id).tag}</a>`).join('');
 return `<div class="reader"><aside class="left"><div class="lefttop"><a href="#home">${ic('left',14)} 全书目录</a><span>${state.done.length}/${all.length}</span></div>${chapterList(c)}<hr>${act('download','随书实验包','download','filebtn')}</aside>
 <div class="column"><article>${title}${sample}${!storageOK?limitedStorage():''}<div class="prose">${blocks}</div></article>
 ${checkpoint(c.id)}
 <section class="finish"><p>${esc(brief(c))}</p>${act('done',finishText(c),'check','primary btn')}${act('note',state.notes[c.id]?'查看笔记':'写下笔记','edit','btn')}</section>
 ${prevNext(c)}${footer()}</div>
 <aside class="right"><div class="right-head"><b>本章目录</b><span id="percent">0%</span></div>${outline(c)}
 <div class="extras">${deps?'<small>建议先读</small>'+deps:''}${B.related[c.id]?'<small>按需回看</small>'+B.related[c.id].map(id=>'<a href="#'+id+'">'+id+'　'+esc(get(id).tag)+'</a>').join(''):''}<a href="#map/${c.id}">${ic('map',16)} 查看依赖图</a>${act('quiet','专注阅读','focus')}${act('download','实验与代码','download')}</div></aside></div>
 <div class="floating">${act('quiet','退出专注','focus','unquiet')}${act('top','回到顶部','up','icononly to-top')}</div>`
}
function routeDeps(c,related=state.includeRelated){
 return related&&B.related[c.id]?[...c.deps,...B.related[c.id]]:c.deps;
}
function closure(id,related=state.includeRelated){
 const needed=new Set();
 function include(v){if(needed.has(v))return;routeDeps(get(v),related).forEach(include);needed.add(v)}
 if(id==='all')all.forEach(c=>include(c.id));else include(id);
 return all.filter(c=>needed.has(c.id))
}
function mapNode(c,focus){
 return `<a data-mapnode="${c.id}" href="#map/${c.id}" ${c===focus?'aria-current="true"':''} class="${done(c.id)?'done':''}"><span>${done(c.id)?'✓ ':''}${c.id}</span>${esc(c.tag)}</a>`
}
function mapView(){
 const goal=state.goal,list=closure(goal),todo=list.filter(c=>!done(c.id));
 const focus=get(goal)||todo[0]||all.at(-1);
 const direct=focus.deps.map(get),later=all.filter(c=>c.deps.includes(focus.id));
 const total=todo.reduce((sum,c)=>sum+c.minutes,0);
 const cells=(label,items,empty)=>`<section><small>${label}</small>${items.map(c=>mapNode(c,focus)).join('')||`<span class="nil">${empty}</span>`}</section>`;
 const graph=`<div class="map-graph">${cells('直接先修',direct,'可以直接开始')}<b>→</b>${cells('当前选章',[focus])}<b>→</b>${cells('以本章为先修',later,'到达一个终点')}</div>`;
 const markedCount=list.length-todo.length;
 const core=new Set(closure(goal,false));
 const extras=list.filter(c=>!core.has(c));
 const relatedLabel=extras.length?'含 '+extras.length+' 章旁读':'';
 const overview=goal==='all'?'全书模式下，虚线表示可选的参考关系。':
    B.related[goal]?'对照阅读可选 '+B.related[goal].map(id=>'<a href="#'+id+'">'+id+' '+esc(get(id).tag)+'</a>').join('、')+'。':'开启后也列出先修章引用的补充案例。';
 const choices=[['all','整本书'],['03','第一条测试'],['14','手机接回 Mac'],['12','任务恢复与 DAG'],['17','定位跨设备故障'],['21','交付插件']];
 return `<div class="page subpage"><div class="eyebrow"><i></i>按目标阅读　／　DAG</div><h1>学习地图</h1>
 <p class="intro">选一个想弄懂的问题。地图会找出所有先修章节，按学习顺序排列。同一章只读一次，勾选已掌握的章节会缩短剩余路线。</p>
 <div class="route-picker"><div class="quick">${choices.map(([id,n])=>`<a href="#map/${id}" ${goal===id?'aria-current="page"':''}>${n}</a>`).join('')}</div><label>按章节选目标<select id="goal"><option value="all">全部章节</option>${all.map(c=>`<option value="${c.id}" ${goal===c.id?'selected':''}>${c.id}　${esc(c.title)}</option>`).join('')}</select></label></div>
 <div class="route-options"><label><input type="checkbox" id="related" ${state.includeRelated?'checked':''}> 加入可选旁读</label><span>${overview}${goal==='all'?'':'虚线标出选读关系。'}</span></div>
 <div class="route-intro"><div><small>${goal==='all'?'全书路线':'读到第 '+Number(goal)+' 章'}</small><h2>${todo.length?'剩余 '+todo.length+' 章，约 '+total+' 分钟':'所选路线已读完'}</h2><p>已掌握 ${markedCount} / ${list.length} 章${relatedLabel?'（'+relatedLabel+'）':''} · 不计动手练习用时</p></div>${todo.length?heroLink(todo[0].id,'先读 '+todo[0].id):heroLink(focus.id,'回顾本章')}</div>
 <div class="trail">${todo.map(c=>`<a href="#${c.id}" title="${esc(c.title)}">${c.id} · ${esc(c.tag)}${core.has(c)?'':' <small>旁读</small>'}</a>`).join('<span>→</span>')}</div>
 <section class="graphcard"><div class="parthead"><h2>${goal==='all'?'全书先修图':'通往第 '+Number(goal)+' 章'}</h2>${goal!=='all'?'<a href="#map/all">查看全书图</a>':''}</div><p data-graph-caption>箭头从先修章指向后续章。点章节编号，可单独查看读到该章所需的路线。</p><div id="globalgraph"></div><div class="glegend">✓ 已掌握　·　${goal==='all'?'选择一个目标查看路线':'橙色标出通向目标的最后一步'}　·　悬停或聚焦可查看全部前置章</div></section>
 <section class="maparea"><h2>${focus.id}　${esc(focus.title)}</h2><p>实线箭头表示直接依赖。点任一节点，改用该章作为阅读目标。${goal==='all'?'全书模式先展示下一章的关系。':''}</p>${graph}</section>
 <div class="map-list"><div class="parthead"><h2>沿途章节</h2><span>${list.length} 章</span></div><p>方框与章节末尾的“已读”标记同步。取消勾选可以把该章放回路线。</p>${list.map(c=>line(c,true)).join('')}</div>
 <details class="allgraph"><summary>查看全书所有依赖关系</summary>${all.map(c=>`<div class="dep"><span>${c.deps.map(id=>mapNode(get(id),focus)).join('')||'起点'}</span><b>→</b>${mapNode(c,focus)}</div>`).join('')}</details>
 ${footer()}</div>`
}
function architecture(){
 return `<div class="lab-page"><iframe title="Pi Roam 交互式架构图" id="arch" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"></iframe></div>`
}
const glossary=[
 ['UUID 与 uuidv7','为请求等对象生成的标识。第 7 版带时间信息。重复提交能否合并，还取决于重用同一个标识及接收方的检查。','06'],
 ['TypeScript','在 JavaScript 上增加类型说明。阅读时可以先沿着函数调用走，再回查每个字段的类型。','06'],
 ['闭包','函数可以继续访问定义时外层的变量。如果保存的是旧快照，稍后读取也不会自动刷新。','08'],
 ['LiveDoc','Durable 让界面观察正在进行的工作的文档。工具卡片出现不等于外部操作已经发生。','11'],
 ['TLS','HTTPS 等协议使用的安全传输层。查远程入口时需要区分每段连接的两端。','14'],
 ['KiB、MiB','1 KiB 为 1024 字节，1 MiB 为 1024 KiB。传输窗口和单帧上限是两个不同的约束。','15'],
 ['React 与 useState','React 组件按当前数据描述界面。useState 让一个组件在多次渲染之间记住本地值。','18'],
 ['Pi 实例','一套独立运行的服务与数据目录。登录另一套实例，通常找不到原来的会话。','02'],
 ['项目、会话与对话','项目给工作分组。一场会话可以包含主 Agent 和多个子 Agent，各自拥有对话。文件是否共用要看实际位置。','05'],
 ['Agent','受配置和权限约束，能够请求模型、调用工具并继续处理结果的程序。','04'],
 ['Worker','由会话运行器按需启动的进程。一个会话可同时被多个页面打开。','09'],
 ['Chord','让不同位置的程序依照同一契约读状态、调方法的库。引用暂时离线时，旧值可能还在。','07'],
 ['引用与订阅','引用表示持有某个对象的访问入口。订阅则在成员有新值时通知读取方。','07'],
 ['Thing 与 Place','Thing 是插件定义的一件内容或配置。它所在的位置和通过哪个位置访问，都可能影响可用权限。','08'],
 ['tick','针对某类对象定义的具体能力。读、写、使用可以有不同的门槛。','08'],
 ['Harness','把选定模型、系统消息、可用工具和运行环境装配给对话的运行层。','10'],
 ['Code Mode','让模型用一段受管理的脚本组合已开放的工具。工具真正执行时仍需检查权限。','10'],
 ['Durable','持久化任务与对话的运行库。恢复时先检查保存下来的意图和工具是否允许重放。','11'],
 ['幂等','同一业务操作重复到达，产生的最终效果与执行一次相同。关键在于谁识别它和如何检查。','11'],
 ['DAG','有向无环图。用有方向的边表示先后条件，沿依赖关系无法绕回出发点。','12'],
 ['上下文与历史','模型这一次实际读到的消息可能只占历史的一部分。摘要丢掉的条件仍可能从原始记录中找回。','13'],
 ['Radius','可选的远程接入服务。网页经过的入口与命令最终执行的机器需要分别确认。','14'],
 ['WebSocket','在一条连接上持续双向交换消息的机制。能下载网页不一定能建立这条实时连接。','15'],
 ['流量控制','接收方根据可消化的数据量发放额度，发送方在允许范围内发送并等待下一次额度。','15'],
 ['pi-env','在目标机器执行文件和进程操作的环境程序。先核对机器，再看当前工作目录。','16'],
 ['插件入口','同一个插件可在服务端、网页与会话进程分别加载。入口位置决定了代码能直接接触什么。','18'],
 ['迁移','把一个已知旧格式的值转换到新存储格式。要验证旧数据可读、新写入能保留，并能从副本恢复。','21']
];
function revisionGuide(){
 const stops=[
  ['06','h3','第一次读 TypeScript','从一条输入学会六组 TS 记号'],
  ['07','diagram','reconnect','断线时，两个窗口分别看到了什么'],
  ['08','diagram','commit','撤权和保存，谁先提交'],
  ['09','lab','backoff','比较主服务与会话进程的等待时间'],
  ['12','lab','dag','给日报加一个站，再单独补测南站'],
  ['12','lab','wait','换等待条件，试一条会成环的边'],
  ['13','diagram','budget','对照请求预算，找出压缩时机'],
  ['15','diagram','radius','沿两条连接复查 Radius 配对'],
  ['17','lab','incident','解六份故障单，带着线索继续查'],
  ['18','diagram','plugin','看懂三个入口如何共用一份契约'],
  ['19','diagram','register','把重复登记和版本冲突分开'],
  ['21','diagram','fork','旧台账还原以后，找回漏掉的一笔']
 ];
 return `<section id="revision"><h2>2.1 修订导读</h2>
 <p>读过第二版，可以从这几处接着读。先做第 12 章的两次实验，比较“已经等到回执”和“可以发日报”。如果有旧版的进度文件，可在<a href="#resources/privacy">阅读数据</a>里导入。</p>
 <div class="labindex">${stops.map(([id,kind,key,label])=>{
   const i=get(id).blocks.findIndex(b=>b.k===kind&&(b.name===key||b.html?.includes(key)));
   return `<a href="#${id}/${i}"><span>${id}</span>${esc(label)}${ic('right',14)}</a>`
 }).join('')}</div>
 <p class="revision-foot">想按问题查阅，按 <kbd>/</kbd> 或点搜索图标，输入 <button data-act="queryExample" data-q="Chord 断线">Chord 断线</button>。搜索结果可以直达小节、术语解释或架构组件。</p></section>`
}
function resources(){
 return `<div class="page subpage resources"><div class="eyebrow"><i></i>边读边做</div><h1>配套资源</h1>
 <p class="intro">只看书和做网页实验，打开这一份 HTML 就够了。要在本机复现实验，先下载完整的 examples 目录。</p>
 <div class="resource-card"><div><h2>随书实验包</h2><p>19 组材料 · 含锁文件、回声站、断线测试、雨量站插件和验证程序。</p></div>${act('download','下载实验包 ZIP','download','btn primary')}</div>
 <nav class="subnav"><a href="#resources/revision">修订导读</a><a href="#resources/start">运行方法</a><a href="#resources/experiments">实验索引</a><a href="#resources/challenges">篇末实战</a><a href="#resources/glossary">术语表</a><a href="#resources/evidence">版本与引用</a><a href="#resources/privacy">阅读数据</a></nav>
 ${revisionGuide()}
 <section id="start"><h2>三种读法</h2><ol class="paths"><li><a href="#01">先在网页里做</a>　从断网时间轴开始，在第 3 章试几种换算公式。网页实验只计算示意结果，不访问设备、账号或真实的 Pi。</li><li><a href="#03">运行第一条测试</a>　在解压后的 examples 目录运行 <code>node --test 01-rain/after/*.test.mjs</code>。带 before 的练习故意失败，两个目录要分开测。</li><li><a href="#02">接入本机 Pi</a>　按第 2 章建立专用练习目录。随书 SDK 实验用 Node.js 26.15.1，在 examples 里执行 <code>npm ci --ignore-scripts --no-audit --no-fund</code>。下载依赖需要联网。浏览器实验另需本地 Chromium，具体步骤见包内 README。</li></ol></section>
 <section id="experiments"><h2>交互实验索引</h2><p>点击题目直接定位到章内的实验。第 2 章是实机练习，单独列出。</p><div class="labindex">${all.map(labIndex).join('')}<a href="#lab"><span>＋</span>跨设备架构演示 ${ic('next',14)}</a></div></section>
 <section id="challenges"><h2>篇末实战</h2><p>五次交班，二十个判断。可以从任意一组开始，答完后能回到具体小节复查。</p><div class="labindex">${B.fieldwork.map((w,i)=>`<a href="#${w.chapter}/challenge"><span>${partNums[i]}</span>${esc(w.title)} <b>${scoreFor(w)}/4</b></a>`).join('')}</div></section>
 <section id="glossary"><h2>遇到生词时</h2><dl class="glossary">${glossary.map(([term,def,id],i)=>`<div id="term-${i}"><dt>${esc(term)}</dt><dd>${esc(def)} <a href="#${id}">第 ${Number(id)} 章 ↗</a></dd></div>`).join('')}</dl></section>
 <section id="evidence"><h2>版本、证据与边界</h2>
 <p>本书为独立编写的非官方中文读物。结构参考 <a href="https://dg-ai-notes.pages.dev/" target="_blank" rel="noreferrer">Pi Agent Book ↗</a>。源码以 <a href="${ref}" target="_blank" rel="noreferrer">earendil-works/pi · ${B.sha.slice(0,7)} ↗</a> 为准，文中记录的 npm 实验使用 ${B.version}，两者的命令参数存在差别。遇到冲突，先读第 2 章的版本说明。</p>
 <p>本机复现实验涵盖 macOS arm64、真实 Pi Roam 进程与独立浏览器、SQLite、Chord、Durable、pi-env、插件、回环 HTTP 与 WebSocket。实际操作覆盖双窗口登记与重启、浏览器触发工具运行测试、两条实时通道分别收发。模型输出由本地脚本预设。窄屏浏览器用于模拟第二块屏幕，Radius 公网中继、异地手机和真实 SSH 主机没有参加端到端验证。阅读后请按第 14 至 17 章的检查方法验证自己的环境。</p>
 <p>正文按中文汉字统计，共 ${B.chars.toLocaleString()} 个，排除代码块和引用摘录。预计时长按每分钟约 310 个汉字加读代码与互动的时间估算。共引用 ${B.sourceFiles} 个上游文件，${B.sourceCount} 段不同原文，离线副本按固定提交核验。</p>
 <details class="license"><summary>源码版本与 MIT 许可</summary><p>${B.sha}</p><pre>${esc(B.license)}</pre></details></section>
 <section id="privacy"><h2>带走进度与笔记</h2>${progressActions()}</section>${footer()}</div>`
}
function progressActions(){
 return `<p>${storageOK?'阅读位置、已读、书签、笔记、自测标记、第 12 章的两组任务实验、第 17 章故障单、实战答案和显示选项保存在此浏览器。':'浏览器限制了本地存储，请在关页前导出进度。'}更换浏览器、设备或文件路径前，可导出一份 JSON。2.1 也能导入 2.0 的进度文件，按新目录匹配原来的段落。导入时会先显示将要恢复的条目。文件包含你的笔记，请妥善保存。</p><div class="buttons">${act('export','导出进度','download','btn')}${act('import','导入进度','save','btn')}</div>`
}
function showPanel(name,title,body){
 modal.dataset.name=name;
 modal.innerHTML=`<div class="dialog-head"><h2 id="panel-title">${esc(title)}</h2>${act('close','关闭','close','icononly')}</div><div class="dialog-body">${body}</div>`;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
 $('input[type=search],textarea',modal)?.focus();
}
function menu(){
 showPanel('menu','全书导航',`<div class="menu-links"><a href="#home">目录首页</a><a href="#map">学习地图</a><a href="#lab">架构实验室</a><a href="#resources">配套资源</a>${act('shelf','书签与笔记')}${act('theme',night()?'浅色模式':'深色模式')}</div>${meter()}${chapterList(current)}`)
}
function shelf(){
 const saved=all.filter(c=>marked(c.id)||state.notes[c.id]?.trim());
 const entries=saved.length?saved.map(c=>`<div class="shelf-row"><a href="#${c.id}/resume">${c.id} · ${esc(c.title)}</a>${marked(c.id)?act('remove','取消收藏','mark','icononly','data-id="'+c.id+'"'):''}${state.notes[c.id]?.trim()?`<p>${esc(state.notes[c.id])}</p>`:''}</div>`).join(''):'<p>打开一章，点标题下方的「收藏本章」或「笔记」，就能在这里找到它。</p>';
 showPanel('shelf','书签与笔记',meter()+entries+'<hr>'+progressActions())
}
function settings(){
 showPanel('settings','阅读设置',`<div class="option"><span>字号</span>${act('smaller','减小字号','','stepper',state.font<=16?'disabled':'').replace('>减小字号<','>−<')}<b>${state.font}</b>${act('larger','增大字号','','stepper',state.font>=22?'disabled':'').replace('>增大字号<','>＋<')}</div>
 <div class="option"><span>正文</span>${['黑体','宋体'].map((n,i)=>`<button data-act="font" data-n="${i}" aria-pressed="${Number(state.serif)===i}">${n}</button>`).join('')}</div>
 <div class="option"><span>外观</span>${['auto','day','night'].map((n,i)=>`<button data-act="appearance" data-n="${n}" aria-pressed="${state.theme===n}">${['系统','浅色','深色'][i]}</button>`).join('')}</div>
 <label class="option"><span>代码自动折行</span><input type="checkbox" id="wrap" ${state.wrap?'checked':''}></label>
 ${current?act('quiet',quiet?'退出专注':'专注阅读','focus','btn'):''}
 <p class="smallprint">/ 搜索　·　← → 翻章　·　Esc 退出专注<br>单击小节标题可把小节位置写入地址栏。</p>`);
}
function noteEditor(){
 if(!current)return;
 showPanel('note','第 '+Number(current.id)+' 章 · 笔记',`${storageOK?'':'<p>此浏览器限制存储。笔记只在当前页面有效，确认后可导出。</p>'}<label>${esc(current.title)}<textarea maxlength="4000" rows="9" id="note" placeholder="写下实验结果、疑问或准备验证的猜想…">${esc(state.notes[current.id]||'')}</textarea></label><div class="buttons">${act('save-note','保存笔记','check','btn primary')}${act('close','取消','','btn')}</div>`);
}
const textHolder=document.createElement('div');
const plain=markup=>{textHolder.innerHTML=markup;return textHolder.textContent};
let indexCache,searchHop=null;
function findRecords(){
 if(indexCache)return indexCache;
 const records=[];
 function item(c,i,sub,txt,weight){
   const s=txt.replace(/\s+/g,' ').trim();
   records.push({id:c.id,title:c.title,i,sub,s,low:s.toLowerCase(),weight});
 }
 for(const c of all){
   item(c,-1,'章节',c.title+'　'+c.tag+'　'+brief(c),10);
   let sub='';
   c.blocks.forEach((b,i)=>{
    if(b.k==='h2')sub=plain(b.html);
    if(b.html)item(c,i,sub,plain(b.html),b.k==='h2'||b.k==='h3'?6:3);
    else if(b.raw)item(c,i,sub,[b.path||'',b.caption||'',b.raw].join(' '),1);
    else if(b.q)item(c,i,'自测',plain(b.q+' '+b.a),4);
    else if(b.rows||b.items)item(c,i,sub,plain((b.rows||b.items).flat().join(' ')),3);
    else if(b.k==='lab')item(c,i,'交互实验',Labs.title(b.name),7);
    else if(b.k==='diagram')item(c,i,'图解',b.caption,6);
    else if(b.pairs)item(c,i,sub,b.caption+' '+b.pairs.flat().join(' '),3)
   });
 }
 for(const w of B.fieldwork)item(get(w.chapter),'challenge','篇末实战',[w.title,w.story,...w.log.flat(),...w.questions.flatMap(q=>[q[0],...q[3].map(a=>a[0])]),w.task].join(' '),5);
 glossary.forEach(([term,def],i)=>item({id:'resources',title:term},'term-'+i,'术语表',term+' · '+def,8));
 const arch=JSON.parse(B.lab.match(/id="architecture-data">([\s\S]*?)<\/script>/)[1]);
 const node=(row,i,suffix='')=>{
   if(!row)return;
   const [name,sub,,,role,desc,items,tip]=row;
   item({id:'lab',title:name+' · '+sub},'node-'+i+suffix,'架构组件',[name,sub,role,desc,...items,tip].join(' '),4)
 };
 arch.nodes.forEach((row,i)=>node(row,i));
 for(const [key,i] of [['networks',1],['targets',10],['filesAt',11]]){
   for(const [mode,row] of Object.entries(arch[key]))node(row,i,'-'+mode);
 }
 arch.notes.forEach(([title,body],i)=>item({id:'lab',title},'note-'+i,'架构笔记',title+' '+body,4));
 return indexCache=records
}
function search(){
 showPanel('search','搜索全书',`<input type="search" id="query" aria-label="关键词" placeholder="多个词用空格分开，如 Chord 断线" autocomplete="off" maxlength="180"><div id="matches"></div>`);
 showMatches()
}
function keywords(){
 const q=$('#query').value.trim().toLowerCase().replace(/\s+/g,' ');
 return [...new Set(Array.from(q.matchAll(/"([^"]+)"|“([^”]+)”|(\S+)/gu),m=>(m[1]||m[2]||m[3]).trim()).filter(Boolean))].sort((a,b)=>b.length-a.length);
}
function pieces(s,terms,cut=false){
 const low=s.toLowerCase(),ranges=[];
 for(const t of terms){
   let j=low.indexOf(t);
   while(j>=0){
     ranges.push([j,j+t.length]);
     if(cut)break;
     j=low.indexOf(t,j+t.length);
   }
 }
 if(!ranges.length)return [[s,false]];
 ranges.sort((a,b)=>a[0]-b[0]);
 const parts=[];
 let end=0;
 for(const [a,b] of ranges){
   if(a>end){
     let gap=s.slice(end,a);
     if(cut&&gap.length>(end?69:30))gap=(end?gap.slice(0,37):'')+'…'+gap.slice(-30);
     parts.push([gap,false]);
   }
   if(b>end){parts.push([s.slice(Math.max(a,end),b),true]);end=b}
 }
 parts.push([cut&&s.length-end>66?s.slice(end,end+66)+'…':s.slice(end),false]);
 return parts;
}
function showMatches(){
 const terms=keywords(),list=$('#matches');
 if(!terms.length){
   list.innerHTML='<p>搜索正文、源码、练习、术语和架构实验室。同一段中须含全部词，用引号查短语。</p><div class="quick">'+['Chord 断线','requestId','LiveDoc','Worker 重试','tx.check','Radius','Code Mode','N-17'].map(s=>`<button data-act="query" data-q="${s}">${s}</button>`).join('')+'</div>';return
 }
 const matches=findRecords().filter(r=>terms.every(t=>r.low.includes(t))).sort((a,b)=>b.weight-a.weight);
 const limit=70;
 list.innerHTML=`<p role="status">${matches.length} 个结果${matches.length>limit?'，显示前 '+limit+' 个。可以加词缩小范围。':matches.length?'':'，试试减少关键词或改用更短的词。'}</p>`+
 matches.slice(0,limit).map(r=>{
   const caption=(chapters.has(r.id)?r.id+' · ':'')+r.title;
   const snippet=pieces(r.s,terms,true).map(([s,hit])=>hit?'<mark>'+esc(s)+'</mark>':esc(s)).join('');
   return `<a href="#${r.id}${r.i<0?'':'/'+r.i}"><b>${esc(caption)}</b> <small>${esc(r.sub)}</small><span>${snippet}</span></a>`
 }).join('')
}
function clearHits(){
 for(const mark of $$('mark.found')){const p=mark.parentNode;mark.replaceWith(mark.textContent);p.normalize()}
}
function landOnHits(part,terms){
 let box=current?part==='challenge'?$('#checkpoint'):/^\d+$/.test(part)?$('#b'+part):$('.chaptertitle'):document.getElementById(part);
 if(!box||!terms.length)return;
 if(!part&&current&&!terms.some(t=>box.textContent.toLowerCase().includes(t)))box=$('.finish p');
 const walker=document.createTreeWalker(box,NodeFilter.SHOW_TEXT),nodes=[];
 while(walker.nextNode())nodes.push(walker.currentNode);
 let first;
 for(const node of nodes){
   if(node.parentElement.closest('svg,script,style')||!node.nodeValue.trim())continue;
   const segments=pieces(node.nodeValue,terms);
   if(!segments.some(p=>p[1]))continue;
   const fragment=document.createDocumentFragment();
   for(const [text,hit] of segments){
     if(!hit){fragment.append(text);continue}
     const m=document.createElement('mark');m.textContent=text;m.className='found';fragment.append(m);
     if(!first)first=m;
   }
   node.replaceWith(fragment);
 }
 if(!first)return;
 const scroll=first.closest('pre,.tablebox');
 if(scroll)scroll.scrollLeft+=first.getBoundingClientRect().left-scroll.getBoundingClientRect().left-scroll.clientWidth/3;
 if(first.getBoundingClientRect().top>innerHeight*.66)jump(first);
}
function download(filename,source,type='text/plain;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([source],{type}));
 const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function copy(text){
 try {await navigator.clipboard.writeText(text);toast('已复制这段代码');return}catch{}
 const input=document.createElement('textarea');input.value=text;input.style.cssText='position:fixed;inset:0;opacity:0';document.body.append(input);input.select();let ok=false;
 try{ok=document.execCommand('copy')}catch{}
 input.remove();
 if(ok)toast('已复制这段代码');
 else{showPanel('fallback','请复制选中的代码','<textarea rows="12" readonly>'+esc(text)+'</textarea>');$('textarea',modal).select()}
}
function routeTop(){return $('#mast').offsetHeight+18}
function jump(el,ratio=0){
 if(!el)return;
 const box=el.getBoundingClientRect();scrollTo(0,Math.max(0,scrollY+box.top+ratio*box.height-routeTop()));
}
function recordPos(){
 if(!current||shifting)return;
 const bs=$$('.block[data-index]'),bound=routeTop();
 if(!bs.length)return;
 let lo=0,hi=bs.length-1;
 while(lo<hi){const m=Math.floor((lo+hi+1)/2);if(bs[m].getBoundingClientRect().top<=bound+1)lo=m;else hi=m-1}
 const ex=$('#checkpoint'),exercise=!!ex&&ex.getBoundingClientRect().top<=bound+1;
 const box=(exercise?ex:bs[lo]).getBoundingClientRect();
 if(scrollY<24)delete state.pos[current.id];
 else state.pos[current.id]={i:lo,exercise,opened:!!$('details[open]',bs[lo]),r:Math.max(0,Math.min(1,(bound-box.top)/Math.max(1,box.height)))};
 save()
}
function onScroll(){
 raf=0;
 const y=scrollY,per=Math.max(0,Math.min(100,Math.round(100*y/Math.max(1,html.scrollHeight-innerHeight))));
 $('#reading-progress i').style.width=(current?per:0)+'%';
 html.classList.toggle('down',y>420);
 if(current){
   const pct=$('#percent');if(pct)pct.textContent=per+'%';
   const head=$$('.right [data-heading]');let active=head[0];
   for(const a of head){if($(a.dataset.heading==='challenge'?'#checkpoint':'#b'+a.dataset.heading)?.getBoundingClientRect().top<routeTop()+86)active=a}
   if(per===100)active=head.at(-1);
   head.forEach(a=>a.classList.toggle('at',a===active))
 }else if(here==='home'){
   const ps=$$('.part'),links=$$('.side-section');
   let at=0;ps.forEach((s,i)=>{if(s.getBoundingClientRect().top<160)at=i});
   links.forEach((a,i)=>a.classList.toggle('at',at===i))
 }
}
function scheduled(){
 if(!raf)raf=requestAnimationFrame(onScroll);
 if(current&&!shifting){clearTimeout(scrollTimer);scrollTimer=setTimeout(recordPos,180)}
}
function goToElement(part){
 if(current){
   let el;
   if(part==='challenge'&&$('#checkpoint')){
     const item=location.hash.split('/')[2];
     const el=/^[0-3]$/.test(item)?$('#ask'+item):null;
     jump(el||$('#checkpoint'));
     if(el){el.tabIndex=-1;el.focus({preventScroll:true});el.classList.add('shine')}
     return
   }
   if(part==='resume'&&state.pos[current.id]){
     const {i,r,opened,exercise}=state.pos[current.id];el=exercise&&$('#checkpoint')||$('#b'+i);const ex=el&&$('details',el);if(ex)ex.open=opened;jump(el,r);return
   }
   if(part&&/^\d+$/.test(part))el=$('#b'+part);
   if(el){
     const expand=$('details',el);if(expand)expand.open=true;
     const marker=location.hash.split('/')[2],line=marker&&/^L[0-9]+$/.test(marker)?el.querySelector('[data-no="'+Number(marker.slice(1))+'"]'):null;
     if(line){jump(line);line.classList.add('keyline');const pre=line.closest('pre');if(pre)pre.scrollLeft=0;return}
     jump(el);el.classList.remove('shine');void el.offsetHeight;el.classList.add('shine');
     return
   }
 }else if(here==='home'&&/^[1-5]$/.test(part)){
   jump($('#part'+part));return
 }else if(here==='resources'&&(['glossary','start','experiments','challenges','evidence','privacy','revision'].includes(part)||/^term-\d+$/.test(part))){
   jump(document.getElementById(part));return
 }
 scrollTo(0,0)
}
let reviewFrom=null;
function reviewReturn(){
 $('#review-return')?.remove();
 if(!current||!reviewFrom||!reviewFrom.target.startsWith('#'+current.id+'/')||location.hash.startsWith('#'+current.id+'/challenge')){reviewFrom=null;return}
 const {chapter,q}=reviewFrom;
 const el=document.createElement('div');el.id='review-return';
 el.innerHTML=`<a href="#${chapter}/challenge/${q}">${ic('left',16)} 回第${partNums[get(chapter).part-1]}篇实战 · 第 ${q+1} 题</a>${act('dismissReview','关闭回看提示','close','icononly')}`;
 document.body.appendChild(el)
}
function render(force=false){
 clearTimeout(scrollTimer);
 const [k,part]=location.hash.slice(1).split('/');
 const target=chapters.has(k)||['home','lab','map','resources'].includes(k)?k:'home';
 const same=current&&target===here&&!force;
 const terms=searchHop?.hash===location.hash?searchHop.terms:[];
 searchHop=null;
 if(same)clearHits();
 if(current)recordPos();
 if(modal.open)modal.close();
 shifting=true;
 const pass=++routeSerial;
 if(target==='lab'&&here!=='lab'){
   labReturn=current?current.id+'/resume':!here&&state.last?state.last+'/resume':lastRoute
 }
 here=target;current=get(here);
 lastRoute=here+((here==='map'&&chapters.has(part))||(here==='home'&&/^[1-5]$/.test(part))||(here==='resources'&&/^[a-z0-9-]+$/.test(part))?'/'+part:'');
 if(here==='map'&&(chapters.has(part)||part==='all')){state.goal=part;save()}
 if(current){state.last=current.id;save()}
 if(!current)quiet=false;
 document.title=(current?current.id+' · '+current.title+' — ':({home:'',lab:'架构实验室 — ',map:'学习地图 — ',resources:'配套资源 — '})[here])+B.title+' · '+B.edition;
 document.body.dataset.view=current?'chapter':here;syncStyle();mast();
 if(!same){
   content.innerHTML=current?chapter(current):({home,lab:architecture,map:mapView,resources})[here]();
   observer?.disconnect();if(here==='map')showGraph(closure(state.goal),state.goal);
   $$('.lab[data-lab]').forEach(el=>Labs.mount(el,B,state[el.dataset.lab],next=>{state[el.dataset.lab]=next;save()}));
   if(here==='lab'){
     const frame=$('#arch');
     frame.addEventListener('load',()=>{
       if(pass!==routeSerial)return;
       syncStyle();if(part)toLab('locate',part,terms)
     });
     frame.srcdoc=B.lab.replace('<html lang="zh-CN">','<html lang="zh-CN" class="embedded">')
   }
   if(current){
     const side=$('.left'),selected=$('.left [aria-current]');
     if(selected)side.scrollTop+=selected.getBoundingClientRect().top-side.getBoundingClientRect().top-side.offsetHeight/3
   }
 }
 content.focus({preventScroll:true});
 if(current&&part){cancelAnimationFrame(sizing);measureCode()}
 goToElement(part);
 if(terms.length&&here!=='lab')landOnHits(part,terms);
 reviewReturn();onScroll();
 requestAnimationFrame(()=>{if(pass!==routeSerial)return;shifting=false;onScroll();if(current)recordPos()});
}
function refreshMap(id){
 const old=$('[data-done="'+id+'"]'),before=old?.getBoundingClientRect().top;
 content.innerHTML=mapView();showGraph(closure(state.goal),state.goal);
 const now=$('[data-done="'+id+'"]');
 if(now&&before!==undefined){scrollBy(0,now.getBoundingClientRect().top-before);now.focus({preventScroll:true})}
 onScroll()
}
function toggle(arr,id){if(!chapters.has(id))return;const pos=arr.indexOf(id);if(pos<0)arr.push(id);else arr.splice(pos,1);save()}
function markDone(){
 toggle(state.done,current.id);
 const button=$('[data-act="done"]'),line=$('.left [aria-current] span');
 button.innerHTML=ic('check')+finishText(current);button.setAttribute('aria-label',finishText(current));button.title=finishText(current);
 if(line)line.innerHTML=done(current.id)?ic('check',13):current.id;
 $('.lefttop span').textContent=state.done.length+'/'+all.length;
 toast(done(current.id)?'已读 '+state.done.length+' / '+all.length+' 章，学习路线已更新':'已放回待阅读路线')
}
let imported;
$('#load-progress').addEventListener('change',async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
   if(f.size>1000000)throw Error('too large');
   const obj=JSON.parse(await f.text());if(![key,legacyKey].includes(obj.format)||!obj.progress||!Array.isArray(obj.progress.done))throw Error('bad format');
   imported=parseState(obj.progress,obj.format===legacyKey);
   showPanel('confirm','导入阅读进度',`${obj.format===legacyKey?'<p>这是 2.0 的进度。阅读位置将按修订版的段落重新定位。</p>':''}<p>文件中有 ${imported.done.length} 章已读、${imported.marks.length} 个书签、${Object.keys(imported.notes).length} 份笔记、${Object.values(imported.answers).flat().filter(v=>v>=0).length} 道已作答的实战题、${Object.values(imported.selfChecks).flat().filter(Boolean).length} 道已自检题、${imported.incident.picks.filter(v=>v>=0).length} 份已作答故障单。继续将替换当前进度、笔记、实战答案和偏好。</p><div class="buttons">${act('export','先备份当前进度','download','btn')}${act('accept','确认导入','check','btn primary')}${act('close','取消','','btn')}</div>`)
 }catch{showPanel('badfile','无法读取', '<p>请选本书第二版导出的进度 JSON 文件。当前记录未改变。</p>'+act('import','重新选择','','btn'))}
});
function themeChange(){state.theme=night()?'day':'night';save();syncStyle();mast();if(modal.dataset.name==='menu'&&modal.open)menu()}
function toggleQuiet(){quiet=!quiet;modal.close();syncStyle();scheduled()}
function handler(b){
 const a=b.dataset.act,id=b.dataset.id,entry=current?.blocks[Number(b.dataset.idx)];
 switch(a){
   case 'answer':case 'retryset':chooseAnswer(b);break;
   case 'theme':themeChange();break;
   case 'close':modal.close();break;
   case 'menu':menu();break;
   case 'shelf':shelf();break;
   case 'toc':showPanel('toc','本章目录',outline(current)+act('quiet',quiet?'退出专注':'专注阅读','focus','btn'));break;
   case 'search':search();break;
   case 'queryExample':case 'query':if(a==='queryExample')search();$('#query').value=b.dataset.q;showMatches();$('#query').focus();break;
   case 'settings':settings();break;
   case 'larger':case 'smaller':case 'font':case 'appearance':
     if(a==='font')state.serif=b.dataset.n==='1';
     else if(a==='appearance')state.theme=b.dataset.n;
     else state.font=Math.max(16,Math.min(22,state.font+(a==='larger'?1:-1)));
     save();syncStyle();mast();settings();scheduled();break;
   case 'quiet':toggleQuiet();break;
   case 'top':scrollTo(0,0);break;
   case 'copy':copy(entry.raw);break;
   case 'wrap':state.wrap=!state.wrap;save();syncStyle();break;
   case 'file':download(entry.path.split('/').at(-1),B.files[entry.path]);break;
   case 'dismissReview':reviewFrom=null;reviewReturn();break;
   case 'sources':toLab('sources');break;
   case 'archfile':download('Pi-Roam-Architecture.html',B.lab,'text/html;charset=utf-8');break;
   case 'download':download('Pi-Roam-Labs-v2.1.zip',Uint8Array.from(atob(B.labs),v=>v.charCodeAt(0)),'application/zip');break;
   case 'remove':if(marked(id))toggle(state.marks,id);if(current?.id===id)syncMark();shelf();break;
   case 'bookmark':toggle(state.marks,current.id);syncMark();toast(marked(current.id)?'已收藏第 '+current.id+' 章':'已取消收藏');break;
   case 'done':markDone();break;
   case 'note':noteEditor();break;
   case 'save-note':{
      const n=$('#note').value.trim();
      if(n)state.notes[current.id]=n;else delete state.notes[current.id];
      save();
      if(storageOK){modal.close();toast(n?'笔记已保存':'笔记已清空')}
      else showPanel('unsaved','笔记仅留在本页',limitedStorage()+act('close','继续阅读','','btn'));
      $('.finish [data-act="note"]').outerHTML=act('note',n?'查看笔记':'写下笔记','edit','btn');break
   }
   case 'export':recordPos();download('Pi-Roam-Progress.json',JSON.stringify({format:key,progress:state},null,2),'application/json');break;
   case 'import':$('#load-progress').click();break;
   case 'accept':if(imported){
     state=imported;imported=null;save();modal.close();current=null;
     if(location.hash!=='#home')location.hash='home';else render(true);
     toast(storageOK?'阅读进度已导入':'已在当前页面恢复进度，关闭页面前请先导出。')
   }break
 }
}
function syncMark(){
 const el=$('[data-act="bookmark"]'),flag=marked(current.id);
 if(el)el.outerHTML=act('bookmark',flag?'已收藏':'收藏本章','mark',flag?'is-saved':'')
}
document.addEventListener('click',e=>{
 const el=e.target.closest('a[href^="#"]');
 if(el&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){
   if(el.closest('#matches'))searchHop={hash:el.hash,terms:keywords()};
   if(el.closest('#checkpoint .response')&&current){
     reviewFrom={target:el.hash,chapter:current.id,q:Number(el.closest('.question').querySelector('button').dataset.q)}
   }
   if(modal.open)modal.close();
   if(el instanceof SVGAElement){e.preventDefault();location.hash=el.getAttribute('href').slice(1);return}
   if(el.hash==='#content'){e.preventDefault();content.focus();return}
   if(el.hash===location.hash){e.preventDefault();render()}
   return
 }
 const b=e.target.closest('button[data-act]');if(b)handler(b)
});
document.addEventListener('change',e=>{
 const b=e.target;
 if(current&&b.dataset.selfCheck!==undefined){
   const list=state.selfChecks[current.id];list[Number(b.dataset.selfCheck)]=b.checked;
   b.closest('details').querySelector('.checked-tag').hidden=!b.checked;
   $('#qa-count').textContent='已自检 '+list.filter(Boolean).length+' / '+list.length;save()
 }
 if(b.id==='goal')location.hash='map/'+b.value;
 if(b.id==='related'){state.includeRelated=b.checked;save();const y=b.getBoundingClientRect().top;
   content.innerHTML=mapView();showGraph(closure(state.goal),state.goal);const next=$('#related');next.focus({preventScroll:true});scrollBy(0,next.getBoundingClientRect().top-y)}
 if(b.id==='wrap'){state.wrap=b.checked;syncStyle();save()}
 if(b.dataset.done){toggle(state.done,b.dataset.done);refreshMap(b.dataset.done)}
});
document.addEventListener('input',e=>{if(e.target.id==='query')showMatches()});
modal.addEventListener('click',e=>{if(e.target===modal){
 const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
}});
addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
 if(modal.open){
   if(e.key==='Enter'&&e.target.id==='query'){e.preventDefault();$('#matches a')?.click()}
   return
 }
 if(e.target.closest('input,textarea,select,[contenteditable=true]'))return;
 if(e.key==='/'){e.preventDefault();search();return}
 if(e.target.closest('button,details summary,pre,.tablebox,.lab'))return;
 if(here==='lab'&&['ArrowLeft','ArrowRight',' '].includes(e.key)&&!e.target.closest('a')){
    e.preventDefault();if(!e.repeat||e.key!==' ')toLab('key',e.key);return
 }
 if(!current)return;
 if(e.key==='Escape'&&quiet){toggleQuiet();return}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    const c=all[Number(here)+(e.key==='ArrowLeft'?-2:0)];
    if(c){e.preventDefault();location.hash=c.id}
 }
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
addEventListener('hashchange',()=>render());
addEventListener('scroll',scheduled,{passive:true});addEventListener('resize',scheduled);
addEventListener('pagehide',recordPos);
document.addEventListener('visibilitychange',()=>{if(document.hidden)recordPos()});
themeMedia.addEventListener('change',()=>{if(state.theme==='auto'){syncStyle();mast()}});
render();

function scoreFor(ex){
 const picks=state.answers[ex.chapter];
 return ex.questions.filter((q,i)=>q[3][picks[i]]?.[2]).length
}
function checkpoint(id){
 const ex=B.fieldwork.find(s=>s.chapter===id);
 if(!ex)return '';
 const score=scoreFor(ex),done=score===ex.questions.length;
 return `<section id="checkpoint" aria-label="篇末实战">
 <div class="checkpoint-banner"><span>第${partNums[get(id).part-1]}篇 · 篇末实战</span><b role="status">答对 ${score} / ${ex.questions.length}</b></div>
 <h2>${esc(ex.title)}</h2><p>${esc(ex.story)}</p>
 <dl class="scene-log">${ex.log.map(([t,d])=>`<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
 <p class="choice-hint">单选 · 点选后查看解释，可以改选，也可以先读下一章。</p>
 ${ex.questions.map(([stem,chapter,block,choices,heading],q)=>{
   const pick=state.answers[id][q],reply=choices[pick],correct=reply?.[2];
   return `<div class="question" role="group" aria-labelledby="ask${q}">
    <h3 id="ask${q}"><span>${pad(q+1)}</span>${esc(stem)}</h3>
    ${choices.map(([txt,why,yes],k)=>`<button class="case-option ${pick===k?(yes?'pass':'review'):''}" data-act="answer" data-q="${q}" data-pick="${k}" aria-pressed="${k===pick}" aria-describedby="why${q}"><b>${'ABC'[k]}</b><span>${esc(txt)}</span></button>`).join('')}
    <div id="why${q}" aria-live="polite">${reply?`<div class="response ${correct?'pass':'review'}"><b>${correct?'判断正确':'再想一想'}</b> ${esc(reply[1])}<a href="#${chapter}/${block}">回看 ${chapter} · ${esc(heading)} ${ic('right',14)}</a></div>`:''}</div>
   </div>`
 }).join('')}
 <div class="writeup"><b>${done?'四道题都答对了 · ':'延伸练习 · '}写一份交班记录</b><p>${esc(ex.task)}</p>
 <div class="buttons">${act('note','写在本章笔记里','edit','btn')}${act('retryset','重做本组','','btn',state.answers[id].some(i=>i>=0)?'':'disabled')}</div></div>
 </section>`
}
function chooseAnswer(b){
 if(!current||!$('#checkpoint'))return;
 const id=current.id, picks=state.answers[id];
 if(!picks)return;
 const reset=b.dataset.act==='retryset';
 if(reset)picks.fill(-1);else picks[Number(b.dataset.q)]=Number(b.dataset.pick);
 save();
 const pos=b.getBoundingClientRect().top;
 $('#checkpoint').outerHTML=checkpoint(id);
 if(reset){jump($('#checkpoint'));$('#checkpoint .case-option')?.focus({preventScroll:true});return}
 const next=$('#checkpoint [data-q="'+b.dataset.q+'"][data-pick="'+b.dataset.pick+'"]');
 next?.focus({preventScroll:true});
 if(next)scrollBy(0,next.getBoundingClientRect().top-pos);
 const reply=$('#why'+b.dataset.q);
 if(reply.getBoundingClientRect().bottom>innerHeight-10){
  scrollBy(0,Math.max(0,Math.min(next.getBoundingClientRect().top-routeTop(),reply.getBoundingClientRect().bottom-innerHeight+16)));
 }
 scheduled()
}
function handOver(ex){
 const started=state.answers[ex.chapter].some(x=>x>=0);
 return `<a class="hand-over" href="#${ex.chapter}/challenge"><span>篇末实战</span><b>${esc(ex.title)}</b><small>${started?'答对 '+scoreFor(ex)+' / 4':'4 道题'}</small>${ic('right',15)}</a>`
}
function limitedStorage(){
 return `<div class="limited-storage"><span>当前浏览器无法保存阅读数据。请在刷新或关闭前导出进度，文件含笔记和实战答案。</span>${act('export','导出进度','download','btn')}</div>`
}
