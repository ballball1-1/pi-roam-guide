/* Small, local models of the chapter experiments. No calls to Pi or to a network. */
const Labs=(()=>{
  const definitions=new Map();
  function make(name,title,initial,render,dispatch) {
    definitions.set(name,{title,initial,render,dispatch});
  }
  const esc=val=>String(val).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const selected=(a,b)=>String(a)===String(b);
  const button=(action,label,off=false,cls='')=>`<button type="button" class="${cls}" data-action="${action}" ${off?'disabled':''}>${esc(label)}</button>`;
  const actions=(...b)=>'<div class="lab-actions">'+b.join('')+'</div>';
  const pick=(key,title,list,value)=>`<div class="choice" role="group" aria-label="${esc(title)}"><span>${title}</span><div>${list.map((t,i)=>`<button type="button" data-key="${key}" data-pick="${i}" aria-pressed="${selected(value,i)}">${esc(t)}</button>`).join('')}</div></div>`;
  const toggle=(key,title,checked)=>`<label class="toggle"><input data-key="${key}" type="checkbox" ${checked?'checked':''}> ${title}</label>`;
  const range=(key,title,value,min,max,labels)=>`<label class="ruler"><span>${title} <b data-readout>${esc(labels?labels[value-min]:value)}</b></span><input data-key="${key}" type="range" step="1" min="${min}" max="${max}" value="${value}" ${labels?'aria-valuetext="'+esc(labels[value-min])+'"':''}></label>`;
  const metrics=(...values)=>'<div class="metrics">'+values.map(([label,big,sub,cls=''])=>`<div class="${cls}"><small>${esc(label)}</small><strong>${esc(big)}</strong>${sub?'<span>'+esc(sub)+'</span>':''}</div>`).join('')+'</div>';
  const note=(txt,bad=false)=>`<div class="result ${bad?'caution':''}" role="status">${txt}</div>`;
  const next=(n,last,txt='下一步')=>actions(button('prev','上一步',n===0),`<small>${n+1} / ${last+1}</small>`,button('next',txt,n===last,'primary'));
  const steps=(items,n)=>`<div class="sequence">${items.map((t,i)=>`<button data-key="n" data-pick="${i}" class="${i===n?'now':i<n?'past':''}" aria-pressed="${i===n}">${esc(t)}</button>`).join('')}</div>`;
  const row=(label,txt)=>`<div class="mini-line"><span>${esc(label)}</span><b>${esc(txt)}</b></div>`;
  const rolling=(s,key,v)=>{if(key==='prev')s.n--;else if(key==='next')s.n++;else s[key]=v};
  const moments=['提交离开手机前','发出途中丢失','接收后，确认丢失','输入被接收后','工具运行中','结果已送达'];
  make('timeline','把断网时刻往前移',{at:3},s=>{
    const seen=s.at>=3,has=s.at>=2,full=s.at===5;
    const track=(label,n,blue)=>`<div class="signal ${blue?'sky':''}"><b>${label}</b>${['输入','发出','接收','确认','测试','结果'].map((p,i)=>`<span class="${i<=n&&(blue||i>1)?'sent':''}">${blue||i>1?p:'—'}</span>`).join('')}</div>`;
    return range('at','断开手机网络',s.at,0,5,moments)+track('手机所见',seen?s.at:Math.min(s.at,1),true)+track('Mac 进度',has?5:-1,false)+
    metrics(['手机最后看到',full?'测试失败':s.at===4?'测试开始':seen?'已经接收':'输入的文字',seen?'收到接收确认':'没有收到确认','sky'],['稍后用电脑查看',has?'能查到结果':'没有这次任务',has?'0.25 ≠ 2.5':'服务保持在线'])+
    note(['输入仍在手机里。换到电脑找不到它。','这里故意让请求在途中丢失。换到下一格，比较手机能拿到的证据。','Mac 已接收并完成测试，确认回包丢了。和前一格一样，手机没有确认。先查原会话再决定是否补发。','Mac 已接收。手机断网期间任务继续，另一页可读到结果。','断开页面没有终止正在运行的测试。','手机也收到了失败的断言。接下来应核对换算公式。'][s.at])+
    pick('at','跳到时刻',moments,s.at);
  });
  make('convert','哪条测试能戳破特判',{fn:0,x:2},s=>{
    const x=[0,10,25,2.5],cases=[v=>v/100,v=>2.5,v=>v===25?2.5:v/100,v=>v/10],test=cases[s.fn];
    const mm=x[s.x],actual=test(mm),right=mm/10,pass=x.filter(v=>test(v)===v/10).length;
    return pick('fn','换算实现',['除以 100','写死 2.5','只处理 25','除以 10'],s.fn)+pick('x','输入毫米',x,s.x)+
      metrics(['程序输出',actual+' cm',mm+' mm'],['期望值',right+' cm',actual===right?'本条通过':'本条失败',actual===right?'':'bad'],['全部用例',pass+' / 4',x.map(v=>test(v)===v/10?'✓':'×').join('  ')])+
      note(actual!==right?'已找到反例。切换实现，保持同一个输入再测。':pass<4?'这一条通过了，仍有别的输入能暴露错误。用 10 毫米试一次。':'四条都通过了。负数、无穷大、字符串等边界由另一组测试检查。',actual!==right);
  });
  make('loop','一张纸一张纸地走完调用',{mode:0,n:0},s=>{
    const items=[['用户','25 毫米是多少厘米？']]; const bad=s.mode===1;
    let stop='answer';
    for(let turn=1;turn<=4;turn++){
      if(turn===2 && s.mode===2){stop='duplicate_id';items.push(['拒绝','同一个编号 same 再次出现，未执行第二次。']);break}
      const id=['c1','c1','same','t'+turn][s.mode];
      items.push(['模型 · '+id,'convert({ mm: '+(bad?'-2':'25')+' })'],['工具 · '+id,bad?'ok: false · invalid_mm':'ok: true · { cm: 2.5 }']);
      if(s.mode<2){items.push(['模型作答',bad?'换算未完成，请检查输入和可用工具。':'换算结果是 2.5 厘米。']);break}
      if(turn===4){stop='turn_limit';items.push(['退出','四次决策都请求工具，预算耗尽。'])}
    }
    const done=s.n===items.length-1;
    return pick('mode','模型行为',['正常换算','参数错误','重复编号','一直调用'],s.mode)+
      '<div class="paper-notes">'+items.slice(0,s.n+1).map(([a,b])=>row(a,b)).join('')+'</div>'+
      next(s.n,items.length-1,'翻下一张')+note(done?'stop = '+stop+'。'+(bad?'交出了错误说明，换算本身没有完成。':s.mode===0?'一份答案用了两次模型决策。':'没有最终答案。'):s.n%2?'只有调用提议。还需要检查编号和参数，再运行工具。':'目前有 '+(s.n+1)+' 张纸。想一想下一张该由谁写。',done&&s.mode!==0);
  },(s,k,v)=>{if(k==='mode')s.n=0;rolling(s,k,v)});
  make('folders','让 B 看到修复，C 仍然失败',{a:0,b:1,c:1,changed:[]},s=>{
    const keys=['a','b','c'],folders=['北站','南站','副本'],fixed=k=>s.changed.includes(s[k]);
    return keys.map(k=>pick(k,'会话 '+k.toUpperCase(),folders,s[k])).join('')+actions(button('fix','A 把除数改为 10',fixed('a'),'primary'))+
    metrics(...keys.map(k=>['会话 '+k.toUpperCase()+' · '+folders[s[k]],fixed(k)?'2.5 cm':'0.25 cm',fixed(k)?'通过':'失败',fixed(k)?'':'bad']))+
    note(!s.changed.length?'三份文件一开始都用 100 做除数。修改 A 所在的那一份。':fixed('a')&&fixed('b')&&!fixed('c')?'目标达成。改动留在 '+s.changed.map(i=>folders[i]).join('、')+'，其他目录仍保留原公式。':'表里是各自重新读文件的结果。换目录不会移动已经写入的改动。');
  },(s,k,v)=>{if(k==='fix')s.changed.push(s.a);else s[k]=v});
  make('route','把同一句话交给不同收件人',{to:1,mention:false,busy:false,when:0},s=>{
    const run=s.to===0||s.mention;
    return pick('to','收件人',['Agent','people · 在场的人'],s.to)+actions(toggle('mention','明确提及本会话 @Pi',s.mention),toggle('busy','Agent 正忙',s.busy))+
    pick('when','忙时策略',['steer · 插入','followUp · 排队'],s.when)+
    metrics(['共享主对话','显示文字','假设已通过发送检查'],['交给 Agent',run?'是':'否',run?s.busy?(s.when?'本轮结束后':'下一步引导'):'可开始处理':'人际聊天'])+
    note(!run?'消息会留在聊天里。下一次叫到 Agent 时，未读的部分可进入聊天摘要。':s.busy?s.when?'后续输入排队，本轮结束才处理。':'后续步骤接收引导。已经发生的写入仍需另行处理。':'已经进入 Agent 的提交路径。空闲时两种忙时策略的表现可能一样。');
  });
  make('chord','断线前后，两种调用',{n:0},s=>{
    const data=[
      [0,0,'live','A、B 都已拿到北站的初值。'],
      [25,25,'live','A 调用 add(25)，B 收到了新的快照。'],
      [25,25,'loading','B 的 waitHere 已进入服务端，这时断线。调用方得到 unavailable。重连不会自动重送这一笔。'],
      [35,25,'loading','A 再加 10。B 仍显示最后的已知值。'],
      [35,25,'loading','B 在断线后提出 add(1)，先等待可用连接。当前服务端尚未增加 1。'],
      [36,36,'live','B 重连时接回 35，随后执行排队的加 1。两个页面都得到 36。'],
      [36,'—','ended','B 释放了引用。A 仍然可以读到北站的总量。']
    ][s.n];
    return steps(['开始','A 加 25','B 断线','A 加 10','B 排队','重连','释放'],s.n)+
     metrics(['A · 北站',data[0]+' mm','live'],['B · 北站',data[1]+(s.n===6?'':' mm'),data[2],data[2]==='loading'?'bad':'sky'],['南站','0 mm','独立参数'])+
     note(data[3],data[2]==='loading')+next(s.n,6);
  },rolling);
  make('guard','按下保存的一刻',{revoke:false,change:true},s=>{
    const err=s.revoke?'no_permission':s.change?'old_revision':'written';
    return row('小林的草稿','v1 · 25 → 26 mm')+actions(toggle('revoke','站长先收回写权限',s.revoke),toggle('change','站长先把记录改成 35',s.change))+
     metrics(['提交前',s.change?'35 mm':'25 mm',s.change?'v2':'v1'],['提交回执',err,s.revoke?'未检查版本':s.change?'草稿基于 v1':'允许写入',err!=='written'?'bad':''],['库内最终值',s.change?'35 mm':s.revoke?'25 mm':'26 mm',s.revoke&&!s.change?'v1':'v2'])+
     note(s.revoke?'先拒绝未授权操作。这里由实验管理员查看库内值，拒绝回执不会泄露新值。':s.change?'仍有权限，但版本落后。要先重读，再决定如何合并。':'提交检查通过，数值与版本一起更新。',err!=='written');
  });
  make('backoff','连续故障要等多久',{type:0,n:6},s=>{
    const cap=s.type?30:600,wait=n=>Math.min(cap,2**(n-1));
    return pick('type','故障对象',['会话 Worker','后台主服务'],s.type)+range('n','第几次连续失败',s.n,1,13)+
    '<div class="bars" aria-label="连续失败等待秒数">'+Array.from({length:13},(_,i)=>`<button style="--h:${Math.log2(1+wait(i+1))/Math.log2(1+cap)*100}%" title="${wait(i+1)} 秒" aria-label="第 ${i+1} 次，等待 ${wait(i+1)} 秒" data-key="n" data-pick="${i+1}" aria-pressed="${s.n===i+1}"><small>${wait(i+1)}s</small><span></span>${i+1}</button>`).join('')+'</div>'+
     '<small>下方数字是失败次数，上方是等待秒数。柱高按 log₂(1 + 秒数) 绘制，横向滑动可看后面几次。</small>'+
     metrics(['本次等待',wait(s.n)+' 秒','上限 '+cap+' 秒'],['另一个进程',Math.min(s.type?600:30,2**(s.n-1))+' 秒',s.type?'会话 Worker':'后台主服务'])+
     note(s.type?'假设主服务每次都已开始服务，又在一分钟内意外退出。首次未能开始服务走另一分支。':'假设同一会话的相邻失败相隔不足一小时。计时结束时恢复路由，是否拉起取决于需求。');
  });
  make('prompt','从系统消息重建当前工具表',{n:0},s=>{
    const items=[['system','toolsAdded: convert · station=north'],['toolResult','c1 → 2.5 cm'],['toolResult','c2 → rejected · 参数超界'],['system','station=south'],['system','toolsRemoved: convert']];
    return steps(['开放','换算','负数','换站','移除'],s.n)+items.slice(0,s.n+1).map(t=>row(...t)).join('')+
    metrics(['当前站点',s.n<3?'north':'south'],['现在可调用',s.n===4?'无':'convert'],['累计进入实现',s.n===0?'0 次':'1 次'])+
    next(s.n,4)+note(s.n===4?'历史里仍有名字，但当前工具已移除。最后一步用于讲解同一对话的删除语义，随书程序另建了一场从未安装该扩展的对话。':s.n===2?'负数在参数检查时被拒绝，执行计数没有增加。':'未改变的段落不必反复添加。把新消息与之前有效的设置合起来读。');
  },rolling);
  make('recovery','同一份中断，五种恢复策略',{at:1,policy:0},s=>{
    const replay=s.policy===1||s.policy===2, count=replay?(s.policy===2?1:s.at+1):s.at;
    return pick('at','首次退出',['写入前','写入后'],s.at)+pick('policy','策略',['default','blind','keyed','downgrade','upgrade'],s.policy)+
    row('两次声明',['未声明 → 未声明','safe → safe · 直接追加','safe → safe · 按 N-17 去重','safe → 未声明','未声明 → safe'][s.policy])+
    metrics(['工具进入',replay?'2 次':'1 次'],['台账实际',count+' 条',count*25+' mm',count>1?'bad':''],['模型看到',replay?'saved':'interrupted'])+
    note((count===2?'台账翻倍。safe 是作者对重跑能力的承诺，运行时不会帮你去重。':replay?'重跑后仅有一条有效观测。请继续区分执行次数与入账次数。':'回执不能证明外部有没有写入。请按业务编号查账。')+(s.at===0&&s.policy!==0?' 这组写入前的组合是推演，随书程序只在 default 下实测此断点。':''),count>1);
  });

  make('dag','先等全部回执，再决定能不能发布',{east:false,fail:true,n:0,view:0},s=>{
    const {n,fail}=s,retry=fail&&n>=4,ready=n>=3&&(!fail||retry);
    const stations=[['北站',25],['南站',10],...(s.east?[['东站',1]]:[])].map(([label,mm],i)=>({
      label,mm,count:Number(n>0)+Number(i===1&&retry)
    }));
    const calls=stations.reduce((total,x)=>total+x.count,0);
    const report=`<div class="station-report" aria-label="逐站日报"><strong>${n===5?'已发布 · 逐站日报':'待发布 · 逐站读数'}</strong><div>${stations.map(({label,mm,count},i)=>{
      const ok=n>=2&&(!fail||i!==1||retry);
      return `<div data-station="${label}"><b>${label}</b><strong>${ok?mm+' mm':n<2?'—':'缺测'}</strong><small>读取 ${count} 次</small></div>`;
    }).join('')}</div></div>`;
    const label=['按站点派发','收齐第一轮','检查回执',fail?'只重试南站':'发布日报','发布日报','已发布'][n];
    const info=['先选站点，再派发任务。第一轮派发后锁定名单。','任务已派出。切到“归属”和“等待”比较两组箭头。','第一轮的回执都到了。先看每个任务的结局。',fail?'回执齐了，南站还没有读数。保留成功项，给南站补测一次。':'各站的观测都有效，现在可以发布。','南站补测成功，第一次失败仍留在图里。','每站只列一份读数。即使同一个站重试过，读数也只用一次。'][n];
    const step=n+1-Number(n===5&&!fail),total=fail?6:5;
    return `<div class="runstage" role="status"><b>第 ${step} / ${total} 步</b><span>${['选择站点','已派发','已收到回执','已检查回执','已补测','已发布'][n]}</span><progress aria-label="日报进度" max="${total}" value="${step}"></progress></div>`+
      (n===0?actions(button('east',s.east?'− 移除东站':'＋ 追加东站'),toggle('fail','南站首次读取失败',fail)):
       actions(`<small>${s.east?'北、南、东三站':'北、南两站'} · ${fail?'南站首次失败':'各站均成功'}</small>`,button('configure','重新选站')))+
      pick('view','关系图',['执行过程','首轮归属','首轮等待'],s.view)+Diagrams.dag(s,stations)+
      actions(button('prev','上一步',n===0),button('advance',label,n===5,'primary'),button('finish','走到可发布时',ready))+
      note(info,n===3&&fail)+metrics(['读站次数',calls,stations.map(x=>x.label+' '+x.count+' 次').join(' · ')],['第一轮回执',(n>=2?stations.length:0)+' / '+stations.length,n>=2?'全部终结':'还在等待'])+report;
  },(s,k,v)=>{
    if(k==='view'){s.view=v;return}
    if(k==='east')s.east=!s.east;
    if(k==='configure')s.n=0;
    if(k==='fail')s.fail=v;
    if(k==='prev')s.n=s.n===5&&!s.fail?3:s.n-1;
    if(k==='advance')s.n=s.n===3&&!s.fail?5:s.n+1;
    if(k==='finish')s.n=s.fail?4:3;
    s.view=0
  });
  make('wait','同一批任务，换一个等待条件',{policy:0,at:1,edge:0},s=>{
    const {policy:p,at:t,edge}=s,fast=p===1,any=p===2;
    const status=(done,after)=>!t?'正在读取':fast?t===1?'收到中止请求':'已中止':t>=done?after:'正在读取';
    const can=t>0&&(any||t>=(fast?2:3));
    const moment=!t?'等待第一份回执':any?'第 1 秒拿到失败回执':fast?(t===1?'仍等中止完成':'第 2 秒完成清理'):can?'第 5 秒收齐':'仍在等其他站';
    const help=!t?'南站会在第 1 秒失败。先猜哪个选项能最早让检查方继续。':any?'any 只要求至少一项终结。最早返回的是失败。北站和东站在此示例中继续读取。':fast?'failFast 发出中止请求后仍等终结。这里假设另外两站在第 2 秒响应中止，真实耗时取决于任务。':'allSettled 等到最后一项结束。拿到全部回执后，还要处理南站的缺测。';
    const edges={甲:['乙'],乙:['丙'],丙:[],丁:[]},from='丙',to=['','甲','丁'][edge];
    function path(start,target,visited=new Set()){
      if(start===target)return [start];
      if(visited.has(start))return null;
      visited.add(start);
      for(const next of edges[start]){const rest=path(next,target,visited);if(rest)return [start,...rest]}
      return null;
    }
    const chain=to&&path(to,from);
    return pick('policy','等待条件',['allSettled','failFast','any'],p)+
      pick('at','观察时刻',['派发','第 1 秒','第 2 秒','第 5 秒'],t)+
      '<div class="wait-list">'+row('南站',t?'失败':'正在读取')+row('北站',status(2,'25 mm'))+row('东站',status(3,'1 mm'))+'</div>'+
      metrics(['本轮等待',can?'可以继续':'尚未解除',moment],['日报','不可发布',t?'南站缺测':'读数未齐','bad'])+note(help)+
      '<div class="cycle-check"><strong>再试一条等待边</strong><p>已知甲等乙，乙等丙，丁独立。下面两次试算互相独立。</p></div>'+
      pick('edge','让丙等待',['暂不添加','甲','丁'],edge)+
      note(!to?'从拟等待的目标出发，看看能否顺着已有的等待关系回到丙。':chain?'拒绝。'+[from,...chain].join(' → ')+' 形成闭环。原图保持不变。':'允许。甲 → 乙 → 丙 → 丁。丁没有通回丙的路径。',!!chain)
  });

  make('cut','在哪一张纸前剪开',{cut:3},s=>{
    const cards=['用户 · 25 毫米是多少厘米？','助手 · 调用 convert，编号 c1','用户 · 记得写单位','工具 · 回答 2.5，编号 c1','助手 · 换算结果为 2.5 厘米。','用户 · 再算一下南站的 10 毫米。'];
    return '<p>选择第一张保留原文的纸。上方浅色区域会交给摘要。</p><div class="cut">'+cards.map((c,i)=>`<button data-key="cut" data-pick="${i}" aria-pressed="${s.cut===i}" class="${i<s.cut?'old':''}"><span>${i+1}</span>${c}</button>`).join('')+'</div>'+
      note(['这里没有更早的材料可压缩。','可作为候选。调用和结果都保留了。','不行。虽然从用户开始，但后面还有 c1 的回执，调用却落在上半段。','不行。保留部分不能以一条无从配对的工具结果起头。','可作为候选。c1 的调用和结果一起交给摘要。','可作为候选。往前最近的助手消息没有未结的工具调用。'][s.cut], [0,2,3].includes(s.cut))+'<small>这里只检查消息边界。最终切点还受预算与每条记录所贡献的消息影响。</small>';
  });
  make('access','一层一层把手机接回来',{mode:0,ws:true,identity:true,role:true},s=>{
    const ok=s.mode>0,live=ok&&s.ws&&s.identity&&s.role;
    return pick('mode','手机入口',['手机回环','已配置的主机名','Radius 已上线'],s.mode)+
     actions(toggle('ws','实时通道可用',s.ws),toggle('identity','已在正确实例登录',s.identity),toggle('role','获准查看本会话',s.role))+
     metrics(['连接到',ok?s.mode===1?'自管入口':'Radius':'手机自己'],['能打开页面',ok?'能':'不能'],['能接收新消息',live?'能':'不能','',live?'':'bad'])+
     note(!ok?'127.0.0.1 在手机上指向手机自己。':!s.identity?'入口可达，仍需确认登录的是正确实例与身份。':!s.ws?'页面静态资源能送达。检查 WebSocket 升级和 /chord 的实时连接。':!s.role?'登录成功后还需要这个会话的查看权。':'能读取该会话。发消息、控制工具和访问其他资源需要另外判断。',!live);
  });
  make('credit','十个字节怎样分三次通过',{n:0},s=>{
    const sent=[0,4,6,10][s.n],letters='ABCDEFGHIJ';
    return '<div class="bytes">'+Array.from(letters,(c,i)=>`<b class="${i<sent?'sent':''}">${c}</b>`).join('')+'</div>'+
     metrics(['累计已发送',sent+' B',letters.slice(0,sent)||'—'],['待发送',10-sent+' B',letters.slice(sent)||'缓冲已清空'],['对端收到 end',s.n===3?'是':'否'])+
     actions(button('prev','上一步',s.n===0),button('next',['开放 4 字节','归还 2 字节','归还 4 字节','已发送结束标记'][s.n],s.n===3,'primary'))+
     note(['本地已准备好全部数据并调用 end。先给四个字节的额度。','额度用完，EFGHIJ 暂存。不能让结束标记超车。','累计只发出 ABCDEF，余下四字节还在队列中。','尾段 GHIJ 送出，随后才发送结束标记。额度限制的是尚未获准在这条通道上发送的数据。'][s.n]);
  },rolling);
  make('env','两块屏幕，两台执行机器',{entry:0,target:0,files:false},s=>{
    const linux=s.target===1,ready=!linux||s.files;
    return pick('entry','访问入口',['Mac 本机','手机经 Radius'],s.entry)+pick('target','在哪运行',['Mac 本地','Linux · SSH'],s.target)+
     actions(toggle('files','Linux 已有对应的测试文件',s.files))+
     '<div class="mini-route">'+(s.entry?'手机 → Radius':'浏览器')+' → Mac 上的会话 → '+(linux?'SSH → Linux':'本机')+'</div>'+
     row('cwd',linux?'/work/rain':'~/projects/rain')+row('执行','node --test rain.test.mjs')+
     note(ready?'示意结果为 1 条通过。只切换访问入口，检查 cwd 会不会改变。':'Linux 目录找不到 rain.test.mjs。先确认目标机器、目录和版本，再决定如何同步测试文件。',!ready);
  });
  make('incident','每次只多看一条线索',{index:0,levels:[],picks:[]},(s,db)=>{
    const f=db.cases[s.index],level=s.levels[s.index]||1,choice=s.picks[s.index]??-1;
    const ok=choice===f.answer,solved=db.cases.filter((c,i)=>s.picks[i]===c.answer).length;
    return `<div class="incident-progress"><b>已解 ${solved} / ${db.cases.length}</b><progress aria-label="已解故障单" max="${db.cases.length}" value="${solved}"></progress></div>`+
      pick('index','故障单',db.cases.map((c,i)=>(s.picks[i]===c.answer?'✓ ':'')+String(i+1).padStart(2,'0')),s.index)+
      '<h4>'+esc(f.title)+'</h4>'+f.clues.slice(0,level).map((c,i)=>row('线索 '+(i+1),c)).join('')+
      actions(button('more','再看一条',level===f.clues.length),'<small>'+level+' / '+f.clues.length+'</small>')+
      pick('choice','先做什么',f.options,choice)+
      (choice>=0?note((ok?'这个判断有证据支持。':'再比对一次线索。')+esc(f.why),!ok):note('先排除一个解释，再查下一条证据。'))+
      actions(button('resetCase','重看本题'),button('advance','下一份故障单',s.index===db.cases.length-1,'primary'));
  },(s,k,v)=>{
    if(k==='more')s.levels[s.index]=(s.levels[s.index]||1)+1;
    if(k==='choice')s.picks[s.index]=v;
    if(k==='index')s.index=v;
    if(k==='advance')s.index++;
    if(k==='resetCase'){s.levels[s.index]=1;s.picks[s.index]=-1}
  });
  function entry(s) {
    return `<div class="lab-inputs"><label>观测编号<input maxlength="25" data-field="id" value="${esc(s.id)}"></label><label>雨量（mm）<input type="number" data-field="mm" value="${esc(s.mm)}"></label></div>`
  }
  function showRows(list) {
    return metrics(['实际记录',list.length+' 笔',list.length?'已登记':'尚无观测'],['累计雨量',list.reduce((sum,x)=>sum+x.mm,0)+' mm'])+
     '<div class="ledger">'+list.map(o=>row(o.id,o.mm+' mm')).join('')+'</div>';
  }
  function add(s) {
    const mm=Number(s.mm),id=s.id,old=s.rows.find(r=>r.id===id);
    s.bad=true;
    if(!/^[A-Za-z0-9-]{1,24}$/.test(id)||!s.mm.trim()||!Number.isInteger(mm)||mm<0||mm>1000)s.msg='bad · 检查编号和 0 到 1000 之间的整数毫米数。';
    else if(old){s.bad=old.mm!==mm;s.msg=s.bad?'conflict · 同号不同值，旧值保留。':'同号同值，视为重送，没有新增记录。'}
    else if(s.rows.length>=100)s.msg='full · 台账已满。';
    else if(s.stale&&s.rows.length)s.msg='stale · 草稿基于上一个版本，重读后再提交。';
    else {s.rows.push({id,mm});s.msg='已登记 '+esc(id)+'，写入 '+mm+' mm。';s.bad=false}
  }
  const form={rows:[],mm:'25',id:'N-17',bad:false,msg:'先登记 N-17 的 25 毫米。'};
  make('roles','小林、访客与会话 Agent',{...form,role:0},s=>{
    return pick('role','使用身份',['参与者','查看者','普通会话 Agent'],s.role)+
     (s.role===2?
       metrics(['count',s.rows.length+' 笔'],['totalMm',s.rows.reduce((a,b)=>a+b.mm,0)+' mm'])+
       note('普通会话 Agent 通过这个工具只读到汇总。编号留在对象里，没有放进工具回执。')+
       '<details class="inspect-rows"><summary>开发者查看底层 rows</summary><p>以下数据仅作对照，未进入工具回执。</p>'+showRows(s.rows)+'</details>':
       showRows(s.rows)+(s.role===0?entry(s)+actions(button('record','登记读数',false,'primary'))+note(s.msg,s.bad):
       note('可以读 rows，当前引用没有 record 方法。'))+row('当前成员',s.role===0?'rows · record':'rows'));
  },(s,k,v)=>{if(k==='role')s.role=v;else if(k==='record'&&!s.role)add(s)});
  make('register','一份追加式台账',{...form,stale:false},s=>{
    return actions(button('normal','N-17 · 25'),button('conflict','N-17 · 35'),button('zero','N-18 · 0'))+
     entry(s)+actions(toggle('stale','使用旧版本',s.stale),button('record','登记',false,'primary'))+
     row('预期笔数 expected',Math.max(0,s.rows.length-Number(s.stale)))+note(s.msg,s.bad)+showRows(s.rows);
  },(s,k,v)=>{
     if(k==='stale')s.stale=v;
     else if(k==='record')add(s);
     else{ s.id=k==='zero'?'N-18':'N-17';s.mm=k==='zero'?'0':k==='normal'?'25':'35';s.msg='已填好。按「登记」送出这条观测。';s.bad=false }
  });
  make('tool','零、空值和拒绝访问',{kind:0,read:true,metric:0},s=>{
    const rows=[[],[0],[25,10],[25,25],[0,25,10]][s.kind];
    const count=rows.length, totalMm=rows.reduce((x,y)=>x+y,0);
    const maxMm=count?Math.max(...rows):null;
    const result=s.metric?{maxMm}:{count,totalMm};
    const message=s.metric?
      ['空表没有最大值。返回 null，不把它算成一段零雨量。','最大值是 0。它与空表返回的 null 可以区分。','25 比 10 大。峰值不同于两个时段的合计。','最大值依然为 25。单凭它不能判断有几段并列。','零值也占一个时段。三次观测中的最大值为 25 mm。']:
      ['表中没有观测，不能宣布未降雨。','有一次观测，读数确实为 0。只对这次观测下结论。','本批两个时段合计 35 mm。还需确认是否覆盖了整天。','两个不同的时段各有 25 mm，不能按数值去重。','3 次观测，合计 35 mm。核对代码模式里的第 4 次查询。'];
    return pick('kind','北站数据',['空表','一条零雨量','25、10','25、25','0、25、10'],s.kind)+
      pick('metric','调用工具',['summary · 合计','peak · 改造题'],s.metric)+actions(toggle('read','允许读取',s.read))+
      row('调用',(s.metric?'peak':'summary')+'({ station: … })')+row('工具结果',s.read?JSON.stringify(result):'拒绝访问 · 无统计值')+
      note(s.read?message[s.kind]:'没有权限读取。错误不能变成一份空表、一个零值或上一次的统计。',!s.read);
  });

  const jsonRow=(label,data)=>`<div class="mini-line json-line"><span>${esc(label)}</span><code>${esc(JSON.stringify(data))}</code></div>`;
  make('migrate','打开旧台账，再做一次恢复',{kind:0,stage:0,accepted:false},s=>{
    const ok=s.kind<2;
    const rows=[[{id:'N-17',mm:25}],[],[{id:'N-17',mm:25},{id:'N-17',mm:35}],[{id:'N-17',mm:1001}]][s.kind];
    const opened=s.stage>0&&s.stage<4&&ok,copy=s.stage>=4;
    const extra={id:'N-18',mm:10};
    const now=(s.stage===2||s.stage===3||s.stage>=5)?[...rows,extra]:rows;
    const sum=now.reduce((n,r)=>n+r.mm,0);
    const why=[
      '假设已确认旧行的单位是毫米。新版要先校验，再换存储形状。',
      ok?'旧行和顺序不变，增加了明确的单位。':'拒绝迁移，保留旧数据。'+(s.kind===2?'编号不唯一，需要核对来源。':'读数不满足 0 到 1000 的整数约束。'),
      '工作库已收到 N-18。留意只读备份有几行。',
      '重开后仍能找到新行。现在从旧备份另取一份演练副本。',
      !ok?'副本仍有原来的错误，不能自动修补。':s.accepted?'N-18 晚于备份。请对照上方演练底稿，先确认这笔的编号、数值和位置。':'这条路没有追加成功的新观测，无需补记。',
      '补记只写入演练副本。试试重送同样的编号与数值。',
      '同号同值，没有再次入账。最初的备份没有改变。',
      '演练副本经重启仍读到 '+now.length+' 笔、'+sum+' 毫米。验收时还要逐行核对。'
    ];
    return pick('kind','升级前副本',['正常台账','空表','同号两笔','超量程'],s.kind)+
      jsonRow('v1 · 备份内容',rows)+
      jsonRow(copy?'恢复副本 · v1':opened?'工作副本 · v2':'工作副本 · v1',opened?{unit:'mm',rows:now}:now)+
      (ok?row('当前台账',now.length+' 笔 · '+sum+' 毫米'):'')+
      (s.accepted?row('演练底稿','North · 已核实 N-18 · 10 毫米 · 备份后追加'):'')+
      actions(button('open','1 · 用新版打开',s.stage!==0,'primary'),button('append','2 · 追加 N-18',!ok||s.stage!==1),button('reopen','3 · 重开新版',!ok||s.stage!==2),button('restore','4 · 还原升级前副本',!s.stage||copy))+
      (copy&&s.accepted?actions(button('restoreRow','5 · 核对后补记',s.stage!==4),button('resend','6 · 原样重送',s.stage!==5),button('restartOld','7 · 重开演练副本',s.stage!==6)):'')+
      note(why[s.stage],!ok&&s.stage>0);
  },(s,k,v)=>{
    if(k==='kind'){s.kind=v;s.stage=0;s.accepted=false;return}
    if(k==='append')s.accepted=true;
    s.stage={open:1,append:2,reopen:3,restore:4,restoreRow:5,resend:6,restartOld:7}[k]
  });

  function mount(el,db,memory,onSave) {
    const name=el.dataset.lab, d=definitions.get(name);
    if(!d)throw Error('Unknown lab '+name);
    let state;
    el.innerHTML=`<div class="labhead"><div><small>动手试试　·　离线模拟</small><h3>${esc(d.title)}</h3></div>${button('reset',name==='incident'?'全部重置':'重置')}</div><div class="labbody"></div>`;
    const body=el.querySelector('.labbody');
    function showBar(){
      const bar=body.querySelector('.bars [aria-pressed=true]'),wrap=bar.parentNode;
      if(bar.offsetLeft<wrap.scrollLeft||bar.offsetLeft+bar.offsetWidth>wrap.scrollLeft+wrap.clientWidth)
        wrap.scrollLeft=bar.offsetLeft+bar.offsetWidth/2-wrap.clientWidth/2
    }
    function draw(preserved) {
      const rangeNode=preserved?.type==='range'?preserved:null;
      const tmp=document.createElement('div');tmp.innerHTML=d.render(state,db);
      if(rangeNode){
        const ruler=tmp.querySelector('input[type="range"]');
        if(ruler.hasAttribute('aria-valuetext'))rangeNode.setAttribute('aria-valuetext',ruler.getAttribute('aria-valuetext'));
        const old=body.querySelector('.ruler'), fresh=tmp.querySelector('.ruler');
        old.querySelector('[data-readout]').textContent=fresh.querySelector('[data-readout]').textContent;
        fresh.remove();
        while(old.nextSibling)old.nextSibling.remove();
        if(name==='backoff')tmp.querySelector('.choice').remove();
        body.append(...tmp.childNodes);if(name==='backoff')showBar();
        return;
      }
      body.replaceChildren(...tmp.childNodes);if(name==='backoff')showBar();
      if(preserved){
        const el2=[...el.querySelectorAll('[data-action],[data-key]')].find(b=>b.dataset.key===preserved.dataset.key&&b.dataset.pick===preserved.dataset.pick&&b.dataset.action===preserved.dataset.action);
        if(el2&&!el2.disabled)el2.focus({preventScroll:true});
      }
    }
    const remember=['dag','wait','incident'].includes(name);
    const reset=()=>{state=JSON.parse(JSON.stringify(d.initial));draw();if(remember)onSave(state)};
    function update(t){
      const k=t.dataset.action||t.dataset.key;
      if(k==='reset')return reset();
      const v=t.type==='checkbox'?t.checked:Number(t.dataset.pick??t.value);
      if(d.dispatch)d.dispatch(state,k,v);else state[k]=v;
      draw(t);if(remember)onSave(state);
    }
    el.addEventListener('click',e=>{const t=e.target.closest('button');if(t&&!t.disabled&&el.contains(t))update(t)});
    el.addEventListener('input',e=>{
      const t=e.target;
      if(t.dataset.field)state[t.dataset.field]=t.value;
      else if(t.matches('input[data-key]'))update(t);
    });
    state=JSON.parse(JSON.stringify(remember?memory:d.initial));draw();
  }
  return {mount,names:[...definitions.keys()],title:n=>definitions.get(n)?.title};
})();
