import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const base = await mkdtemp(join(tmpdir(), 'rain-class-'));
const a = join(base, 'north');
const b = join(base, 'south');
const source = new URL('../01-rain/', import.meta.url);
const file = folder => join(folder, 'rain.mjs');

function run(folder) {
  const p = spawnSync(process.execPath, ['--test', 'rain.test.mjs'], {cwd:folder,encoding:'utf8'});
  if (p.status === 0) return 'PASS';
  if (p.status === 1 && /0\.25 !== 2\.5/.test(p.stdout)) return 'FAIL 0.25';
  throw p.error ?? Error(p.stderr + p.stdout);
}

try {
  for (const folder of [a,b]) {
    await mkdir(folder);
    for (const name of ['rain.mjs','rain.test.mjs']) {
      await copyFile(new URL('before/'+name,source),join(folder,name));
    }
  }
  const shared = a;
  const check = (label,expected) => {
    const values = [a,shared,b].map(run);
    console.log(label,values.join(' / '));
    assert.deepEqual(values,expected);
  };
  check('起点', ['FAIL 0.25','FAIL 0.25','FAIL 0.25']);
  const stale = await readFile(file(shared),'utf8');
  await copyFile(new URL('after/rain.mjs',source),file(a));
  check('A 修复', ['PASS','PASS','FAIL 0.25']);
  const current = await readFile(file(shared),'utf8');
  assert.notEqual(stale,current);
  console.log('B 比较旧内容：检测到变化');
  await writeFile(file(shared), '// station B\n' + stale); // intentionally stale
  check('B 盖回旧版', ['FAIL 0.25','FAIL 0.25','FAIL 0.25']);
  await writeFile(file(shared), '// station B\n' + current);
  check('按新版合并', ['PASS','PASS','FAIL 0.25']);
} finally {
  await rm(base, {recursive:true,force:true});
}
