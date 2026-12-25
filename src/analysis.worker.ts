import { Chess } from 'chess.js';
import { AbilityGame } from './AbilityGame';
import { assessMove, type AnalysisRequest } from './moveAnalysis';

self.onmessage = ({ data }: MessageEvent<AnalysisRequest>) => {
  try {
    if ('variant' in data) {
      const game = AbilityGame.restoreSave(data.variant);
      data.variant.actions.forEach((action, index) => {
        self.postMessage(assessMove(game.reviewPosition(index), action));
      });
    } else {
      const game = new Chess(data.initial);
      for (const san of data.moves) {
        const played = game.moves({verbose:true}).find(move => move.san === san);
        if (!played) throw Error('Unknown move');
        self.postMessage(assessMove(game, played));
        game.move(played);
      }
    }
  } catch { self.postMessage({error:true}); }
};
