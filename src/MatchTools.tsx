import { useState } from 'react';
import { ArrowUpRight, BookOpen, Crown, Flag, History, Hourglass, MousePointer2, Shield, Sparkles, Swords, TimerReset } from 'lucide-react';
import type { MatchSettings } from './matchSettings';
import { localize, useLocale } from './i18n';
import './matchTools.css';

type Props = {
  mode: MatchSettings['mode'];
  abilities: boolean;
  practice: boolean;
};

export default function MatchTools({ mode, abilities, practice }: Props) {
  const ko = useLocale()==='ko';
  const t = (kr:string,en:string)=>ko?kr:localize(en);
  const [page,setPage] = useState('controls');
  const pages = [
    {id:'controls',label:t('조작','Controls'),items:[
      ...(mode==='spectate' ? [
        {icon:History,title:t('AI 관전','Spectating'),body:t('두 AI의 대전을 관전합니다. 일시정지로 진행을 멈추고 계속하기로 재개하세요.','Watch both AIs play. Use Pause and Resume to control the match.')}
      ] : [
        {icon:MousePointer2,title:t('기물 이동','Move a piece'),body:t('기물과 목적지를 차례로 누르거나 기물을 끌어 놓으세요. 둘 수 없는 칸이나 판 밖에 놓으면 원래 자리로 돌아옵니다. Esc로 끌기를 취소합니다.','Select a piece and its destination or drag and drop. Invalid drops return the piece. Esc cancels dragging.')}
      ]),
      {icon:ArrowUpRight,title:t('칸 강조와 화살표','Squares and arrows'),body:t('우클릭하면 칸을 강조하고, 오른쪽 버튼을 누른 채 끌면 화살표를 그립니다. 같은 표시를 반복하면 지워집니다. 좌클릭이나 Esc로 모두 지웁니다.','Right-click to mark a square or right-drag to draw an arrow. Repeat to remove a mark. Left-click or Esc clears all marks.')},
      ...(!practice && (mode==='ai'||mode==='online') ? [
        {icon:TimerReset,title:t('예약 이동','Premove'),body:t('상대 차례에 내 기물과 목적지를 선택하세요. 우클릭이나 Esc로 취소합니다. 둘 수 없게 된 수는 자동 취소됩니다.','Select a move on the opponent’s turn. Right-click or Esc cancels it. Illegal moves are discarded.')}
      ] : []),
      {icon:History,title:practice?t('직접 하기','Practice'):mode==='spectate'?t('저장과 복기','Saving and review'):t('저장과 무르기','Saving and undo'),body:practice
        ? t('양쪽을 직접 조작합니다. 초기화하면 연습 시작 위치로 돌아갑니다. 연습은 저장되지 않습니다.','Control both sides. Reset restores the initial position. Practice is not saved.')
        : mode==='online' ? t('같은 탭을 새로고침하면 서버에 저장된 방으로 돌아옵니다. 온라인에서는 무르기를 지원하지 않습니다.','Reload this tab to rejoin the saved room. Undo is unavailable online.')
        : t('대전은 이 브라우저에 자동 저장됩니다. ','Matches are saved in this browser. ')+(mode==='spectate'
          ? t('복기 중에는 두 AI와 시계가 멈춥니다. 현재 대전으로 돌아가면 이전 상태로 복귀합니다.','Review pauses both AIs and the clock. Return to live play to restore the previous state.')
          : mode==='ai' ? t('무르기를 누르면 AI의 응수와 내 수를 되돌려 이전 내 차례로 돌아갑니다.','Undo reverses the AI reply and your move.')
          : t('양쪽이 합의한 뒤 한 수 무르기를 사용하세요.','Agree with the other player before undoing a move.'))}
    ]},
    {id:'rules',label:t('대전 규칙','Rules'),items:[
      {icon:Swords,title:t('수와 턴','Plies and turns'),body:t('백이 먼저 둡니다. 한쪽이 한 번 행동하면 1수, 백과 흑이 한 번씩 행동하면 1턴입니다. 캐슬링도 1수입니다.','White starts. One action is one ply, including castling. White and Black together complete one full move.')},
      {icon:Crown,title:t('승패와 특수 이동','Winning and special moves'),body:t('체크를 받으면 킹을 보호해야 합니다. 체크를 피할 수 없으면 체크메이트로 패배합니다. 캐슬링, 앙파상, 폰 승격을 지원합니다.','Protect the king in check. If there is no escape, checkmate ends the game. Castling, en passant and promotion are supported.')},
      {icon:Flag,title:t('무승부','Draws'),body:abilities
        ? t('체크가 아닌데 스킬까지 포함해 가능한 행동이 없으면 스테일메이트입니다. 반복·50수·기물 부족으로는 자동 무승부가 되지 않습니다.','Stalemate requires no legal moves or skills while out of check. Repetition, the fifty-move rule and insufficient material do not trigger automatic draws.')
        : t('스테일메이트, 기물 부족, 3회 동형 반복, 50수 규칙은 자동 무승부입니다.','Stalemate, insufficient material, threefold repetition and the fifty-move rule are automatic draws.')}
    ]},
    ...(abilities ? [{id:'skills',label:t('스킬','Skills'),items:[
      {icon:BookOpen,title:t('양쪽 스킬 확인','Inspect skills'),body:t('체스판 위아래의 스킬 설명을 누르면 각 문명의 패시브, 액티브, 기물 스킬과 액티브 사용 여부를 확인할 수 있습니다.','Open Skills above or below the board to see each side’s passive, active and piece skill, including whether the active was used.')},
      {icon:Hourglass,title:t('사용과 쿨타임','Actions and cooldowns'),body:t('스킬 사용도 1수입니다. 내 차례가 돌아올 때마다 쿨타임이 1턴씩 줄어듭니다.','Using a skill counts as one ply. Cooldowns decrease by one when your turn returns.')},
      {icon:Sparkles,title:t('추가 행동','Extra actions'),body:t('올림픽·베스타의 추가 이동과 콜로세움 결투 중에는 본판의 턴이 넘어가지 않습니다.','Olympics and Vesta bonus moves and Colosseum duels do not advance the main board’s turn.')},
      {icon:Shield,title:t('민주주의','Democracy'),body:t('킹을 잃어도 계속 싸우지만 모든 폰을 잃으면 패배합니다. 수송 중인 폰은 생존으로 세고 승격한 폰은 제외합니다.','Play continues without the king. Losing every pawn ends the game. Transported pawns count, promoted pawns do not.')}
    ]}] : [])
  ];
  const current=pages.find(item=>item.id===page)??pages[0];
  const steps=current.id==='rules'
    ? [t('백 1수','White moves'),t('흑 1수','Black moves'),t('1턴 완료','Full move complete')]
    : current.id==='controls' && mode!=='spectate'
    ? [t('기물 선택','Select a piece'),t('목적지 선택','Choose a destination'),t('이동','Move the piece')]
    : null;
  return <>
    <div className="guide-pages" role="group" aria-label={t('안내 주제','Guide topics')}>
      {pages.map(item=><button key={item.id} aria-pressed={item===current} onClick={()=>setPage(item.id)}>{item.label}</button>)}
    </div>
    <div className="guide-entries" key={current.id}>
      {steps && <ol className="guide-steps">
        {steps.map(step=><li key={step}>{step}</li>)}
      </ol>}
      {current.items.map(({icon:Icon,title,body})=><section key={title}>
        <h3><Icon aria-hidden/>{title}</h3>
        <p>{body}</p>
      </section>)}
      {current.id==='skills' && (mode==='ai'||mode==='spectate') && <p>{t('AI는 스킬 사용 가능 여부와 기물·상태 가치를 평가하는 실험 버전입니다.','The experimental AI evaluates legal skills, pieces and status effects.')}</p>}
    </div>
  </>;
}
