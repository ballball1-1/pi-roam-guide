import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const dir=mkdtempSync(join(tmpdir(),'station-db-'));
const path=join(dir,'rain.db');
function save(station,id,mm,simulateFailure=false){
  if(!Number.isSafeInteger(mm)||mm<0||mm>1000) throw Error('range');
  const db=new DatabaseSync(path);
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS readings(
      station TEXT NOT NULL, id TEXT NOT NULL, mm INTEGER NOT NULL,
      PRIMARY KEY(station,id)
    ) STRICT`);
    db.exec('BEGIN IMMEDIATE');
    try {
      const add=db.prepare('INSERT INTO readings VALUES(?,?,?) ON CONFLICT(station,id) DO NOTHING');
      const {changes}=add.run(station,id,mm);
      const old=db.prepare('SELECT mm FROM readings WHERE station=? AND id=?').get(station,id);
      if(old.mm!==mm) throw Error('conflict');
      if(simulateFailure) throw Error('cancel');
      const total=db.prepare('SELECT SUM(mm) AS n FROM readings WHERE station=?').get(station).n;
      db.exec('COMMIT');
      return [changes?'new':'repeat',total];
    } catch(e) { db.exec('ROLLBACK'); throw e; }
  } finally {db.close();}
}
try {
  function check(args,want){
    const result=save(...args);
    assert.deepEqual(result,want);
    console.log(...args,...result);
  }
  check(['N','17',25],['new',25]);
  check(['N','17',25],['repeat',25]);
  assert.throws(()=>save('N','17',35),/conflict/);
  assert.throws(()=>save('N','18',10,true),/cancel/);
  check(['N','18',10],['new',35]);
  check(['N','17',25],['repeat',35]);
  check(['S','17',25],['new',25]);
} finally {rmSync(dir,{recursive:true,force:true});}
