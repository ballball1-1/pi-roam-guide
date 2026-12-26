/* Inline diagrams. Each size has its own geometry. Nothing is fetched. */
const Diagrams=(()=>{
 const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const figures={};
 function sheet(key,label,paint) {
  const one=compact=>{
   const W=compact?300:620,mid=W/2,small=compact?12:14,normal=compact?14:16;
   const uid='v-'+key+'-'+(compact?'s':'l');
   let body='';
   const t=(x,y,s,color='ink',size=normal,weight=600,anchor='middle')=>{
     body+=`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="var(--${color})">${esc(s)}</text>`;
   };
   const box=(x,y,w,h,fill='soft',edge='line',r=9)=>{
     body+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="var(--${fill})" stroke="var(--${edge})"/>`;
   };
   const colors={normal:['soft','ink'],ok:['mint','green'],live:['sky','blue'],bad:['peach','orange'],plain:['panel','dim']};
   const node=(x,y,w,label,sub='',tone='normal')=>{
     const [fill,fg]=colors[tone];
     box(x-w/2,y,w,sub?54:34,fill,tone==='plain'?'line':fill);
     t(x,y+(sub?21:22),label,fg,normal);
     if(sub)t(x,y+41,sub,fg,small,510);
   };
   const link=(path,color='green',dash=false,tip=true,weight=1.65)=>{
     body+=`<path d="${path}" fill="none" stroke="var(--${color})" stroke-linecap="round" stroke-linejoin="round" stroke-width="${weight}" ${dash?'stroke-dasharray="4 5"':''} ${tip?'marker-end="url(#'+uid+color+')"':''}/>`;
   };
   const arrow=(x,y,toX,toY,col='green',dash=false)=>link(`M${x} ${y}L${toX} ${toY}`,col,dash);
   const h=paint({W,mid,compact,small,normal,t,box,node,link,arrow});
   const defs=['green','orange','blue','dim'].map(c=>`<marker id="${uid+c}" orient="auto" markerWidth="7" markerHeight="7" refX="6.5" refY="3.5" viewBox="0 0 7 7"><path fill="var(--${c})" d="M0 0L7 3.5 0 7Z"/></marker>`).join('');
   return `<svg viewBox="0 0 ${W} ${h}" class="${compact?'narrow-diagram':'wide-diagram'}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title><defs>${defs}</defs>${body}</svg>`;
  };
  return `<div class="drawing">${one(false)}${one(true)}</div>`;
 }
 function figure(name,caption){
  const item=figures[name];
  if(!item)throw new Error('Unknown drawing '+name);
  return `<figure class="plate"><figcaption>${esc(caption)}</figcaption>${sheet(name,item.alt,item.draw)}<p>${esc(item.alt)}</p></figure>`
 }
 function dag(s,stations){
   const {n,view,fail}=s,failed=fail&&n>=2,again=fail&&n>=4;
   const caption=view===1?'每项读站任务的 owner 指向日报任务。':view===2?'派发第一轮后，日报的 on 指向各读站任务。':'首轮按站点并行。通过检查的材料直接保留，失败的站点才需要补测。';
   return sheet('dag',caption,({W,mid,compact:c,small,node,t,arrow,link})=>{
    const cell=W/stations.length,bw=cell-(c?8:14),xs=stations.map((_,i)=>cell*(i+.5));
    if(view){
      const owner=view===1,col=owner?'blue':'green';
      node(mid,6,c?168:220,'日报任务 · 7',owner?'子任务由谁管理':'第一轮派发后的快照',owner?'live':'ok');
      xs.forEach((x,i)=>{
        const head=mid+(x-mid)*.37;
        if(owner)arrow(x,126,head,63,col,true);else arrow(head,62,x,124,col);
        node(x,128,bw,stations[i].label,'编号 '+(8+i),'normal')
      });
      t(mid,205,owner?'owner  ·  读站任务 → 日报':'on  ·  日报 → 正在等的读站任务',col,small);
      return 214
    }
    const ready=n>=3&&!fail||again;
    stations.forEach(({label,mm},i)=>{
      const x=xs[i],bad=i===1&&failed;
      node(x,4,bw,label,n===0?'待派发':n===1?'读取中':bad?'首次失败':mm+' mm',n===0?'normal':n===1?'live':bad?'bad':'ok');
      const left=mid+(x-mid)*.36;
      arrow(x,60,left,101,n<2?'dim':bad?'orange':'green',n<2);
    });
    node(mid,104,c?165:232,'第一轮检查',n<2?'等待回执':n===2?'已收齐，待检查':failed?'南站缺数':'各站通过',n<2?'plain':n===2?'live':failed?'bad':'ok');
    if(!failed||n<3){
      arrow(mid,160,mid,197,ready?'green':'dim',!ready);
      node(mid,200,c?204:280,n===5?'日报已发布':ready?'可以发布':'等候检查',n===5?'各站各列一笔':'逐站齐全后才发布',ready?'ok':'plain');return 260
    }
    const a=W*.24,b=W*.76;
    arrow(mid-40,160,a,195);
    arrow(mid+40,160,b,195,'orange',!again);
    node(a,198,W*.45,'保留原值',s.east?'北站、东站':'北站','ok');
    node(b,198,W*.45,again?'南站 · 补测':'南站待补测',again?'新任务 · 10 mm':'尚未派出',again?'live':'bad');
    link(`M${a} 254V274H${mid-32}V294`,'green');
    link(`M${b} 254V274H${mid+32}V294`,again?'blue':'dim',!again);
    node(mid,297,c?186:250,'第二次检查',n===5?'通过 · 日报已发布':again?'齐全 · 可以发布':'缺少南站数据',again?'ok':'plain');
    return 357
   })+`<small class="diagram-key">${view?caption+'　编号沿用下文示例。':(n<3?'实线表示已收到的结果，虚线表示待完成的步骤。':'已完成的任务保留在图里，便于复盘。')+(failed?' 橙色标记南站第一次失败。':'')}</small>`;
 }

 // A timeline reads from top to bottom. The three columns never share a state cell.
 figures.reconnect={
   alt:'B 失联后还显示 25。服务器已收到 A 的加十。B 重连后发出排队的加一，两端最后都读到 36。等待回执时断开的另一次调用不会自动重发。',
   draw({W,compact:c,mid,small,t,node,arrow,link,box}){
     const a=W*.14,b=W-a,z=c?76:134;
     [a,mid,b].forEach(x=>link(`M${x} 38V380`,'dim',true,false,1));
     node(a,5,z,'窗口 A','','live');node(mid,5,z,'服务端','','ok');node(b,5,z,'窗口 B','','live');
     const msg=(x,y,u,s,color='green',d=false)=>{arrow(x,y,u,y,color,d);t((x+u)/2,y-8,s,color,small)};
     msg(a,80,mid,'+25');msg(mid,104,b,'同步 25');msg(b,143,mid,'waitHere','blue');
     box(4,159,W-8,32,'peach','peach',6);t(mid,180,'B 断线 · 在途调用报 unavailable','orange',small);
     msg(a,225,mid,'+10');
     node(mid,239,z,'35','','ok');node(b,239,z,'旧值 25','','bad');
     t((b+mid)/2,295,'+1 留在 B 排队','orange',small);
     msg(mid,329,b,'重连 · 35','blue');msg(b,366,mid,'+1');
     node(a,380,z,'36','','ok');node(mid,380,z,'36','','ok');node(b,380,z,'36','','ok');return 420
   }
 };
 figures.pairing={
   alt:'第 2 条调用和第 4 条回执拥有同一编号 c1。若从第 3 条开始保留，会把这一对拆开。从第 5 条开始，调用和回执能一起进入摘要材料。',
   draw({W,compact:c,small,box,t,link}){
     const start=c?27:42,x=c?50:85,w=W-(c?118:210);
     ['用户提问','调用 convert · c1','用户补充单位','回执 2.5 · c1','助手写出结果','用户继续提问'].forEach((s,i)=>{
       const y=6+i*49,pair=i===1||i===3;
       t(start,y+22,'0'+(i+1),'dim',small,550);box(x,y,w,32,pair?'sky':'soft',pair?'sky':'soft',6);t(x+12,y+21,s,pair?'blue':'ink',small,600,'start')
     });
     link(`M${x+w+2} 71 C${W-27} 71 ${W-27} 169 ${x+w+2} 169`,'blue');
     link(`M8 95 H${W-46}`,'orange',true,false);
     link(`M8 193 H${W-46}`,'green',true,false);
     t(W-18,100,'拆开','orange',small);t(W-22,198,'候选','green',small);
     return 293
   }
 };
 figures.budget={
   alt:'总窗口 3000，从右预留 1000 得到 2000，再减 800 得到 1200。两个阈值都要严格越过才触发。这里采用随书示例参数。',
   draw({W,small,normal,t,box,link}){
     const l=13,w=W-26,f=n=>l+n*w/3000;
     [0,1200,2000,3000].forEach((n,i)=>t(f(n),24,n,'dim',small,600,!i?'start':i===3?'end':'middle'));
     [[0,1200,'mint','green','1200'],[1200,2000,'sky','blue','800'],[2000,3000,'peach','orange','1000']].forEach(([s,e,bg,col,str])=>{
       box(f(s),40,f(e)-f(s)-1,39,bg,bg,5);t(f((s+e)/2),65,str,col,normal,670)
     });
     for(const n of [1200,2000])link(`M${f(n)} 30V86`,'dim',true,false,1);
     const x=f(1200),v=f(2000);
     link(`M${x} 86V106H${l+6}`,'blue',false,false);
     t(l+4,129,'1201 起可后台整理','blue',small,620,'start');
     link(`M${v} 86V141H${W-l-5}`,'orange',false,false);
     t(W-l,163,'2001 起先压缩再请求','orange',small,620,'end');return 176
   }
 };
 figures.radius={
   alt:'手机发起访问，家里的 Pi 主动向 Radius 建立主机连接。HTTP 数据复用主机连接，实时消息另行配对。箭头只标发起方向，连接建好后可双向传输。',
   draw({W,compact:c,mid,small,t,node,arrow,box}){
     if(c){
       node(87,5,155,'手机浏览器','','live');node(87,88,155,'Radius 入口','','normal');
       node(87,171,155,'Mac 上的 Pi','','ok');
       arrow(87,42,87,85,'blue');t(103,66,'访问网页','blue',small,600,'start');
       arrow(87,168,87,126);t(103,150,'向外建连 · host.v6','green',small,600,'start');
     }else{
       node(69,18,130,'手机浏览器','访问者','live');node(mid,18,136,'Radius 入口','中继','normal');node(W-69,18,130,'Mac 上的 Pi','主机','ok');
       arrow(136,47,mid-72,47,'blue');arrow(W-136,47,mid+72,47);
       t(188,35,'访问网页','blue',small);t(W-188,35,'向外建连','green',small);
     }
     const y=c?225:94;
     box(4,y,W-8,70,'sky','sky');t(18,y+25,'HTTP  ·  host.v6','blue',c?14:16,650,'start');
     t(18,y+51,c?'复用主机连接，按通道归还额度':'同一条主机连接承载多路 HTTP，请求按通道编号区分。','blue',small,520,'start');
     box(4,y+79,W-8,70,'mint','mint');t(18,y+104,'WebSocket  ·  channel.v1','green',c?14:16,650,'start');
     t(18,y+130,c?'独立配对，按积压量暂停和恢复':'每条实时连接另行配对，两个传输方向分别计算积压。','green',small,520,'start');
     return y+153
   }
 };

 // Timelines, decisions, and file boundaries used in the project.
 figures.overwrite={
   alt:'B 先读到旧公式，A 随后修好磁盘文件。B 如果整份覆盖，除数又会变成 100。写入前对比当前版本，才能发现那条被改回去的公式。',
   draw({W,compact:c,mid,small,t,box,link,arrow}){
     const space=W/3;
     ['A 的编辑器','共享文件','B 的草稿'].forEach((v,i)=>t(space*(i+.5),21,v,'dim',small));
     const item=(col,y,title,ok)=>{let x=space*(col+.5);box(x-space*.46,y,space*.92,36,ok?'mint':'peach',ok?'mint':'peach',6);t(x,y+23,title,ok?'green':'orange',small)};
     item(1,38,'mm / 100');item(2,97,'mm / 100');arrow(mid+12,76,2.5*space-9,94,'blue');
     item(0,115,'mm / 10',true);arrow(.5*space+10,153,mid-9,174);
     item(1,177,'mm / 10',true);
     link(`M${space*2.5} 136V217L${mid+10} 256`,'orange');
     t(space*2.5-7,183,'加注释','orange',small,580,'end');t(space*.7,239,'整份写回后','dim',small);
     item(1,260,'mm / 100');return 305
   }
 };
 figures.places={
   alt:'项目角色通常会传给下层。私有会话会切断从上层继承的可见性。核对单个对象的实际能力时，还要查直接授权、组成员和对象种类。',
   draw({W,mid,compact:c,small,node,arrow,t}){
     node(mid,5,c?198:234,'项目 · 雨量站','小林是参与者','live');
     const a=W/4,b=W-a;
     arrow(mid-44,61,a,107);arrow(mid+44,61,b,107,'orange',true);
     node(a,110,W*.47,'普通会话','角色可继承','ok');
     node(b,110,W*.47,'私有会话','继承中断','bad');
     arrow(a,167,a,196);arrow(b,167,b,196,'dim',true);
     node(a,199,W*.47,'会话对象','查 Send 授权','ok');
     node(b,199,W*.47,'另查授权','本人或所在组','plain');return 259
   }
 };
 figures.commit={
   alt:'如果撤权先提交，后来的保存就必须按新权限检查。旧页面里仍亮着的按钮不能作为写入凭据。',
   draw({W,mid,small,node,t,arrow,link}){
     const a=W*.25,b=W*.75;
     t(a,21,'小林','blue',small);t(b,21,'站长','green',small);
     node(a,34,W*.46,'17:59','打开可写表格','live');
     link(`M${a} 90V181`,'blue',true);
     node(b,105,W*.46,'18:00','撤权已提交','ok');
     node(a,184,W*.46,'18:01','提交旧草稿','live');
     arrow(a,240,mid-30,270,'blue');
     link(`M${b} 162 V241 L${mid+30} 270`);
     node(mid,273,W*.79,'检查当前权限','拒绝写入 · 原值仍是 25','bad');return 333
   }
 };
 figures.triage={
   alt:'同一会话、同一身份下，先对照两端的时间与读数。若另一端也缺记录，仍需核对接收方的业务编号，别凭界面决定重新提交。',
   draw({W,mid,compact:c,node,t,small,arrow}){
     const a=W*.25,b=W*.75;
     node(mid,6,W*.8,'手机仍是 25','同一时刻，电脑看见多少？','live');
     arrow(mid-36,63,a,98,'green');arrow(mid+36,63,b,98,'orange');
     node(a,101,W*.46,'电脑是 35','已有新状态','ok');node(b,101,W*.46,'电脑也是 25','仍不确定','bad');
     arrow(a,157,a,191);arrow(b,157,b,191,'orange');
     node(a,194,W*.46,'检查手机','连接与订阅','live');node(b,194,W*.46,'检查接收方','按编号查账','live');
     t(mid,280,'待核的写入先不重发','orange',small);return 292
   }
 };
 figures.plugin={
   alt:'同一份 contract.ts 给三个入口使用。人在网页登记，Agent 通过 Worker 查询，两条路径都到服务端的同一个对象。',
   draw({W,mid,small,t,node,box,link,arrow}){
     const a=W*.25,b=W*.75,sep=W*.145;
     node(mid,7,W*.74,'contract.ts','共享声明 · 不启动进程','plain');
     for(const x of [a,b])link(`M${x} 62V113`,'dim',true);
     link(`M${mid} 62V240`,'dim',true);
     node(a,116,W*.45,'web.tsx','浏览器 · 登记','live');
     node(b,116,W*.45,'worker.ts','Worker · 查询','live');
     arrow(a,172,mid-sep,240);arrow(b,172,mid+sep,240);
     node(mid,243,W*.74,'server.ts','主服务 · 维护台账','ok');
     t(mid,323,'虚线为共享声明，实线为运行时调用','dim',small,550);
     return 332
   }
 };
 figures.register={
   alt:'输入检查通过后，先判断编号。旧编号只比较数值。新编号才检查容量和 expected，合格后追加一行。',
   draw({W,small,node,t,arrow}){
     const a=W*.23,b=W*.78;
     const rows=[['已有编号？','同值重送','不同值冲突'],['已满 100 笔？','full','已满'],['预期笔数错？','stale','先复核']];
     rows.forEach(([label,r,sub],i)=>{
       const y=8+i*87;node(a,y+10,W*.43,label,'','live');
       node(b,y,W*.407,r,sub,i?'bad':'normal');
       arrow(a+W*.22,y+27,b-W*.215,y+27,i?'orange':'blue');
       t(W*.502,y+19,'是','dim',small);
       arrow(a,y+46,a,y+93);t(a+18,y+75,'否','green',small)
     });
     node(a,279,W*.43,'追加一笔','','ok');return 321
   }
 };
 figures.fork={
   alt:'停机后先保留一份不再写入的副本。新版只用工作目录，旧版只在复制出的演练目录中恢复。核对 N-18 后再补记。',
   draw({W,mid,small,node,arrow,t,link}){
     const a=W*.25,b=W*.75;
     node(mid,6,W*.78,'停机 · v1','N-17 已保存 · 25 mm','normal');
     arrow(mid-37,62,a,111,'blue');arrow(mid+37,62,b,111,'green');
     node(a,114,W*.46,'工作目录','v2 追加 N-18','live');
     node(b,114,W*.46,'停机备份','v1 保持原样','ok');
     arrow(a,170,a,229,'blue');arrow(b,170,b,229,'green');t(b+10,203,'复制','green',small,540,'start');
     node(a,232,W*.46,'新版重启','两笔 · 35 mm','live');
     node(b,232,W*.46,'演练目录','一笔 · 25 mm','bad');
     arrow(a,288,mid-32,331,'blue');arrow(b,288,mid+32,331,'orange');
     node(mid,334,W*.8,'差额 N-18 · 10 mm','旧程序仅写演练目录','ok');return 394
   }
 };

 return {figure,dag};
})();
