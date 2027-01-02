import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { presence,settleClock,nextDeadline,createRoom,joinRoom,commandRoom,publicRoom,seat,getRoom,type Room } from '../server/rooms';
import { MemoryRoomStore } from '../server/roomStore';
import { roomHandler } from '../api/pvp';
import { AbilityGame, DUEL_ENTRY_MS } from '../src/AbilityGame';
import {bannedForPick} from '../src/matchRules';
import { optionsAt,completeDraft,confirmPick,draftSteps } from '../src/draft';
import type { RoomCommand } from '../src/onlineProtocol';
const w='a'.repeat(64),b='b'.repeat(64),intruder='c'.repeat(64),now=1000000;
const ordinary=['greece','egypt','olympics','sandstorm','zeus','osiris','sparta','sphinx'];
async function setup(picks=ordinary){const store=new MemoryRoomStore();let room=await createRoom(store,w,now);room=await joinRoom(store,room.id,b,now);room=await commandRoom(store,room.id,w,room.revision,randomUUID(),{kind:'color',color:'w'},now);for(const choice of picks){room=await commandRoom(store,room.id,draftSteps[room.picks.length].color==='w'?w:b,room.revision,randomUUID(),{kind:'pick',choice},now);}return {store,room};}
async function act(store:MemoryRoomStore,room:Room,command:RoomCommand,token=w,time=now){return commandRoom(store,room.id,token,room.revision,randomUUID(),command,time);}
function move(room:Room,from:string,to:string):RoomCommand{const g=AbilityGame.restoreSave(room.variant!);const action=g.actions().find(a=>a.kind==='move'&&a.from===from&&a.to===to);assert.ok(action);return {kind:'action',action};}
test('rooms keep seats private, reject intruders and admit only one guest atomically',async()=>{
 const store=new MemoryRoomStore(),room=await createRoom(store,w,now);
 const results=await Promise.allSettled([joinRoom(store,room.id,b,now),joinRoom(store,room.id,intruder,now)]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 const joined=await getRoom(store,room.id,now);assert.equal(seat(joined,w),'w');
 assert.throws(()=>seat(joined,'d'.repeat(64)));
 assert.equal('seats' in publicRoom(joined,now),false);
 assert.equal('requests' in publicRoom(joined,now),false);
 await assert.rejects(()=>getRoom(store,room.id,now+86400001));
});
test('server validates drafting turn and card choice',async()=>{
 const store=new MemoryRoomStore();let room=await createRoom(store,w,now);
 await assert.rejects(()=>act(store,room,{kind:'pick',choice:'greece'}));
 room=await joinRoom(store,room.id,b,now);
 room=await act(store,room,{kind:'color',color:'w'});
 await assert.rejects(()=>act(store,room,{kind:'pick',choice:'greece'},b));
 await assert.rejects(()=>act(store,room,{kind:'pick',choice:'nonexistent'}));
 room=await act(store,room,{kind:'pick',choice:'greece'});assert.deepEqual(room.picks,['greece']);
});
test('legal moves synchronize, opponent moves and stale writes fail, duplicate request is applied once',async()=>{
 let {store,room}=await setup();const id=randomUUID(),revision=room.revision,cmd=move(room,'e2','e4');
 await assert.rejects(()=>act(store,room,cmd,b));
 room=await commandRoom(store,room.id,w,revision,id,cmd,now);
 const retry=await commandRoom(store,room.id,w,revision,id,cmd,now);
 assert.equal(retry.revision,room.revision);assert.equal(retry.variant!.actions.length,1);
 await assert.rejects(()=>commandRoom(store,room.id,b,revision,randomUUID(),move(room,'e7','e5'),now));
 room=await act(store,room,move(room,'e7','e5'),b);
 assert.equal(AbilityGame.restoreSave(room.variant!).turn(),'w');
 const client=new AbilityGame(room.variant!.loadouts);client.acceptOnlineSave(room.variant!);assert.equal(client.fen(),AbilityGame.restoreSave(room.variant!).fen());
});
test('simultaneous commands cannot overwrite one another',async()=>{
 const {store,room}=await setup();const results=await Promise.allSettled([act(store,room,move(room,'e2','e4')),act(store,room,move(room,'d2','d4'))]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal((await getRoom(store,room.id,now)).variant!.actions.length,1);
});
test('online placement belongs to each owner, survives reconnect and does not consume a turn',async()=>{
 let {store,room}=await setup(['rome','egypt','roads','pyramid','pilum','set','ballista','mummy']);
 await assert.rejects(()=>act(store,room,{kind:'place',placement:{square:'f7',axis:'row'}},b));
 room=await act(store,room,{kind:'place',placement:{square:'b4',axis:'column'}});
 room=await joinRoom(store,room.id,b,now);assert.equal(AbilityGame.restoreSave(room.variant!).placementOwner(),'b');
 room=await act(store,room,{kind:'place',placement:{square:'f7',axis:'row'}},b);
 const g=AbilityGame.restoreSave(room.variant!);assert.equal(g.placementOwner(),undefined);assert.equal(g.turn(),'w');assert.equal(g.state.zones.length,2);
});
test('philosophy does not start a timed online match',async()=>{
 let {store,room}=await setup(['greece','egypt','philosophy','sandstorm','zeus','set','sparta','mummy']);
 assert.equal(publicRoom(room,now+1000).variant!.clocks,null);
 room=await act(store,room,move(room,'e2','e4'),w,now+2000);assert.equal(room.variant!.clocks,null);
 room=await act(store,room,move(room,'e7','e5'),b,now+700000);assert.equal(room.variant!.clocks,null);
});
test('skills are validated and resignation ends both players game',async()=>{
 let {store,room}=await setup();const skill=AbilityGame.restoreSave(room.variant!).actions().find(a=>a.skill==='zeus');assert.ok(skill);
 room=await act(store,room,{kind:'action',action:skill});assert.equal(AbilityGame.restoreSave(room.variant!).state.activeUsed.w,true);
 room=await act(store,room,{kind:'resign'},b);assert.equal(publicRoom(room,now).resigned,'b');await assert.rejects(()=>act(store,room,{kind:'resign'}));
});
test('Sphinx challenge is generated by server and client quiz=true cannot bypass it',async()=>{
 let {store,room}=await setup();for(const [from,to,token] of [['e2','e4',w],['b8','c6',b],['f1','b5',w],['a7','a6',b]])room=await act(store,room,move(room,from,to),token);
 const command=move(room,'b5','c6');if(command.kind==='action')command.action.quiz=true;
 room=await act(store,room,command);assert.ok(room.quiz);assert.equal(room.variant!.actions.length,4);assert.equal('answer' in publicRoom(room,now).quiz!,false);
 await assert.rejects(()=>act(store,room,{kind:'answer',answer:room.quiz!.answer},b));
 room=await act(store,room,{kind:'answer',answer:room.quiz!.answer},w,now+6000);
 const g=AbilityGame.restoreSave(room.variant!);assert.ok(g.unit('c6'));assert.equal(g.unit('c6')!.owner,'b');assert.equal(room.quiz,null);
});
test('HTTP room endpoint supports two independent authenticated clients',async()=>{
 const store=new MemoryRoomStore(),server=createServer(roomHandler(store));await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));const addr=server.address();assert.ok(addr&&typeof addr==='object');const base=`http://127.0.0.1:${addr.port}/api/pvp`;
 try{const post=async(token:string,body:unknown)=>fetch(base,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const created=await (await post(w,{kind:'create'})).json();assert.equal(created.color,'w');const id=created.room.id;
 const joined=await(await post(b,{kind:'join',room:id})).json();assert.equal(joined.color,'b');
 const denied=await fetch(base+'?room='+id,{headers:{Authorization:'Bearer '+intruder}});assert.equal(denied.status,403);
 const poll=await(await fetch(base+'?room='+id,{headers:{Authorization:'Bearer '+w}})).json();assert.equal(poll.room.joined,true);assert.equal(poll.color,'w');
 }finally{server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));}
});

test('host chooses black before guest joins and colors persist',async()=>{
 const store=new MemoryRoomStore();let room=await createRoom(store,w,now);
 assert.equal(publicRoom(room,now).colorsChosen,false);
 room=await act(store,room,{kind:'color',color:'b'});
 assert.equal(seat(room,w),'b');assert.equal(publicRoom(room,now).joined,false);
 room=await joinRoom(store,room.id,b,now);assert.equal(seat(room,b),'w');
 assert.equal(publicRoom(room,now).hostColor,'b');
 await assert.rejects(()=>act(store,room,{kind:'color',color:'w'},b));
 await assert.rejects(()=>act(store,room,{kind:'pick',choice:'greece'},w));
 room=await act(store,room,{kind:'pick',choice:'greece'},b);assert.equal(room.picks.length,1);
 assert.equal(seat(await getRoom(store,room.id,now),w),'b');
});
test('joined players wait for host color choice; retry remains idempotent after swap',async()=>{
 const store=new MemoryRoomStore();let room=await createRoom(store,w,now);room=await joinRoom(store,room.id,b,now);
 await assert.rejects(()=>act(store,room,{kind:'pick',choice:'greece'}));
 await assert.rejects(()=>act(store,room,{kind:'color',color:'b'},b));
 const revision=room.revision,id=randomUUID();
 room=await commandRoom(store,room.id,w,revision,id,{kind:'color',color:'b'},now);
 const retry=await commandRoom(store,room.id,w,revision,id,{kind:'color',color:'b'},now);
 assert.equal(retry.revision,room.revision);assert.equal(seat(room,w),'b');assert.equal(seat(room,b),'w');
 await assert.rejects(()=>act(store,room,{kind:'color',color:'w'}));
});

test('online Twelve Tables requires an authorized law selection before play',async()=>{
 let {store,room}=await setup(['rome','greece','twelve-tables','olympics','vesta','zeus','ballista','minotaur']);
 assert.equal(AbilityGame.restoreSave(room.variant!).placementOwner(),'w');
 await assert.rejects(()=>act(store,room,{kind:'place',placement:{law:'military-code'}},b));
 room=await act(store,room,{kind:'place',placement:{law:'military-code'}});
 const g=AbilityGame.restoreSave(room.variant!);assert.equal(g.placementOwner(),undefined);assert.equal(g.state.laws?.w,'military-code');
 room=await act(store,room,move(room,'e2','e4'));
 const action=AbilityGame.restoreSave(room.variant!).actions().find(a=>a.skill==='minotaur')!;
 room=await act(store,room,{kind:'action',action},b);
 const after=AbilityGame.restoreSave(room.variant!);assert.equal(after.unit(action.from!)!.cooldownUntil-after.state.turns.b,6);
});

test('rematch needs opponent consent, keeps seats and resets spent skills and resignation',async()=>{
 let {store,room}=await setup();
 const skill=AbilityGame.restoreSave(room.variant!).actions().find(a=>a.skill==='zeus')!;
 room=await act(store,room,{kind:'action',action:skill});
 room=await act(store,room,{kind:'resign'},b);
 const previous=room.variant;
 room=await act(store,room,{kind:'rematch',mode:'loadouts'});
 assert.deepEqual(room.variant,previous);assert.equal(room.resigned,'b');
 assert.equal(publicRoom(room,now).rematch?.mode,'loadouts');
 await assert.rejects(()=>act(store,room,{kind:'rematch-answer',accept:true}));
 await assert.rejects(()=>act(store,room,{kind:'rematch',mode:'civilizations'},b));
 room=await act(store,room,{kind:'rematch-answer',accept:true},b);
 assert.equal(room.round,1);assert.equal(room.rematch,null);assert.equal(room.resigned,null);
 assert.equal(room.variant!.actions.length,0);assert.equal(AbilityGame.restoreSave(room.variant!).state.activeUsed.w,false);
 assert.deepEqual(room.picks,ordinary);assert.equal(seat(room,w),'w');assert.equal(seat(room,b),'b');
});
test('rematch can be declined or cancelled without changing play, and civilization mode redrafts skills',async()=>{
 let {store,room}=await setup();room=await act(store,room,move(room,'e2','e4'));
 for(const responder of [b,w]){
   room=await act(store,room,{kind:'rematch',mode:'civilizations'});
   room=await act(store,room,{kind:'rematch-answer',accept:false},responder);
   assert.equal(room.variant!.actions.length,1);assert.equal(room.rematch,null);
 }
 room=await act(store,room,{kind:'rematch',mode:'civilizations'},b);
 room=await act(store,room,{kind:'rematch-answer',accept:true});
 assert.equal(room.variant,null);assert.deepEqual(room.picks,ordinary.slice(0,2));
 for(const choice of ordinary.slice(2)) room=await act(store,room,{kind:'pick',choice},draftSteps[room.picks.length].color==='w'?w:b);
 assert.equal(room.variant!.actions.length,0);assert.equal(AbilityGame.restoreSave(room.variant!).turn(),'w');
});
test('rematch starts terrain placement again and accepting duplicate requests is idempotent',async()=>{
 let {store,room}=await setup(['rome','egypt','roads','pyramid','pilum','set','ballista','mummy']);
 room=await act(store,room,{kind:'place',placement:{square:'b4',axis:'column'}});
 room=await act(store,room,{kind:'place',placement:{square:'f7',axis:'row'}},b);
 room=await act(store,room,{kind:'rematch',mode:'loadouts'});
 const revision=room.revision,id=randomUUID();
 room=await commandRoom(store,room.id,b,revision,id,{kind:'rematch-answer',accept:true},now);
 const retry=await commandRoom(store,room.id,b,revision,id,{kind:'rematch-answer',accept:true},now);
 assert.equal(retry.round,1);assert.equal(retry.revision,room.revision);
 const game=AbilityGame.restoreSave(room.variant!);assert.equal(game.placementOwner(),'w');assert.equal(game.state.zones.length,0);
});

test('host rules enforce opponent-only bans and Fischer time on the server',async()=>{
 const store=new MemoryRoomStore();
 let room=await createRoom(store,w,now);
 room=await joinRoom(store,room.id,b,now);
 const rules={draft:'ban',minutes:1,increment:2} as const;
 await assert.rejects(act(store,room,{kind:'color',color:'w',rules:{...rules,minutes:12}}));
 room=await act(store,room,{kind:'color',color:'w',rules});
 await assert.rejects(act(store,room,{kind:'pick',choice:'greece'}));
 await assert.rejects(act(store,room,{kind:'ban',choice:'greece'},b));
 room=await act(store,room,{kind:'ban',choice:'greece'});
 room=await act(store,room,{kind:'ban',choice:'egypt'},b);
 await assert.rejects(act(store,room,{kind:'pick',choice:'egypt'}));
 for(const choice of ordinary){
   if(room.picks.length===1)await assert.rejects(act(store,room,{kind:'pick',choice:'greece'},b));
   room=await act(store,room,{kind:'pick',choice},room.picks.length%2?b:w);
 }
 room=await act(store,room,move(room,'e2','e4'),w,now+1200);
 assert.deepEqual(room.variant?.clocks,{w:60800,b:60000});
 assert.deepEqual(publicRoom(room,now+4200).variant?.clocks,{w:60800,b:57000});
 assert.equal(AbilityGame.restoreSave(publicRoom(room,now+61200).variant!).winner(),'w');
 await assert.rejects(act(store,room,move(room,'e7','e5'),b,now+61200));
});
test('draw consent, rejection and rematch are authoritative',async()=>{
 const setupGame=await setup();
 const store=setupGame.store;
 let room=await act(store,setupGame.room,{kind:'draw'});
 await assert.rejects(act(store,room,{kind:'draw-answer',accept:true}));
 room=await act(store,room,{kind:'draw-answer',accept:false},b);
 assert.equal(room.drawOffer,null);
 room=await act(store,room,{kind:'draw'},b);
 room=await act(store,room,{kind:'draw-answer',accept:true});
 assert.ok(AbilityGame.restoreSave(room.variant!).isGameOver());
 await assert.rejects(act(store,room,{kind:'resign'}));
 room=await act(store,room,{kind:'rematch',mode:'loadouts'});
 room=await act(store,room,{kind:'rematch-answer',accept:true},b);
 assert.equal(AbilityGame.restoreSave(room.variant!).isGameOver(),false);
});
test('random draft fills all skills and does not start clock before join',async()=>{
 const store=new MemoryRoomStore();
 let room=await createRoom(store,w,now);
 room=await act(store,room,{kind:'color',color:'b',rules:{draft:'random',minutes:3,increment:0}});
 assert.equal(room.picks.length,8);
 assert.ok(!room.picks.includes('pending'));
 assert.deepEqual(publicRoom(room,now+240000).variant?.clocks,{w:180000,b:180000});
 room=await joinRoom(store,room.id,b,now+240000);
 assert.deepEqual(publicRoom(room,now+240000).variant?.clocks,{w:180000,b:180000});
});

test('multiple bans alternate, prevent repeats per side and apply every opponent ban',async()=>{
 const store=new MemoryRoomStore();
 let room=await createRoom(store,w,now);
 room=await joinRoom(store,room.id,b,now);
 const rules={draft:'ban',minutes:0,increment:0,banCount:2} as const;
 for(const banCount of [0,1.5,6]){
   await assert.rejects(act(store,room,{kind:'color',color:'w',rules:{...rules,banCount}}));
 }
 room=await act(store,room,{kind:'color',color:'w',rules});
 room=await act(store,room,{kind:'ban',choice:'greece'});
 room=await act(store,room,{kind:'ban',choice:'greece'},b);
 await assert.rejects(act(store,room,{kind:'pick',choice:'egypt'}));
 await assert.rejects(act(store,room,{kind:'ban',choice:'greece'}));
 room=await act(store,room,{kind:'ban',choice:'rome'});
 room=await act(store,room,{kind:'ban',choice:'egypt'},b);
 assert.equal(publicRoom(room,now).rules?.banCount,2);
 for(const choice of ['greece','egypt'])await assert.rejects(act(store,room,{kind:'pick',choice}));
 room=await act(store,room,{kind:'pick',choice:'rome'});
 for(const choice of ['greece','rome'])await assert.rejects(act(store,room,{kind:'pick',choice},b));
 room=await act(store,room,{kind:'pick',choice:'egypt'},b);
 assert.deepEqual(room.picks,['rome','egypt']);
});

test('global bans cannot be repeated or picked by either side',async()=>{
 const store=new MemoryRoomStore();
 let room=await createRoom(store,w,now);
 room=await joinRoom(store,room.id,b,now);
 const rules={draft:'ban',banScope:'global',minutes:0,increment:0,banCount:2} as const;
 await assert.rejects(act(store,room,{kind:'color',color:'w',rules:{...rules,banScope:'invalid'}} as unknown as RoomCommand));
 room=await act(store,room,{kind:'color',color:'w',rules});
 assert.equal(publicRoom(room,now).rules?.banScope,'global');
 const bans=['greece','egypt','rome','ming'];
 for(const [index,choice] of bans.entries()){
   const token=index%2?b:w;
   for(const previous of bans.slice(0,index)){
     await assert.rejects(act(store,room,{kind:'ban',choice:previous},token),/이미 금지/);
   }
   room=await act(store,room,{kind:'ban',choice},token);
 }
 for(const token of [w,b]){
   for(const choice of bans)await assert.rejects(act(store,room,{kind:'pick',choice},token),/금지된 문명/);
   room=await act(store,room,{kind:'pick',choice:token===w?'korea':'qing'},token);
 }
 assert.deepEqual(room.picks.slice(0,2),['korea','qing']);
});

test('untimed online Colosseum uses server time, rejects a late move and resumes normal play',async()=>{
 const {store,room}=await setup(['rome','egypt','legion','sandstorm','alesia','osiris','gladiator','sphinx']);
 const g=AbilityGame.restoreSave(room.variant!);
 const cast=g.actions().find(a=>a.skill==='gladiator'&&a.from==='c1'&&a.to==='a8')!;
 const arena=await act(store,room,{kind:'action',action:cast});
 const opens=now+DUEL_ENTRY_MS;
 const waiting=publicRoom(arena,opens-1).variant!;
 assert.equal(waiting.duelMs,5000);
 assert.equal(waiting.duelEntryMs,1);
 await assert.rejects(act(store,arena,{kind:'action',action:AbilityGame.restoreSave(waiting).actions()[0]},w,opens-1));
 const live=publicRoom(arena,opens+4999).variant!;
 assert.equal(live.duelMs,1);
 const late=AbilityGame.restoreSave(live).actions()[0];
 await assert.rejects(act(store,arena,{kind:'action',action:late},w,opens+5000));
 const resumed=AbilityGame.restoreSave(publicRoom(arena,opens+5000).variant!);
 assert.equal(resumed.state.duel,null);
 assert.equal(resumed.unit('c1'),undefined);
 assert.ok(resumed.unit('a8'));
 const settled=await getRoom(store,arena.id,opens+5100);
 assert.equal(settled.revision,arena.revision+1);
 const next=await act(store,settled,{kind:'action',action:resumed.actions()[0]},b,opens+5100);
 assert.equal(next.variant?.actions.at(-2)?.kind,'duel-timeout');
});

test('closed draft frees the remaining client without assigning a loss or admitting late guests',async()=>{
 const {store,room}=await setup(['greece']);
 const closed=await act(store,room,{kind:'leave'},b);
 assert.equal(publicRoom(closed,now).closedBy,'b');
 assert.equal(closed.rankChanges,undefined);
 await assert.rejects(joinRoom(store,room.id,intruder,now+1));
 await assert.rejects(act(store,closed,{kind:'pick',choice:'egypt'},b));
});
test('leaving during play is a resignation, including while a rematch is pending',async()=>{
 let {store,room}=await setup();
 room=await act(store,room,{kind:'rematch',mode:'loadouts'});
 room=await act(store,room,{kind:'leave'},b);
 assert.equal(room.resigned,'b');assert.equal(room.rematch,null);
 assert.equal(room.closedBy,'b');
});
test('Sphinx expires without an answer or any action by the attacker',async()=>{
 let {store,room}=await setup();
 for(const [from,to,token] of [['e2','e4',w],['b8','c6',b],['f1','b5',w],['a7','a6',b],['b5','c6',w]])
   room=await act(store,room,move(room,from,to),token);
 assert.equal(nextDeadline(room),now+5000);
 room=await settleClock(store,room,now+5000);
 assert.equal(room.quiz,null);assert.equal(room.variant!.actions.length,5);
 assert.equal(AbilityGame.restoreSave(room.variant!).unit('c6')?.owner,'b');
 assert.equal((await settleClock(store,room,now+8000)).revision,room.revision);
});
test('all civilization pairs skip unconfigured skills when redrafting',async()=>{
 for(const white of optionsAt([]))for(const black of optionsAt([white])){
   const initial=confirmPick([white],black);
   let picks=initial;
   while(picks.length<8)picks=confirmPick(picks,optionsAt(picks)[0]);
   const store=new MemoryRoomStore();
   let room=await createRoom(store,w,now);room=await joinRoom(store,room.id,b,now);
   room.colorsChosen=true;room.picks=picks;
   room.variant=new AbilityGame(completeDraft(picks)!.loadouts).beginPlacement().save();
   await store.swap(room,room.revision);
   room=await act(store,room,{kind:'rematch',mode:'civilizations'});
   room=await act(store,room,{kind:'rematch-answer',accept:true},b);
   assert.deepEqual(room.picks,initial);
   assert.equal(!!room.variant,initial.length===8);
   assert.notDeepEqual(optionsAt(room.picks),['pending']);
 }
});
test('automatic bans and picks alternate and respect scope and draft timer',async()=>{
 for(const banScope of ['opponent','global'] as const){
   let {store,room}=await setup([]);
   room.rules={draft:'ban',banScope,banCount:5,minutes:0,increment:0};
   await store.swap(room,room.revision);
   let at=now;
   for(let i=0;i<18&&!room.variant;i++){
     at+=30000;
     assert.equal(nextDeadline(room),at);
     const rev=room.revision;
     assert.equal((await settleClock(store,room,at-1)).revision,rev);
     room=await settleClock(store,room,at);
     assert.equal(room.revision,rev+1);
   }
   assert.ok(room.variant);assert.equal(room.bans?.length,10);
   if(banScope==='global')assert.equal(new Set(room.bans).size,10);
   for(const i of [0,1])assert.ok(!bannedForPick(room.bans!,i,room.rules).includes(room.picks[i]));
 }
});
test('lost seat pauses draft and reconnecting gets a fresh selection clock',async()=>{
 let {store,room}=await setup([]);
 const missing={[room.seats.b!]:now};
 room=await presence(store,room,missing,now);
 assert.equal(publicRoom(room,now).disconnected?.b,now+60000);
 assert.equal(publicRoom(room,now).draftUntil,undefined);
 room=await settleClock(store,room,now+59000);
 assert.equal(room.picks.length,0);
 room=await presence(store,room,{},now+59000);
 assert.equal(nextDeadline(room),now+89000);
 room=await presence(store,room,{[room.seats.b!]:now+60000},now+60000);
 room=await settleClock(store,room,now+120000);
 assert.equal(room.closedBy,'b');assert.equal(room.resigned,null);
});
test('earliest clock or disconnect wins and cancels outstanding requests',async()=>{
 for(const minutes of [0,1,3]){
   let {store,room}=await setup();
   room.variant=new AbilityGame(room.variant!.loadouts,undefined,{minutes,increment:0,draft:'standard'}).save();
   room.identities={[room.seats.w!]:'white',[room.seats.b!]:'black'};
   await store.swap(room,room.revision);
   room=await act(store,room,{kind:'rematch',mode:'loadouts'});
   room=await presence(store,room,{[room.seats.b!]:now+1000},now+1000);
   room=await settleClock(store,room,now+200000);
   assert.equal(room.rematch,null);
   assert.equal(room.forfeited,minutes===1?undefined:'b');
   assert.equal(room.rankChanges?.[minutes===1?'b':'w'],25);
   const rev=room.revision;
   assert.equal((await settleClock(store,room,now+300000)).revision,rev);
 }
});

test('host deliberation does not consume draft time',async()=>{
 const store=new MemoryRoomStore();
 let room=await createRoom(store,w,now);
 room=await joinRoom(store,room.id,b,now);
 room=await act(store,room,{kind:'color',color:'w'},w,now+120000);
 assert.equal(nextDeadline(room),now+150000);
 assert.equal(room.picks.length,0);
});
