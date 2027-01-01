import { rankPoints } from './ladder';
import { personalResult, type RecordSummary } from './matchArchive';

export const tiers = [
  {name:'아이언', color:'#b2a59e'},
  {name:'브론즈', color:'#e29160'},
  {name:'실버', color:'#dbe9ff'},
  {name:'골드', color:'#ffd16a'},
  {name:'플래티넘', color:'#69e2dd'},
  {name:'에메랄드', color:'#50e3a1'},
  {name:'다이아몬드', color:'#87baff'},
  {name:'마스터', color:'#ce98ff'},
  {name:'그랜드마스터', color:'#ff7972'},
  {name:'챌린저 / 챔피언', color:'#ffe29b'},
] as const;

export const tierStep = 100;

export const tierIndex = (points:number) => Math.min(tiers.length-1, Math.floor(points/tierStep));

// Match IDs are unique in the archive. Rebuild from history so retries, replays
// and reopening a finished game never need a second, synchronized points store.
export function rankHistory(records:readonly RecordSummary[]) {
  const games = records.filter(r=>r.settings.mode==='online' && r.serverRP===undefined)
    .sort((a,b)=>a.date-b.date || a.id.localeCompare(b.id));
  const changes = new Map<string,number>();
  const stats = {win:0,loss:0,draw:0};
  let points = 0;
  for (const game of games) {
    const outcome = personalResult(game);
    if (!outcome || changes.has(game.id)) continue;
    const next = Math.max(0,points+rankPoints[outcome]);
    changes.set(game.id,next-points);
    points = next;
    stats[outcome]++;
  }
  return {points,stats,changes,index:tierIndex(points)};
}
