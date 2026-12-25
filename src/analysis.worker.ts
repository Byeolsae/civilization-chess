import { Chess } from 'chess.js';
import { AbilityGame } from './AbilityGame';
import { assessMove, type AnalysisRequest } from './moveAnalysis';

let classic: Chess | undefined;
self.onmessage = ({ data }: MessageEvent<AnalysisRequest>) => {
  try {
    if ('action' in data) {
      const game = new AbilityGame(data.loadouts);
      game.restore(data.before);
      self.postMessage(assessMove(game, data.action));
      return;
    }
    if (data.reset) {
      classic = new Chess(data.reset.initial);
      for (const san of data.reset.prefix) classic.move(san);
    }
    const game = classic;
    const played = game?.moves({verbose:true}).find(move => move.san === data.san);
    if (!game || !played) throw Error('Unknown move');
    const result = assessMove(game, played);
    game.move(played);
    self.postMessage(result);
  } catch { self.postMessage({error:true}); }
};
