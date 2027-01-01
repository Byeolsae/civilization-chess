import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {AbilityGame} from '../src/AbilityGame.ts';
const base='https://civilization-chess-pvp.chanyoungpark007.workers.dev/api/pvp';
const origin='https://civilization-chess.vercel.app';
const secret=()=>randomBytes(32).toString('hex');
const a=secret(),b=secret();
async function request(token,body,path='') {
  const res=await fetch(base+path,{method:body?'POST':'GET',headers:{
    Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
  assert.equal(res.headers.get('access-control-allow-origin'),origin);
  const data=await res.json();
  assert.equal(res.status,200,data.error);
  return data;
}
assert.ok((await request(a,null,'?health=d1')).connected);
console.log('D1 healthy, standings:',(await request(a,null,'?ladder=1')).total);
let {room}=await request(a,{kind:'create'});
const id=room.id;
function connect(token){
  const ws=new WebSocket(base.replace('https','wss')+'?room='+id);
  ws.onopen=()=>ws.send(token);
  const messages=[];
  ws.onmessage=e=>messages.push(JSON.parse(e.data));
  ws.onclose=e=>console.log('socket closed',e.code);
  return {ws,async wait(rev){
    for(let i=0;i<100;i++){
      const msg=messages.find(m=>m.room.revision===rev);
      if(msg){assert.ok(!msg.room.seats&&!msg.room.identities);return msg;}
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    throw Error('missing websocket revision '+rev);
  }};
}
const host=connect(a);
assert.equal((await host.wait(0)).color,'w');
room=(await request(b,{kind:'join',room:id})).room;
assert.ok((await host.wait(1)).room.joined);
const guest=connect(b);
assert.equal((await guest.wait(1)).color,'b');
async function play(token,command){
  room=(await request(token,{room:id,command,revision:room.revision,requestId:randomUUID()})).room;
  await Promise.all([host.wait(room.revision),guest.wait(room.revision)]);
}
await play(a,{kind:'color',color:'w'});
for(const [i,choice] of ['greece','egypt','olympics','sandstorm','hades','osiris','sparta','sphinx'].entries())
  await play(i%2?b:a,{kind:'pick',choice});
assert.equal(room.ranked,false);
for(const [token,from,to] of [[a,'e2','e4'],[b,'e7','e5']]){
  const action=AbilityGame.restoreSave(room.variant).actions().find(m=>m.kind==='move'&&m.from===from&&m.to===to);
  assert.ok(action);
  const start=Date.now();
  await play(token,{kind:'action',action});
  console.log('Command and two broadcasts (ms)',Date.now()-start);
}
await play(a,{kind:'resign'});
assert.equal((await request(b,null,'?room='+id)).room.resigned,'w');
console.log('Unranked room, two sockets, draft, resignation, readback OK');
host.ws.close(1000);guest.ws.close(1000);
