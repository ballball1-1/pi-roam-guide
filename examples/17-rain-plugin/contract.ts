import { admin, arr, editor, int, method, obj, participant, str, viewer,
  type IdOf, type Static } from '@earendil-works/pi-roam/v1';
import { rain } from './plugin.ts';
import { words } from './messages.ts';

const Fields = { id: str({pattern:'^[A-Za-z0-9-]{1,24}$'}), mm: int({min:0,max:1000}) };
export const Row = obj(Fields);
export type Reading = Static<typeof Row>;
export const Add = obj({...Fields, expected:int({min:0,max:100})});
export const Rows = arr(Row);
export const StationView = rain.view('station');
export const Station = rain.thing('station', {
  version:1, make:{atLeast:editor},
  state:{rows:Rows},
  methods:{record:method(Add)},
  ticks:{
    read:{label:words.message('read'),gives:['rows'],atLeast:viewer},
    write:{label:words.message('write'),gives:['read','record'],atLeast:{people:participant,agents:admin}}
  }
});
export const StationId = str<IdOf<typeof Station>>();
