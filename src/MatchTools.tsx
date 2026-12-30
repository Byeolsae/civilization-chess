import { useRef } from 'react';
import { CircleHelp, X } from 'lucide-react';
import type { MatchSettings } from './matchSettings';
import { translateUi, useLocale } from './i18n';
import './matchTools.css';

type Props = {
  mode: MatchSettings['mode'];
  abilities: boolean;
  practice: boolean;
};

export default function MatchTools({ mode, abilities, practice }: Props) {
  const ko = useLocale() === "ko";
  const help = useRef<HTMLDialogElement>(null);
  return <>
    <button className="match-tool" aria-haspopup="dialog" onClick={() => help.current?.showModal()}>
      <CircleHelp size={20}/>{translateUi('플레이 안내')}
    </button>
    <dialog ref={help} className="match-tool-dialog match-help" aria-labelledby="help-title">
      <header><h2 id="help-title">{translateUi('플레이 안내')}</h2>
        <button aria-label={translateUi('닫기')} onClick={() => help.current?.close()}><X/></button>
      </header>
      <p>{translateUi("기물을 클릭한 뒤 목적지를 누르거나, 마우스·터치로 기물을 끌어서 놓으세요. 둘 수 없는 칸이나 보드 밖에 놓으면 원래 자리로 돌아옵니다. Esc로 드래그를 취소할 수 있습니다.")}</p>
      <p>{ko?'백부터 한 번 행동할 때마다 1수입니다. 백과 흑이 차례를 마치면 1턴이 끝납니다. 캐슬링도 1수입니다.':'Each action counts as one ply, including castling. White starts a full move and Black completes it.'}</p>
      <p>{translateUi("캐슬링, 앙파상, 폰 승격을 지원합니다. 체크 상태에서는 킹을 보호해야 하며 체크메이트로 승패가 결정됩니다.")}</p>
      <p>{translateUi(abilities ? '능력 대전은 특수 행동까지 포함해 합법적 행동이 없을 때 스테일메이트를 판정합니다. 반복·50수·기물 부족 자동 무승부는 사용하지 않습니다.' : '스테일메이트, 기물 부족, 3회 동형 반복, 50수 규칙은 자동 무승부입니다.')}</p>
      <p>{ko?'우클릭으로 칸을 강조하고 오른쪽 버튼을 누른 채 끌어 화살표를 그립니다. 같은 표시를 반복하면 지워지고 좌클릭이나 Esc로 모두 지웁니다.':'Right-click to mark a square or right-drag to draw an arrow. Repeat to toggle. Left-click or Esc clears marks.'}</p>
      {(mode==='ai'||mode==='online')&&<p>{ko?'상대 차례에 내 기물과 목적지를 선택하면 다음 이동을 예약합니다. 우클릭이나 Esc로 취소할 수 있고, 불가능해진 수는 자동 취소됩니다.':'Select a move on the opponent’s turn to queue it. Right-click or press Esc to cancel. Illegal moves are discarded.'}</p>}
      {practice ? <p>{ko ? '양쪽 진영을 직접 조작합니다. 초기화하면 연습 시작 위치로 돌아갑니다. 연습은 저장되지 않습니다.' : 'Control both sides. Reset restores the starting position. Practice is not saved.'}</p> :
        <p>{translateUi(mode === 'online' ? '온라인 방은 서버에 저장되며 같은 탭에서 새로고침하면 복원됩니다. 온라인 대전에서는 무르기를 지원하지 않습니다.' : '대전은 이 브라우저에 자동 저장됩니다.')} {translateUi(mode === 'spectate' ? (ko?'복기 중에는 두 AI와 대국 시계가 멈춥니다. 현재 대전으로 돌아가면 이전 상태로 복귀합니다.':'Review pauses both AIs and the clock. Return to the live game to restore the previous state.') : mode === 'online' ? '' : mode === 'ai' ? '무르기를 누르면 AI의 응수와 내 수를 되돌려 내 이전 차례로 돌아갑니다.' : '한 수 무르기는 두 플레이어가 합의하고 사용하세요.')}</p>}
      {abilities && <>
        <h3>{translateUi('능력 규칙')}</h3>
        <p>{ko?'스킬 사용도 1수입니다. 쿨타임은 자신의 차례가 돌아올 때 1턴씩 줄어듭니다. 올림픽·베스타의 추가 이동과 콜로세움 결투 중에는 본판의 턴이 넘어가지 않습니다.':'Skills also count as one ply. Cooldowns tick when your side plays again. Bonus actions and arena duels stay within the same full move.'}</p>
        <p>{translateUi("민주주의는 킹을 잡혀도 계속하며, 수송 중인 폰은 생존으로 셉니다. 승격한 폰은 폰 수에 포함하지 않습니다. 능력 대전은 반복·50수·기물 부족 자동 무승부를 사용하지 않습니다. AI는 능력의 합법성과 기물·상태 가치를 평가하는 실험 버전입니다.")}</p>
      </>}
    </dialog>
  </>;
}
