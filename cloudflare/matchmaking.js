import { randomBytes, randomInt } from 'node:crypto';
import { delay, regions, isRegion } from '../src/regions.js';
import { loadProfiles, tokenHash, seat, publicRoom, getRoom, RoomError } from '../server/rooms.js';

const lease=15000;
function range(wait) {
  return wait>=60000 ? Infinity : 100+100*Math.floor(wait/15000);
}

// Each tab owns a secret ticket, independent from its persistent ranking key.
// A matched ticket doubles as the seat token. Only hashes reach storage.
export async function matchmaking(store,player,token,action,now=Date.now(),options={}) {
  if(!player) return {status:'identity'};
  const ticket=tokenHash(token), db=store.db;
  const sql=(query,...args)=>db.prepare(query).bind(...args);
  const own=()=>sql('SELECT * FROM ranked_queue WHERE player=? AND ticket=?',player,ticket).first();
  const matched=async row=>{
    const room=await getRoom(store,row.room,now);
    return {status:'matched',room:publicRoom(room,now),color:seat(room,token)};
  };
  if(action==='ack'){
    await sql('DELETE FROM ranked_queue WHERE player=? AND ticket=? AND room IS NOT NULL',player,ticket).run();
    return {status:'done'};
  }
  if(action==='cancel'){
    await sql('DELETE FROM ranked_queue WHERE player=? AND ticket=? AND room IS NULL',player,ticket).run();
    const row=await own();
    return row?.room ? matched(row) : {status:'cancelled'};
  }
  if(action==='start'){
    const region=isRegion(options.region)?options.region:'east';
    await sql(`INSERT INTO ranked_queue(player,ticket,points,started,until_ms,region,expand)
      VALUES(?1,?2,COALESCE((SELECT points FROM ratings WHERE id=?1),0),?3,?4,?5,?6)
      ON CONFLICT(player) DO UPDATE SET ticket=excluded.ticket, points=excluded.points,
      started=excluded.started, until_ms=excluded.until_ms, room=NULL,
      region=excluded.region, expand=excluded.expand
      WHERE ranked_queue.until_ms<=?3`,player,ticket,now,now+lease,region,options.expand===false?0:1).run();
  } else if(action!=='poll') throw new RoomError(400,'잘못된 요청입니다.');
  const me=await own();
  if(!me) return {status:action==='start'?'duplicate':'expired'};
  if(me.room) return matched(me);
  if(me.until_ms<=now) return {status:'expired'};
  if(me.until_ms-now<10000) {
    await sql('UPDATE ranked_queue SET until_ms=? WHERE ticket=? AND room IS NULL AND until_ms>?',
      now+lease,ticket,now).run();
  }
  const elapsed=Math.max(0,now-me.started), radius=range(elapsed);
  const allowed=Object.fromEntries(regions.map(r=>[r,delay(me.region,r)])
    .filter(([,ms])=>ms===0 || (me.expand && elapsed>=ms)));
  const other=await sql(`SELECT player,ticket,region,started FROM ranked_queue
    JOIN json_each(?6) AS zone ON zone.key=region
    WHERE room IS NULL AND until_ms>?1 AND player<>?2 AND points BETWEEN ?3 AND ?4
      AND (zone.value=0 OR (expand=1 AND ?1-started>=zone.value))
      AND (?1-started>=60000 OR abs(points-?5)<=100+100*CAST((?1-started)/15000 AS INTEGER))
    ORDER BY zone.value, abs(points-?5), started, player LIMIT 1`,
    now,player,Math.max(0,me.points-radius),Math.min(Number.MAX_SAFE_INTEGER,me.points+radius),
    me.points,JSON.stringify(allowed)).first();
  if(other){
    const [white,black]=randomInt(2)?[me,other]:[other,me];
    const region=other.started===me.started?white.region:other.started<me.started?other.region:me.region;
    const room={id:randomBytes(4).toString('hex').toUpperCase(),revision:0,colorsChosen:true,region,
      seats:{w:white.ticket,b:black.ticket},identities:{[ticket]:player,[other.ticket]:other.player},
      rules:{draft:'standard',minutes:5,increment:3},picks:[],variant:null,resigned:null,
      clockAt:now,expiresAt:now+86400000,requests:{},quiz:null,automatched:true};
    await loadProfiles(store,room);
    // D1 batch is transactional. Claim both live tickets or neither. A room ID
    // collision must roll back the claim, never attach players to another game.
    await db.batch([
      sql(`UPDATE ranked_queue SET room=?1, until_ms=?2
        WHERE ticket IN (?3,?4) AND
        (SELECT count(*) FROM ranked_queue WHERE ticket IN (?3,?4)
          AND room IS NULL AND until_ms>?5)=2`,room.id,now+90000,ticket,other.ticket,now),
      sql(`INSERT INTO rooms(id,revision,expires,state)
        SELECT ?1,0,?2,?3 WHERE
        (SELECT count(*) FROM ranked_queue WHERE ticket IN (?4,?5) AND room=?1)=2`,
        room.id,room.expiresAt,JSON.stringify(room),ticket,other.ticket)
    ]);
  }
  const fresh=await own();
  if(!fresh)return {status:'cancelled'};
  if(fresh.room)return matched(fresh);
  return {status:'waiting',points:me.points,elapsed,radius:Number.isFinite(radius)?radius:null,
    region:me.region,expand:!!me.expand};
}
