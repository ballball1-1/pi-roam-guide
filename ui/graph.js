/* Build a ranked DAG. Each skipped rank reserves a lane for the crossing edge. */
function makeLayout(list){
 const ranks=new Map(),levels=[],edges=[],points=new Map();
 function point(key,rank,real){
   const node={key,rank,real,ins:[],outs:[],order:0};
   (levels[rank]??=[]).push(node);points.set(key,node);return node
 }
 for(const c of list){
   const ds=routeDeps(c),rank=ds.length?Math.max(...ds.map(id=>ranks.get(id)))+1:0;
   ranks.set(c.id,rank);point(c.id,rank,true);
   for(const id of ds){
     const path=[points.get(id)];
     for(let i=ranks.get(id)+1;i<rank;i++)path.push(point(id+'-'+c.id+'-'+i,i,false));
     path.push(points.get(c.id));
     for(let i=1;i<path.length;i++){path[i].ins.push(path[i-1]);path[i-1].outs.push(path[i])}
     edges.push({from:id,to:c.id,path,optional:!c.deps.includes(id)})
   }
 }
 const setOrder=level=>level.forEach((n,i)=>n.order=(i+.5)/level.length);
 levels.forEach(setOrder);
 for(let pass=0;pass<8;pass++){
   const downward=pass%2===0;
   const average=n=>{const adj=downward?n.ins:n.outs;return adj.length?adj.reduce((a,x)=>a+x.order,0)/adj.length:n.order};
   for(const level of downward?levels:[...levels].reverse()){
     level.sort((a,b)=>average(a)-average(b));setOrder(level)
   }
 }
 return {levels,edges,points};
}
let observer;
function showGraph(list,goal){
 const box=$('#globalgraph');if(!box)return;
 const {levels,edges,points}=makeLayout(list);
 let lastWidth=0;
 function draw(){
   const w=Math.floor(box.clientWidth);
   if(w===lastWidth||w<10)return;
   lastWidth=w;
   const mini=w<595,bh=mini?48:44,dy=mini?78:86,small=mini?8:15;
   const h=(levels.length-1)*dy+bh+18;
   for(const level of levels){
      const nr=level.filter(i=>i.real).length;
      const nw=Math.min(mini?82:185,(w-(level.length-nr)*small)/Math.max(1,nr));
      let x=(w-nr*nw-(level.length-nr)*small)/2;
      for(const v of level){
        const sw=v.real?nw:small;
        v.x=x+sw*.5;v.y=9+v.rank*dy;v.w=sw-(mini?7:12);x+=sw
      }
   }
   const arrow=kind=>'<marker id="tip-'+kind+'" markerWidth="6" markerHeight="6" refX="5.6" refY="3" orient="auto"><path d="M0 0 6 3 0 6Z" fill="var(--'+kind+')"/></marker>';
   let svg='<svg role="group" aria-label="从上到下的章节先修关系" width="100%" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><defs>'+arrow('green')+arrow('dim')+arrow('orange')+'</defs>';
   for(const e of edges){
     const path=e.path;
     const line=goal===e.to?'orange':done(e.from)?'green':'dim';
     let d='';
     for(let j=1;j<path.length;j++){
        const s=path[j-1],t=path[j];
        const y1=s.y+bh,y2=t.y-(t.real?2:0),mid=(y1+y2)*.5;
        const adj=(n,v,which)=>{
           if(!n.real)return 0;
           const ns=[...n[which]].sort((a,b)=>a.x-b.x);
           return (ns.indexOf(v)-(ns.length-1)/2)*Math.min(18,.63*n.w/Math.max(1,ns.length-1))
        };
        const start=s.x+adj(s,t,'outs'),end=t.x+adj(t,s,'ins');
        d+=(j===1?'M':' L')+start+' '+y1+' C'+start+' '+mid+' '+end+' '+mid+' '+end+' '+y2;
     }
     svg+='<path class="gedge" '+(e.optional?'stroke-dasharray="5 4" ':'')+'data-tip="'+line+'" data-from="'+e.from+'" data-to="'+e.to+'" d="'+d+'" stroke="var(--'+line+')" marker-end="url(#tip-'+line+')" fill="none" stroke-width="'+(line==='orange'?2:1.35)+'" opacity="'+(line==='dim'?.66:1)+'"/>';
   }
   for(const c of list){
      const v=points.get(c.id),label=c.id+'　'+c.title,status=done(c.id)?'✓ ':'';
      const fit=mini||v.w<112, title=fit?B.shortLabels[Number(c.id)-1]:c.tag;
      svg+='<a class="gnode '+(done(c.id)?'done ':'')+(goal===c.id?'goal':'')+'" href="#map/'+c.id+'" data-chapter="'+c.id+'" aria-label="'+esc(label)+'" transform="translate('+v.x+' '+v.y+')"><title>'+esc(label)+'</title><rect x="'+(-v.w/2)+'" y="0" width="'+v.w+'" height="'+bh+'" rx="7"/>';
      svg+='<text class="gnum" y="'+(mini?17:15)+'">'+status+c.id+'</text>';
      svg+='<text y="'+(mini?36:34)+'">'+esc(title)+'</text></a>';
   }
   box.innerHTML=svg+'</svg>';
   for(const a of $$('.gnode',box)){
     function light(){
       const id=a.dataset.chapter;
       const ancestors=new Set(closure(id).map(c=>c.id));
       box.classList.add('inspecting');
       $$('.gnode',box).forEach(g=>g.classList.toggle('selected',ancestors.has(g.dataset.chapter)));
       $$('.gedge',box).forEach(e=>{
         const highlighted=ancestors.has(e.dataset.to);
         e.classList.toggle('selected',highlighted);
         e.setAttribute('marker-end','url(#tip-'+(highlighted?'orange':e.dataset.tip)+')')
       });
       if(!box.isConnected)return;
       $('p[data-graph-caption]').textContent=id+' · '+get(id).title+'　｜　'+(ancestors.size-1)+(state.includeRelated?' 章在前（含选读）':' 章先修')
     }
     function restore(){
       box.classList.remove('inspecting');
       $$('.gedge',box).forEach(e=>{e.classList.remove('selected');e.setAttribute('marker-end','url(#tip-'+e.dataset.tip+')')});
       if(!box.isConnected)return;
       $('p[data-graph-caption]').textContent='箭头从先修章指向后续章。点章节编号，可单独查看读到该章所需的路线。'
     }
     a.onmouseenter=a.onfocus=light;a.onmouseleave=()=>{if(document.activeElement!==a)restore()};a.onblur=restore
   }
 }
 draw();
 observer?.disconnect();observer=new ResizeObserver(draw);observer.observe(box)
}
