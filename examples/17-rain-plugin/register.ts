import { checkValue, invalid, type JsonValue, type Static } from '@earendil-works/pi-roam/v1';
import { Add, Rows, type Reading } from './contract.ts';
import { words } from './messages.ts';

export function append(rows:Reading[], input:Static<typeof Add>):Reading[] {
  const refuse=(key:'bad'|'stale'|'conflict'|'full'):never=>{
    throw invalid('args','field.rain: '+key,{message:words.message(key)});
  };
  if(checkValue(Add,input)!==undefined) return refuse('bad');
  const old=rows.find(r=>r.id===input.id);
  if(old) return old.mm===input.mm?rows:refuse('conflict');
  if(rows.length>=100) return refuse('full');
  if(input.expected!==rows.length) return refuse('stale');
  return [...rows,{id:input.id,mm:input.mm}];
}

export function upgrade(old:JsonValue, from:number) {
  if(from!==1||checkValue(Rows,old)!==undefined) throw Error('unsupported register');
  const rows=old as Reading[];
  if(rows.length>100||new Set(rows.map(r=>r.id)).size!==rows.length) throw Error('invalid register');
  return {unit:'mm' as const, rows};
}
