import { useLayoutEffect, useRef, useState } from 'react';
import { DESIGN_HEIGHT, DESIGN_WIDTH, displayGeometry } from './displayPreferences';
import { useResolution } from './useResolution';
import './displayHost.css';

export default function DisplayHost() {
  const { resolution } = useResolution();
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [src] = useState(() => location.href);

  useLayoutEffect(() => {
    const container = host.current!;
    const game = frame.current!;
    // Update before paint, without queuing React renders during a window drag.
    // The iframe viewport never changes, including at CSS media breakpoints.
    const fit = (width: number, height: number) => {
      const { scale } = displayGeometry(width, height, document.fullscreenElement ? 'auto' : resolution);
      game.style.transform = `translate(-50%, -50%) scale(${scale})`;
    };
    const sync = () => fit(container.clientWidth, container.clientHeight);
    sync();
    document.addEventListener('fullscreenchange', sync);
    const observer = new ResizeObserver(([entry]) => {
      fit(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      document.removeEventListener('fullscreenchange', sync);
    };
  }, [resolution]);

  return (
    <div ref={host} className="display-host">
      <iframe ref={frame} data-game-viewport="true" title="Civilization Chess"
        src={src} allow="autoplay; fullscreen" width={DESIGN_WIDTH} height={DESIGN_HEIGHT} />
    </div>
  );
}
