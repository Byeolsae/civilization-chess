import SystemNotice from './SystemNotice';
import { useEffect, useState } from 'react';
import { Maximize, Minimize } from 'lucide-react';
import { localize, useLocale } from './i18n';

// Fullscreen the outer document so the game keeps its fixed logical viewport.
export default function FullscreenButton() {
  const page = window.parent.document;
  const ko = useLocale() === 'ko';
  const [active, setActive] = useState(() => !!page.fullscreenElement);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const sync = () => {
      setActive(!!page.fullscreenElement);
      setFailed(false);
    };
    page.addEventListener('fullscreenchange', sync);
    return () => page.removeEventListener('fullscreenchange', sync);
  }, [page]);

  if (!page.fullscreenEnabled) return null;
  async function toggle() {
    try {
      if (page.fullscreenElement) await page.exitFullscreen();
      else await page.documentElement.requestFullscreen();
    } catch {
      setFailed(true);
    }
  }
  const Icon = active ? Minimize : Maximize;
  const label = active ? (ko ? '전체화면 종료' : localize('Exit fullscreen')) : (ko ? '전체화면' : localize('Fullscreen'));
  return <div className="fullscreen-control">
    <button type="button" onClick={toggle} title={label}>
      <Icon size={18} aria-hidden="true" />{label}
    </button>
    {failed && <SystemNotice onClose={()=>setFailed(false)}>{ko ? '전체화면 전환에 실패했습니다. 브라우저 권한을 확인하세요.' : localize('Unable to switch fullscreen. Check browser permissions.')}</SystemNotice>}
  </div>;
}
