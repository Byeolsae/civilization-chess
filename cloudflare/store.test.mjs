import { localPvp } from './local.mjs';

import assert from 'node:assert/strict';
import test from 'node:test';

import { createRoom,joinRoom,commandRoom,publicRoom,tokenHash } from '../server/rooms.ts';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { roomHandler } from '../api/pvp.ts';
import { detectRegion,regions,delay,hints } from '../src/regions.ts';

const ticket=n=>String(n).padStart(64,'0');
test('automatic geography, fallback and symmetric region windows',()=>{
  for(const [country,continent,want] of [['KR','AS','east'],['JP','AS','east'],['SG','AS','sea'],
    ['US','NA','na'],['BR','SA','sa'],['DE','EU','eu'],['AU','OC','oc'],['AE','AS','mea'],['ZA','AF','mea']])
    assert.equal(detectRegion({country,continent}),want);
  assert.equal(detectRegion(), 'east');
  for(const a of regions){
    assert.ok(hints[a]);
    for(const b of regions)assert.equal(delay(a,b),delay(b,a));
  }
});

for(const [target,at] of [['sea',30000],['na',60000],['eu',90000],['oc',null]]){
  test('regional queue east to '+target+' respects both search windows',async t=>{
    const {queue,close}=localPvp(); t.after(close);
    await queue('a',ticket(1),'start',0,{region:'east',expand:at!==null});
    await queue('b',ticket(2),'start',1000,{region:target});
    for(let ms=10000;ms<=(at??100000);ms+=10000){
      for(const [p,n] of [['a',1],['b',2]]){
        const waiting=await queue(p,ticket(n),'poll',ms,{region:'na',expand:true});
        assert.equal(waiting.status,'waiting');
        assert.equal(waiting.region,n===1?'east':target);
      }
    }
    if(at!==null){
      const match=await queue('b',ticket(2),'poll',at+1000);
      assert.equal(match.room.region,'east');
      const peer=await queue('a',ticket(1),'poll',at+1000);
      assert.equal(peer.room.id,match.room.id);
      assert.equal(peer.room.region,match.room.region);
    }
  });
}

test('global RP and positions survive a server change',async t=>{
  const {store,queue,close}=localPvp();t.after(close);
  for(const [id,score] of [['euPlayer',80],['asiaPlayer',70]]){
    await store.db.prepare('INSERT INTO ratings VALUES (?,?,?)').bind(id,score,JSON.stringify({points:score})).run();
  }
  for(const region of regions){
    const entry=await queue('asiaPlayer',ticket(1),'start',0,{region});
    assert.equal(entry.region,region);
    assert.equal(entry.points,70);
    const board=await store.leaderboard('asiaPlayer');
    assert.equal(board.position,2);
    assert.equal(board.total,2);
    assert.equal(board.rows[0][0],'euPlayer');
    await queue('asiaPlayer',ticket(1),'cancel',1);
  }
});
test('HTTP queue resumes both seats, accepts a draft pick and hides credentials',async t=>{
  const {store,queue,close}=localPvp();
  const server=createServer(roomHandler(store,queue));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{server.close();close();});
  async function post(n,body){
    const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/pvp',{
      method:'POST',headers:{Authorization:'Bearer '+ticket(n),'X-Rank-Key':ticket(n+2),
      'Content-Type':'application/json'},body:JSON.stringify(body)});
    const data=await r.json();
    assert.equal(r.status,200,JSON.stringify(data));
    return data;
  }
  const start={kind:'queue',action:'start',region:'eu',expand:false};
  assert.equal((await post(1,start)).status,'waiting');
  const guest=await post(2,start);
  const host=await post(1,{kind:'queue',action:'poll'});
  assert.equal(host.room.id,guest.room.id);
  assert.equal(host.room.region,'eu');
  assert.notEqual(host.color,guest.color);
  assert.ok(host.room.ranked && host.room.colorsChosen);
  assert.ok(!JSON.stringify(host).includes(ticket(2)));
  const result=await post(host.color==='w'?1:2,{room:host.room.id,revision:0,
    requestId:randomUUID(),command:{kind:'pick',choice:'greece'}});
  assert.deepEqual(result.room.picks,['greece']);
});
test('ranked queue pairs distinct seats exactly once, including simultaneous searches',async t=>{
  const {store,queue,close}=localPvp(); t.after(close);
  const find=(n,action='start')=>queue('p'+n,ticket(n),action,1000);
  assert.equal((await find(1)).status,'waiting');
  assert.equal((await queue('p1',ticket(9),'start',1000)).status,'duplicate');
  await Promise.all([find(2),find(3)]);
  const replies=await Promise.all([1,2,3].map(n=>find(n,'poll')));
  const pair=replies.filter(r=>r.status==='matched');
  assert.equal(pair.length,2);
  assert.equal(pair[0].room.id,pair[1].room.id);
  assert.notEqual(pair[0].color,pair[1].color);
  assert.equal(pair[0].room.ranked,true);
  assert.equal(pair[0].room.automatched,true);
  assert.equal(pair[0].room.colorsChosen,true);
  assert.deepEqual(pair[0].room.rules,{draft:'standard',minutes:5,increment:3});
  assert.ok(!('identities' in pair[0].room || 'seats' in pair[0].room));
  assert.equal((await find(1,'cancel')).room.id,pair[0].room.id);
  assert.equal((await store.db.prepare('SELECT count(*) n FROM rooms').first()).n,1);
  await find(1,'ack');
  assert.equal((await find(1,'poll')).status,'expired');
});

test('ranked queue uses server RP and expands both search bands, excludes stale tickets',async t=>{
  const {store,queue,close}=localPvp(); t.after(close);
  await store.db.prepare("INSERT INTO ratings VALUES ('veteran',250,'{}')").run();
  const play=(p,ms,action='poll')=>queue(p,ticket(p==='veteran'?1:2),action,ms);
  assert.equal((await play('veteran',0,'start')).points,250);
  assert.equal((await play('new',0,'start')).radius,100);
  for(let ms=4000;ms<30000;ms+=4000){
    for(const id of ['veteran','new'])assert.equal((await play(id,ms)).status,'waiting');
  }
  assert.equal((await play('new',30000)).status,'matched');
  assert.equal((await queue('third',ticket(3),'start',31000)).status,'waiting');
  assert.equal((await queue('fourth',ticket(4),'start',47000)).status,'waiting');
  assert.equal((await queue('third',ticket(3),'poll',47000)).status,'expired');
  assert.equal((await queue('fourth',ticket(4),'cancel',48000)).status,'cancelled');
  assert.equal((await queue('fifth',ticket(5),'start',49000)).status,'waiting');
  assert.equal((await queue(undefined,ticket(6),'start',49000)).status,'identity');
});

test('D1 schema: atomic settlement, retries, concurrent room conflict and ranking',async t=>{
  const {store,close}=localPvp(); t.after(close);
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

test('browser names change publicly without transferring tags or rank',async t=>{
  const {store,close}=localPvp(); t.after(close);
  const server=createServer(roomHandler(store));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port+'/api/pvp';
  const request=(n,name)=>fetch(url+'?ladder=1',{
    method:name===undefined?'GET':'POST',
    headers:{Authorization:'Bearer '+ticket(n),'Content-Type':'application/json'},
    body:name===undefined?undefined:JSON.stringify({kind:'profile',name})
  });
  const id=tokenHash('ladder:'+ticket(1));
  const stats={points:25,win:1,loss:0,draw:0};
  const room=await createRoom(store,ticket(3));
  assert.ok(await store.swap({...room,revision:1},0,[{id,previous:null,next:stats}]));
  const before=await (await request(1)).json();
  assert.equal((await request(1,'별새')).status,200);
  assert.equal((await (await request(2)).json()).top[0].name,'별새');
  assert.equal((await request(1,'Changed')).status,200);
  assert.equal((await request(1,'a'.repeat(25))).status,400);
  assert.equal((await request(1,'bad\u202ename')).status,400);
  const after=await (await request(1)).json();
  assert.deepEqual(after.me,{...before.me,name:'Changed'});
  assert.equal(JSON.stringify(after).includes(id),false);
  assert.equal((await request(1,'')).status,200);
  assert.deepEqual(await (await request(1)).json(),before);
});

test('public thumbnails follow the browser, never expose original bytes in rooms, and can be removed',async t=>{
  const {store,close}=localPvp(); t.after(close);
  const server=createServer(roomHandler(store));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const url='http://127.0.0.1:'+server.address().port+'/api/pvp';
  const headers={Authorization:'Bearer '+ticket(1),'Content-Type':'application/json'};
  const change=image=>fetch(url,{method:'POST',headers,body:JSON.stringify({kind:'photo',image})});
  const host=tokenHash('ladder:'+ticket(1)),guest=tokenHash('ladder:'+ticket(2));
  const seed=await createRoom(store,ticket(8));
  await store.swap({...seed,revision:1},0,[{id:host,previous:null,next:{points:25,win:1,loss:0,draw:0}}]);
  // Synthetic RIFF header for transport and dimension checks, not a decoded image.
  const frame=Buffer.from('524946461600000057454250565038200a0000001000009d012a60006000','hex');
  const image=frame.toString('base64');
  const {photo}=await (await change(image)).json();
  assert.ok(photo);
  assert.equal((await change('data:image/svg+xml,test')).status,400);
  frame[26]=97;
  assert.equal((await change(frame.toString('base64'))).status,400);
  const load=()=>fetch(url+'?ladder=1',{headers}).then(r=>r.json());
  assert.equal((await load()).top[0].photo,photo);
  const room=await createRoom(store,ticket(3),Date.now(),host);
  const view=publicRoom(await joinRoom(store,room.id,ticket(4),Date.now(),guest));
  assert.equal(view.profiles.w.photo,photo);
  assert.equal(view.profiles.b.photo,undefined);
  assert.ok(!JSON.stringify(view).includes(image));
  const download=await fetch(url+'?photo='+photo);
  assert.equal(download.headers.get('content-type'),'image/webp');
  assert.equal(Buffer.from(await download.arrayBuffer()).toString('base64'),image);
  const replacement=await (await change(image)).json();
  assert.notEqual(replacement.photo,photo);
  assert.equal((await fetch(url+'?photo='+photo)).status,404);
  assert.equal((await change(null)).status,200);
  assert.equal((await load()).me.photo,undefined);
  assert.equal((await fetch(url+'?photo='+replacement.photo)).status,404);
});

test('invited profiles follow the seat through color swaps, scoring and reconnects',async t=>{
  const {store,close}=localPvp(); t.after(close);
  const a=ticket(1),b=ticket(2),host=tokenHash('host'),guest=tokenHash('guest');
  await store.setProfileName(host,'별새');
  let room=await createRoom(store,a,Date.now(),host);
  assert.equal(publicRoom(room).profiles.w.name,'별새');
  room=await joinRoom(store,room.id,b,Date.now(),guest);
  const play=async(token,command)=>{room=await commandRoom(store,room.id,token,room.revision,randomUUID(),command);};
  await play(a,{kind:'color',color:'b'});
  const view=publicRoom(await store.get(room.id));
  assert.equal(view.profiles.b.name,'별새');
  assert.equal(view.profiles.w.tag,guest.slice(0,10).toUpperCase());
  for(const key of [host,guest,tokenHash(a),tokenHash(b)])assert.ok(!JSON.stringify(view).includes(key));
  for(const [i,choice] of ['greece','egypt','olympics','sandstorm','hades','osiris','sparta','sphinx'].entries())
    await play(i%2?a:b,{kind:'pick',choice});
  await play(b,{kind:'resign'});
  assert.equal(publicRoom(room).profiles.b.points,25);
  assert.equal(publicRoom(room).profiles.w.points,0);
});

test('both matched browsers receive the same public names and actual rating',async t=>{
  const {store,queue,close}=localPvp(); t.after(close);
  const id=tokenHash('veteran'),other=tokenHash('new');
  await store.setProfileName(id,'Veteran');
  await store.setProfileName(other,'Rookie');
  const seed=await createRoom(store,ticket(5));
  await store.swap({...seed,revision:1},0,[{id,previous:null,next:{points:100,win:4,draw:0,loss:0}}]);
  await queue(id,ticket(1),'start',0);
  const second=await queue(other,ticket(2),'start',1);
  const first=await queue(id,ticket(1),'poll',2);
  assert.deepEqual(first.room.profiles,second.room.profiles);
  assert.equal(first.room.profiles[first.color].name,'Veteran');
  assert.equal(first.room.profiles[first.color].points,100);
  assert.equal(second.room.profiles[second.color].name,'Rookie');
});

import {RoomLifecycle} from './lifecycle.js';
import {nextDeadline} from '../server/rooms.ts';

function mockRoomContext(){
  const data=new Map();
  let deadline=null;
  return {storage:{
    get:key=>structuredClone(data.get(key)),
    put:(key,value)=>data.set(key,structuredClone(value)),
    getAlarm:()=>deadline,setAlarm:ms=>{deadline=ms;},deleteAlarm:()=>{deadline=null;},
  },getWebSockets:()=>[]};
}

test('hibernated room alarm settles a flag with both browsers gone once',async t=>{
  const {store,close}=localPvp();t.after(close);
  const a=ticket(1),b=ticket(2),now=Date.now();
  let room=await createRoom(store,a,now,'host');
  room=await joinRoom(store,room.id,b,now,'guest');
  const play=async(token,command)=>{room=await commandRoom(store,room.id,token,room.revision,randomUUID(),command,now);};
  await play(a,{kind:'color',color:'w',rules:{draft:'standard',minutes:1,increment:0}});
  for(const [i,choice] of ['greece','egypt','olympics','sandstorm','hades','osiris','sparta','sphinx'].entries())
    await play(i%2?b:a,{kind:'pick',choice});
  const ctx=mockRoomContext();
  async function wake(at){
    ctx.storage.deleteAlarm();
    const life=new RoomLifecycle(ctx,store);
    return life.update(await life.load(room.id),at);
  }
  await wake(now);
  assert.equal(ctx.storage.getAlarm(),now+15000);
  const disconnected=await wake(now+15000);
  assert.equal(publicRoom(disconnected,now+15000).disconnected.w,now+75000);
  assert.equal(ctx.storage.getAlarm(),now+60000);
  const ended=await wake(now+61000);
  assert.equal(ended.variant.clocks.w,0);
  assert.equal(ended.rankChanges.b,25);
  assert.equal(ctx.storage.getAlarm(),null);
  await wake(now+90000);
  assert.equal((await store.leaderboard('guest')).self.win,1);
});
test('matched draft pauses for absent opponent, resumes, then closes without scoring',async t=>{
  const {store,queue,close}=localPvp();t.after(close);
  const now=Date.now(),a=ticket(3),b=ticket(4);
  await queue('alice',a,'start',now);
  const match=await queue('bob',b,'start',now);
  const ctx=mockRoomContext();
  const life=new RoomLifecycle(ctx,store);
  let room=await life.load(match.room.id);
  const side=match.color==='w'?'b':'w';
  const keepAlive=async at=>{
    await life.remember(tokenHash(b),at);
    room=await life.update(room,at);
  };
  await keepAlive(now);
  await keepAlive(now+16000);
  assert.equal(publicRoom(room).disconnected[side],now+75000);
  await life.remember(tokenHash(a),now+20000);
  await keepAlive(now+20000);
  assert.equal(nextDeadline(room),now+50000);
  await keepAlive(now+36000);
  await keepAlive(now+96000);
  assert.equal(room.closedBy,side);
  assert.equal(room.automatched,true);
  assert.equal(room.variant,null);
  assert.equal((await store.leaderboard('bob')).self,null);
});
