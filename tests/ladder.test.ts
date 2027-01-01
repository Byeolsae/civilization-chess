import { AbilityGame } from '../src/AbilityGame';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { roomHandler } from '../api/pvp';
import { MemoryRoomStore } from '../server/roomStore';
import { commandRoom,createRoom,joinRoom,settleClock,publicRoom,tokenHash,type Room } from '../server/rooms';
import { draftSteps } from '../src/draft';
import type { RoomCommand } from '../src/onlineProtocol';
import type { Ladder } from '../src/ladder';

const a='a'.repeat(64), b='b'.repeat(64);
const now=100000;
// Zeus could stun the checking queen, so use Hades for a forced mate.
const picks=['greece','egypt','olympics','sandstorm','hades','osiris','sparta','sphinx'];
async function setup(store:MemoryRoomStore,guest='guest') {
  let room=await createRoom(store,a,now,'host');
  room=await joinRoom(store,room.id,b,now,guest);
  room=await commandRoom(store,room.id,a,room.revision,randomUUID(),
    {kind:'color',color:'w',rules:{draft:'standard',minutes:1,increment:0}},now);
  for(const [i,choice] of picks.entries())room=await commandRoom(store,room.id,
    draftSteps[i].color==='w'?a:b,room.revision,randomUUID(),{kind:'pick',choice},now);
  return room;
}

test('Two clients share server standings; color changes, retries, rematches and draws count once',async()=>{
  const store=new MemoryRoomStore();
  const server=createServer(roomHandler(store,undefined,async req=>tokenHash('ladder:'+req.headers.authorization?.slice(7))));
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const addr=server.address();
    assert.ok(addr&&typeof addr==='object');
    const base='http://127.0.0.1:'+addr.port+'/api/pvp';
    const host='1'.repeat(64),guest='2'.repeat(64);
    async function post(token:string,body:unknown) {
      const response=await fetch(base,{method:'POST',headers:{Authorization:'Bearer '+token,
        'Content-Type':'application/json'},body:JSON.stringify(body)});
      const data=await response.json();
      assert.equal(response.status,200,JSON.stringify(data));
      assert.ok(!('identities' in data.room));
      return data.room;
    }
    const ladder=async(key:string):Promise<Ladder>=>{
      const response=await fetch(base+'?ladder=1',{headers:{Authorization:'Bearer '+key}});
      assert.equal(response.status,200);
      const raw=await response.text();
      assert.ok(!raw.includes(key)&&!raw.includes(tokenHash('ladder:'+key)));
      return JSON.parse(raw);
    };
    const created=await createRoom(store,a,Date.now(),tokenHash('ladder:'+host));
    let room=publicRoom(await joinRoom(store,created.id,b,Date.now(),tokenHash('ladder:'+guest)));
    async function play(token:string,command:RoomCommand) {
      room=await post(token,{room:room.id,revision:room.revision,requestId:randomUUID(),command});
    }
    await play(a,{kind:'color',color:'b'});
    for(const [i,choice] of picks.entries())await play(draftSteps[i].color==='w'?b:a,{kind:'pick',choice});
    assert.equal(room.ranked,true);
    assert.equal((await ladder(host)).total,0);
    const resign={room:room.id,revision:room.revision,requestId:randomUUID(),command:{kind:'resign'},points:9999};
    room=await post(b,resign);
    room=await post(b,resign);
    assert.deepEqual(room.rankChanges,{w:0,b:25});
    const board=await ladder(host);
    assert.equal(board.total,2);
    assert.equal(board.me.points,25);
    assert.deepEqual(board.me,board.top[0]);
    assert.deepEqual((await ladder(guest)).me,board.top[1]);
    await play(a,{kind:'rematch',mode:'loadouts'});
    await play(b,{kind:'rematch-answer',accept:true});
    assert.equal(room.rankChanges,undefined);
    await play(a,{kind:'draw'});
    await play(b,{kind:'draw-answer',accept:true});
    assert.deepEqual(room.rankChanges,{w:0,b:0});
    assert.equal((await ladder(host)).me.draw,1);
    await play(a,{kind:'rematch',mode:'loadouts'});
    await play(b,{kind:'rematch-answer',accept:true});
    await play(a,{kind:'resign'});
    assert.deepEqual(room.rankChanges,{w:25,b:-20});
    assert.equal((await ladder(host)).me.points,5);
    assert.equal((await ladder(guest)).me.position,1);
  } finally {server.close();}
});

test('Two simultaneous timeout polls settle one result and keep it through reconnect',async()=>{
  const store=new MemoryRoomStore(),room=await setup(store);
  const poll=(copy:Room)=>settleClock(store,copy,now+60001);
  const [first,second]=await Promise.all([poll(structuredClone(room)),poll(structuredClone(room))]);
  assert.deepEqual(first.rankChanges,{w:0,b:25});
  assert.equal(first.revision,second.revision);
  assert.equal(publicRoom(first,now+80000).variant?.clocks?.w,0);
  assert.equal((await store.leaderboard('guest')).self?.win,1);
});

test('Two seats using one identity cannot earn server points',async()=>{
  const store=new MemoryRoomStore(),room=await setup(store,'host');
  assert.equal(publicRoom(room,now).ranked,false);
  await commandRoom(store,room.id,a,room.revision,randomUUID(),{kind:'resign'},now);
  assert.equal((await store.leaderboard('host')).total,0);
});

test('Checkmate scores the winning color and stale attempts cannot score twice',async()=>{
  const store=new MemoryRoomStore();
  let room=await setup(store);
  for(const [token,from,to] of [[a,'f2','f3'],[b,'e7','e5'],[a,'g2','g4'],[b,'d8','h4']]) {
    const action=AbilityGame.restoreSave(room.variant!).actions().find(m=>m.kind==='move'&&m.from===from&&m.to===to);
    assert.ok(action);
    room=await commandRoom(store,room.id,token,room.revision,randomUUID(),{kind:'action',action},now);
  }
  assert.deepEqual(room.rankChanges,{w:0,b:25});
  await assert.rejects(commandRoom(store,room.id,a,room.revision,randomUUID(),{kind:'resign'},now));
  assert.equal((await store.leaderboard('guest')).self?.win,1);
});

test('A player outside the top 100 still receives their position and stats',async()=>{
  const store=new MemoryRoomStore();
  for(let i=0;i<101;i++){
    const room=await createRoom(store,a,now);
    const id=String(i).padStart(3,'0');
    room.revision++;
    assert.ok(await store.swap(room,0,[{id,previous:null,next:{points:i*25,win:i,loss:1,draw:0}}]));
  }
  const board=await store.leaderboard('000');
  assert.equal(board.position,101);
  assert.equal(board.total,101);
  assert.equal(board.rows.length,100);
  assert.equal(board.rows[0][1].points,2500);
  assert.equal(board.self?.loss,1);
  assert.equal((await store.leaderboard('new')).position,null);
});

test('Concurrent games cannot overwrite another result for the same player',async()=>{
  const store=new MemoryRoomStore();
  const first=await setup(store,'first'), second=await setup(store,'second');
  const end=(room:Room)=>commandRoom(store,room.id,b,room.revision,randomUUID(),{kind:'resign'},now);
  const attempts=await Promise.allSettled([end(first),end(second)]);
  for(const [index,result] of attempts.entries()){
    if(result.status==='rejected')await end([first,second][index]);
  }
  assert.equal((await store.leaderboard('host')).self?.points,50);
  assert.equal((await store.leaderboard('host')).total,3);
});
