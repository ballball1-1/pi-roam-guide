import assert from 'node:assert/strict';
import {it} from 'node:test';
import {BACKGROUND_CONTEXT as ctx} from '@earendil-works/pi-roam/v1';
import {ids} from '@earendil-works/pi-roam/v1/testing';
import {pageStandIns,standIn,standInValue} from '@earendil-works/pi-roam/v1/testing/page';
import {PageView,usePageView} from '@earendil-works/pi-roam/v1/web';
import {waitFor} from '@testing-library/dom';
import {Station,StationView,type Reading} from '../contract.ts';
import web from '../web.tsx';
import {append} from '../register.ts';

function Page(){return <PageView current page={usePageView()}/>;}
it('write, retry, downgrade to read, remove access',async()=>{
  const pi=ids.workspace('pi'),thing=ids.thing('north',Station);
  const rows=standInValue<Reading[]>([]);
  const page=await pageStandIns({
    tree:{workspace:pi,kind:ids.kind('pi.things.pi'),name:'Root',
      things:[{thing,kind:Station.name,name:'North',ticks:['read','write']}]},
    serve:[standIn(Station,({self})=>({
      rows:()=>rows.watch(self),
      record:async input=>{rows.set(append(rows.value,input));return null;}
    }))],
    builtIns:['things','transcript','mentions','preferences'],
    facets:[{name:'field.rain',facet:web}],
    address:'/w/'+pi+'/t/'+thing+'?view='+StationView
  },ctx);
  try {
    page.render(<Page/>);
    const button=await page.screen.findByRole('button',{name:'Record rain'});
    await page.user.type(page.screen.getByLabelText('Observation ID'),'N-17');
    await page.user.type(page.screen.getByLabelText('Interval (mm)'),'25');
    await page.user.click(button);
    await page.screen.findByText('N-17 · 25 mm');
    await page.user.click(button);
    assert.equal(rows.value.length,1);
    page.behavior.setTicks(thing,['read']);
    await waitFor(()=>assert.ok(page.screen.queryByRole('button',{name:'Record rain'})===null));
    assert.ok(page.screen.getByText('N-17 · 25 mm'));
    page.behavior.setTicks(thing,[]);
    await waitFor(()=>assert.ok(page.screen.queryByText('N-17 · 25 mm')===null));
    assert.deepEqual(page.errors,[]);
  } finally {await page.close(ctx);}
});
