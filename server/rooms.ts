import { finishRound, type Update, type Snapshot } from './ranking.js';
import type { Rating } from '../src/ladder.js';
import {validRules, randomDraft, unavailableBans, bannedForPick, type Rules} from '../src/matchRules.js';
import {isDraftCivilization} from '../src/draftRoster.js';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import type { Color } from 'chess.js';
import { AbilityGame, type AbilityAction, type AbilitySave } from '../src/AbilityGame.js';
import { confirmPick, completeDraft, draftSteps } from '../src/draft.js';
import type { RoomCommand, RoomView, RematchRequest, OnlinePlayer } from '../src/onlineProtocol.js';
export class RoomError extends Error { constructor(public status:number,message:string){super(message);} }
export type Room = { profiles?:Record<string,OnlinePlayer>; region?:import('../src/regions.js').Region; automatched?:boolean; identities?:Record<string,string>; rankChanges?:Record<Color,number>; rules?:Rules; bans?:string[]; drawOffer?:Color|null; id:string; revision:number; round?:number; rematch?:RematchRequest|null; host?:string; colorsChosen?:boolean; seats:Record<Color,string|null>; picks:string[]; variant:AbilitySave|null; resigned:Color|null; clockAt:number; expiresAt:number; requests:Partial<Record<Color,string>>; quiz:null|{color:Color;action:AbilityAction;question:string;answer:number;expiresAt:number} };
import type {PhotoStore} from './profilePhotos.js';
export interface RoomStore extends PhotoStore { profiles?(ids:string[]):Promise<Map<string,OnlinePlayer>>; get(id:string):Promise<Room|null>; create(room:Room):Promise<boolean>; swap(room:Room,expected:number,updates?:Update[]):Promise<boolean>; ratings(w:string,b:string):Promise<(Rating|null)[]>; leaderboard(id:string):Promise<Snapshot>; setProfileName?(id:string,name:string):Promise<void>; }
export const tokenHash=(token:string)=>createHash('sha256').update(token).digest('hex');
export function seat(room:Room,token:string):Color { const hash=tokenHash(token);if(room.seats.w===hash)return 'w';if(room.seats.b===hash)return 'b';throw new RoomError(403,'이 방의 참가자 인증이 필요합니다.'); }
export function checkedToken(token:string){if(!/^[a-f0-9]{64}$/.test(token))throw new RoomError(401,'참가자 인증 정보가 없습니다.');}
export async function getRoom(store:RoomStore,id:string,now=Date.now()) { if(!/^[A-F0-9]{8}$/.test(id))throw new RoomError(400,'방 코드는 8자리입니다.');const room=await store.get(id);if(!room||room.expiresAt<=now)throw new RoomError(404,'방이 없거나 만료되었습니다.');return room; }
// Keep profiles attached to seat tokens across side selection and rematches.
// Snapshot once on entry, never query the leaderboard on each move.
export async function loadProfiles(store:RoomStore,room:Room) {
 if(!store.profiles||!room.identities)return;
 const players=await store.profiles(Object.values(room.identities));
 room.profiles={};
 for(const [seat,id] of Object.entries(room.identities)){
   const profile=players.get(id);
   if(profile)room.profiles[seat]=profile;
 }
}
export async function createRoom(store:RoomStore,token:string,now=Date.now(),identity?:string) {
 checkedToken(token);
 for(let i=0;i<4;i++){const room:Room={identities:identity?{[tokenHash(token)]:identity}:undefined,id:randomBytes(4).toString('hex').toUpperCase(),revision:0,host:tokenHash(token),colorsChosen:false,seats:{w:tokenHash(token),b:null},picks:[],variant:null,resigned:null,clockAt:now,expiresAt:now+86400000,requests:{},quiz:null};await loadProfiles(store,room);if(await store.create(room))return room;}
 throw new RoomError(503,'방을 만들지 못했습니다. 다시 시도하세요.');
}
export async function joinRoom(store:RoomStore,id:string,token:string,now=Date.now(),identity?:string) {
 checkedToken(token);const room=await getRoom(store,id,now);const hash=tokenHash(token);
 if(Object.values(room.seats).includes(hash))return room;
 if(room.seats.w&&room.seats.b)throw new RoomError(409,'이미 두 명이 참가한 방입니다.');
 if(identity && room.identities && !Object.values(room.identities).includes(identity))room.identities[hash]=identity;
 else {delete room.identities;delete room.profiles;}
 await loadProfiles(store,room);
 const expected=room.revision;room.seats[room.seats.w?'b':'w']=hash;room.clockAt=now;room.revision++;
 if(!await store.swap(room,expected))throw new RoomError(409,'참가 상태가 바뀌었습니다. 다시 시도하세요.');return room;
}
function gameAt(room:Room,now:number){if(!room.variant)throw new RoomError(409,'문명과 스킬 선택을 먼저 마쳐주세요.');const game=AbilityGame.restoreSave(room.variant);if(room.seats.w&&room.seats.b&&!room.resigned&&!game.isGameOver())game.tick(Math.max(0,now-room.clockAt));return game;}

// A clock can expire between commands. Persist it on the next poll or command
// before a rematch can replace the board. A competing poll may win the swap.
export async function settleClock(store:RoomStore, room:Room, now:number) {
 if(!room.identities || room.rankChanges || room.resigned || !room.variant || !room.seats.w || !room.seats.b)return room;
 const {clocks,duelMs}=room.variant;
 if(!clocks && duelMs===undefined)return room;
 if(now-room.clockAt<Math.min(clocks?.w??Infinity,clocks?.b??Infinity,duelMs??Infinity))return room;
 const game=gameAt(room,now);
 if(!game.isGameOver())return room;
 const expected=room.revision++;
 room.variant=game.save();room.clockAt=now;room.quiz=null;room.drawOffer=null;
 if(await finishRound(store,room,expected,outcome(game)))return room;
 return getRoom(store,room.id,now);
}
function outcome(game:AbilityGame):Color|null {
 if(game.agreedDraw)return null;
 return game.winner() ?? (game.isCheckmate() ? (game.turn()==='w'?'b':'w') : null);
}
export function publicRoom(room:Room,now=Date.now()):RoomView {
 const last=room.variant?.actions.at(-1);
 // Legacy saves may have an active duel without a recorded clock.
 const clockRunning=room.variant?.clocks || room.variant?.duelMs!==undefined || last?.skill==='gladiator' || last?.kind==='duel';
 const variant=clockRunning&&!room.resigned ? gameAt(room,now).save() : room.variant;
 const player=(side:Color)=>room.profiles?.[room.seats[side]??''];
 return {profiles:room.profiles?{w:player('w'),b:player('b')}:undefined,region:room.region,automatched:room.automatched,ranked:!!(room.identities && room.seats.w && room.seats.b),rankChanges:room.rankChanges,rules:room.rules,bans:room.bans,drawOffer:room.drawOffer,id:room.id,revision:room.revision,round:room.round??0,rematch:room.rematch??null,joined:!!room.seats.w&&!!room.seats.b,colorsChosen:room.colorsChosen!==false,hostColor:room.host===room.seats.b?'b':'w',picks:room.picks,variant,resigned:room.resigned,expiresAt:room.expiresAt,serverTime:now,quiz:room.quiz?{color:room.quiz.color,question:room.quiz.question,expiresAt:room.quiz.expiresAt}:null};
}
export async function commandRoom(store:RoomStore,id:string,token:string,expected:number,requestId:string,command:RoomCommand,now=Date.now()){
 checkedToken(token);let room=await getRoom(store,id,now);const color=seat(room,token);
 room=await settleClock(store,room,now);
 if(!/^[a-zA-Z0-9-]{16,80}$/.test(requestId))throw new RoomError(400,'요청 식별자가 올바르지 않습니다.');
 if(room.requests[color]===requestId)return room;
 if(expected!==room.revision)throw new RoomError(409,'상대의 최신 행동을 반영한 뒤 다시 선택하세요.');
 if(command.kind==='color'){
   if(room.host!==tokenHash(token))throw new RoomError(403,'방장만 색을 선택할 수 있습니다.');
   if(room.colorsChosen!==false||room.picks.length||!['w','b'].includes(command.color))throw new RoomError(409,'이미 색이 확정되었거나 잘못된 선택입니다.');
   if(command.color!==color){const previous=room.seats.w;room.seats.w=room.seats.b;room.seats.b=previous;room.requests={};}
   if(command.rules!==undefined&&!validRules(command.rules))throw new RoomError(400,'잘못된 대전 규칙입니다.');
   room.rules=command.rules;
   if(room.rules?.draft==='random'){
     room.picks=randomDraft();
     room.variant=new AbilityGame(completeDraft(room.picks)!.loadouts,undefined,room.rules).beginPlacement().save();
     room.clockAt=now;
   }
   room.colorsChosen=true;room.revision++;room.requests[command.color]=requestId;
   if(!await store.swap(room,expected))throw new RoomError(409,'참가 상태가 바뀌었습니다. 다시 선택하세요.');return room;
 }
 if(room.colorsChosen===false)throw new RoomError(409,'대기실에서 흑백을 먼저 선택해주세요.');
 if(!room.seats.w||!room.seats.b)throw new RoomError(409,'상대의 입장을 기다려주세요.');
 if(command.kind==='rematch'||command.kind==='rematch-answer'){
   if(!room.variant)throw new RoomError(409,'문명과 스킬 선택을 먼저 마쳐주세요.');
   if(command.kind==='rematch'){
     if(!['civilizations','loadouts'].includes(command.mode)||room.rematch)throw new RoomError(409,'재대전 요청을 확인해주세요.');
     room.rematch={color,mode:command.mode};
   }else{
     const request=room.rematch;
     if(!request||typeof command.accept!=='boolean'||(command.accept&&request.color===color))throw new RoomError(403,'상대만 재대전을 수락할 수 있습니다.');
     if(command.accept){
       const complete=completeDraft(room.picks);if(!complete)throw new RoomError(409,'문명과 스킬 선택을 먼저 마쳐주세요.');
       room.variant=request.mode==='loadouts'?new AbilityGame(complete.loadouts,undefined,room.rules).beginPlacement().save():null;
       if(request.mode==='civilizations')room.picks=room.picks.slice(0,2);
       delete room.rankChanges;room.resigned=null;room.quiz=null;room.drawOffer=null;room.clockAt=now;room.round=(room.round??0)+1;
     }
     room.rematch=null;
   }
   room.revision++;room.requests[color]=requestId;
   if(!await store.swap(room,expected))throw new RoomError(409,'동시에 다른 행동이 반영되었습니다. 최신 상태를 확인하세요.');return room;
 }
 if(room.resigned)throw new RoomError(409,'이미 종료된 대전입니다.');
 let result:Color|null|undefined;
 const bans=room.bans??[];
 if(room.rules?.draft==='ban' && bans.length<2*(room.rules.banCount??1)){
   if(command.kind!=='ban'||color!==(bans.length%2?'b':'w')||!isDraftCivilization(command.choice))throw new RoomError(403,'문명 금지 차례를 확인하세요.');
   if(unavailableBans(bans,room.rules).includes(command.choice))throw new RoomError(400,'이미 금지한 문명입니다.');
   room.bans=[...bans,command.choice];
 }else if(command.kind==='pick'){
   if(bannedForPick(bans,room.picks.length,room.rules).includes(command.choice))throw new RoomError(400,'금지된 문명입니다.');
   if(room.variant||draftSteps[room.picks.length]?.color!==color)throw new RoomError(403,'내 선택 차례가 아닙니다.');
   const next=confirmPick(room.picks,command.choice);if(next===room.picks)throw new RoomError(400,'선택할 수 없는 카드입니다.');room.picks=next;
   const complete=completeDraft(next);if(complete){room.variant=new AbilityGame(complete.loadouts,undefined,room.rules).beginPlacement().save();room.clockAt=now;}
 }else{
   const game=gameAt(room,now);
   if(game.isGameOver())throw new RoomError(409,'이미 종료된 대전입니다.');
   if(command.kind==='draw'){
     if(room.drawOffer||game.placementOwner()||room.quiz||game.state.duel)throw new RoomError(409,'지금은 무승부를 제안할 수 없습니다.');
     room.drawOffer=color;
   }else if(command.kind==='draw-answer'){
     if(!room.drawOffer||typeof command.accept!=='boolean'||(command.accept&&room.drawOffer===color))throw new RoomError(403,'상대만 무승부를 수락할 수 있습니다.');
     game.agreedDraw=command.accept;
     room.drawOffer=null;
   }else if(command.kind==='resign'){room.resigned=color;room.quiz=null;}
   else if(command.kind==='place')game.placePassive(color,command.placement);
   else {
     if(game.placementOwner()||game.turn()!==color)throw new RoomError(403,'내 행동 차례가 아닙니다.');
     if(command.kind==='answer'){
       const quiz=room.quiz;if(!quiz||quiz.color!==color)throw new RoomError(409,'진행 중인 문제가 없습니다.');
       game.perform({...quiz.action,quiz:now<=quiz.expiresAt&&command.answer===quiz.answer});room.quiz=null;
     }else if(command.kind==='action'){
       if(game.state.duel?.entryMs)throw new RoomError(409,'콜로세움 입장 중입니다.');
       if(room.quiz)throw new RoomError(409,'스핑크스 문제에 먼저 답해주세요.');
       // Resolve the canonical legal action; never accept a client-supplied quiz result.
       const submitted={...command.action};delete submitted.quiz;
       const action=game.actions().find(a=>JSON.stringify(a)===JSON.stringify(submitted));
       if(!action)throw new RoomError(400,'둘 수 없는 수 또는 사용할 수 없는 스킬입니다.');
       if((action.kind==='move'||action.skill==='ballista')&&game.needsQuiz(action.from,action.to)){
         const a=randomInt(2,10),b=randomInt(2,10);room.quiz={color,action,question:`${a} × ${b}`,answer:a*b,expiresAt:now+5000};
       }else game.perform(action);
     }else throw new RoomError(400,'알 수 없는 요청입니다.');
   }
   if(command.kind==='resign'||(command.kind==='action'&&room.drawOffer!==color)||game.isGameOver())room.drawOffer=null;
   if(room.resigned)result=room.resigned==='w'?'b':'w';
   else if(game.isGameOver())result=outcome(game);
   room.variant=game.save();room.clockAt=now;
 }
 room.revision++;room.requests[color]=requestId;
 const saved=result===undefined?await store.swap(room,expected):await finishRound(store,room,expected,result);
 if(!saved)throw new RoomError(409,'동시에 다른 행동이 반영되었습니다. 최신 상태를 확인하세요.');return room;
}
