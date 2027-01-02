import { getRoom, presence, settleClock, nextDeadline } from '../server/rooms.js';

const silence=15000;
export class RoomLifecycle {
  constructor(ctx,store){
    this.ctx=ctx;
    this.store=store;
  }
  async load(id){
    if(!this.room){
      this.room=await getRoom(this.store,id);
      this.tracker=await this.ctx.storage.get('tracker');
      if(!this.tracker){this.tracker={id,seen:{}};await this.ctx.storage.put('tracker',this.tracker);}
      this.deadline=nextDeadline(this.room);
    }
    return this.room;
  }
  async remember(hash,at){
    this.tracker.seen[hash]=at;
    await this.ctx.storage.put('tracker',this.tracker);
  }
  async update(room,now=Date.now()){
    const storage=this.ctx.storage;
    const was=this.room;
    const changed=!was||was.revision!==room.revision;
    this.room=room;
    if(changed)this.deadline=nextDeadline(room);
    if(room.closedBy||room.ended||room.rankChanges||room.resigned||!room.seats.w||!room.seats.b){
      if(await storage.getAlarm()!==null)await storage.deleteAlarm();
      return room;
    }
    let due=Infinity;
    const missing={};
    const seen={...this.tracker.seen};
    for(const ws of this.ctx.getWebSockets()){
      if(ws.readyState!==1)continue;
      const {hash,seenAt}=ws.deserializeAttachment()??{};
      if(hash&&seenAt)seen[hash]=Math.max(seen[hash]??0,seenAt);
    }
    for(const hash of Object.values(room.seats)){
      if(seen[hash]===undefined){
        seen[hash]=now;
        await this.remember(hash,now);
      }
      const expires=seen[hash]+silence;
      if(expires<=now)missing[hash]=room.disconnected?.[hash]??expires;
      else due=Math.min(due,expires);
    }
    // A return after the deadline cannot retroactively cancel a forfeit.
    if(this.deadline<=now && Object.keys(room.disconnected??{}).length)
      room=await settleClock(this.store,structuredClone(room),now);
    if(Object.keys(missing).length||Object.keys(room.disconnected??{}).length)
      room=await presence(this.store,structuredClone(room),missing,now);
    if(this.deadline<=now||room.revision!==this.room.revision)
      room=await settleClock(this.store,structuredClone(room),now);
    if(room.revision!==this.room.revision)this.deadline=nextDeadline(room);
    this.room=room;
    if(room.closedBy||room.ended||room.rankChanges||room.resigned){
      if(await storage.getAlarm()!==null)await storage.deleteAlarm();
      return room;
    }
    const next=Math.min(due,this.deadline,room.expiresAt);
    const scheduled=await storage.getAlarm();
    if(scheduled===null||scheduled>next)await storage.setAlarm(Math.max(now+100,next));
    return room;
  }
}
