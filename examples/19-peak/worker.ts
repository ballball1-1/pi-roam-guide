import { defineFacet, int, nullable, obj } from '@earendil-works/pi-roam/v1';
import { chord } from '@earendil-works/pi-roam/v1/worker';
import { answered, defineTool, getThingWith, thingTools } from '@earendil-works/pi-roam/v1/worker/harness';
import { Station, StationId, type Reading } from './contract.ts';

export function summary(rows:readonly Reading[]){
  return {count:rows.length, totalMm:rows.reduce((sum,row)=>sum+row.mm,0)};
}

export function peak(rows:readonly Reading[]){
  let maxMm:number|null=null;
  for(const row of rows) {
    if(maxMm===null || row.mm>maxMm) maxMm=row.mm;
  }
  return {maxMm};
}

export default defineFacet((_host,self)=>{
  thingTools(self,Station,{
    description:'Rain stations: read one register total or peak in millimetres.',
    instructions:'Use a station thing ID. A zero count or null peak means no observations. Never add different stations.',
    tools:()=>[defineTool({
      name:'summary',description:'Read count and totalMm of one rain station. No individual readings.',
      parameters:obj({station:StationId}),
      structuredOutputSchema:obj({count:int(),totalMm:int()}),
      replay:'safe',
      execute:async({station},_api,context)=>answered(await chord(async ctx=>{
        const read=await getThingWith(Station,station,'read',ctx);
        return summary(read.rows.value);
      },context))
    }),defineTool({
      name:'peak',description:'Largest single interval in mm. Null for no observations. Never reports IDs.',
      parameters:obj({station:StationId}),
      structuredOutputSchema:obj({maxMm:nullable(int({min:0,max:1000}))}),
      replay:'safe',
      execute:async({station},_api,context)=>answered(await chord(async ctx=>{
        const read=await getThingWith(Station,station,'read',ctx);
        return peak(read.rows.value);
      },context))
    })]
  });
});
