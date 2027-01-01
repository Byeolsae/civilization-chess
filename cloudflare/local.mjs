import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { D1Store } from './store.js';
import { matchmaking } from './matchmaking.js';
import { account, handleAuth } from './auth.js';

// Use the same migrations and queue in Vite and tests without any remote access.
export function localPvp(config={}){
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
        first(){return stmt.get(...args)??null;},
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
  const site='http://127.0.0.1:5173';
  const request=req=>new Request(site+'/api/auth'+new URL(req.url,site).search,{
    method:req.method,headers:{cookie:req.headers.cookie??'',origin:req.headers.origin??''}
  });
  async function resolve(req){return (await account(request(req),store.db,site))?.id;}
  async function auth(req,res){
    try{
      const reply=await handleAuth(request(req),{...config,DB:store.db},site);
      reply.headers.forEach((v,k)=>res.setHeader(k,v));
      res.statusCode=reply.status;res.end(await reply.text());
    }catch{res.statusCode=503;res.end('{}');}
  }
  return {store,auth,resolve,queue:(...args)=>matchmaking(store,...args),close:()=>db.close()};
}
