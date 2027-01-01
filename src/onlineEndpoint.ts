export const cloudApi='https://civilization-chess-pvp.chanyoungpark007.workers.dev/api/pvp';
export const api=typeof location!=='undefined' && location.origin==='https://civilization-chess.vercel.app'
  ? cloudApi : '/api/pvp';
