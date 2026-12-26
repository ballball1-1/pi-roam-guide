// Exercise overlay. Create a sibling of 17-rain-plugin so it can use the same node_modules.
import { mkdtemp,cp,copyFile,rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
const from=name=>fileURLToPath(new URL(name,import.meta.url));
const base=from('../17-rain-plugin');
const tmp=await mkdtemp(from('../rain-peak-'));
const run=(...args)=>execFileSync(process.execPath,args,{cwd:tmp,stdio:'inherit',timeout:150000});
try{
  await cp(base,tmp,{recursive:true,filter:file=>!file.endsWith('node_modules')});
  await copyFile(from('./worker.ts'),join(tmp,'worker.ts'));
  await copyFile(from('./peak.test.ts'),join(tmp,'test/peak.test.ts'));
  run('../node_modules/typescript/bin/tsc','-p','.');
  run('../node_modules/@earendil-works/pi-roam/dist/pi-roam.js','plugin','check','.');
  run('--import','@earendil-works/pi-roam/v1/testing/register','--test','--test-timeout=120000',
    'test/worker.test.ts','test/peak.test.ts');
} finally {
  await rm(tmp,{recursive:true,force:true});
}
