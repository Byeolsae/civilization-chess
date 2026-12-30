import TerrainPlacement, { TerrainOutline } from './TerrainPlacement';
import { turnLabel } from './turnNotation';
import {useBoardMarks,MatchClock} from './BoardTools';
import {positionScore} from './positionScore';
import { finishedMatch, saveRecord } from './matchArchive';
import { LiveAnalysis } from './liveAnalysis';
import { PracticeContext, practiceMatch, openings, type Practice } from './SkillPractice';
import MatchTools from './MatchTools';
import PlayerSkills, { SpectatorSkills } from './PlayerSkills';
import FullscreenButton from './FullscreenButton';
import VersusScene, { MATCH_ENTRY_MS } from './VersusScene';
import { romanLaws } from './romanLaws';
import LawSelection from './LawSelection';
import { greekActionDuration, BALLISTA_EFFECT_MS, MARS_RESTORE_MS } from './skillTiming';
import { translateUi, useLocale } from './i18n';
import LanguageSwitch from './LanguageSwitch';
import MatchHistory from './MatchHistory';
import BoardTerrain from './BoardTerrain';
import GameAnalysis from './GameAnalysis';
import MatchReview from './MatchReview';
import { BoardCooldown } from './CooldownBadge';
import VictoryScene from './VictoryScene';
import EvaluationBar from './EvaluationBar';
import { useOnlineRoom } from './useOnlineRoom';
import { OnlineLobby, OnlineBanner, OnlineQuiz, OnlineWaitingRoom } from './OnlineLobby';
import { completeDraft, skills } from './draft';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type PointerEvent as ReactPointerEvent } from 'react';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { ArrowRight, ArrowLeftRight, Crown, RotateCcw, Swords, X } from 'lucide-react';
import SkillDial from './SkillDial';
import { civilizations, colorNames, decodeMatch, encodeMatch, agreedDraw, gameStatus, legalMoves, opposite, pieceNames, playMove, STORAGE_KEY, type Civilization, type Players, type Promotion } from './game';

import Draft from './DraftScreen';
import { DRAFT_KEY, restoreDraft, type Loadouts } from './draft';
import HomeScreen from './HomeScreen';
import { aiDifficulty, isAiSide, defaultSettings, localSettings, isMatchSettings, SETUP_KEY, difficultyNames, difficultyEnglish, type MatchSettings } from './matchSettings';
import { canUndoTurn, undoTurn } from './aiMatch';
import { useAiTurn } from './useAiTurn';
import { useMoveAnimation } from './useMoveAnimation';
import MatchAtmosphere from './MatchAtmosphere';
import { opponentCivilization } from './civilizationMedia';
import './boardThemes.css';
import './matchLayout.css';
import { AbilityGame, highlightsSquare, type AbilityAction } from './AbilityGame';
import { AbilityPanel, SphinxChallenge } from './AbilityPanel';
import { useActiveTargeting } from './useActiveTargeting';
import { ActiveButton, ActiveGuide } from './ActiveToolbar';
import { PieceSkillGuide, PieceSkillButtons } from './PieceSkillGuide';
import { pieceSkillInfo } from './pieceSkills';
import SkillEffects from './SkillEffects';
import { PieceStatusEffects, Sandstorm } from './StatusEffects';
import { squareAtPoint } from './boardPointer';
import Piece from './Piece';
import CivilizationIcon, { hasCivilizationIcon } from './CivilizationIcon';

type DragSession = { pointerId: number; from: Square; type: PieceSymbol; color: Color; startX: number; startY: number; size: number; active: boolean; targets: Square[] };
type DragVisual = { from: Square; type: PieceSymbol; color: Color; x: number; y: number; size: number; over: Square | null };

const getCivilization = (id: Civilization) => civilizations.find(c => c.id === id)!;

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="modal" onCancel={onClose} aria-labelledby="modal-title">
    <div className="modal-heading"><h2 id="modal-title">{translateUi(title)}</h2><button className="icon-button" onClick={onClose} aria-label={translateUi("닫기")}><X size={20} /></button></div>
    {translateUi(children)}
  </dialog>;
}

export default function App() {
  const online = useOnlineRoom();
  const [practice, setPractice] = useState<Practice | null>(null);
  const [round, setRound] = useState(0);
  return <PracticeContext.Provider value={{active: !!practice, start: setPractice}}>
    <div style={{display: practice ? 'none' : 'contents'}}>
      <GameSession online={online}/>
    </div>
    {practice && <GameSession key={round} online={online}
      practice={practice} onReset={() => setRound(n => n + 1)} onExit={() => setPractice(null)}/>}
  </PracticeContext.Provider>;
}

function GameSession({online,practice,onReset,onExit}: {
  online: ReturnType<typeof useOnlineRoom>;
  practice?: Practice;
  onReset?: () => void;
  onExit?: () => void;
}) {
  const ko = useLocale() === 'ko';
  const [onlineRequested] = useState(() => !practice && (!!online.session || new URL(location.href).searchParams.has('room')));
  const [draftCivilization,setDraftCivilization]=useState<Civilization|null>(null);
  const [home, setHome] = useState(!practice && !onlineRequested);
  const onlineApplied = useRef('');
  const onlineRound = useRef('');
  const [restored] = useState(() => { if (practice) return practiceMatch(practice); try { return onlineRequested ? null : decodeMatch(localStorage.getItem(STORAGE_KEY)); } catch { return null; } });
  const [preparation] = useState(() => {
    if (practice) return null;
    try {
      const saved = JSON.parse(localStorage.getItem(SETUP_KEY) ?? 'null');
      if (isMatchSettings(saved)) return saved;
      if (restoreDraft(localStorage.getItem(DRAFT_KEY)).length) return localSettings;
    } catch { /* A fresh setup works without storage. */ }
    return null;
  });
  const [settings, setSettings] = useState<MatchSettings>(onlineRequested ? {...defaultSettings,mode:'online',humanColor:online.session?.color??'w'} : restored?.settings ?? preparation ?? defaultSettings);
  const [setupReady, setSetupReady] = useState(onlineRequested || !!restored || !!preparation);
  const [game, setGame] = useState(() => restored?.game ?? new Chess());
  const archiveId = useMemo(() => (game === restored?.game && 'archiveId' in restored && typeof restored.archiveId === 'string')
    ? restored.archiveId : 'local-' + (crypto.randomUUID?.() ?? Date.now()+'-'+Math.random()), [game, restored]);
  const [archiveError, setArchiveError] = useState(false);
  const archived = useRef<string | null>(null);
  const [players, setPlayers] = useState<Players>(() => restored?.players ?? { w: 'greece', b: 'egypt' });
  const [loadouts, setLoadouts] = useState<Loadouts | null>(restored?.loadouts ?? null);
  const [entering,setEntering]=useState(false);
  useEffect(()=>{if(!entering)return;const timer=setTimeout(()=>setEntering(false),MATCH_ENTRY_MS);return()=>clearTimeout(timer);},[entering]);
  const [started, setStarted] = useState(!!restored);
  const [rematchPicks,setRematchPicks] = useState<string[] | undefined>();
  const [resigned, setResigned] = useState<Color | null>(restored?.resigned ?? null);
  const [analyzing, setAnalyzing] = useState(false);
  const [reviewPly, setReviewPly] = useState<number | null>(null);
  const [illegalAttempts, setIllegalAttempts] = useState(0);
  const [revision, setRevision] = useState(0);
  const [manualSelection, setSelected] = useState<Square | null>(null);
  const [pieceMode, setPieceMode] = useState('');
  const [pieceCargo, setPieceCargo] = useState('');
  const [flipped, setFlipped] = useState(onlineRequested ? online.session?.color === 'b' : restored?.settings.mode === 'spectate' ? false : restored?.settings.mode === 'ai' ? restored.settings.humanColor === 'b' : restored?.game.turn() === 'b');
  const [promotion, setPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [quiz, setQuiz] = useState<AbilityAction | null>(null);
  const [, refreshClock] = useState(0);
  const [confirm, setConfirm] = useState<'new' | 'resign' | null>(null);
  const [storageError, setStorageError] = useState(false);
  const historyRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const skipAnimationFen = useRef<string | null>(null);
  useMoveAnimation(boardRef, game, flipped, skipAnimationFen);
  const dragRef = useRef<DragSession | null>(null);
  const suppressClick = useRef(false);
  const [dragVisual, setDragVisual] = useState<DragVisual | null>(null);
  const placementOwner = game instanceof AbilityGame ? game.placementOwner() : undefined;
  const choosingLaw = !!placementOwner && game instanceof AbilityGame && game.loadouts[placementOwner].passive === "twelve-tables";
  const [lawHidden,setLawHidden] = useState(false);
  const [placementHover, setPlacementHover] = useState<Square | null>(null);
  const [placementSquare, setPlacementSquare] = useState<Square | null>(null);
  const [placementAxis, setPlacementAxis] = useState<'row' | 'column'>('row');
  const watching = settings.mode === 'spectate';
  const [paused, setPaused] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const suspended = watching && (inspecting || paused || reviewPly !== null || !!confirm);
  const difficulty = aiDifficulty(settings, game.turn());
  const rankName = (color: Color) => (ko ? difficultyNames : difficultyEnglish)[aiDifficulty(settings,color)];
  const placementHuman = !watching && reviewPly === null && !entering && !!placementOwner && (settings.mode === 'local' || placementOwner === settings.humanColor) && (settings.mode !== 'online' || (online.connected && !online.busy));
  const canPlace = placementHuman && !choosingLaw && !confirm;
  const placementTarget = canPlace ? placementSquare ?? placementHover : null;
  const placementArea = game instanceof AbilityGame && placementOwner && placementTarget
    ? game.placementSquares(placementOwner, {square:placementTarget,axis:placementAxis}) : [];
  useEffect(() => { setLawHidden(false); setPlacementHover(null); setPlacementSquare(null); setPlacementAxis('row'); }, [game, placementOwner]);
  useEffect(() => {
    if (home || entering || !(game instanceof AbilityGame) || !placementOwner || suspended || !isAiSide(settings,placementOwner)) return;
    const timer = setTimeout(() => {
      game.placePassive(placementOwner, game.loadouts[placementOwner].passive === 'twelve-tables' ? {law:romanLaws[Math.floor(Math.random()*romanLaws.length)].id} : {square:placementOwner === 'w' ? 'd2' : game.loadouts.b.passive === 'roads' ? 'd6' : 'd7',axis:'row'});
      setRevision(value => value + 1);
    }, 650);
    return () => clearTimeout(timer);
  }, [home, entering, game, placementOwner, settings, suspended]);
  useEffect(() => {
    if (practice || !online.session) return;
    setSettings({...defaultSettings,mode:'online',humanColor:online.session.color});
    setSetupReady(true);setFlipped(online.session.color === 'b');
  }, [online.session]);
  useEffect(() => {
    const room=online.room;if (practice || !online.session || !room) return;
    const key=room.id+':'+room.revision+':'+room.variant?.actions.length;
    const roundKey=room.id+':'+(room.round??0);
    const newRound=onlineRound.current!==roundKey;
    if(newRound){
      setQueued(null);setDraw(null);
      onlineRound.current=roundKey;
      setConfirm(null);setResigned(null);setReviewPly(null);setSelected(null);setPromotion(null);setQuiz(null);
      setPieceMode('');setPieceCargo('');setPlacementHover(null);setPlacementSquare(null);
      dragRef.current=null;setDragVisual(null);activeTarget.cancel();
      setFlipped(online.session.color==='b');
      if(!room.variant){setStarted(false);setLoadouts(null);setGame(new Chess());}
    }

    if(game instanceof AbilityGame && game.state.duel && room.variant?.duelMs!==undefined) game.state.duel.remainingMs=room.variant.duelMs;
    if(room.variant?.clocks && (room.variant.clocks.w===0 || room.variant.clocks.b===0)){setPromotion(null);setConfirm(null);}
    if (room.joined && room.variant && onlineApplied.current !== key) {
      const complete=completeDraft(room.picks);if(!complete)return;
      if(!newRound && game instanceof AbilityGame && started && JSON.stringify(game.loadouts)===JSON.stringify(room.variant.loadouts)) game.acceptOnlineSave(room.variant);
      else setGame(AbilityGame.restoreSave(room.variant));
      setSettings({...defaultSettings,mode:"online",humanColor:online.session.color,rules:room.rules});
      setPlayers(complete.players);setLoadouts(complete.loadouts);setStarted(true);setResigned(room.resigned);
      setSelected(null);setPromotion(null);setRevision(value=>value+1);onlineApplied.current=key;
    } else if (room.variant?.clocks && game instanceof AbilityGame) {
      game.state.clocks={...room.variant.clocks};
      refreshClock(value=>value+1);
      game.state.timedOut=room.variant.clocks.w===0?'w':room.variant.clocks.b===0?'b':null;
    }
  }, [online.room,online.session]);
  // Interpolate the displayed clock only. The server decides the outcome.
  useEffect(()=>{
    if(settings.mode!=='online'||!(game instanceof AbilityGame)||!game.state.duel||online.room?.variant?.duelMs===undefined)return;
    const duel=game.state.duel, opens=performance.now()+(online.room.variant.duelEntryMs??0);
    const deadline=opens+online.room.variant.duelMs;
    const timer=setInterval(()=>{
      const now=performance.now();
      duel.entryMs=Math.max(0,opens-now);
      duel.remainingMs=Math.max(1,deadline-Math.max(opens,now));
    },50);
    return ()=>clearInterval(timer);
  },[online.room,game,settings.mode]);
  const [draw,setDraw]=useState<'offer'|'rejected'|null>(null);
  const onlineOffer=settings.mode==='online'?online.room?.drawOffer:null;
  const incoming=onlineOffer && onlineOffer!==settings.humanColor;
  function answerDraw(accept:boolean){
    setDraw(null);
    if(settings.mode==='online'){
      void online.send(onlineOffer?{kind:'draw-answer',accept}:{kind:'draw'});
    }else if(accept){
      if(settings.mode==='ai' && (game.history().length<12 || positionScore(game,settings.humanColor)<-30)){
        setDraw('rejected');return;
      }
      if(game instanceof AbilityGame && game.syncClock?.())return;
      ai.cancel(); Object.assign(game,{agreedDraw:true});
      setRevision(n=>n+1);
    }
  }
  const status = gameStatus(game, resigned);
  const aiTurn = !placementOwner && started && isAiSide(settings,game.turn()) && !status.over;
  const humanTurn = reviewPly === null && !entering && !placementOwner && started && !status.over && !aiTurn && !quiz && (settings.mode !== 'online' || (!!online.room && online.connected && !online.busy && game.turn() === settings.humanColor && !online.room.quiz));
  const resigningColor = settings.mode !== 'local' ? settings.humanColor : game.turn();
  const ai = useAiTurn(game, revision, aiTurn && !suspended && !confirm && !home && !entering, difficulty, setRevision);
  const modeLabel = watching ? 'AI vs AI' : practice ? (ko ? '연습 · 양쪽 직접 조작' : 'Practice · Both sides') : settings.mode === 'online' ? '온라인 PvP' : settings.mode === 'ai' ? `AI 대전 · ${(ko ? difficultyNames : difficultyEnglish)[settings.difficulty]}` : '로컬 2인 대전';
  const activeOwner = watching || settings.mode === 'local' ? placementOwner ?? game.turn() : settings.humanColor;
  const placementCard = placementOwner && game instanceof AbilityGame
    ? skills[players[placementOwner]].passive.find(card=>card.id===game.loadouts[placementOwner].passive)
    : undefined;
  const activeTarget = useActiveTargeting(game, humanTurn && !confirm && !promotion && !(game instanceof AbilityGame && game.state.duel), revision, flipped, activeOwner, performAbility);

  const flameChoices = humanTurn && game instanceof AbilityGame ? game.flameChoices : [];
  const flameBonus = humanTurn && game instanceof AbilityGame && game.state.vestaBonus ? game.state.pieces[game.state.vestaBonus].square : null;
  const endFlameTurn = flameBonus && game instanceof AbilityGame ? game.actions().find(a=>a.kind==='pass') : undefined;
  const selected = flameBonus ?? manualSelection;
  const pieceInfo = game instanceof AbilityGame && selected ? pieceSkillInfo(game, selected) : null;
  const pieceActions = humanTurn && !confirm && !promotion && !activeTarget.armed ? pieceInfo?.actions ?? [] : [];
  const pieceTargets = new Set(pieceActions.filter(a => !pieceMode || (a.skill === pieceMode && (pieceMode !== 'deploy' || a.id === pieceCargo))).map(a => a.to));
  const pieceArea = pieceMode === 'minotaur' ? pieceInfo?.area ?? [] : [];
  const moves = selected && humanTurn && !activeTarget.armed && !pieceMode ? legalMoves(game, selected) : [];
  useEffect(() => { setPieceMode(''); setPieceCargo(''); }, [selected, revision, game, flipped, humanTurn, confirm, promotion, activeTarget.armed]);
  useEffect(() => {
    const cancel = (e: KeyboardEvent) => { if (e.key === 'Escape') { setPieceMode(''); setPieceCargo(''); } };
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, []);
  const history = game.history({ verbose: true });
  const [queued,setQueued]=useState<{from:Square;to?:Square;id?:string}|null>(null);
  const cancelQueue=useCallback(()=>setQueued(null),[]);
  const marks=useBoardMarks(game,history.length,flipped,cancelQueue);
  const queueing=(settings.mode==='ai'||(settings.mode==='online'&&online.connected&&!online.busy))
    && !status.over && !entering && !placementOwner && !confirm && !home && reviewPly===null && started
    && game.turn()!==settings.humanColor && !(game instanceof AbilityGame && game.state.duel);
  const pieceId=(from:Square)=>game instanceof AbilityGame?game.unit(from)?.id:game.get(from)?.type;
  useEffect(()=>{cancelQueue();setDraw(null);},[game,status.over,reviewPly,home,confirm]);
  useEffect(()=>{
    if(!queued || !humanTurn || confirm || home || promotion || incoming)return;
    cancelQueue();
    if(queued.to && pieceId(queued.from)===queued.id && game.get(queued.from)?.color===settings.humanColor
      && legalMoves(game,queued.from).some(m=>m.to===queued.to))requestMove(queued.from,queued.to);
  },[queued,humanTurn,confirm,home,promotion,incoming,revision,online.room?.rematch]);
  const lastMove = history.at(-1);
  const analysis = useMemo(() => new LiveAnalysis(game), [game]);
  useEffect(() => () => analysis.stop(), [analysis]);
  useEffect(() => {
    if (!practice && started && !home) analysis.sync(history);
  }, [analysis, revision, started, home, practice, history.length]);
  useEffect(() => {
    if (practice || !started) return;
    const id = settings.mode === 'online' ? 'online-' + onlineRound.current : archiveId;
    if (status.over && archived.current !== id) {
      archived.current = id;
      setArchiveError(false);
      void saveRecord(id, finishedMatch(id,game,players,resigned,loadouts,settings)).catch(()=>setArchiveError(true));
    } else if (!status.over && archived.current === id) {
      // Undoing a resignation or the final move reopens this same match.
      archived.current = null;
      void saveRecord(id,null).catch(()=>setArchiveError(true));
    }
  }, [game, archiveId, started, practice, status.over, players, loadouts, resigned, settings]);
  const analyze = !practice && status.over && history.length ? () => setAnalyzing(true) : undefined;
  useEffect(() => { setAnalyzing(false); }, [game, status.over]);
  const turn = game.turn();
  const sieges = game instanceof AbilityGame ? game.state.zones.filter(z=>z.kind==='siege').length : 0;
  const disarmed = game instanceof AbilityGame && game.units().some(p=>p.square && p.effects.disarm!==undefined);
  const autoFlipPrevious = useRef({ game, count: history.length, sieges, disarmed });
  useEffect(() => {
    const previous = autoFlipPrevious.current;
    autoFlipPrevious.current = { game, count: history.length, sieges, disarmed };
    if (!started || settings.mode !== 'local' || status.over) return;
    // Finish the move/skill effect before handing the board to the next player.
    const newAction = previous.game === game && history.length > previous.count;
    const action = newAction && game instanceof AbilityGame ? JSON.parse(game.history().at(-1)!) as AbilityAction : undefined;
    const blockedRoyalAttack=action?.kind==='move' && game instanceof AbilityGame && game.unit(action.to)?.type==='k' && !!game.unit(action.from);
    const greekDelay=newAction && game instanceof AbilityGame ? greekActionDuration(game,history.length-1) : 0;
    const delay = newAction ? blockedRoyalAttack ? 1800 : greekDelay ? greekDelay : action?.skill === 'ballista' ? BALLISTA_EFFECT_MS + 120 : lastMove?.flags.includes('s') ? 1300 : game instanceof AbilityGame && game.state.vesta?.[game.turn()]?.count && lastMove?.san.includes('성화 계승') ? 990 : previous.disarmed && !disarmed ? MARS_RESTORE_MS : previous.sieges > sieges ? 650 : lastMove?.promotion ? 760 : lastMove?.captured ? 460 : 360 : 0;
    const timer = setTimeout(() => {
      dragRef.current = null; setDragVisual(null); setSelected(null);
      setFlipped((placementOwner ?? turn) === 'b');
    }, delay);
    return () => clearTimeout(timer);
  }, [game, turn, history.length, started, settings.mode, status.over, placementOwner, sieges, disarmed]);
  const ranks = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const files = (flipped ? 'hgfedcba' : 'abcdefgh').split('');
  const topColor: Color = flipped ? 'w' : 'b';
  const bottomColor = opposite(topColor);

  const inDuel = game instanceof AbilityGame && !!game.state.duel;
  useEffect(() => {
    if (home || entering || suspended || placementOwner || !started || status.over || !(game instanceof AbilityGame) || (!game.state.clocks && !inDuel)) return;
    if(settings.mode==="online")return; // Only server snapshots can flag an online player.
    let last = performance.now();
    game.syncClock = () => {
      const now = performance.now(); const ended = game.tick(now - last); last = now;
      if (ended) { ai.cancel(); setQuiz(null); setConfirm(null); setPromotion(null); setRevision(value => value + 1); }
      return ended;
    };
    let savedAt = last;
    const timer = setInterval(() => {
      game.syncClock?.();
      if (inDuel && last-savedAt < 250) return;
      savedAt=last;
      refreshClock(value=>value+1);
      try { if (!practice) localStorage.setItem(STORAGE_KEY, encodeMatch(game, players, resigned, loadouts, settings, archiveId)); } catch { /* Main save reports errors. */ }
    }, inDuel ? 25 : 250);
    return () => {clearInterval(timer);game.syncClock=undefined;};
  }, [home, entering, game, started, status.over, players, resigned, loadouts, settings, placementOwner, suspended, inDuel]);

  function performAbility(action: AbilityAction) {
    if (settings.mode === 'online') { if (humanTurn && !confirm) {void online.send({kind:'action',action});setSelected(null);} return; }
    if (!(game instanceof AbilityGame) || status.over || aiTurn || confirm) return;
    if (action.quiz === undefined && action.skill === 'ballista' && game.needsQuiz(action.from, action.to)) { setQuiz(action); return; }
    try { game.perform(action); setSelected(null); setPromotion(null); setQuiz(null); setRevision(value => value + 1); }
    catch { setQuiz(null); }
  }

  useEffect(() => {
    try {
      if (practice || settings.mode === 'online') return;
      if (started) localStorage.setItem(STORAGE_KEY, encodeMatch(game, players, resigned, loadouts, settings, archiveId));
      else localStorage.removeItem(STORAGE_KEY);
      setStorageError(false);
    } catch { setStorageError(true); }
  }, [game, players, resigned, revision, started, loadouts, settings]);

  useEffect(() => { if(reviewPly===null)historyRef.current?.scrollTo({ top: historyRef.current.scrollHeight, behavior: 'smooth' }); }, [revision]);

  useEffect(() => {
    function cancel() {
      if (dragRef.current?.active) suppressClick.current = true;
      dragRef.current = null;
      setDragVisual(null);
    }
    function keydown(event: KeyboardEvent) { if (event.key === 'Escape') cancel(); }
    window.addEventListener('blur', cancel);
    window.addEventListener('keydown', keydown);
    return () => { window.removeEventListener('blur', cancel); window.removeEventListener('keydown', keydown); };
  }, []);

  function commit(from: Square, to: Square, choice?: Promotion) {
    if (!humanTurn) return;
    if (settings.mode === 'online' && game instanceof AbilityGame) {
      const action=game.actions().find(a=>a.kind==='move'&&a.from===from&&a.to===to&&(!choice||a.promotion===choice));
      if(action)void online.send({kind:'action',action});setSelected(null);setPromotion(null);return;
    }
    if (game instanceof AbilityGame && game.needsQuiz(from, to)) {
      setQuiz({ kind: 'move', from, to, ...(choice ? { promotion: choice } : {}) }); return;
    }
    if (playMove(game, from, to, choice)) {
      setSelected(null);
      setPromotion(null);
      setRevision(value => value + 1);
    }
  }

  function requestMove(from: Square, to: Square) {
    if (!humanTurn || promotion || confirm) return false;
    const options = legalMoves(game, from).filter(move => move.to === to);
    if (!options.length) {
      if (game.get(to)?.color !== game.turn()) setIllegalAttempts(count => count + 1);
      return false;
    }
    if (options.some(move => move.promotion)) setPromotion({ from, to });
    else commit(from, to);
    return true;
  }

  function selectSquare(square: Square) {
    if(queueing){
      if(game.get(square)?.color===settings.humanColor){
        setQueued(queued?.from===square?null:{from:square,id:pieceId(square)});
      }else if(queued)setQueued({...queued,to:square});
      return;
    }
    if (placementOwner) { if (canPlace) { setPlacementHover(null); setPlacementSquare(square); } return; }
    if (!humanTurn || promotion || confirm) return;
    if (flameChoices.length) {
      const choice = flameChoices.find(a=>a.to===square);
      if (choice) performAbility(choice);
      return;
    }
    if (activeTarget.armed) { activeTarget.select(square); return; }
    if (pieceMode) {
      const action = pieceActions.find(a => a.skill === pieceMode && a.to === square && (pieceMode !== 'deploy' || a.id === pieceCargo));
      if (action) { setPieceMode(''); setPieceCargo(''); performAbility(action); }
      return;
    }
    if (selected === square) { setSelected(null); return; }
    if (selected && requestMove(selected, square)) return;
    const piece = game.get(square);
    setSelected(piece?.color === game.turn() ? square : null);
  }

  function beginDrag(event: ReactPointerEvent<HTMLButtonElement>, from: Square) {
    if (flameChoices.length || (flameBonus && from!==flameBonus)) { suppressClick.current = false; return; }
    if (activeTarget.armed) { suppressClick.current = true; activeTarget.down(event, from); return; }
    if (pieceMode) { suppressClick.current = false; return; }
    if (!event.isPrimary || dragRef.current) return;
    suppressClick.current = false;
    if (event.button !== 0 || (!humanTurn&&!queueing) || promotion || confirm) return;
    const piece = game.get(from);
    if (!piece || piece.color !== (queueing?settings.humanColor:game.turn())) return;
    dragRef.current = { pointerId: event.pointerId, from, type: piece.type, color: piece.color, startX: event.clientX, startY: event.clientY, size: event.currentTarget.getBoundingClientRect().width, active: false, targets: queueing?[]:legalMoves(game, from).map(move => move.to) };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (activeTarget.armed) { activeTarget.move(event); return; }
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!drag.active && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 6) return;
    event.preventDefault();
    if (!drag.active) { drag.active = true; if(!queueing)setSelected(drag.from); }
    const bounds = boardRef.current?.getBoundingClientRect();
    const target = bounds ? squareAtPoint(event.clientX, event.clientY, bounds, flipped) : null;
    setDragVisual({ from: drag.from, type: drag.type, color: drag.color, size: drag.size, x: event.clientX, y: event.clientY, over: target && drag.targets.includes(target) ? target : null });
  }

  function endDrag(event: ReactPointerEvent<HTMLButtonElement>, cancelled = false) {
    if (activeTarget.armed) { activeTarget.up(event, cancelled); return; }
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragVisual(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!drag.active) return; // A tap still follows the existing click-to-move path.
    suppressClick.current = true;
    const bounds = boardRef.current?.getBoundingClientRect();
    const target = !cancelled && bounds ? squareAtPoint(event.clientX, event.clientY, bounds, flipped) : null;
    if (target && target !== drag.from) {
      if(queueing){setQueued({from:drag.from,to:target,id:pieceId(drag.from)});return;}
      const before = game.fen();
      requestMove(drag.from, target);
      // A dragged piece is already at its destination; don't replay its travel.
      if (game.fen() !== before) skipAnimationFen.current = game.fen();
    }
  }

  function reset() {
    setPaused(false); setInspecting(false);
    if (online.session) online.leave(); onlineApplied.current='';
    ai.cancel(); setSetupReady(false); setFlipped(false); dragRef.current = null; setDragVisual(null);
    setGame(new Chess()); setStarted(false); setResigned(null); setSelected(null);
    setRematchPicks(undefined); setReviewPly(null); setPieceMode(''); setPieceCargo(''); activeTarget.cancel();
    setPlacementHover(null); setPlacementSquare(null);
    setPromotion(null); setQuiz(null); setConfirm(null); setRevision(0); setLoadouts(null);
    try { localStorage.removeItem(DRAFT_KEY); localStorage.removeItem(DRAFT_KEY+".bans"); localStorage.removeItem(SETUP_KEY); } catch { /* Draft handles save failures. */ }
  }

  function rematch(keepSkills: boolean) {
    if (settings.mode === 'online') { void online.send({kind:'rematch',mode:keepSkills?'loadouts':'civilizations'}).then(ok=>{if(ok)setConfirm(null);}); return; }
    const previousLoadouts=loadouts;
    reset();
    setSetupReady(true);
    try { localStorage.setItem(SETUP_KEY,JSON.stringify(settings)); } catch { setStorageError(true); }
    if (keepSkills && previousLoadouts) {
      setLoadouts(previousLoadouts);
      setGame(settings.rules?.minutes || Object.values(previousLoadouts).some(l=>Object.values(l).some(id=>id!=='pending')) ? new AbilityGame(previousLoadouts,undefined,settings.rules).beginPlacement() : new Chess());
      setFlipped(settings.mode==='ai' && settings.humanColor==='b');
      setStarted(true);
    } else {
      setRematchPicks([players.w,players.b]);
    }
  }

  function undo() {
    if (settings.mode === 'online') return;
    ai.cancel(); dragRef.current = null; setDragVisual(null);
    cancelQueue();
    if (agreedDraw(game)) Object.assign(game,{agreedDraw:false});
    else if (resigned) setResigned(null);
    else undoTurn(game, settings);
    setSelected(null); setPromotion(null); setQuiz(null); setRevision(value => value + 1);
  }

  function clearPlacement() {
    setPlacementHover(null);
    setPlacementSquare(null);
  }
  function focusPlacement() {
    if (placementSquare) return clearPlacement();
    const start = placementOwner==='w' ? 'd2' : 'd7';
    boardRef.current?.querySelector<HTMLButtonElement>('[data-square='+start+']')?.focus();
    setPlacementHover(start);
  }
  function confirmPlacement() {
    if (!(game instanceof AbilityGame) || !placementOwner || !placementSquare || !canPlace) return;
    const placement={square:placementSquare,axis:placementAxis};
    if(settings.mode==='online')void online.send({kind:'place',placement});
    else {game.placePassive(placementOwner,placement);setRevision(value=>value+1);}
  }
  async function leaveOnline() {
    if (online.connected && online.room?.joined && online.room.variant && !online.room.resigned && !status.over) {if(!await online.send({kind:'resign'}))return;}
    reset();
  }
  function playerBar(color: Color) {
    const civ = getCivilization(players[color]);
    const ordinaryGraves = game instanceof AbilityGame ? game.graves(opposite(color)).filter(p=>!p.sealed) : [];
    const sealedGraves = game instanceof AbilityGame ? game.graves(opposite(color)).filter(p=>p.sealed) : [];
    const captured = game instanceof AbilityGame ? ordinaryGraves.map(piece => piece.type) : history.filter(move => move.color === color && move.captured).map(move => move.captured!);
    return <div className={`player-bar ${started && !status.over && (placementOwner ?? game.turn()) === color ? 'current-player' : ''}`}>
      {translateUi(hasCivilizationIcon(players[color]) && <div className={`player-avatar ${color}`}><CivilizationIcon civilization={players[color]} color={color} size={36} /></div>)}
      <div className="player-identity"><strong>{translateUi(civ.name)}{translateUi(settings.mode !== 'local' && <small className="opponent-label">{translateUi(watching ? 'AI · '+rankName(color) : color === settings.humanColor ? '나' : settings.mode === 'online' ? '상대' : 'AI')}</small>)}</strong><span>{translateUi(placementOwner ? placementOwner === color ? '시작 준비 중' : '상대 준비를 기다리는 중' : started ? (game.turn() === color && !status.over ? (settings.mode === 'online' && color !== settings.humanColor ? '상대의 차례' : suspended ? (ko?'관전 일시정지':'Paused') : isAiSide(settings,color) ? ai.error ? 'AI 계산 중단' : 'AI가 생각하는 중…' : '당신의 차례') : status.over ? '대전 종료' : '상대의 수를 기다리는 중') : '문명 선택 중')}</span></div>
      <span className={`color-chip ${color}`}>{translateUi(colorNames[color])}</span>
      <div className="player-details">
        {game instanceof AbilityGame && <PlayerSkills game={game} color={color} civilization={players[color]} name={civ.name} />}
        {game instanceof AbilityGame && game.state.clocks && <MatchClock ms={game.state.clocks[color]}/>}
        <div className="captured" data-side={opposite(color)} aria-label={translateUi(`${colorNames[color]}이 잡은 기물: ${captured.map(p => pieceNames[p]).join(', ') || '없음'}`)}>
          {captured.length>0&&<b aria-hidden="true">{captured.length}</b>}
          {translateUi(captured.map((type, index) => <Piece key={index} type={type} color={opposite(color)} civilization={players[opposite(color)]} revived={game instanceof AbilityGame ? ordinaryGraves[index]?.revived : undefined} lives={game instanceof AbilityGame ? ordinaryGraves[index]?.lives : undefined} skill={game instanceof AbilityGame ? game.loadouts[opposite(color)].piece : undefined} small />))}
        </div>
        {sealedGraves.length>0&&<div className="hades-vault" aria-label={translateUi('하데스의 봉인')}><span className="hades-vault-label">{translateUi('하데스의 봉인')} · {sealedGraves.length}</span><div>{sealedGraves.map(p=><span key={p.id} title={translateUi('부활 봉인')}><Piece type={p.type} color={p.owner} civilization={players[p.owner]} lives={p.lives} revived={p.revived} skill={game instanceof AbilityGame?game.loadouts[p.owner].piece:undefined} small/></span>)}</div></div>}
        {translateUi(started && (placementOwner ?? game.turn()) === color && !status.over && <span className="turn-tag">{translateUi(placementOwner ? '준비' : '차례')}</span>)}
      </div>
    </div>;
  }

  const localDraft = <Draft onBackgroundChange={setDraftCivilization} initialPicks={rematchPicks} settings={settings} onSettings={() => {setRematchPicks(undefined);setSetupReady(false);}} onStart={(nextPlayers, nextLoadouts) => { window.scrollTo(0,0); setEntering(!matchMedia('(prefers-reduced-motion: reduce)').matches); setPlayers(nextPlayers); setLoadouts(nextLoadouts); setGame(settings.rules?.minutes || Object.values(nextLoadouts).some(l => Object.values(l).some(id => id !== 'pending')) ? new AbilityGame(nextLoadouts,undefined,settings.rules).beginPlacement() : new Chess()); setFlipped(settings.mode === 'ai' && settings.humanColor === 'b'); setStarted(true); }} />;

  if (home || (!started && (!setupReady || settings.mode !== 'online'))) return <HomeScreen initialPage={home?'main':'play'} draftCivilization={draftCivilization} draft={!home && setupReady && !started ? localDraft : undefined} canResume={started || setupReady} onResume={() => setHome(false)} onPlay={next => {
    reset(); setSettings(next); setSetupReady(true); setHome(false);
    try { localStorage.setItem(SETUP_KEY, JSON.stringify(next)); } catch { setStorageError(true); }
  }}/>;
  return <div inert={entering} className={`app-shell ${started?'is-playing':''} ${entering?'match-entering':''}`} data-ui-theme={started ? opponentCivilization(players, settings, game.turn()) : undefined}>
    {entering&&<VersusScene players={players} loadouts={loadouts} opening/>}
    <header className="site-header">
      {practice ? <button className="practice-back" onClick={onExit}>← {ko ? '시연으로 돌아가기' : 'Back to demo'}</button> : <a href="/" className="brand" aria-label={translateUi("문명체스 홈")}><span className="brand-icon"><Crown size={25} /></span><span>{translateUi("문명체스")}<small>CIVILIZATION CHESS</small></span></a>}
      <div className="header-right"><LanguageSwitch /><FullscreenButton/><span className="mode-label"><Swords size={15} /> {translateUi(setupReady || started ? modeLabel : '대전 준비')}</span><span className="version">ALPHA 0.3</span>{started && <MatchTools practice={!!practice} mode={settings.mode} abilities={game instanceof AbilityGame} />}
        {started&&<MatchAtmosphere entering={entering} audioState={{
          round: game, fresh: !practice && game !== restored?.game, ply: history.length,
          move: !(game instanceof AbilityGame) || game.lastActionKind === 'move' || game.lastActionKind === 'duel' || game.lastActionKind === 'skill' || lastMove?.captured ? lastMove : undefined,
          skillAction: game instanceof AbilityGame && game.lastActionKind === 'skill' ? game.analysisStep(history.length-1).action : undefined,
          player: watching || settings.mode === 'local' ? undefined : settings.humanColor,
          check: status.kind === 'check', over: status.over,
          mate: status.over && !resigned && !(game instanceof AbilityGame && game.winner()) && game.isCheckmate(),
          reviewing: reviewPly !== null, illegal: illegalAttempts,
          request: settings.mode === 'online' && !!online.room?.rematch && online.room.rematch.color !== online.session?.color,
          clocks: game instanceof AbilityGame && game.state.clocks ? {...game.state.clocks} : null,
        }} civilization={opponentCivilization(players, settings, game.turn())}/>}</div>
    </header>

    <main>
      {translateUi(settings.mode === 'online' && online.session && <OnlineBanner ended={status.over} online={online} onLeave={()=>void leaveOnline()}/>)}
      {translateUi(!started ? settings.mode === 'online' ? !online.session ? <OnlineLobby online={online} onBack={()=>setSetupReady(false)}/> : !online.room?.joined || !online.room.colorsChosen ? <OnlineWaitingRoom online={online}/> : <Draft settings={settings} network={{rules:online.room.rules,bans:online.room.bans,onBan:choice=>online.send({kind:"ban",choice}),picks:online.room.picks,color:online.session.color,busy:online.busy,connected:online.connected,onPick:choice=>online.send({kind:'pick',choice})}} onSettings={()=>void leaveOnline()} onStart={()=>{}}/> : localDraft : <>


      <div className="game-layout">
        <section className={`board-section ${reviewPly!==null?'is-reviewing':''}`} aria-label={translateUi("체스 대전")}>
          {reviewPly!==null?<MatchReview game={game} players={players} initialPly={reviewPly} flipped={flipped} viewer={settings.mode==='local'?game.turn():settings.humanColor}/>:<>
          {translateUi(playerBar(topColor))}
          <div className={`board-with-evaluation ${game instanceof AbilityGame ? 'board-with-active' : ''}`}>
          {translateUi(game instanceof AbilityGame && <aside className="skill-rail" data-civilization={players[activeOwner]} aria-label={translateUi("문명과 기물 능력")}>
            {!placementOwner && <PlayerSkills rail="passive" onInspect={watching ? setInspecting : undefined} game={game} color={activeOwner} civilization={players[activeOwner]} name={getCivilization(players[activeOwner]).name}/>}
            {placementOwner && placementCard && <>
              <span className="skill-rail-label">{translateUi("시작 배치")}</span>
              {choosingLaw ? <SkillDial passive orbit={placementHuman} card={placementCard}
                name={placementCard.name} label={ko?'12표법 선택창':'Twelve Tables selection'}
                status={!placementHuman ? (ko?'상대 선택 중':'Waiting') : lawHidden ? (ko?'법 선택':'Choose law') : (ko?'보드 보기':'View board')}
                hint={ko?'다시 누르면 법 선택창을 열고 닫습니다.':'Toggle the law selection screen.'}
                armed={!lawHidden} disabled={!placementHuman || !!confirm} onClick={()=>setLawHidden(!lawHidden)}/>
                : <SkillDial passive orbit={canPlace && !placementSquare} card={placementCard}
                name={placementCard.name} label={translateUi(placementCard.name)+(placementSquare?(ko?' 선택 취소':' · Clear selection'):(ko?' 위치 선택':' · Select position'))}
                status={!placementHuman ? '상대 배치 중' : placementSquare ? (ko?'선택 취소':'Clear selection') : (ko?'위치 선택':'Select position')}
                hint={placementHuman ? '보드에서 배치할 칸을 누르세요.' : ''}
                armed={!!placementSquare} disabled={!canPlace}
                onClick={focusPlacement}/>}
            </>}
            {watching ? !placementOwner && <SpectatorSkills flipped={flipped} game={game} color={activeOwner} civilization={players[activeOwner]}
              name={getCivilization(players[activeOwner]).name} over={status.over} onInspect={setInspecting}/> : <>
            <span className="skill-rail-label">{translateUi("액티브")}</span>
            <ActiveButton civilization={players[activeOwner]} game={game} target={activeTarget} owner={activeOwner} onToggle={() => { setSelected(null); activeTarget.toggle(); }} />
            <PieceSkillButtons flipped={flipped} onSelect={sq=>{setPieceMode('');setSelected(sq);}} civilization={players[activeOwner]} owner={activeOwner} game={game} square={selected} mode={pieceMode} enabled={humanTurn && !confirm && !promotion && !game.state.duel && !activeTarget.armed} onMode={mode => { setPieceMode(mode); setPieceCargo(mode === 'deploy' ? pieceInfo?.cargo[0] ?? '' : ''); }} />
            </>}
          </aside>)}
          <EvaluationBar analysis={analysis} ply={practice ? 0 : history.length} players={players} game={game} revision={revision} resigned={resigned} flipped={flipped} viewer={settings.mode === 'local' ? game.turn() : settings.humanColor} />
          <div data-board-theme={opponentCivilization(players, settings, game.turn())} className={`board-frame ${!started ? 'awaiting-start' : ''}`}>
            <div className={`board ${dragVisual ? 'is-dragging' : ''} ${activeTarget.armed || pieceMode ? 'is-targeting' : ''}`} ref={boardRef} {...marks.events} onPointerLeave={()=>{if(canPlace) setPlacementHover(null);}} role="group" aria-label={translateUi("체스판. 클릭 또는 드래그로 이동. 방향키로 칸 이동, Enter로 선택")}>
              {translateUi(ranks.flatMap((rank, row) => files.map((file, column) => {
                const square = `${file}${rank}` as Square;
                const piece = game.get(square);
                const possible = moves.some(move => move.to === square); const abilityNote = game instanceof AbilityGame ? game.squareNote(square) : ''; const viewer = settings.mode !== 'local' ? settings.humanColor : game.turn(); const fogged = game instanceof AbilityGame && game.state.stormUntil[viewer] > 0 && game.state.stormUntil[viewer] >= game.state.turns[viewer] && (viewer === 'w' ? rank >= 5 : rank <= 4);
                const markerNote = abilityNote.split(' · ').filter(note => !note.startsWith('성화 ') && !note.startsWith('영광 ') && !note.startsWith('재사용 ') && !note.startsWith('심판 ') && !note.startsWith('탑승 ') && !['행동불가', '무장해제', '매혹', '추가 목숨', '사막', '피라미드', '도로', '포위망'].includes(note)).join(' · ');
                const cooldownUnit = game instanceof AbilityGame ? game.unit(square) : undefined;
                const checked = piece?.type === 'k' && piece.color === game.turn() && game.isCheck();
                return <button key={square} type="button" data-square={square} data-queued={queued?.from===square||queued?.to===square}
                  className={`square ${placementArea.includes(square) ? 'placement-preview' : ''} ${flameChoices.some(a=>a.to===square) ? 'vesta-choice' : activeTarget.valid.has(square) ? 'active-target' : ''} ${activeTarget.chosen.has(square) ? 'judgment-chosen' : ''} ${activeTarget.area.includes(square) ? 'active-area' : ''} ${(file.charCodeAt(0) - 97 + rank) % 2 === 1 ? 'dark' : 'light'} ${selected === square ? 'selected' : ''} ${highlightsSquare(lastMove, square) ? 'last-move' : ''} ${checked ? 'in-check' : ''} ${piece?.color === game.turn() && humanTurn ? 'can-drag' : ''} ${dragVisual?.from === square ? 'drag-origin' : ''} ${dragVisual?.over === square ? 'drop-target' : ''}`}
                  title={translateUi(abilityNote || undefined)} aria-label={translateUi(`${square}${fogged ? ' 시야 제한' : piece ? ` ${colorNames[piece.color]} ${pieceNames[piece.type]}` : ' 빈 칸'}${possible ? ' 이동 가능' : ''}${checked ? ' 체크' : ''}`)}
                  aria-pressed={placementOwner ? placementSquare===square : selected===square} disabled={placementOwner ? !canPlace : (!humanTurn&&!queueing) || (game instanceof AbilityGame && !!game.state.duel)}
                  onPointerDown={event => beginDrag(event, square)}
                  onPointerEnter={event => {
                    if (canPlace && !placementSquare && event.pointerType==='mouse') setPlacementHover(square);
                    else activeTarget.hover(square);
                  }}
                  onFocus={event=>{if(canPlace && !placementSquare && event.currentTarget.matches(':focus-visible')) setPlacementHover(square);}}
                  onBlur={()=>{if(canPlace) setPlacementHover(null);}}
                  onPointerLeave={() => activeTarget.hover(null)}
                  onPointerMove={moveDrag}
                  onPointerUp={event => endDrag(event)}
                  onPointerCancel={event => endDrag(event, true)}
                  onLostPointerCapture={event => endDrag(event, true)}
                  onClick={event => {
                    if (suppressClick.current && event.detail !== 0) { suppressClick.current = false; return; }
                    selectSquare(square);
                  }}
                  onKeyDown={event => {
                    if (event.key === 'Escape') { setSelected(null); return; }
                    if (canPlace && event.key==='Enter' && (event.repeat || placementSquare===square)) {
                      event.preventDefault();
                      if (!event.repeat) confirmPlacement();
                      return;
                    }
                    const offsets: Record<string, number> = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 };
                    if (!(event.key in offsets)) return;
                    event.preventDefault();
                    if ((event.key === 'ArrowLeft' && column === 0) || (event.key === 'ArrowRight' && column === 7)) return;
                    const next = row * 8 + column + offsets[event.key];
                    if (next >= 0 && next < 64) boardRef.current?.querySelectorAll('button')[next]?.focus();
                  }}>
                  {translateUi(game instanceof AbilityGame && <BoardTerrain game={game} square={square} row={row} column={column} flipped={flipped}/>)}
                  {translateUi((pieceTargets.has(square) || pieceArea.includes(square)) && <span className={`piece-target-mark ${pieceMode ? 'armed' : ''} ${pieceArea.includes(square) ? 'area' : ''}`} aria-label={translateUi(pieceMode ? '스킬 적용 대상' : '스킬 가능 대상')} />)}
                  {translateUi(activeTarget.area.includes(square) && <span className="target-mark" />)}{translateUi(column === 0 && <span className="rank-label">{translateUi(rank)}</span>)}
                  {translateUi(row === 7 && <span className="file-label">{translateUi(file)}</span>)}
                  {translateUi(!fogged && piece && <Piece key={`${square}-${piece.type}-${piece.color}`} type={piece.type} color={piece.color} civilization={players[piece.color]} revived={game instanceof AbilityGame ? game.unit(square)?.revived : undefined} lives={game instanceof AbilityGame ? game.unit(square)?.lives : undefined} skill={game instanceof AbilityGame ? game.loadouts[piece.color].piece : undefined} />)}
                  {translateUi(!fogged && game instanceof AbilityGame && <PieceStatusEffects game={game} square={square} />)}{translateUi(!fogged && cooldownUnit && game instanceof AbilityGame && <BoardCooldown game={game} unit={cooldownUnit}/>)}{translateUi(markerNote && !fogged && <span className="ability-marker">{translateUi(markerNote)}</span>)}{translateUi(possible && <span className={piece ? 'capture-ring' : 'move-dot'} />)}
                </button>;
              })))}
              {translateUi(game instanceof AbilityGame && <Sandstorm game={game} viewer={settings.mode !== 'local' ? settings.humanColor : game.turn()} flipped={flipped} />)}
              {placementArea.length>0 && <TerrainOutline area={placementArea} files={files} ranks={ranks}/>}
              {marks.overlay}
              <SkillEffects game={game} flipped={flipped} players={players} viewer={settings.mode==='local'?game.turn():settings.humanColor} />
            </div>
            {!watching && placementOwner && choosingLaw && game instanceof AbilityGame && <div className="board-law-overlay" hidden={lawHidden}><LawSelection key={placementOwner} owner={placementOwner} hidden={lawHidden} onHide={()=>setLawHidden(true)} enabled={placementHuman && !confirm} onSelect={law => {
            if (!placementHuman || confirm) return;
            if (settings.mode === 'online') void online.send({kind:'place',placement:{law}});
            else { game.placePassive(placementOwner,{law}); setRevision(value=>value+1); }
          }}/></div>}
          </div>
          </div>

          {translateUi(playerBar(bottomColor))}
          <div className="board-toolbar">
            <span className="board-progress">
              {!started ? translateUi('백이 먼저 시작합니다') : <>
                {!status.over && <span><b>{turnLabel(game.moveNumber(),game.turn())}</b>{translateUi(colorNames[game.turn()])}</span>}
                <span><b>{game.moveNumber()-1}</b>{ko?'턴 완료':' full moves'}</span>
                <span><b>{history.length}</b>{ko?'수':' plies'}</span>
              </>}
            </span>
            <div>
            <button onClick={undo} disabled={settings.mode === 'online' || !started || (!canUndoTurn(game, settings) && !resigned)}><RotateCcw size={19} /> {translateUi(settings.mode === 'ai' ? '내 차례로 무르기' : '한 수 무르기')}</button>
            <button onClick={() => setFlipped(value => !value)}><ArrowLeftRight size={19} />{translateUi(" 보드 뒤집기")}</button>
          </div></div>
          </>}
        </section>

        <aside className="side-panel">
          <>
            {!watching && placementOwner && !choosingLaw && placementCard && reviewPly===null ?
              <TerrainPlacement owner={placementOwner} civilization={players[placementOwner]}
                name={placementCard.name} roads={placementCard.id==='roads'} human={placementHuman}
                square={placementTarget} locked={!!placementSquare} area={placementArea} axis={placementAxis}
                onAxis={setPlacementAxis} onClear={clearPlacement} onConfirm={confirmPlacement}/>
              : <section className={`status-panel ${status.kind}`} aria-live="polite"><div className="panel-kicker">{translateUi(placementOwner ? 'PLACEMENT' : status.over ? 'GAME OVER' : aiTurn ? 'AI TURN' : 'YOUR MOVE')}</div><div className="status-title">{translateUi(status.over ? <Crown size={25} /> : <span className={`side-dot large ${placementOwner ?? game.turn()}`} />)}<h2>{translateUi(placementOwner ? choosingLaw ? '12표법 선택' : `${colorNames[placementOwner]} 지형 배치` : suspended ? (ko?'관전 일시정지':'Paused') : aiTurn ? ai.error ? 'AI 계산 중단' : 'AI가 생각하는 중…' : status.title)}</h2></div>{(!!placementOwner||status.over||status.kind==='check'||!!ai.error)&&<p>{translateUi(placementOwner ? watching ? (ko?'AI가 시작 배치를 준비합니다.':'AI is setting up the board.') : choosingLaw ? !placementHuman ? '상대가 법을 선택하고 있습니다.' : lawHidden ? (ko?'왼쪽 12표법 버튼을 눌러 선택창을 여세요.':'Reopen the picker with the Twelve Tables button.') : (ko?'숫자 1–3으로 법 선택 · Enter로 확정':'Choose with 1–3 · Enter to confirm') : '보드에서 배치할 칸을 누르세요.' : aiTurn ? ai.error ?? `${(ko ? difficultyNames : difficultyEnglish)[difficulty]} AI가 다음 수를 고르고 있어요.` : status.detail)}</p>}{translateUi(aiTurn && ai.error && <button className="secondary-button" onClick={ai.retry}>{translateUi("AI 다시 시도")}</button>)}{translateUi(status.over && <button className="primary-button" onClick={() => setConfirm('new')}>{translateUi("새로운 대전 ")}<ArrowRight size={17} /></button>)}</section>}
            {reviewPly===null && <>
              {(!!flameChoices.length || flameBonus) && <section className="active-guide vesta-guide" role="status">{translateUi(flameChoices.length?'성화를 계승할 아군을 선택하세요.':endFlameTurn?'같은 기물로 한 번 더 이동할 수 있습니다.':'성화 기물로 먼저 이동하세요. 이후 일반 수를 둡니다.')}{endFlameTurn && <button className="active-cancel" disabled={!!confirm || !!promotion} onClick={()=>performAbility(endFlameTurn)}>{translateUi('턴 종료')}</button>}</section>}
              {translateUi(!watching && game instanceof AbilityGame && <ActiveGuide game={game} target={activeTarget} players={players} />)}
              {translateUi(game instanceof AbilityGame && selected && !activeTarget.armed && <PieceSkillGuide game={game} square={selected} players={players} mode={pieceMode} cargo={pieceCargo} onCargo={setPieceCargo} />)}
            </>}
            {practice && <section className="practice-note">
              <strong>{translateUi(practice.skill.name)}</strong>
              <p>{translateUi(practice.skill.description)}</p>
              {!history.length && openings[practice.skill.id] && <small>{ko?'추천':'Try'} · {openings[practice.skill.id]}</small>}
            </section>}
            <MatchHistory drawControl={!watching&&!practice&&!status.over&&!placementOwner&&!(game instanceof AbilityGame&&game.state.duel)&&
              <button className="draw-button" disabled={!!quiz||!!online.room?.quiz||online.busy||reviewPly!==null||(settings.mode==='ai'&&!humanTurn)}
                onClick={()=>onlineOffer?answerDraw(false):setDraw('offer')}>{onlineOffer?(ko?'제안 취소':'Cancel'):(ko?'무승부 제안':'Draw')}</button>} onAnalyze={analyze} spectator={watching ? {paused:suspended, toggle:()=>{setReviewPly(null);setPaused(!suspended);}} : undefined} practiceControls={practice ? <>
              <button onClick={onReset}><RotateCcw size={20}/>{ko?'초기화':'Reset'}</button>
              <button onClick={onExit}>{ko?'시연으로':'Back to demo'}</button>
            </> : undefined} onAction={setConfirm} moves={history} players={players} listRef={historyRef} onReview={ply=>{setSelected(null);setPieceMode('');activeTarget.cancel();setReviewPly(ply);}} reviewPly={reviewPly} onLive={()=>setReviewPly(null)} onFlip={()=>setFlipped(value=>!value)} live={!status.over} waiting={watching && paused ? (ko?'관전 일시정지':'Paused') : watching && placementOwner ? (ko?'AI 배치 중':'AI placing pieces') : placementOwner ? '먼저 시작 준비를 완료하세요.' : aiTurn ? 'AI가 첫 수를 고르고 있어요.' : '체스판에서 기물을 움직여 보세요.'}/>
            {translateUi(game instanceof AbilityGame && <AbilityPanel compact game={game} players={players} enabled={humanTurn && !confirm} onAction={performAbility} onUndo={watching || settings.mode === 'online' ? undefined : undo} undoEnabled={reviewPly===null && started && !confirm && canUndoTurn(game, settings)} undoLabel={settings.mode === 'ai' ? '내 차례로 무르기' : '한 수 무르기'} />)}

          </>
          {archiveError && <p role="alert" className="storage-warning">{ko?'대전 기록을 저장하지 못했어요.':'Could not save match history.'}</p>}
          {translateUi(storageError && <p role="alert" className="storage-warning">{translateUi("자동 저장을 사용할 수 없습니다. 새로고침하면 대전이 사라질 수 있습니다.")}</p>)}
        </aside>
      </div>
      </>)}
      <footer><span>{translateUi("문명체스")}</span><span>{translateUi("같은 체스판, 서로 다른 문명의 시작.")}</span><span>{translateUi((watching ? 'AI VS AI' : settings.mode === 'online' ? 'ONLINE PVP' : settings.mode === 'ai' ? 'VS AI' : 'LOCAL PLAY') + (game instanceof AbilityGame && game.state.clocks ? ' · TIMED' : ' · NO TIMER'))}</span></footer>
    </main>
    {analyzing && analyze && <GameAnalysis analysis={analysis} game={game} players={players} flipped={flipped} onClose={()=>setAnalyzing(false)}/>}
    {translateUi(!practice && started && status.over && <VictoryScene loadouts={loadouts} actions={history.length} completed={game.moveNumber()-1} perspective={settings.mode==='ai'||settings.mode==='online'?settings.humanColor:undefined} delay={resigned?0:lastMove?.captured==='k'?860:lastMove?.promotion?710:lastMove?.captured?420:0} onAnalyze={analyze} winner={status.kind === 'draw' ? null : resigned ? opposite(resigned) : game instanceof AbilityGame && game.winner() || opposite(game.turn())} players={players} detail={status.detail} onNew={() => setConfirm('new')} />)}
    {translateUi(dragVisual && <div className="drag-layer" aria-hidden="true"><div className="drag-piece" style={{ left: dragVisual.x, top: dragVisual.y, width: dragVisual.size, height: dragVisual.size }}><Piece type={dragVisual.type} color={dragVisual.color} civilization={players[dragVisual.color]} revived={game instanceof AbilityGame ? game.unit(dragVisual.from)?.revived : undefined} lives={game instanceof AbilityGame ? game.unit(dragVisual.from)?.lives : undefined} skill={game instanceof AbilityGame ? game.loadouts[dragVisual.color].piece : undefined} /></div></div>)}
    {translateUi(settings.mode === 'online' && <OnlineQuiz online={online}/>)}
    {translateUi(quiz && <SphinxChallenge onResolve={correct => performAbility({ ...quiz, quiz: correct })} />)}{translateUi(promotion && !quiz && <Modal title={translateUi("폰을 승격하세요")} onClose={() => setPromotion(null)}><p className="muted">{translateUi("마지막 줄에 도착했습니다. 새로운 기물을 선택하세요.")}</p><div className="promotion-options">{translateUi((['q', 'r', 'b', 'n'] as Promotion[]).filter(type => !(game instanceof AbilityGame) || game.actions().some(a => a.kind === 'move' && a.from === promotion.from && a.to === promotion.to && a.promotion === type)).map(type => <button key={type} onClick={() => commit(promotion.from, promotion.to, type)}><Piece type={type} color={game.turn()} civilization={players[game.turn()]} skill={game instanceof AbilityGame ? game.loadouts[game.turn()].piece : undefined} /><span>{translateUi(pieceNames[type])}</span></button>))}</div></Modal>)}
    {settings.mode==='online' && online.room?.rematch && !confirm && <Modal title={translateUi('온라인 재대전')} onClose={()=>{void online.send({kind:'rematch-answer',accept:false});}}>
      <p>{translateUi(online.room.rematch.color===online.session?.color?'상대의 재대전 수락을 기다리고 있습니다.':'상대가 재대전을 요청했습니다.')}</p>
      <p><strong>{translateUi(online.room.rematch.mode==='loadouts'?'같은 문명 · 같은 스킬':'같은 문명 · 스킬 다시 선택')}</strong></p>
      <p className="muted">{translateUi('두 참가자가 동의하면 현재 대전을 초기화합니다. 흑백과 방은 유지됩니다.')}</p>
      <div className="modal-actions"><button className="secondary-button" disabled={online.busy||!online.connected} onClick={()=>void online.send({kind:'rematch-answer',accept:false})}>{translateUi(online.room.rematch.color===online.session?.color?'요청 취소':'거절')}</button>{online.room.rematch.color!==online.session?.color&&<button className="primary-button" disabled={online.busy||!online.connected} onClick={()=>void online.send({kind:'rematch-answer',accept:true})}>{translateUi('수락하고 재대전')}</button>}</div>
      {online.error&&<p role="alert">{translateUi(online.error)}</p>}
    </Modal>}
    {!status.over && (draw||incoming) && <Modal title={draw==='rejected'?(ko?'AI가 거절했습니다':'AI declined'):incoming||settings.mode==='local'?(ko?'무승부를 수락할까요?':'Accept a draw?'):(ko?'무승부를 제안할까요?':'Offer a draw?')} onClose={()=>incoming?answerDraw(false):setDraw(null)}>
      {settings.mode==='local'&&<p>{translateUi(colorNames[opposite(game.turn())])}{ko?' 플레이어가 결정해 주세요.':' to decide.'}</p>}
      <div className="modal-actions"><button className="secondary-button" onClick={()=>incoming?answerDraw(false):setDraw(null)}>{incoming||settings.mode==='local'?(ko?'거절':'Decline'):(ko?'돌아가기':'Back')}</button>
      {draw!=='rejected'&&<button className="primary-button" disabled={online.busy} onClick={()=>answerDraw(true)}>{incoming||settings.mode==='local'?(ko?'수락':'Accept'):(ko?'제안':'Offer')}</button>}</div>
    </Modal>}
    {translateUi(confirm && <Modal title={translateUi(confirm === 'new' ? '새로운 대전을 시작할까요?' : `${colorNames[resigningColor]}이 기권할까요?`)} onClose={() => setConfirm(null)}><p className="muted">{translateUi(confirm === 'new' ? '다시 대전할 방식을 선택하세요. 현재 진행 상황은 초기화됩니다.' : `${colorNames[opposite(resigningColor)]}의 승리로 대전이 종료됩니다.`)}</p>{confirm==='new' && settings.mode==='online' && <><p className="muted">{translateUi('두 참가자가 동의하면 현재 대전을 초기화합니다. 흑백과 방은 유지됩니다.')}</p>{online.error&&<p role="alert">{translateUi(online.error)}</p>}</>}{confirm==='new' && <div className="rematch-options"><button className="secondary-button" disabled={settings.mode==='online'&&(online.busy||!online.connected||!!online.room?.rematch)} onClick={()=>rematch(false)}><strong>{translateUi('같은 문명 · 스킬 다시 선택')}</strong><small>{translateUi('양쪽 문명과 흑백을 유지하고 스킬을 다시 고릅니다.')}</small></button><button className="secondary-button" disabled={!loadouts||(settings.mode==='online'&&(online.busy||!online.connected||!!online.room?.rematch))} onClick={()=>rematch(true)}><strong>{translateUi('같은 문명 · 같은 스킬')}</strong><small>{translateUi('현재 조합으로 새 대전을 시작합니다. 시작 배치는 다시 선택합니다.')}</small></button></div>}<div className="modal-actions"><button className="secondary-button" onClick={() => setConfirm(null)}>{translateUi("계속 두기")}</button><button className="primary-button" onClick={() => { if (confirm === 'new') { if(settings.mode==='online')void leaveOnline();else reset(); } else if(settings.mode==='online'){void online.send({kind:'resign'});setConfirm(null);} else { ai.cancel(); setResigned(resigningColor); setSelected(null); setConfirm(null); } }}>{translateUi(confirm === 'new' ? '대전 다시 설정' : '기권하기')}</button></div></Modal>)}
  </div>;
}
