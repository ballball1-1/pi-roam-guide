import { defineFacet, lit, obj } from '@earendil-works/pi-roam/v1';
import { thingServer } from '@earendil-works/pi-roam/v1/server';
import { Station, Rows } from './contract.ts';
import { rain } from './plugin.ts';
import { append, upgrade } from './register.ts';

const Log = rain.thingValue(Station,'log',{
  version:2, schema:obj({unit:lit('mm'),rows:Rows}),
  empty:{unit:'mm',rows:[]}, migrate:upgrade
});
export default defineFacet(host=>{
  thingServer(host,Station,{
    values:[Log],
    implement:({thing,self})=>{
      const log=Log.at(self,thing);
      return {
        rows:()=>self.derive([log.value],([v])=>v.rows),
        record:(input,ctx)=>log.update(current=>{
          const next=append(current.rows,input);
          if(next!==current.rows) current.rows=next;
          return current;
        },ctx)
      };
    }
  });
});
