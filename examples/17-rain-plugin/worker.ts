import { defineFacet, int, obj } from '@earendil-works/pi-roam/v1';
import { chord } from '@earendil-works/pi-roam/v1/worker';
import { answered, defineTool, getThingWith, thingTools } from '@earendil-works/pi-roam/v1/worker/harness';
import { Station, StationId, type Reading } from './contract.ts';

export function summary(rows:readonly Reading[]){
  return {count:rows.length, totalMm:rows.reduce((sum,row)=>sum+row.mm,0)};
}
export default defineFacet((_host,self)=>{
  thingTools(self,Station,{
    description:'Rain stations: read one register total in millimetres.',
    instructions:'Use a station thing ID. A zero count means no observations. Never add different stations.',
    tools:()=>[defineTool({
      name:'summary',description:'Read count and totalMm of one rain station. No individual readings.',
      parameters:obj({station:StationId}),
      structuredOutputSchema:obj({count:int(),totalMm:int()}),
      replay:'safe',
      execute:async({station},_api,context)=>answered(await chord(async ctx=>{
        const read=await getThingWith(Station,station,'read',ctx);
        return summary(read.rows.value);
      },context))
    })]
  });
});
