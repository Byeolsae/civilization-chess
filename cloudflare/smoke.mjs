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
  const keepAlive=setInterval(()=>{if(ws.readyState===1)ws.send('ping');},5000);
  ws.addEventListener('close',()=>clearInterval(keepAlive));
  ws.onmessage=e=>messages.push(JSON.parse(e.data));
  ws.onclose=e=>console.log('socket closed',e.code);
  return {ws,messages,async wait(rev,seconds=10){
    for(let i=0;i<seconds*10;i++){
      const msg=messages.find(m=>m.room?.revision===rev);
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
let guest=connect(b);
assert.equal((await guest.wait(1)).color,'b');
async function play(token,command){
  room=(await request(token,{room:id,command,revision:room.revision,requestId:randomUUID()})).room;
  await Promise.all([host.wait(room.revision),guest.wait(room.revision)]);
}
await play(a,{kind:'color',color:'w'});
if(process.argv.includes('--deadlines')){
  guest.ws.close(1000);
  room=(await host.wait(room.revision+1)).room;
  assert.ok(room.disconnected.b);
  guest=connect(b);
  room=(await host.wait(room.revision+1)).room;
  assert.ok(!room.disconnected.b);
  console.log('Reconnected before expiry, draft restored');
  room=(await host.wait(room.revision+1,40)).room;
  assert.equal(room.picks.length,1);
  assert.ok(host.messages.some(m=>m.pong));
  console.log('Automatic draft and ping OK');
  await play(b,{kind:'leave'});
  assert.equal(room.closedBy,'b');
  host.ws.close(1000); guest.ws.close(1000);
}else{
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
if(process.argv.includes('--forfeit')){
  host.ws.close(1000);
  room=(await guest.wait(room.revision+1)).room;
  assert.ok(room.disconnected.w);
  console.log('Disconnect detected, waiting for 60s server alarm');
  room=(await guest.wait(room.revision+1,75)).room;
  assert.equal(room.forfeited,'w');
  console.log('Forfeit after grace period OK');
}else await play(a,{kind:'resign'});
assert.equal((await request(b,null,'?room='+id)).room.resigned,'w');
console.log('Unranked room, two sockets, draft, resignation, readback OK');
host.ws.close(1000);guest.ws.close(1000);
}
