import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { D1Store } from './store.js';
import { matchmaking } from './matchmaking.js';

// Use the same migrations and queue in Vite and tests without any remote access.
export function localPvp(){
  const db=new DatabaseSync(':memory:');
  const dir='cloudflare/migrations/';
  for(const name of readdirSync(dir).filter(n=>n.endsWith('.sql')).sort())
    db.exec(readFileSync(dir+name,'utf8'));
  const store=new D1Store({
    prepare(sql){
      const stmt=db.prepare(sql);
      let args=[];
      return {
        bind(...values){args=values;return this;},
        first(){return stmt.get(...args);},
        all(){return {results:stmt.all(...args)};},
        run(){return {meta:stmt.run(...args)};}
      };
    },
    batch(stmts){
      db.exec('BEGIN');
      try{
        const results=stmts.map(stmt=>stmt.all());
        db.exec('COMMIT');
        return results;
      }catch(error){db.exec('ROLLBACK');throw error;}
    }
  });
  return {store,queue:(...args)=>matchmaking(store,...args),close:()=>db.close()};
}
