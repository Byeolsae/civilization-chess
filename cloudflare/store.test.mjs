import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { D1Store } from './store.js';
import { createRoom,joinRoom,commandRoom } from '../server/rooms.ts';
import { randomUUID } from 'node:crypto';

test('D1 schema: atomic settlement, retries, concurrent room conflict and ranking',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec(readFileSync(new URL('./migrations/0001_chess.sql',import.meta.url),'utf8'));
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
    batch(stmts){return stmts.map(stmt=>stmt.all());}
  });
  const a='a'.repeat(64),b='b'.repeat(64);
  let room=await createRoom(store,a,Date.now(),'host');
  room=await joinRoom(store,room.id,b,Date.now(),'guest');
  async function play(token,command,request=randomUUID()){
    room=await commandRoom(store,room.id,token,room.revision,request,command);
  }
  await play(a,{kind:'color',color:'w'});
  for(const [i,choice] of ['greece','egypt','olympics','sandstorm','hades','osiris','sparta','sphinx'].entries())
    await play(i%2?b:a,{kind:'pick',choice});
  const retry=randomUUID();
  await play(b,{kind:'resign'},retry);
  await play(b,{kind:'resign'},retry);
  assert.equal((await store.leaderboard('host')).position,1);
  assert.equal((await store.leaderboard('guest')).position,2);
  assert.equal((await store.leaderboard('unknown')).position,null);
  const stale=await createRoom(store,a);
  assert.equal(await store.swap({...stale,revision:1},0,[{id:'host',previous:null,next:{points:999}}]),false);
  assert.equal((await store.get(stale.id)).revision,0);
  await play(a,{kind:'rematch',mode:'loadouts'});
  await play(b,{kind:'rematch-answer',accept:true});
  await play(a,{kind:'draw'});
  await play(b,{kind:'draw-answer',accept:true});
  assert.deepEqual((await store.leaderboard('host')).self,{points:25,win:1,loss:0,draw:1});
});
