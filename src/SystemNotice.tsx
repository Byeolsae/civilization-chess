import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, HardDrive, RefreshCw, WifiOff, X } from 'lucide-react';
import { localize, useLocale } from './i18n';
import './systemNotice.css';

type NoticeProps = {
  kind?: 'storage' | 'network' | 'warning' | 'success';
  children: string;
  onRetry?: () => void;
  onClose?: () => void;
};

export default function SystemNotice({kind='warning', children, onRetry, onClose}: NoticeProps) {
  const ko = useLocale()==='ko';
  const Icon = kind==='storage' ? HardDrive : kind==='network' ? WifiOff : kind==='success' ? CheckCircle2 : AlertTriangle;
  return <div className="system-notice" data-kind={kind} role={kind==='success'?'status':'alert'}>
    <Icon aria-hidden="true" size={23} strokeWidth={1.7}/>
    <div>{children}</div>
    {onRetry && <button type="button" onClick={onRetry}>
      <RefreshCw size={17} aria-hidden="true"/>{ko?'다시 시도':localize('Retry')}
    </button>}
    {onClose && <button type="button" onClick={onClose} aria-label={ko?'알림 닫기':localize('Dismiss notification')}>
      <X size={20} aria-hidden="true"/>
    </button>}
  </div>;
}

// Only confirm a recovery after the user has seen the failure.
export function RecoveryNotice({failed, children}: {failed:boolean; children:string}) {
  const [visible,setVisible] = useState(false);
  useEffect(()=>{
    if (failed) { setVisible(true); return; }
    if (!visible) return;
    const timer = window.setTimeout(()=>setVisible(false), 3000);
    return ()=>window.clearTimeout(timer);
  },[failed,visible]);
  return visible && !failed ? <SystemNotice kind="success">{children}</SystemNotice> : null;
}
