import type { Chess, Color } from 'chess.js';
import { AbilityGame } from './AbilityGame';
import { decodeMatch, encodeMatch, gameStatus, opposite, type Players } from './game';
import type { Loadouts } from './draft';
import type { MatchSettings } from './matchSettings';

export type RecordSummary = {
  serverRP?:number|null; id: string; date: number; players: Players; settings: MatchSettings; loadouts: Loadouts | null;
  winner: Color | null; detail: string; count: number;
};

export function personalResult({settings,winner}: RecordSummary) {
  if (settings.mode !== 'ai' && settings.mode !== 'online') return null;
  return winner === null ? 'draw' : winner === settings.humanColor ? 'win' : 'loss';
}

export function finishedMatch(id: string, game: Chess, players: Players, resigned: Color | null,
  loadouts: Loadouts | null, settings: MatchSettings) {
  const status = gameStatus(game, resigned);
  if (!status.over) return null;
  const winner = status.kind === 'draw' ? null : resigned ? opposite(resigned)
    : (game instanceof AbilityGame && game.winner()) || opposite(game.turn());
  const summary: RecordSummary = { id, date: Date.now(), players, settings, loadouts,
    winner, detail: status.detail, count: game.history().length };
  return {summary, replay: encodeMatch(game, players, resigned, loadouts, settings)};
}

// Read just the summaries in Social. Keep the two stores in a single transaction.
let connection: Promise<IDBDatabase> | undefined;
function database() {
  if (connection) return connection;
  const pending = new Promise<IDBDatabase>((resolve,reject) => {
    const open = indexedDB.open('civilization-chess.archive', 1);
    open.onupgradeneeded = () => {
      open.result.createObjectStore('matches', {keyPath:'id'});
      open.result.createObjectStore('replays');
    };
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  // A transient open failure must not poison subsequent save and load attempts.
  connection = pending;
  pending.catch(() => { if (connection === pending) connection = undefined; });
  return pending;
}

export async function saveRecord(id: string, record: ReturnType<typeof finishedMatch>) {
  const db = await database();
  return new Promise<void>((resolve,reject) => {
    const tx = db.transaction(['matches','replays'],'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    const matches = tx.objectStore('matches'), replays = tx.objectStore('replays');
    if (!record) {
      matches.delete(id);
      replays.delete(id);
      return;
    }
    const previous = matches.get(id);
    previous.onsuccess = () => {
      if (previous.result) return; // Reopening a finished game preserves its original date.
      matches.put(record.summary);
      replays.put(record.replay,id);
    };
  });
}

async function read<T>(store: string, query: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await database();
  return new Promise<T>((resolve,reject) => {
    const request = query(db.transaction(store).objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function listRecords() {
  const rows = await read<RecordSummary[]>('matches', store => store.getAll());
  return rows.sort((a,b) => b.date-a.date);
}

export async function openRecord(id: string) {
  return decodeMatch(await read<string>('replays', store => store.get(id)));
}
