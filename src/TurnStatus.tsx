import { ArrowRight, Bot, Castle, ChevronRight, Crown, Hourglass, RotateCcw, Scale, ShieldAlert, Sparkles, Swords, WifiOff } from 'lucide-react';
import type { Color } from 'chess.js';
import { colorNames, gameStatus } from './game';
import { localize, translateUi, useLocale } from './i18n';
import './turnStatus.css';

type Props = {
  status: ReturnType<typeof gameStatus>;
  turn: number; color: Color;
  ai: boolean; error: string | null; retry: () => void;
  online: 'offline' | 'waiting' | 'sending' | null;
  placement: 'waiting' | 'law' | 'hidden' | 'terrain' | null;
  action: 'duel' | 'promotion' | 'skill' | 'bonus' | null;
  queued?: string;
  reviewing: boolean;
  onNew?: () => void;
};

export default function TurnStatus({status,turn,color,ai,error,retry,online,placement,action,queued,reviewing,onNew}:Props) {
  const ko = useLocale()==='ko';
  const t = (kr:string,en:string) => ko ? kr : localize(en);
  const side = translateUi(colorNames[color]);
  const check = !placement && status.kind==='check';
  const waiting = ai || online==='waiting' || placement==='waiting';
  const failed = ai && !!error;
  const disconnected = online==='offline' && !status.over;
  const thinking = waiting && !failed && !disconnected && !status.over;
  const heading = status.over ? translateUi(status.title)
    : disconnected ? t('연결 끊김','Disconnected')
    : failed ? t('AI 계산 중단','AI interrupted')
    : placement==='waiting' ? t('상대 배치 중','Opponent setting up')
    : placement ? (placement==='terrain' ? t('지형 배치','Place terrain') : t('12표법 선택','Choose a law'))
    : action==='duel' ? t('콜로세움 결투','Colosseum duel')
    : ai ? t('AI 계산 중','AI thinking')
    : online==='waiting' ? t('상대의 차례','Opponent’s turn')
    : online==='sending' ? t('서버 응답 대기','Awaiting server')
    : action==='promotion' ? t('승격 기물 선택','Choose promotion')
    : action==='skill' ? t('스킬 대상 지정','Select skill target')
    : action==='bonus' ? t('추가 이동','Bonus move')
    : check ? t('킹을 보호하세요','Protect your king')
    : translateUi(status.title);
  const hint = status.over ? translateUi(status.detail)
    : failed ? translateUi(error)
    : disconnected ? t('서버 연결을 확인하세요.','Check your server connection.')
    : placement==='hidden' ? t('왼쪽 12표법 버튼으로 선택창을 여세요.','Open the picker with the Twelve Tables button.')
    : placement==='law' ? t('법 선택 후 Enter로 확정하세요.','Select a law and press Enter to confirm.')
    : queued ? t('예약 이동','Premove')+' '+queued
    : waiting && action==='bonus' ? t('추가 이동 중','Bonus move')
    : null;
  const Icon = status.over ? (status.kind==='draw' ? Scale : Crown)
    : disconnected ? WifiOff : check || failed ? ShieldAlert : placement ? Castle
    : action==='duel' ? Swords : ai ? Bot : online ? Hourglass
    : action==='skill' || action==='bonus' ? Sparkles : Crown;
  return <section className="status-panel turn-status" data-alert={check || failed || disconnected} aria-live="polite" aria-atomic="true">
    <div className="turn-sequence">
      <strong>{status.over ? t('대전 종료','Game over') : placement ? t('시작 준비','Setup') : ko ? turn+'턴' : localize('Turn')+' '+turn}</strong>
      {!status.over && <>
        <span data-current={color==='w'}>{translateUi('백')}</span>
        <ChevronRight size={16}/>
        <span data-current={color==='b'}>{translateUi('흑')}</span>
      </>}
      {reviewing && !status.over && <small>{t('실전','Live')}</small>}
    </div>
    <div className="turn-message">
      <Icon aria-hidden="true" size={29} strokeWidth={1.7}/>
      <h2>{heading}</h2>
      {thinking && <span className="turn-thinking" aria-hidden="true"><i/><i/><i/></span>}
      {check && <strong>{side} {t('체크','in check')}</strong>}
    </div>
    {hint && <div className="turn-note">{hint}</div>}
    {failed && <button className="secondary-button" onClick={retry}><RotateCcw size={18}/>{translateUi('AI 다시 시도')}</button>}
    {status.over && onNew && <button className="primary-button" onClick={onNew}>{translateUi('새로운 대전 ')}<ArrowRight size={17}/></button>}
  </section>;
}
