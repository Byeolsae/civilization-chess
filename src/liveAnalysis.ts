import type { Chess, Move } from 'chess.js';
import { AbilityGame } from './AbilityGame';
import type { AnalysisRequest, Assessment } from './moveAnalysis';

// One queue per match. The bar and post-game dialog share the same evaluations.
export class LiveAnalysis {
  private worker?: Worker;
  private keys: string[] = [];
  private initial = '';
  private busy = false;
  private state = {results: [] as Assessment[], failed: false};
  private listeners = new Set<() => void>();

  constructor(private game: Chess, private createWorker = () =>
    new Worker(new URL('./analysis.worker.ts', import.meta.url), {type:'module'})) {}

  snapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private publish(results: Assessment[], failed = false) {
    this.state = {results, failed};
    this.listeners.forEach(listener => listener());
  }

  stop() {
    this.worker?.terminate();
    this.worker = undefined;
    this.busy = false;
  }

  sync(history: Move[]) {
    const keys = this.game instanceof AbilityGame ? this.game.history() : history.map(m => m.san);
    const initial = history[0]?.before ?? '';
    let common = 0;
    if (this.initial === initial) {
      while (common < keys.length && keys[common] === this.keys[common]) common++;
    }
    if (common < this.keys.length) {
      // Cancel stale work on undo or a replacement line, retaining the shared prefix.
      this.stop();
      this.publish(this.state.results.slice(0,common));
    }
    this.initial = initial;
    this.keys = keys;
    this.next();
  }

  retry = () => {
    this.publish(this.state.results);
    this.next();
  };

  private fail() {
    this.stop();
    this.publish(this.state.results,true);
  }

  private next() {
    const index = this.state.results.length;
    if (this.busy || this.state.failed || index >= this.keys.length) return;
    this.busy = true;
    try {
      const fresh = !this.worker;
      if (!this.worker) {
        const worker = this.worker = this.createWorker();
        worker.onerror = worker.onmessageerror = () => {
          if (worker === this.worker) this.fail();
        };
        worker.onmessage = ({data}: MessageEvent<Assessment | {error:true}>) => {
          if (worker !== this.worker) return;
          if ('error' in data) return this.fail();
          this.busy = false;
          this.publish([...this.state.results,data]);
          this.next();
        };
      }
      const request: AnalysisRequest = this.game instanceof AbilityGame
        ? this.game.analysisStep(index)
        : {san:this.keys[index], reset:fresh ? {initial:this.initial,prefix:this.keys.slice(0,index)} : undefined};
      this.worker.postMessage(request);
    } catch { this.fail(); }
  }
}
