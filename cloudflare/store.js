import { limit } from '../server/ranking.js';

export class D1Store {
  constructor(db) { this.db = db; }

  async get(id) {
    const row = await this.db.prepare('SELECT state FROM rooms WHERE id=?').bind(id).first();
    return row ? JSON.parse(row.state) : null;
  }

  async create(room) {
    const result = await this.db.prepare(
      'INSERT INTO rooms(id,revision,expires,state) VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING'
    ).bind(room.id, room.revision, room.expiresAt, JSON.stringify(room)).run();
    return result.meta.changes === 1;
  }

  async swap(room, expected, updates = []) {
    // Reject stale ratings even when the competing match is in another object.
    const result = await this.db.prepare(`
      UPDATE rooms SET state=?1, revision=?2, changeset=?3
      WHERE id=?4 AND revision=?5 AND NOT EXISTS (
        SELECT 1 FROM json_each(?3) AS change
        LEFT JOIN ratings AS r ON r.id=json_extract(change.value,'$.id')
        WHERE r.stats IS NOT json_extract(change.value,'$.previous')
      )`).bind(JSON.stringify(room), room.revision, JSON.stringify(updates), room.id, expected).run();
    return result.meta.changes === 1;
  }

  async ratings(w,b) {
    const {results} = await this.db.prepare('SELECT id,stats FROM ratings WHERE id IN (?,?)').bind(w,b).all();
    const byId = new Map(results.map(row => [row.id, JSON.parse(row.stats)]));
    return [byId.get(w) ?? null, byId.get(b) ?? null];
  }

  async profiles(ids) {
    const {results}=await this.db.prepare(`
      SELECT a.value AS id,p.name,coalesce(r.points,0) AS points
      FROM json_each(?) a
      LEFT JOIN browser_profiles p ON p.id=a.value
      LEFT JOIN ratings r ON r.id=a.value
    `).bind(JSON.stringify(ids)).all();
    return new Map(results.map(({id,name,points})=>[id,{
      tag:id.slice(0,10).toUpperCase(),points,...(name?{name}:{})
    }]));
  }

  async setProfileName(id,name) {
    if(!name)await this.db.prepare('DELETE FROM browser_profiles WHERE id=?').bind(id).run();
    else await this.db.prepare('INSERT INTO browser_profiles(id,name) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name').bind(id,name).run();
  }

  async leaderboard(id) {
    const [count, mine, top, profile] = await this.db.batch([
      this.db.prepare('SELECT count(*) AS total FROM ratings'),
      this.db.prepare(`SELECT stats, 1 + (SELECT count(*) FROM ratings
        WHERE (points,id) > (me.points,me.id)) AS position FROM ratings AS me WHERE id=?`).bind(id),
      this.db.prepare(`SELECT r.id,r.stats,p.name FROM ratings r LEFT JOIN browser_profiles p ON p.id=r.id
        ORDER BY r.points DESC,r.id DESC LIMIT ?`).bind(limit),
      this.db.prepare('SELECT name FROM browser_profiles WHERE id=?').bind(id)
    ]);
    const row = mine.results[0];
    const names=new Map(top.results.filter(r=>r.name).map(r=>[r.id,r.name]));
    if(profile.results[0])names.set(id,profile.results[0].name);
    return {names,total: count.results[0].total, position: row?.position ?? null,
      self: row ? JSON.parse(row.stats) : null,
      rows: top.results.map(r => [r.id,JSON.parse(r.stats)])};
  }
}
