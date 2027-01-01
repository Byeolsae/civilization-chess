import { limit, type Update, type Snapshot } from './ranking.js';
import type { Rating } from '../src/ladder.js';
import { RoomError, type Room, type RoomStore } from './rooms.js';
const keys = ['chess:ladder:points','chess:ladder:stats'];
const commit = `
local room = redis.call('GET',KEYS[1])
if not room or cjson.decode(room).revision ~= tonumber(ARGV[1]) then return 0 end
for i=3,#ARGV,4 do
  local current = redis.call('HGET',KEYS[3],ARGV[i]) or ''
  if current ~= ARGV[i+1] then return 0 end
end
for i=3,#ARGV,4 do
  redis.call('ZADD',KEYS[2],ARGV[i+3],ARGV[i])
  redis.call('HSET',KEYS[3],ARGV[i],ARGV[i+2])
end
redis.call('SET',KEYS[1],ARGV[2],'KEEPTTL')
return 1`;

const standings = `
local top = redis.call('ZREVRANGE',KEYS[1],0,tonumber(ARGV[2])-1)
local rows = {}
for i,id in ipairs(top) do
  rows[i] = {id,redis.call('HGET',KEYS[2],id)}
end
return {redis.call('ZCARD',KEYS[1]),redis.call('ZREVRANK',KEYS[1],ARGV[1]),
        redis.call('HGET',KEYS[2],ARGV[1]),rows}`;

// Never return provider messages, connection URLs or secrets to a client.
export class StorageError extends RoomError {
 constructor(public reason:'configuration'|'dns'|'timeout'|'connection'|'credentials'|'quota'|'service'|'response'){
   super(503,'온라인 저장소에 연결하지 못했습니다.');
 }
}

export class RedisRoomStore implements RoomStore {
 constructor(private url:string,private token:string){}
 async command(args:(string|number)[]){
   let response:Response;
   try {
     const endpoint=new URL(this.url);
     if(endpoint.protocol!=='https:' || endpoint.username || endpoint.password)throw new TypeError();
   } catch {throw new StorageError('configuration');}
   try {
     response=await fetch(this.url,{method:'POST',redirect:'error',
       headers:{Authorization:`Bearer ${this.token}`,'Content-Type':'application/json'},
       body:JSON.stringify(args),signal:AbortSignal.timeout(8000)});
   } catch(error) {
     const code=(error as {cause?:{code?:string}})?.cause?.code;
     if(code==='ENOTFOUND'||code==='EAI_AGAIN')throw new StorageError('dns');
     if(error instanceof Error && error.name==='TimeoutError')throw new StorageError('timeout');
     throw new StorageError('connection');
   }
   if(response.status===401||response.status===403)throw new StorageError('credentials');
   if(response.status===429)throw new StorageError('quota');
   if(!response.ok)throw new StorageError('service');
   const data=await response.json().catch(()=>null);
   if(!data || data.error || !Object.hasOwn(data,'result'))throw new StorageError('response');
   return data.result;
 }
 async get(id:string){const raw=await this.command(['GET','chess:room:'+id]);return raw?JSON.parse(raw) as Room:null;}
 async create(room:Room){return await this.command(['SET','chess:room:'+room.id,JSON.stringify(room),'NX','EX',86400])==='OK';}
 async ratings(w:string,b:string):Promise<(Rating|null)[]> {
   const rows = await this.command(['HMGET',keys[1],w,b]);
   return rows.map((row:string|null)=>row?JSON.parse(row):null);
 }
 async leaderboard(id:string):Promise<Snapshot> {
   const [total,rank,self,rows] = await this.command(['EVAL',standings,2,...keys,id,limit]);
   return {total, position:rank==null?null:rank+1, self:self?JSON.parse(self):null,
     rows:rows.map(([key,value]:[string,string])=>[key,JSON.parse(value)])};
 }
 async swap(room:Room,expected:number,updates:Update[]=[]){
   const args = updates.flatMap(u=>[u.id,u.previous?JSON.stringify(u.previous):'',JSON.stringify(u.next),u.next.points]);
   return await this.command(['EVAL',commit,3,'chess:room:'+room.id,...keys,expected,JSON.stringify(room),...args])===1;
 }
 async rate(key:string,limit:number){const n=await this.command(['EVAL',"local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n",1,'chess:rate:'+key]);if(n>limit)throw new RoomError(429,'요청이 많습니다. 잠시 후 다시 시도하세요.');}
}
// Explicitly injected by the local Vite dev server and tests. Never a production fallback.
export class MemoryRoomStore implements RoomStore {
 private rooms=new Map<string,Room>();
 async get(id:string){return structuredClone(this.rooms.get(id)??null);}
 async create(room:Room){if(this.rooms.has(room.id))return false;this.rooms.set(room.id,structuredClone(room));return true;}
 private scores = new Map<string,Rating>();
 async ratings(w:string,b:string){return [w,b].map(id=>this.scores.get(id)??null);}
 async leaderboard(id:string):Promise<Snapshot> {
   const ranked = [...this.scores].sort(([a,x],[b,y])=>y.points-x.points || b.localeCompare(a));
   const position = ranked.findIndex(([key])=>key===id)+1;
   return {total:ranked.length,position:position||null,self:this.scores.get(id)??null,rows:ranked.slice(0,limit)};
 }
 async swap(room:Room,expected:number,updates:Update[]=[]){
   if(this.rooms.get(room.id)?.revision!==expected)return false;
   if(updates.some(u=>(this.scores.get(u.id)??null)!==u.previous))return false;
   for(const u of updates)this.scores.set(u.id,u.next);
   this.rooms.set(room.id,structuredClone(room));
   return true;
 }
}
function setting(value:string|undefined){
 return value?.trim().replace(/^"([^"]*)"$/,'$1').replace(/^'([^']*)'$/,'$1').trim();
}

export function productionStore(env:NodeJS.ProcessEnv=process.env){
 const pairs=[
   [env.CHESS_KV_REST_API_URL,env.CHESS_KV_REST_API_TOKEN],
   [env.UPSTASH_REDIS_REST_URL,env.UPSTASH_REDIS_REST_TOKEN],
   [env.KV_REST_API_URL,env.KV_REST_API_TOKEN],
 ];
 for(const [url,token] of pairs){
   const endpoint=setting(url), secret=setting(token);
   if(endpoint && secret)return new RedisRoomStore(endpoint,secret);
 }
 return null;
}
