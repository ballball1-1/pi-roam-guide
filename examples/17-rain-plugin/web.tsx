import {useState} from 'react';
import {Button,Stack,Text} from '@earendil-works/elanor-react';
import {defineFacet,Translations} from '@earendil-works/pi-roam/v1';
import {AddIcon,ErrorLine,thingPage,type ThingViewProps,useAction,useMessages} from '@earendil-works/pi-roam/v1/web';
import {Station,StationView} from './contract.ts';
import {words} from './messages.ts';

export default defineFacet((_host,self)=>{
  thingPage(self,Station,{
    title:words.message('title'), icon:AddIcon,
    views:[{id:StationView,title:words.message('view'),area:'main',component:Screen,read:['rows']}]
  });
  self.contribute(Translations,words.translations);
});
function Screen({held}:ThingViewProps<typeof Station,['rows']>){
  const {rows}=held.data;
  const write=held.can.write;
  const action=useAction(held);
  const {t}=useMessages(words);
  const [id,setId]=useState('');
  const [mm,setMm]=useState('');
  const total=rows.reduce((n,r)=>n+r.mm,0);
  const valid=/^[A-Za-z0-9-]{1,24}$/.test(id)&&/^\d{1,4}$/.test(mm)&&Number(mm)<=1000;
  return <Stack gap="small">
    <Text>{t('hint')}</Text>
    <Text data-rain-total>{rows.length} / 100 · {total} mm</Text>
    {write!==undefined && <>
      <label>{t('id')} <input maxLength={24} value={id} onChange={e=>setId(e.target.value)}/></label>
      <label>{t('mm')} <input inputMode="numeric" value={mm} onChange={e=>setMm(e.target.value)}/></label>
      <Button pending={action.pending} disabled={!valid}
        onClick={()=>action.run(ctx=>write.record({id,mm:Number(mm),expected:rows.length},ctx))}>
        {t('save')}
      </Button>
    </>}
    <ErrorLine text={action.error}/>
    {rows.map(row=><Text key={row.id}>{row.id} · {row.mm} mm</Text>)}
  </Stack>;
}
