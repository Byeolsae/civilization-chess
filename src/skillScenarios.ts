import { AbilityGame } from './AbilityGame';
import { skills } from './draft';
import type { Square } from 'chess.js';

type Step = { text: string; run: (game: AbilityGame) => void };
export type SkillScenario = { game: AbilityGame; steps: Step[]; intro: string };
const none = { passive: 'pending', active: 'pending', piece: 'pending' };
function fen(pieces: Record<string, string>, turn = 'w') {
  const rows: string[] = [];
  for (let rank = 8; rank > 0; rank--) {
    let row = '', empty = 0;
    for (const file of 'abcdefgh') {
      const piece = pieces[file + rank];
      if (piece) { if (empty) row += empty; empty = 0; row += piece; } else empty++;
    }
    rows.push(row + (empty || ''));
  }
  return rows.join('/') + ` ${turn} - - 0 1`;
}
const move = (from: Square, to: Square, quiz?: boolean) => (game: AbilityGame) => game.perform({ kind: 'move', from, to, ...(quiz === undefined ? {} : { quiz }) });
const cast = (skill: string, to?: Square, direction?: number) => (game: AbilityGame) => {
  const action = game.actions().find(a => a.skill === skill && (!to || a.to === to) && (direction === undefined || a.direction === direction));
  if (!action) throw Error(`Missing legal demonstration action: ${skill} ${to}`);
  game.perform(action);
};
export function createSkillScenario(id: string): SkillScenario | null {
  const category = Object.values(skills).flatMap(c => Object.entries(c)).find(([, list]) => list.some(s => s.id === id && !s.pending))?.[0];
  if (!category) return null;
  const loadouts = { w: { ...none, [category]: id }, b: { ...none } };
  let pieces: Record<string, string> = { a1: 'K', h8: 'k', d4: 'P', d6: 'p' };
  let turn = 'w';
  let intro = '실제 규칙으로 진행되는 예시 대전입니다.';
  const steps: Step[] = [];
  const add = (text: string, run: Step['run']) => steps.push({ text, run });
  switch (id) {
    case 'geobukseon': pieces = { a1:'K', h7:'k', d4:'R', d5:'p', d6:'N', d8:'b' }; add('거북선이 d8까지 돌진해 d5의 폰을 제거하고 나이트와 비숍을 옆으로 밉니다.',cast(id,'d8')); break;
    case 'haetae': pieces = { a1:'K', h7:'k', d4:'N', d5:'P', e6:'p' }; add('해태가 아군 폰을 뛰어넘어 e6의 적 폰을 잡습니다.',move('d4','e6')); break;
    case 'hwacha': pieces = { a1:'K', h7:'k', d4:'B', g7:'p' }; add('화차가 대각선으로 이동해 g7의 적 폰을 잡습니다.',move('d4','g7')); break;
    case 'zeus': pieces = { a1:'K',h8:'k',d5:'r',e5:'p',e4:'P' }; add('번개가 전이되고 감전된 기물 주변에 전기가 남습니다.',cast(id,'d5')); break;
    case 'poseidon': pieces = { a1:'K',h8:'k',c5:'p',e5:'r' }; add('선택한 행에 파도가 지나가며 적을 오른쪽으로 밀어냅니다.',cast(id,'a5',0)); break;
    case 'hades': pieces = { a1:'K',h8:'k',c6:'p',d6:'n',e6:'b' }; add('죽은 적 셋을 봉인합니다. 이후 부활할 수 없습니다.',cast(id)); break;
    case 'osiris': pieces = { a1:'K',h8:'k',d3:'B' }; add('사망한 아군이 빈 칸에서 부활하고 그 턴에는 행동하지 못합니다.',cast(id,'d3')); break;
    case 'set': add('실제 사막 지형이 생성되고 영역 내 적의 이동을 제한합니다.',cast(id,'d5')); break;
    case 'anubis': pieces={a1:'K',h8:'k',d6:'r',g6:'n',d4:'P',d3:'P'}; intro='적 룩과 나이트를 지정합니다. 지정 이후 킬 수를 각각 셉니다.'; add('두 적 기물에 깃털과 심장의 심판 표식이 붙습니다.',cast(id)); add('룩이 첫 기물을 잡아 1/2킬이 됩니다. 나이트는 0/2킬 그대로입니다.',move('d6','d4')); add('상대 차례에도 심판 표식과 누적 킬 수가 유지됩니다.',move('a1','b1')); add('룩의 두 번째 킬이 성립한 뒤 저울이 기울며 룩도 심판으로 사망합니다.',move('d4','d3')); break;
    case 'alesia':
      pieces = {a1:'K', h8:'k', e4:'P', d6:'p'};
      add('실제 2×2 포위망이 생겨 적의 경계 통과를 막습니다.',cast(id,'d5'));
      add('흑 폰은 포위망 안에서 d6에서 d5로 이동할 수 있습니다.',move('d6','d5'));
      add('백은 포위망을 자유롭게 통과해 e5로 진입합니다.',move('e4','e5'));
      add('흑의 두 번째 턴이 끝나면 목책이 무너지고 포위가 풀립니다.',move('h8','g8'));
      break;
    case 'vesta':
      pieces={a1:'K', h7:'k', d4:'P', c3:'N', e3:'B', d7:'r'};
      add('아군 폰 하나를 선택해 성화를 줍니다.',cast(id,'d4'));
      add('적 룩이 폰을 잡으면 주변의 아군이 계승 후보가 됩니다.',move('d7','d4'));
      add('c3 나이트를 선택하면 성화가 옮겨붙습니다.',cast('vesta-heir','c3'));
      add('성화를 가진 나이트가 첫 수로 b5에 이동합니다.',move('c3','b5'));
      add('같은 나이트가 한 번 더 움직여 d4의 룩을 잡습니다.',move('b5','d4'));
      break;
    case 'pilum':
      pieces={a1:'K', h8:'k', d4:'P', d6:'r'};
      add('마르스의 창이 적 룩의 무기를 부숩니다. 이번 턴에는 d4의 폰을 잡을 수 없습니다.',cast(id,'d6'));
      add('룩은 빈칸 d5로 이동할 수 있습니다. 턴이 끝나면 검이 다시 합쳐집니다.',move('d6','d5'));
      break;
    case 'trojan': pieces={a1:'K',h8:'k',d4:'N',c3:'P'}; add('인접한 폰을 목마에 태웁니다.',cast(id,'c3')); add('상대가 한 수를 둡니다.',move('h8','g8')); add('목마에서 폰을 인접한 빈 칸에 내립니다.',cast('deploy','e5')); break;
    case 'minotaur': pieces={a1:'K',h8:'k',d4:'N',d5:'r',e4:'P'}; add('땅이 갈라지고 주변 기물이 뛰어오른 뒤 착지하며 기절합니다. 피아 모두 각자 3턴 기절하며, 내 5번째 턴에 재사용할 수 있습니다.',cast(id)); break;
    case 'cleopatra': pieces={a1:'K',h8:'k',c3:'Q',e5:'p'}; add('폰의 진영이 바뀌고 실제 하트 효과가 나타납니다.',cast(id,'e5')); break;
    case 'ballista': pieces={a1:'K',h8:'k',d3:'R',d4:'P',d6:'b'}; add('아군을 관통하는 실제 사격으로 적을 제거하고 재장전합니다.',cast(id,'d6')); break;
    case 'gladiator': pieces={a1:'K',h8:'k',c3:'B',f6:'r'}; add('두 기물이 본 보드에서 사라지고 실제 결투장으로 이동합니다.',cast(id,'f6')); add('결투장에서 가능한 첫 수를 둡니다.',g => { const a=g.actions()[0]; if(!a)throw Error('Missing duel move');g.perform(a); }); break;
    case 'sparta': pieces={a1:'K',h8:'k',d4:'P',d6:'r'};turn='b';add('첫 공격을 견디며 방패가 사라집니다.',move('d6','d4'));add('상대 차례를 진행합니다.',move('a1','b1'));add('방패가 없는 폰이 두 번째 공격에 잡힙니다.',move('d6','d4'));break;
    case 'mummy': pieces={a1:'K',h8:'k',d4:'P',d6:'r'};turn='b';add('미라가 잡힙니다. 사망 칸이 점유되어 바로 부활하지 못합니다.',move('d6','d4'));add('다음 부활 기회를 기다립니다.',move('a1','b1'));add('공격자가 떠나면 미라가 원래 칸에서 붕대를 벗고 부활합니다.',move('d4','e4'));break;
    case 'sphinx': pieces={a1:'K',h8:'k',d4:'N',d6:'r'};turn='b';intro='공격자가 구구단을 틀린 상황을 시연합니다.';add('오답으로 공격이 취소되고 실제 스핑크스 방어 효과가 나옵니다.',move('d6','d4',false));break;
    case 'praetorian':pieces={d4:'K',h8:'k',c4:'N',d6:'r'};turn='b';add('킹을 노린 공격을 근위병의 방패가 막습니다. 공격자와 킹은 제자리에 남고 방패만 깨집니다.',move('d6','d4'));add('공격자가 살아 있으므로 킹을 안전한 칸으로 피합니다.',move('d4','e4'));add('상대가 한 수를 둡니다.',move('h8','g8'));add('방패 없는 근위병은 폰처럼 앞으로 한 칸 움직입니다.',move('c4','c5'));break;
    case 'democracy':pieces={d4:'K',h8:'k',b2:'P',d6:'r'};turn='b';add('킹이 잡혀도 폰이 살아 있으므로 대전이 계속됩니다.',move('d6','d4'));break;
    case 'olympics':pieces={a1:'K',h8:'k',d3:'R',d6:'p'};intro='영광 두 개를 쌓은 룩으로 시작합니다.';add('세 번째 포획으로 실제 트로피가 채워지고 같은 기물에 추가 행동이 생깁니다.',move('d3','d6'));add('상대 턴 전에 같은 룩으로 한 번 더 움직입니다.',move('d6','e6'));break;
    case 'nile':pieces={a1:'K',h8:'k',d3:'P',d4:'p'};intro='앞이 막힌 폰도 강의 흐름을 따라 옆으로 움직일 수 있습니다.';add('폰이 좌우 빈칸으로 한 칸 이동하며 차례를 사용합니다.',move('d3','e3'));add('상대가 한 수를 둡니다.',move('h8','g8'));add('옆으로 이동한 폰은 다음 턴에 평소처럼 전진할 수 있습니다.',move('e3','e4'));break;
    case 'sandstorm':pieces={a1:'K',h8:'k',b2:'P',c2:'P',d2:'P',e2:'P',d6:'r'};intro='이집트 기물 네 개가 사망한 상황입니다. 상대 시점으로 보여줍니다.';add('턴이 넘어가며 실제 모래폭풍과 시야 제한이 발동합니다.',move('a1','b1'));break;
    case 'pyramid':loadouts.b.active='zeus';add('시작 배치로 중심 칸과 주변에 실제 축복 영역을 만듭니다.',g => g.placePassive('w',{square:'d4',axis:'row'}));add('배치를 마치고 백이 한 수를 둡니다.',move('a1','b1'));add('영역 안의 아군은 상태이상 면역을 얻습니다. 이 장면에서는 상대의 감전을 막습니다.',cast('zeus','d4'));break;
    case 'roads':pieces={a1:'K',h8:'k',c2:'R',c3:'P'};add('시작 전에 두 행을 도로로 지정합니다.',g=>g.placePassive('w',{square:'a4',axis:'row'}));add('룩이 아군 폰을 뛰어넘어 실제 도로 위에 착지합니다.',move('c2','c4'));break;
    case 'legion':pieces={a1:'K',h8:'k',c4:'P',d4:'P',e4:'P'};loadouts.b.active='zeus';turn='b';add('가운데 폰이 군단 방어를 한 번 써서 감전과 전이를 막습니다. 양옆 폰의 방어는 남습니다.',cast('zeus','d4'));break;
    case 'twelve-tables':pieces={a1:'K',h8:'k',d6:'n'};turn='b';loadouts.b.piece='minotaur';intro='대전 시작 전 12개의 법 슬롯에서 하나를 선택합니다. 현재 세 가지 법을 사용할 수 있습니다.';add('군율법 카드를 선택합니다. 선택한 법을 확인한 뒤 확정합니다.',()=>{});add('군율법을 선택하면 상대 기물 스킬의 쿨타임이 1턴 늘어납니다.',g=>g.placePassive('w',{law:'military-code'}));add('상대 미노타우르스의 쿨타임이 5턴에서 6턴으로 늘어납니다.',cast('minotaur'));break;
    case 'philosophy':pieces={a1:'K',h8:'k',d4:'P',d6:'r',f3:'N'};turn='b';loadouts.w.piece='minotaur';intro='스킬 재사용을 기다리는 나이트로 반격합니다.';add('아군 폰을 잡은 적 룩에 질문 표식이 붙습니다.',move('d6','d4'));add('바로 다음 내 턴에 나이트로 되잡으면 남은 스킬 쿨타임이 1턴 줄어듭니다.',move('f3','d4'));break;
  }
  const game = new AbilityGame(loadouts, fen(pieces,turn));
  if (id === 'hades' || id === 'osiris' || id === 'sandstorm') {
    const owner = id === 'hades' ? 'b' : 'w';
    for (const unit of game.units()) if(unit.owner===owner && unit.type!=='k')unit.square=null;
    game.restore(game.snapshot());
  }
  if (id === 'philosophy') game.unit('f3')!.cooldownUntil=4;
  if (id === 'olympics') game.unit('d3')!.glory=2;
  if (id === 'pyramid' || id === 'roads' || id === 'twelve-tables') game.beginPlacement();
  return {game,steps,intro};
}

// Rebuild the complete state (including placements, deaths and skill stacks),
// since one demonstration chapter may contain multiple game actions.
export function skillScenarioAtStep(id:string,step:number):SkillScenario|null {
  const scenario=createSkillScenario(id);
  if(!scenario)return null;
  for(let i=0;i<Math.min(Math.max(0,Math.floor(step)),scenario.steps.length);i++) scenario.steps[i].run(scenario.game);
  return scenario;
}
