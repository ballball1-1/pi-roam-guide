/** Offline reader integration tests. Use examples' Playwright and an isolated browser. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {join}=require('node:path');
const {chromium}=require(require.resolve('playwright-core',{paths:[join(__dirname,'examples'),__dirname]}));
const url=pathToFileURL(process.env.BOOK_FILE||join(__dirname,'site/index.html')).href;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN||undefined});
 const errors=[];
 let stage='startup',p;
 try {
  const context=await browser.newContext({viewport:{width:1360,height:860},acceptDownloads:true,offline:true});
  p=await context.newPage();p.setDefaultTimeout(4800);
  p.on('pageerror',err=>errors.push(err.stack));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected request '+r.url())});
  p.on('console',c=>{if(c.type()==='error')errors.push(c.text())});
  await p.goto(url);
  const loc=s=>p.locator(s).first(),click=s=>loc(s).click(),text=s=>loc(s).innerText();
  const act=k=>click('[data-act="'+k+'"]:visible');
  const lab=k=>click('.lab [data-action="'+k+'"]');
  const pick=(k,i)=>click('.lab [data-key="'+k+'"][data-pick="'+i+'"]');
  const toggle=k=>click('.lab input[data-key="'+k+'"]');
  const has=async (expr,sel='.lab')=>assert.match(await text(sel),expr,stage);
  const wait=async()=>{
    // Same-chapter hash changes may leave the previous view visible until the next task.
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await p.waitForFunction(()=>!shifting&&here===(location.hash.slice(1).split('/')[0]||'home'))
  };
  const go=async(hash)=>{
    stage=hash;
    await p.evaluate(h=>{location.hash=h},hash);
    await p.waitForFunction(h=>here===h.split('/')[0]&&location.hash==='#'+h&&!shifting,hash);
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  const getFile=async(sel)=>{
   const [d]=await Promise.all([p.waitForEvent('download'),click(sel)]);
   return {name:d.suggestedFilename(),buffer:fs.readFileSync(await d.path())};
  };
  const allInfo=await p.evaluate(()=>B.chapters.map(c=>[c.id,c.title,c.blocks.findIndex(b=>b.k==='lab'),c.stats]));
  assert.equal(allInfo.length,21);assert.equal(await p.locator('.chapterline').count(),21);
  const assertWidth=async(width,hash)=>{
   const fail=await p.evaluate(()=>{
     const root=document.documentElement;
     if(root.scrollWidth>innerWidth+1)return [root.scrollWidth,innerWidth,[...document.querySelectorAll('main *')].filter(el=>el.getBoundingClientRect().right>innerWidth+2&&!el.closest('pre,.tablebox')).slice(0,4).map(el=>el.outerHTML.slice(0,95))];
     return null;
   });
   assert.equal(fail,null,hash+' @ '+width+': '+JSON.stringify(fail));
  };
  await click('.edition');await wait();
  assert.equal(await p.locator('#revision a').count(),13);
  assert.ok(await p.evaluate(()=>$$('#revision .labindex a').every(link=>{
    const [id,b]=link.hash.slice(1).split('/');
    return ['h3','lab','diagram'].includes(get(id)?.blocks[b]?.k);
  })));
  await act('queryExample');await has(/断线/,'#matches');await p.keyboard.press('Escape');
  await go('home');
  await click('.hero .primary');await wait();
  assert.equal(await text('article h1'),allInfo[0][1]);
  await act('bookmark');await act('note');
  await p.fill('#note','备忘 <b>雨量</b>\n35 mm');await act('save-note');
  await act('done');await act('quiet');
  assert.equal(await p.locator('.left').isVisible(),false);
  await click('.unquiet');
  await p.evaluate(()=>document.body.focus());
  await act('search');await p.fill('#query','requestId');
  assert.ok(await p.locator('#matches a').count()>0);
  await click('#matches a');await wait();
  await act('settings');await act('larger');await click('[data-act="font"][data-n="1"]');
  await click('[data-act="appearance"][data-n="night"]');
  await click('#wrap');await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>html.classList.contains('night')&&state.serif&&state.wrap&&state.font===19),true);
  await go('06/16');
  await act('theme');await act('shelf');
  await has(/备忘 <b>雨量<\/b>/,'.shelf-row');
  const exported=(await getFile('dialog [data-act="export"]')).buffer;
  assert.ok(JSON.parse(exported.toString()).progress.done.includes('01'));
  await p.keyboard.press('Escape');await go('01');await act('bookmark');await act('done');
  await act('shelf');await p.setInputFiles('#load-progress',{name:'progress.json',mimeType:'application/json',buffer:exported});
  await act('accept');await wait();
  assert.equal(await p.evaluate(()=>marked('01')&&done('01')&&!!state.notes['01']),true);
  await go('05/18');await go('home');await p.reload();await wait();
  assert.equal(await loc('.hero .primary').getAttribute('href'),'#05/resume');
  await click('.hero .primary');await wait();
  assert.ok(await p.evaluate(()=>Math.abs(document.querySelector('#b18').getBoundingClientRect().top-routeTop())<8));
  console.log('✓ bookmarks, escaped notes, progress export, import, resume, search and settings');
  stage='search, destinations, old progress';
  const find=async(q,sel)=>{
    await act('search');await p.fill('#query',q);
    const hit=loc('#matches a'+sel);
    assert.ok(await hit.count(),q+' no match '+sel);
    await hit.click();await wait()
  };
  await find('chord   断线','[href^="#07/"]');
  assert.deepEqual(await p.locator('article mark.found').allTextContents(),['Chord','断线']);
  await find('Radius 退避','[href^="#15/"]');
  await has(/本地退避/,'article .shine');
  await find('LiveDoc','[href^="#resources/term-"]');
  await has(/LiveDoc/,'#glossary mark');
  await find('frp 反代','[href="#lab/node-1-frp"]');
  const bookLab=p.frameLocator('#arch');
  await bookLab.locator('#info mark').first().waitFor();
  assert.equal(await bookLab.locator('#network').inputValue(),'frp');
  await find('SSH 主机','[href="#lab/node-10-ssh"]');
  await bookLab.locator('html[data-located="node-10-ssh"] #info mark').first().waitFor();
  assert.equal(await bookLab.locator('#target').inputValue(),'ssh');
  await find('chord 同步','[href="#lab/note-0"]');
  await bookLab.locator('#reading details[open] mark').first().waitFor();
  await click('.lab-back');await wait();
  assert.equal(await p.evaluate(()=>here),'resources');
  await act('search');
  await p.fill('#query','“Code Mode”');assert.ok(await p.locator('#matches a').count());
  await p.fill('#query','<svg onload=alert(1)>/[(.*)]');
  assert.equal(await p.locator('#matches svg,#matches a').count(),0);
  await p.keyboard.press('Escape');
  const jumpList=await p.evaluate(()=>all.flatMap(c=>c.blocks.flatMap((b,i)=>(b.focus||[]).map(line=>[c.id,i,line]))));
  assert.equal(jumpList.length,4);
  for(const [id,i,line] of jumpList){
    await go(id);
    await click('article a.xref[href="#'+id+'/'+i+'/L'+line+'"]');await wait();
    const selected=loc('#b'+i+' details[open] .keyline[data-no="'+line+'"]');
    assert.ok(await selected.isVisible());
    assert.ok(Math.abs((await selected.boundingBox()).y-await p.evaluate(()=>routeTop()))<5);
  }
  await go('07');
  await click('.qa[data-number="1"] summary');await click('[data-self-check="0"]');
  await p.reload();await wait();
  await has(/已自检 1 \/ 3/,'#qa-count');
  assert.ok(await loc('[data-self-check="0"]').isChecked());
  await go('resources/privacy');
  const backup21=(await getFile('#privacy [data-act=export]')).buffer;
  const fixture=await p.evaluate(()=>{
    const old=B.legacy['07'],i=old.findIndex((n,i)=>n!==i&&get('07').blocks[n].k==='h2');
    return {i,block:old[i],format:legacyKey}
  });
  assert.ok(fixture.i>0);
  const importProgress=async buffer=>{
    await p.setInputFiles('#load-progress',{name:'progress.json',mimeType:'application/json',buffer});
    await act('accept');await wait()
  };
  const oldProgress={done:['02'],last:'07',marks:['05'],notes:{'07':'旧版笔记'},pos:{'07':{i:fixture.i,r:0}}};
  await importProgress(Buffer.from(JSON.stringify({format:fixture.format,progress:oldProgress})));
  assert.equal(await p.evaluate(()=>state.pos['07'].i),fixture.block);
  await go('07/resume');
  assert.ok(Math.abs((await loc('#b'+fixture.block).boundingBox()).y-await p.evaluate(()=>routeTop()))<6);
  await go('resources/privacy');await importProgress(backup21);
  assert.equal(await p.evaluate(()=>state.selfChecks['07'][0]),true);
  console.log('✓ multi-term and quoted search, glossary, architecture destinations, four line jumps, self checks and 2.0 import');

  await go('map/all');
  assert.equal(await p.locator('.gnode').count(),21);
  assert.equal(await p.locator('.gedge').count(),await p.evaluate(()=>B.chapters.reduce((a,c)=>a+c.deps.length,0)));
  await loc('.gnode[data-chapter="12"]').hover();
  await has(/子任务/,'p[data-graph-caption]');
  assert.ok(await p.locator('.gedge.selected').count());
  assert.ok(await p.locator('.gedge.selected').evaluateAll(es=>es.every(e=>e.getAttribute('marker-end')==='url(#tip-orange)')));
  await click('.gnode[data-chapter="12"]');
  await p.waitForSelector('.gnode.goal[data-chapter="12"]');
  assert.equal(await p.locator('.gnode').count(),9);
  await go('map/12');
  assert.deepEqual(await p.evaluate(()=>closure('12').map(c=>c.id)),['01','02','03','04','06','07','09','11','12']);
  assert.equal(await p.locator('.trail a').count(),8);
  await click('#related');assert.ok(await p.locator('.gedge[stroke-dasharray]').count());
  assert.ok(await p.evaluate(()=>closure('12').map(c=>c.id).includes('05')));
  assert.ok(await p.locator('.trail a small').count());
  await click('#related');
  assert.equal(await p.locator('.gedge[stroke-dasharray]').count(),0);
  for(const [target,needed] of [['09',['02','07']],['14',['09']],['17',['13']],['19',['09']]]){
   assert.ok(await p.evaluate(([id,ns])=>ns.every(n=>closure(id).includes(get(n))),[target,needed]));
  }
  await click('[data-done="11"]');assert.equal(await p.locator('.trail a').count(),7);
  await click('[data-done="11"]');await p.selectOption('#goal','21');
  await p.waitForSelector('.map-graph [data-mapnode="21"][aria-current]');
  await click('.map-graph [data-mapnode="20"]');await p.waitForSelector('.map-graph [data-mapnode="20"][aria-current]');
  await go('map/19');
  assert.ok(await p.evaluate(()=>!closure('19').includes(get('10'))&&!closure('19').includes(get('11'))));
  await click('#related');
  assert.deepEqual(await p.locator('.trail a:has(small)').evaluateAll(els=>els.map(a=>a.hash)),['#10','#11']);
  await click('#related');
  await go('resources');assert.equal(await p.locator('#experiments .labindex a').count(),23);
  const zipped=await getFile('.resource-card [data-act="download"]');
  assert.equal(zipped.name,'Pi-Roam-Labs-v2.1.zip');
  assert.ok(zipped.buffer.equals(Buffer.from(await p.evaluate(()=>B.labs),'base64')));
  await go('03');
  const firstDownload=await p.evaluate(()=>current.blocks.findIndex(b=>b.k==='file'));
  const saved=await getFile('#b'+firstDownload+' [data-act=file]');
  assert.ok(saved.buffer.equals(fs.readFileSync(join(__dirname,'examples',await p.evaluate(i=>current.blocks[i].path,firstDownload)))));
  await go('resources/challenges');
  assert.equal(await p.locator('#challenges a').count(),5);
  const tasks=await p.evaluate(()=>B.fieldwork.map(w=>[w.chapter,w.questions.map(q=>[q[1],q[2],q[3].findIndex(option=>option[2])])]));
  for(const [id,choices] of tasks){
    await go(id+'/challenge');
    assert.equal(await p.locator('#checkpoint .case-option').count(),12);
    assert.ok(await p.evaluate(()=>Math.abs(document.querySelector('#checkpoint').getBoundingClientRect().top-routeTop())<8));
    for(const [i,[ch,block,k]] of choices.entries()){
      for(const which of [(k+1)%3,(k+2)%3,k]){
        await click('#checkpoint [data-q="'+i+'"][data-pick="'+which+'"]');
        assert.equal(await loc('#why'+i+' a').getAttribute('href'),'#'+ch+'/'+block);
        await has(which===k?/判断正确/:/再想一想/,'#why'+i);
      }
    }
    await has(/4 \/ 4/,'.checkpoint-banner');
  }
  await p.reload();await wait();
  await has(/4 \/ 4/,'.checkpoint-banner');
  await click('#why0 a');await wait();
  assert.equal(await p.evaluate(()=>here),'18');
  await click('.right .outline a');await wait();await click('#review-return a');await wait();
  assert.equal(await p.evaluate(()=>location.hash),'#21/challenge/0');
  assert.ok(Math.abs((await loc('#ask0').boundingBox()).y-await p.evaluate(()=>routeTop()))<8);
  assert.ok(await p.locator('#why0 a').count());
  await go('21/challenge');await act('retryset');
  await has(/0 \/ 4/,'.checkpoint-banner');
  await go('09/challenge');await has(/4 \/ 4/,'.checkpoint-banner');
  await go('home');await click('.hero .primary');await wait();
  assert.ok(await p.evaluate(()=>Math.abs(document.querySelector('#checkpoint').getBoundingClientRect().top-routeTop())<10));
  await p.keyboard.press('/');await p.fill('#query','升级后少了十毫米');
  await click('#matches a[href="#21/challenge"]');await wait();
  console.log('✓ full graph and 5 cases, all 60 choices, review links, scores, saved answers and reset');
  console.log('✓ chapter DAG, targeted routes and complete file downloads');
  for(const [id,,i] of allInfo){
    if(i<0)continue;
    await go(id+'/'+i);
    switch(id){
     case '01': await pick('at',0);await has(/没有这次任务/);await pick('at',2);await has(/回包丢了/);
       await p.locator('input[type=range]').press('End');await has(/结果已送达/);break;
     case '03': await pick('fn',2);await pick('x',1);await has(/0.1 cm/);await pick('fn',3);await has(/4 \/ 4/);break;
     case '04': for(const [m,n,expected] of [[0,3,/换算结果是 2.5/],[1,3,/invalid_mm/],[2,3,/duplicate_id/],[3,9,/turn_limit/]]){
        await pick('mode',m);for(let j=0;j<n;j++)await lab('next');await has(expected)
       }break;
     case '05':await pick('b',0);await lab('fix');await has(/目标达成/);break;
     case '06':await has(/聊天/);await toggle('mention');await toggle('busy');await pick('when',1);await has(/后续输入排队/);break;
     case '07':await pick('n',2);await has(/unavailable/);await lab('next');await has(/25 mm/);await lab('next');await lab('next');await has(/36 mm/);await lab('next');await has(/ended/);break;
     case '08':await has(/old_revision/);await toggle('revoke');await has(/no_permission/);await toggle('change');await toggle('revoke');await has(/written/);break;
     case '09':await has(/32 秒/);await pick('type',1);await has(/30 秒/);await pick('type',0);await pick('n',11);await has(/600 秒/);
       await p.locator('input[type=range]').press('Home');await has(/1 秒/);assert.equal(await p.locator('.bars').count(),1);break;
     case '10':await pick('n',4);await has(/toolsRemoved/);await lab('prev');await has(/south/);break;
     case '11':await pick('policy',1);await has(/2 条/);await pick('policy',2);await has(/1 条/);await pick('policy',3);await has(/interrupted/);await pick('at',0);await has(/0 条/);break;

     case '12': {
       for(const east of [false,true])for(const fail of [false,true]){
         await lab('reset');
         if(east)await lab('east');
         if(!fail)await toggle('fail');
         await lab('advance');
         await pick('view',1);await has(/owner/);
         await pick('view',2);await has(/正在等/);
         await lab('advance');await lab('advance');
         if(fail){await has(/南站缺数/);await lab('advance')}
         await lab('advance');
         const mm=['25 mm','10 mm',...(east?['1 mm']:[])];
         const times=[1,fail?2:1,...(east?[1]:[])];
         assert.deepEqual(await p.locator('[data-station] strong').allTextContents(),mm);
         assert.deepEqual(await p.locator('[data-station] small').allTextContents(),times.map(t=>'读取 '+t+' 次'));
         const metric=p.locator('[data-lab="dag"] .metrics>div').first();
         assert.equal(await metric.locator('span').innerText(),times.map((t,i)=>'北南东'[i]+'站 '+t+' 次').join(' · '));
         assert.equal(Number(await metric.locator('strong').innerText()),times.reduce((a,b)=>a+b,0));
         await has(/已发布 · 逐站日报/);
         assert.doesNotMatch(await text('.lab'),/3[56] mm/);
         await lab('prev');await has(/待发布/);await lab('prev');
         if(fail)await has(/缺测/);
       }
       const choose=(key,i)=>click('[data-lab="wait"] [data-key="'+key+'"][data-pick="'+i+'"]');
       for(const [policy,from] of [[0,3],[1,2],[2,1]]){
         await choose('policy',policy);
         for(let i=0;i<=3;i++){
           await choose('at',i);
           await has(i>=from?/可以继续/:/尚未解除/,'[data-lab="wait"] .metrics');
           await has(/不可发布/,'[data-lab="wait"] .metrics');
         }
       }
       await choose('edge',1);await has(/形成闭环/,'[data-lab="wait"]');
       await choose('edge',2);await has(/允许/,'[data-lab="wait"]');
       await p.reload();await wait();
       assert.equal(await p.evaluate(()=>state.wait.edge),2);
       assert.equal(await p.locator('[data-station]').count(),3);
       await lab('configure');await lab('east');
       assert.equal(await p.locator('[data-station]').count(),2);
       break;
     }
     case '13':await has(/不行/);await pick('cut',2);await has(/后面还有/);await pick('cut',4);await has(/可作为候选/);break;
     case '14':await pick('mode',1);await toggle('ws');await has(/WebSocket/);await toggle('ws');await toggle('role');await has(/查看权/);break;
     case '15':await lab('next');await has(/EFGHIJ/);await lab('next');await has(/ABCDEF/);await lab('next');await has(/随后才发送/);break;
     case '16':await pick('entry',1);await pick('target',1);await has(/找不到/);await toggle('files');await has(/1 条通过/);break;
     case '17':for(let n=0;n<6;n++){
       await pick('index',n);const f=await p.evaluate(n=>B.cases[n],n);
       for(let j=1;j<f.clues.length;j++)await lab('more');
       await pick('choice',f.answer);await has(/判断有证据支持/)
      }
       await p.reload();await wait();await has(/已解 6 \/ 6/);
       await pick('index',0);await has(/判断有证据支持/);
       await lab('resetCase');await has(/已解 5 \/ 6/);break;
     case '18':await lab('record');await pick('role',1);await has(/25 mm/);assert.equal(await p.locator('[data-action=record]').count(),0);await pick('role',2);await has(/普通会话/);
       assert.equal(await loc('.lab details').getAttribute('open'),null);await click('.lab details summary');await has(/N-17/);break;
     case '19':await lab('record');await lab('record');await has(/重送/);await lab('conflict');await lab('record');await has(/conflict/);await lab('zero');await toggle('stale');await lab('record');await has(/stale/);
       await toggle('stale');await lab('record');await has(/2 笔/);await has(/25 mm/);break;
     case '20':await pick('kind',1);await has(/"count":1/);await pick('kind',2);await has(/"totalMm":35/);
       await pick('metric',1);await has(/"maxMm":25/);await pick('kind',3);await has(/"maxMm":25/);
       await pick('kind',0);await has(/"maxMm":null/);await pick('kind',1);await has(/"maxMm":0/);
       await pick('kind',4);await pick('metric',0);await has(/"count":3,"totalMm":35/);
       await toggle('read');await has(/拒绝访问/);await pick('metric',1);await has(/拒绝访问/);
       assert.doesNotMatch(await text('.lab'),/maxMm|totalMm/);break;
     case '21':await pick('kind',2);await lab('open');await has(/拒绝迁移/);await pick('kind',0);await lab('open');await lab('append');await lab('reopen');await has(/N-18/);await lab('restore');await has(/恢复副本/);await has(/1 笔 · 25 毫米/);await lab('restoreRow');await lab('resend');await lab('restartOld');await has(/2 笔、35 毫米/);break;
    }
    await lab('reset');
  }
  console.log('✓ all 21 local interactions, including six incident decisions');
  await go('15/6');
  const beforeLab=await p.evaluate(()=>scrollY);
  // Press the visible sticky link in place. Locator.click scrolls the underlying document first.
  const link=await loc('#mast a[href="#lab"]').boundingBox();
  await p.mouse.click(link.x+link.width/2,link.y+link.height/2);await wait();
  const frame=p.frameLocator('#arch');
  await frame.locator('#field .node').first().waitFor();
  assert.equal(await frame.locator('body>header').isVisible(),false);
  assert.equal(await loc('.lab-back').getAttribute('href'),'#15/resume');
  const count=async()=>frame.locator('#count').innerText(),initial=await count();
  await p.keyboard.press('ArrowRight');
  await frame.locator('#count').filter({hasNotText:initial}).waitFor();
  await p.keyboard.press('ArrowLeft');
  await frame.locator('#count').filter({hasText:initial}).waitFor();
  await p.keyboard.press('Space');
  await frame.locator('#play[aria-label*="暂停"]').waitFor();
  await p.keyboard.press('Space');
  await act('sources');await frame.locator('#index[open]').waitFor();await frame.locator('#close').click();
  for(const k of [0,1]){
    await act('theme');
    await frame.locator(await p.evaluate(()=>night())?'html.dark':'html:not(.dark)').waitFor();
  }
  const single=await getFile('[data-act=archfile]');
  assert.equal(single.buffer.toString(),await p.evaluate(()=>B.lab));
  const separate=await context.newPage();
  separate.on('pageerror',e=>errors.push(e.stack));
  await separate.setContent(single.buffer.toString());
  await separate.locator('header #theme').waitFor();
  await separate.locator('#next').click();
  assert.notEqual(await separate.locator('#count').innerText(),initial);
  await separate.close();
  await click('.lab-back');await wait();
  assert.ok(Math.abs(await p.evaluate(()=>scrollY)-beforeLab)<6);
  await go('lab');

  await frame.locator('#field .node').first().waitFor();
  assert.equal(await frame.locator('#scenes button').count(),3);
  for(const net of await frame.locator('#network option').evaluateAll(os=>os.map(o=>o.value))){
    await frame.locator('#network').selectOption(net);
    for(const target of await frame.locator('#target option').evaluateAll(os=>os.map(o=>o.value))){
      await frame.locator('#target').selectOption(target);
      assert.equal(await frame.locator('.away').isVisible(),target!=='local');
      assert.ok(await frame.locator('#field').evaluate((f,t)=>{
        const mac=f.querySelector('.mac-area').getBoundingClientRect(),e=f.querySelector('#n10').getBoundingClientRect();
        const files=f.querySelector('#n11').getBoundingClientRect();
        return t==='local'?mac.bottom>Math.max(e.bottom,files.bottom):mac.bottom<Math.min(e.top,files.top);
      },target));
      assert.match(await frame.locator('#edges').textContent(),net==='radius'?/pi-server.host.v6 \+ pi-server.channel.v1/:/chord/);
      for(let j=0;j<3;j++){
        await frame.locator('#scenes button').nth(j).click();await frame.locator('#next').click();
        assert.ok(await frame.locator('#stepText').innerText());
        await frame.locator('#prev').click();
      }
    }
  }
  console.log('✓ architecture viewer in its embedded offline frame');
  await go('01');await act('settings');await click('[data-act=font][data-n="0"]');await click('#wrap');await act('smaller');await p.keyboard.press('Escape');
  for(const width of [320,390,600,820,1024,1280,1600]){
    await p.setViewportSize({width,height:850});
    for(const route of ['home','map/17','resources','lab']){await go(route);await assertWidth(width,route)}
    await frame.locator('#n11').waitFor();
    const fieldCheck=await frame.locator('#field').evaluate(field=>{
      const root=field.ownerDocument.documentElement,els=[...field.querySelectorAll('.tag,#edges text,.node')].filter(e=>e.getBoundingClientRect().width);
      const bad=[];
      if(root.scrollWidth>root.clientWidth+1)bad.push('horizontal overflow');
      if(!field.querySelector('#edges').textContent.includes('host.v6'))bad.push('missing mobile labels');
      for(let i=0;i<els.length;i++){
        const a=els[i].getBoundingClientRect();
        for(const el of els.slice(i+1)){
          const b=el.getBoundingClientRect();
          if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)
            bad.push('collision '+els[i].textContent+' / '+el.textContent);
        }
      }
      return bad;
    });
    assert.deepEqual(fieldCheck,[],'architecture diagram at '+width);
    for(const [id,title,,stats] of allInfo){
      await go(id);
      assert.equal(await text('article h1'),title);
      assert.equal(await p.locator('article .qa').count(),3);
      assert.deepEqual(await p.evaluate(()=>{
        const bad=[];
        for(const svg of $$('.drawing svg').filter(el=>el.clientWidth)){
          const r=svg.getBoundingClientRect(),rects=[];
          for(const el of $$('text',svg)){
            const b=el.getBoundingClientRect(),txt=el.textContent;
            if(b.left<r.left-1||b.right>r.right+1||b.top<r.top-1||b.bottom>r.bottom+1)bad.push('edge '+txt);
            for(const [old,t] of rects)if(Math.min(b.right,old.right)-Math.max(b.left,old.left)>2&&Math.min(b.bottom,old.bottom)-Math.max(b.top,old.top)>2)bad.push('overlap '+t+' / '+txt);
            rects.push([b,txt])
          }
        }
        if(!current.toc.some(t=>t[2]==='自测'))bad.push('quiz toc');
        if($$('article .plate').length!==(current.stats.diagram||0))bad.push('missing drawing');
        return bad;
      }),[],id+' diagram at '+width);
      assert.equal(await p.locator('article h2').count(),stats.h2);
      assert.equal(await p.locator('article .excerpt').count(),(stats.source||0)+(stats.file||0)+(stats.code||0));
      await p.evaluate(()=>document.querySelectorAll('article details').forEach(el=>el.open=true));
      await assertWidth(width,id);
      if(id==='09'){
        const bars=p.locator('.bars button');
        assert.equal(await bars.count(),13);
        assert.ok(await bars.evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().width>=44)));
        const heights=await bars.evaluateAll(bs=>bs.slice(0,6).map(b=>b.querySelector('span').getBoundingClientRect().height));
        assert.ok(heights.every((height,i)=>i===0||height>heights[i-1]));
      }
      if(width===320){
        await p.evaluate(()=>html.classList.add('wrap'));await assertWidth(width,id);
        await p.evaluate(()=>html.classList.remove('wrap'));
      }
    }
    if(width<830){
      await click('.mobilebar [data-act=toc]');await click('dialog .outline a');await wait();
      await click('.mobilebar [data-act=menu]');await click('.menu-links a[href="#resources"]');await wait()
    }
    console.log('✓',width,'px — all chapters, expanded snippets and navigation');
  }
  const phone=await browser.newContext({offline:true,viewport:{width:360,height:780},isMobile:true,hasTouch:true,colorScheme:'dark',acceptDownloads:true});
  const mobile=await phone.newPage();mobile.setDefaultTimeout(6500);
  mobile.on('pageerror',err=>errors.push(err.stack));
  mobile.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('unexpected external '+r.url())});
  await mobile.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('simulated blocked storage')}}));
  await mobile.goto(url);
  const checked=await mobile.evaluate(async()=>{
    let total=0;
    const visit=async(id)=>{history.replaceState(null,'','#'+id);render();await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))};
    for(const c of all){
      await visit('map/'+c.id);
      const graph=$$('.gnode'),deps=$$('.gedge'),expected=closure(c.id);
      if(graph.length!==expected.length||deps.length!==expected.reduce((n,d)=>n+d.deps.length,0))throw Error('graph '+c.id);
      for(const a of graph){
        const rect=a.querySelector('rect').getBoundingClientRect();
        if($$('text',a).length!==2)throw Error('map label absent');
        for(const label of $$('text',a)){
          const rt=label.getBoundingClientRect();
          if(rt.left<rect.left-1||rt.right>rect.right+1||rt.top<rect.top-1||rt.bottom>rect.bottom+1)throw Error('clipped '+c.id+' '+label.textContent);
        }
      }
      await visit(c.id);
      for(const a of $$('article .xref')){
        const [id,block,line]=a.hash.slice(1).split('/'),dest=get(id);
        if(!dest||block&&(!dest.blocks[block]||!line&&!['h2','h3'].includes(dest.blocks[block].k)))throw Error('broken link '+a.hash);
        if(line&&!dest.blocks[block].focus.includes(Number(line.slice(1))))throw Error('broken line '+a.hash);
      }
      for(const [n,b] of c.blocks.entries()){
        const el=$('#b'+n);
        if(b.k==='h2'&&$('h2 a',el).getAttribute('href')!=='#'+c.id+'/'+n)throw Error('section target');
        if(b.k==='file'||b.k==='code'){
          if($('details',el).open===B.extraFiles.includes(b.path))throw Error('default fold '+c.id+'/'+n);
        }
        if(b.raw){
          if($('code',el)?.textContent.replaceAll('\u200B','')!==b.raw)throw Error('code mismatch '+c.id+'/'+n);
          total++;
        }
      }
    }
    await visit('home');
    return total;
  });
  assert.equal(checked,allInfo.reduce((a,[,,,s])=>a+(s.code||0)+(s.source||0)+(s.pre||0)+(s.file||0),0));
  await mobile.locator('.hand-over').first().tap();
  await mobile.locator('.question button').first().tap();
  await mobile.locator('#why0 a').tap();
  await mobile.waitForSelector('.shine');
  await mobile.locator('.meta [data-act=note]').tap();
  await mobile.fill('#note','检查临时笔记');
  await mobile.locator('dialog [data-act=save-note]').tap();
  await mobile.waitForSelector('dialog[data-name=unsaved]');
  const [backup]=await Promise.all([mobile.waitForEvent('download'),mobile.locator('dialog [data-act=export]').tap()]);
  const recovered=JSON.parse(fs.readFileSync(await backup.path(),'utf8')).progress;
  assert.equal(recovered.notes['05'],'检查临时笔记');
  assert.equal(recovered.answers['05'][0],0);
  await phone.close();
  console.log('✓ touch + blocked storage, note and answer export, 21 targeted maps, every excerpt and section anchor');
  assert.deepEqual(errors,[]);
  console.log('PASS · no script errors or HTTP(S) requests');
 } catch(e){
   console.error('Failed at',stage,'→',p?.url().split('#').at(-1),errors.slice(0,2));
   throw e
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
