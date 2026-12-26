import {defineFacet} from '@earendil-works/pi-roam/v1';
import {thingServer} from '@earendil-works/pi-roam/v1/server';
import {Station, Rows} from './contract.ts';
import {rain} from './plugin.ts';
import {append} from './register.ts';

const Old = rain.thingValue(Station,'log',{version:1,schema:Rows,empty:[]});
export default defineFacet(host=>{
  thingServer(host,Station,{
    values:[Old],
    implement:({thing,self})=>{
      const log=Old.at(self,thing);
      return {
        rows:()=>log.value,
        record:(input,ctx)=>log.update(rows=>append(rows,input),ctx)
      };
    }
  });
});
