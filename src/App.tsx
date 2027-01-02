import ReviewTimeline from './ReviewTimeline';
import PracticeGuide, { usePracticeGuide } from './PracticeGuide';
import SystemNotice, { RecoveryNotice } from './SystemNotice';
import TurnStatus from './TurnStatus';
import SpectatorStatus from './SpectatorStatus';
import MatchDecision, { MatchOffer } from './MatchDecision';
import PromotionDialog from './PromotionDialog';
import TerrainPlacement, { TerrainOutline } from './TerrainPlacement';
import { turnLabel } from './turnNotation';
import {useBoardMarks,MatchClock} from './BoardTools';
import {positionScore} from './positionScore';
import { finishedMatch, saveRecord } from './matchArchive';
import { LiveAnalysis } from './liveAnalysis';
import { PracticeContext, practiceMatch, type Practice } from './SkillPractice';
import MatchTools from './MatchTools';
import PlayerSkills, { SpectatorSkills } from './PlayerSkills';
import VersusScene, { MATCH_ENTRY_MS } from './VersusScene';
import { romanLaws } from './romanLaws';
import LawSelection from './LawSelection';
import { greekActionDuration, BALLISTA_EFFECT_MS, MARS_RESTORE_MS } from './skillTiming';
import { localize, translateUi, useLocale } from './i18n';
import MatchHistory from './MatchHistory';
import BoardTerrain from './BoardTerrain';
import GameAnalysis from './GameAnalysis';
import MatchReview from './MatchReview';
import { BoardCooldown } from './CooldownBadge';
import VictoryScene from './VictoryScene';
import EvaluationBar from './EvaluationBar';
import { useOnlineRoom } from './useOnlineRoom';
import { OnlineIdentity, OnlineLobby, OnlineBanner, OnlineQuiz, OnlineWaitingRoom } from './OnlineLobby';
import { hasRankSearch } from './useRankQueue';
import { completeDraft, skills } from './draft';
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { ArrowLeftRight, Clapperboard, RotateCcw } from 'lucide-react';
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
import { sphinxHall } from './SphinxRiddle';
import { AbilityPanel, SphinxChallenge } from './AbilityPanel';
import { useActiveTargeting } from './useActiveTargeting';
import { SkillGuide } from './SkillGuide';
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
  const [onlineRequested] = useState(() => !practice && (!!online.session || hasRankSearch() || new URL(location.href).searchParams.has('room')));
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
  const [pendingBoard,setPendingBoard] = useState<AbilityGame|null>(null);
  const boardGame = pendingBoard ?? game;
  // A socket update may confirm the move before the POST finishes. A failed
  // POST simply drops the preview, revealing the unchanged authoritative game.
  useEffect(()=>{
    if (!online.busy) setPendingBoard(null);
  },[online.busy,pendingBoard]);
  const archiveId = useMemo(() => (game === restored?.game && 'archiveId' in restored && typeof restored.archiveId === 'string')
    ? restored.archiveId : 'local-' + (crypto.randomUUID?.() ?? Date.now()+'-'+Math.random()), [game, restored]);
  const [archiveError, setArchiveError] = useState<Parameters<typeof saveRecord> | null>(null);
  const archiveWrite = useRef(0);
  const persistRecord = useCallback((...args: Parameters<typeof saveRecord>) => {
    const attempt = ++archiveWrite.current;
    void saveRecord(...args).then(()=>{
      if (archiveWrite.current===attempt) setArchiveError(null);
    }).catch(()=>{
      if (archiveWrite.current===attempt) setArchiveError(args);
    });
  }, []);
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
  const guide = usePracticeGuide(practice, game, revision);
  const [manualSelection, setSelected] = useState<Square | null>(null);
  const [pieceMode, setPieceMode] = useState('');
  const [pieceCargo, setPieceCargo] = useState('');
  const [flipped, setFlipped] = useState(onlineRequested ? online.session?.color === 'b' : restored?.settings.mode === 'spectate' ? false : restored?.settings.mode === 'ai' ? restored.settings.humanColor === 'b' : restored?.game.turn() === 'b');
  const [promotion, setPromotion] = useState<{ from: Square; to: Square; choices: Promotion[] } | null>(null);
  const [quiz, setQuiz] = useState<AbilityAction | null>(null);
  const [, refreshClock] = useState(0);
  const [confirm, setConfirm] = useState<'new' | 'resign' | null>(null);
  const [saveAttempt, retrySave] = useState(0);
  const [storageError, setStorageError] = useState(false);
  const [historyPanel,setHistoryPanel] = useState<HTMLElement|null>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const skipAnimationFen = useRef<string | null>(null);
  useMoveAnimation(boardRef, boardGame, flipped, skipAnimationFen);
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
  const rankName = (color: Color) => localize((ko ? difficultyNames : difficultyEnglish)[aiDifficulty(settings,color)]);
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
    const roundKey=room.id+':'+(room.round??0);
    const key=roundKey+':'+room.revision+':'+room.variant?.actions.length+':'+room.resigned;
    const newRound=onlineRound.current!==roundKey;
    if(newRound){
      setPendingBoard(null);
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
      setPendingBoard(null);
      if(room.resigned && !resigned){
        setConfirm(null);setReviewPly(null);setDraw(null);setQueued(null);
        setEntering(false);setPieceMode('');setPieceCargo('');activeTarget.cancel();
        dragRef.current=null;setDragVisual(null);
      }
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
  if(settings.mode==='online'&&resigned&&online.room?.forfeited===resigned)status.detail='재접속 제한시간 초과';
  const aiTurn = !placementOwner && started && isAiSide(settings,game.turn()) && !status.over;
  const humanTurn = reviewPly === null && !entering && !placementOwner && started && !status.over && !aiTurn && !quiz && (settings.mode !== 'online' || (!!online.room && online.connected && !online.busy && game.turn() === settings.humanColor && !online.room.quiz));
  const resigningColor = settings.mode !== 'local' ? settings.humanColor : game.turn();
  const ai = useAiTurn(game, revision, aiTurn && !suspended && !confirm && !home && !entering, difficulty, setRevision);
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
  const boardLastMove = pendingBoard?.history({verbose:true}).at(-1) ?? lastMove;
  const analysis = useMemo(() => new LiveAnalysis(game), [game]);
  useEffect(() => () => analysis.stop(), [analysis]);
  useEffect(() => {
    if (!practice && started && !home) analysis.sync(history);
  }, [analysis, revision, started, home, practice, history.length]);
  const serverRP=online.room?.rankChanges?.[settings.humanColor];
  const finalRP=online.room?.profiles?.[settings.humanColor]?.points;
  const rankResult=settings.mode==='online' && serverRP!==undefined && finalRP!==undefined
    ? {points:finalRP,change:serverRP}:undefined;
  useEffect(() => {
    if (practice || !started) return;
    const id = settings.mode === 'online' ? 'online-' + onlineRound.current : archiveId;
    if (status.over && archived.current !== id) {
      archived.current = id;
      const record = finishedMatch(id,game,players,resigned,loadouts,settings);
      if (record && settings.mode==='online') {
        record.summary.serverRP = serverRP ?? null;
      }
      persistRecord(id, record);
    } else if (!status.over && archived.current === id) {
      // Undoing a resignation or the final move reopens this same match.
      archived.current = null;
      persistRecord(id,null);
    }
  }, [game, archiveId, started, practice, status.over, players, loadouts, resigned, settings, persistRecord, serverRP]);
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
      try { if (!practice) localStorage.setItem(STORAGE_KEY, encodeMatch(game, players, resigned, loadouts, settings, archiveId)); } catch { setStorageError(true); }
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
  }, [game, players, resigned, revision, started, loadouts, settings, saveAttempt, archiveId, practice]);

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
      if(action){
        void online.send({kind:'action',action});
        try { setPendingBoard(game.previewOnlineMove(action)); }
        catch { setPendingBoard(null); } // Server validation still proceeds.
      }
      setSelected(null);setPromotion(null);return;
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
    const choices = options.map(move=>move.promotion).filter((type): type is Promotion=>!!type);
    if (choices.length) setPromotion({ from, to, choices });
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
    if(online.busy)return;
    if(online.room&&!online.room.closedBy&&(online.connected||(!status.over&&online.room.joined&&online.room.variant))){
      if(!await online.send({kind:'leave'}))return;
    }
    reset();
  }
  const exitReview = useCallback(()=>setReviewPly(null),[]);
  function playerBar(color: Color) {
    const profile=settings.mode==='online'?online.room?.profiles?.[color]:undefined;
    const civ = getCivilization(players[color]);
    const ordinaryGraves = game instanceof AbilityGame ? game.graves(opposite(color)).filter(p=>!p.sealed) : [];
    const sealedGraves = game instanceof AbilityGame ? game.graves(opposite(color)).filter(p=>p.sealed) : [];
    const captured = game instanceof AbilityGame ? ordinaryGraves.map(piece => piece.type) : history.filter(move => move.color === color && move.captured).map(move => move.captured!);
    return <div className={`player-bar ${started && !status.over && (placementOwner ?? game.turn()) === color ? 'current-player' : ''}`}>
      {translateUi(hasCivilizationIcon(players[color]) && <div className={`player-avatar ${color}`}><CivilizationIcon civilization={players[color]} color={color} size={36} /></div>)}
      <div className="player-identity"><strong>{translateUi(civ.name)}{translateUi(settings.mode !== 'local' && <small className="opponent-label">{translateUi(watching ? 'AI · '+rankName(color) : color === settings.humanColor ? '나' : settings.mode === 'online' ? '상대' : 'AI')}</small>)}</strong>{profile&&<OnlineIdentity player={profile}/>}<span>{translateUi(placementOwner ? placementOwner === color ? '시작 준비 중' : '상대 준비를 기다리는 중' : started ? (game.turn() === color && !status.over ? (settings.mode === 'online' && color !== settings.humanColor ? '상대의 차례' : suspended ? (ko?'관전 일시정지':localize('Paused')) : isAiSide(settings,color) ? ai.error ? 'AI 계산 중단' : 'AI가 생각하는 중…' : '당신의 차례') : status.over ? '대전 종료' : '상대의 수를 기다리는 중') : '문명 선택 중')}</span></div>
      <span className={`color-chip ${color}`}>{translateUi(colorNames[color])}</span>
      <div className="player-details">
        {game instanceof AbilityGame && <PlayerSkills game={game} color={color} civilization={players[color]} name={civ.name} />}
        <div className="captured" data-side={opposite(color)} aria-label={translateUi(`${colorNames[color]}이 잡은 기물: ${captured.map(p => pieceNames[p]).join(', ') || '없음'}`)}>
          {captured.length>0&&<b aria-hidden="true">{captured.length}</b>}
          {translateUi(captured.map((type, index) => <Piece key={index} type={type} color={opposite(color)} civilization={players[opposite(color)]} revived={game instanceof AbilityGame ? ordinaryGraves[index]?.revived : undefined} lives={game instanceof AbilityGame ? ordinaryGraves[index]?.lives : undefined} skill={game instanceof AbilityGame ? game.loadouts[opposite(color)].piece : undefined} small />))}
        </div>
        {sealedGraves.length>0&&<div className="hades-vault" aria-label={translateUi('하데스의 봉인')}><span className="hades-vault-label">{translateUi('하데스의 봉인')} · {sealedGraves.length}</span><div>{sealedGraves.map(p=><span key={p.id} title={translateUi('부활 봉인')}><Piece type={p.type} color={p.owner} civilization={players[p.owner]} lives={p.lives} revived={p.revived} skill={game instanceof AbilityGame?game.loadouts[p.owner].piece:undefined} small/></span>)}</div></div>}
        {translateUi(started && (placementOwner ?? game.turn()) === color && !status.over && <span className="turn-tag">{translateUi(placementOwner ? '준비' : '차례')}</span>)}
        {game instanceof AbilityGame && game.state.clocks && <MatchClock
          ms={game.state.clocks[color]} increment={game.rules?.increment ?? 0}
          running={started && !home && !entering && !suspended && !placementOwner && !inDuel && !status.over && game.turn() === color}
          color={color}
        />}
      </div>
    </div>;
  }

  const localDraft = <Draft onBackgroundChange={setDraftCivilization} initialPicks={rematchPicks} settings={settings} onSettings={() => {setRematchPicks(undefined);setSetupReady(false);}} onStart={(nextPlayers, nextLoadouts) => { window.scrollTo(0,0); setEntering(!matchMedia('(prefers-reduced-motion: reduce)').matches); setPlayers(nextPlayers); setLoadouts(nextLoadouts); setGame(settings.rules?.minutes || Object.values(nextLoadouts).some(l => Object.values(l).some(id => id !== 'pending')) ? new AbilityGame(nextLoadouts,undefined,settings.rules).beginPlacement() : new Chess()); setFlipped(settings.mode === 'ai' && settings.humanColor === 'b'); setStarted(true); }} />;

  if (home || (!started && (!setupReady || settings.mode !== 'online'))) return <HomeScreen initialPage={home?'main':'play'} draftCivilization={draftCivilization} draft={!home && setupReady && !started ? localDraft : undefined} canResume={started || setupReady} onResume={() => setHome(false)} onPlay={next => {
    reset(); setSettings(next); setSetupReady(true); setHome(false);
    try { localStorage.setItem(SETUP_KEY, JSON.stringify(next)); } catch { setStorageError(true); }
  }}/>;
  const recordWarning = archiveError && <SystemNotice kind="storage" onRetry={()=>persistRecord(...archiveError)}>
    {ko?'대전 기록을 저장하지 못했어요.':localize('Could not save match history.')}
  </SystemNotice>;
  return <div inert={entering} className={`app-shell ${started?'is-playing':''} ${entering?'match-entering':''}`} data-ui-theme={started ? opponentCivilization(players, settings, game.turn()) : undefined}>
    {started && (loadouts?.w.piece==='sphinx' || loadouts?.b.piece==='sphinx') && <link rel="preload" as="image" href={sphinxHall}/>}
    {entering&&<VersusScene players={players} loadouts={loadouts} opening/>}
    <main>
      {translateUi(settings.mode === 'online' && online.session && (started || (online.room?.joined && online.room.colorsChosen)) && <OnlineBanner ended={status.over} online={online} onLeave={()=>void leaveOnline()}/>)}
      {translateUi(!started ? settings.mode === 'online' ? !online.session ? <OnlineLobby online={online} onBack={()=>setSetupReady(false)}/> : !online.room?.joined || !online.room.colorsChosen ? <OnlineWaitingRoom online={online} onLeave={()=>void leaveOnline()}/> : <div className='online-draft home-draft-stage'><Draft settings={settings} network={{rules:online.room.rules,bans:online.room.bans,onBan:choice=>online.send({kind:"ban",choice}),picks:online.room.picks,color:online.session.color,busy:online.busy||!!Object.keys(online.room.disconnected??{}).length,connected:online.connected,onPick:choice=>online.send({kind:'pick',choice})}} onSettings={()=>void leaveOnline()} onStart={()=>{}}/></div> : localDraft : <>


      <div className="game-layout">
        <section className={`board-section ${reviewPly!==null?'is-reviewing':''}`} aria-label={translateUi("체스 대전")}>
          {reviewPly!==null?<><MatchReview inMatch game={game} players={players} initialPly={reviewPly} flipped={flipped} viewer={settings.mode==='local'?game.turn():settings.humanColor}/>
            {!watching && <ReviewTimeline ply={reviewPly} total={history.length} seek={setReviewPly} exit={exitReview} live={!status.over && !practice}/>}
          </>:<>
          {translateUi(playerBar(topColor))}
          <div className={`board-with-evaluation ${game instanceof AbilityGame ? 'board-with-active' : ''}`}>
          {translateUi(game instanceof AbilityGame && <aside className="skill-rail" data-civilization={players[activeOwner]} aria-label={translateUi("문명과 기물 능력")}>
            {!placementOwner && <PlayerSkills rail="passive" onInspect={watching ? setInspecting : undefined} game={game} color={activeOwner} civilization={players[activeOwner]} name={getCivilization(players[activeOwner]).name}/>}
            {placementOwner && placementCard && <>
              <span className="skill-rail-label">{translateUi("시작 배치")}</span>
              {choosingLaw ? <SkillDial passive orbit={placementHuman} card={placementCard}
                name={placementCard.name} label={ko?'12표법 선택창':localize('Twelve Tables selection')}
                status={!placementHuman ? (ko?'상대 선택 중':localize('Waiting')) : lawHidden ? (ko?'법 선택':localize('Choose law')) : (ko?'보드 보기':localize('View board'))}
                hint={ko?'다시 누르면 법 선택창을 열고 닫습니다.':localize('Toggle the law selection screen.')}
                armed={!lawHidden} disabled={!placementHuman || !!confirm} onClick={()=>setLawHidden(!lawHidden)}/>
                : <SkillDial passive orbit={canPlace && !placementSquare} card={placementCard}
                name={placementCard.name} label={translateUi(placementCard.name)+(placementSquare?(ko?' 선택 취소':localize(' · Clear selection')):(ko?' 위치 선택':localize(' · Select position')))}
                status={!placementHuman ? '상대 배치 중' : placementSquare ? (ko?'선택 취소':localize('Clear selection')) : (ko?'위치 선택':localize('Select position'))}
                hint={placementHuman ? '보드에서 배치할 칸을 누르세요.' : ''}
                armed={!!placementSquare} disabled={!canPlace}
                onClick={focusPlacement}/>}
            </>}
            {watching ? !placementOwner && <SpectatorSkills flipped={flipped} game={game} color={activeOwner} civilization={players[activeOwner]}
              name={getCivilization(players[activeOwner]).name} over={status.over} onInspect={setInspecting}/> : <>
            {(!practice || game.loadouts[activeOwner].active !== "pending") && <>
            <span className="skill-rail-label">{translateUi("액티브")}</span>
            <ActiveButton civilization={players[activeOwner]} game={game} target={activeTarget} owner={activeOwner} onToggle={() => { setSelected(null); activeTarget.toggle(); }} />
            </>}
            {(!practice || game.loadouts[activeOwner].piece !== "pending") && <PieceSkillButtons flipped={flipped} onSelect={sq=>{setPieceMode('');setSelected(sq);}} civilization={players[activeOwner]} owner={activeOwner} game={game} square={selected} mode={pieceMode} enabled={humanTurn && !confirm && !promotion && !game.state.duel && !activeTarget.armed} onMode={mode => { setPieceMode(mode); setPieceCargo(mode === 'deploy' ? pieceInfo?.cargo[0] ?? '' : ''); }} />}
            </>}
          </aside>)}
          <EvaluationBar analysis={analysis} ply={practice ? 0 : history.length} players={players} game={game} revision={revision} resigned={resigned} flipped={flipped} viewer={settings.mode === 'local' ? game.turn() : settings.humanColor} />
          <div data-board-theme={opponentCivilization(players, settings, game.turn())} className={`board-frame ${!started ? 'awaiting-start' : ''}`}>
            <div className={`board ${dragVisual ? 'is-dragging' : ''} ${activeTarget.armed || pieceMode ? 'is-targeting' : ''}`} ref={boardRef} {...marks.events} onPointerLeave={()=>{if(canPlace) setPlacementHover(null);}} role="group" aria-label={translateUi("체스판. 클릭 또는 드래그로 이동. 방향키로 칸 이동, Enter로 선택")}>
              {translateUi(ranks.flatMap((rank, row) => files.map((file, column) => {
                const square = `${file}${rank}` as Square;
                const piece = boardGame.get(square);
                const possible = moves.some(move => move.to === square); const abilityNote = boardGame instanceof AbilityGame ? boardGame.squareNote(square) : ''; const viewer = settings.mode !== 'local' ? settings.humanColor : boardGame.turn(); const fogged = boardGame instanceof AbilityGame && boardGame.state.stormUntil[viewer] > 0 && boardGame.state.stormUntil[viewer] >= boardGame.state.turns[viewer] && (viewer === 'w' ? rank >= 5 : rank <= 4);
                const markerNote = abilityNote.split(' · ').filter(note => !note.startsWith('성화 ') && !note.startsWith('영광 ') && !note.startsWith('재사용 ') && !note.startsWith('심판 ') && !note.startsWith('탑승 ') && !['행동불가', '무장해제', '매혹', '추가 목숨', '사막', '피라미드', '도로', '포위망'].includes(note)).join(' · ');
                const cooldownUnit = boardGame instanceof AbilityGame ? boardGame.unit(square) : undefined;
                const checked = piece?.type === 'k' && piece.color === boardGame.turn() && boardGame.isCheck();
                return <button key={square} type="button" data-square={square} data-practice-hint={guide.marked && !fogged && guide.squares.includes(square) || undefined} data-queued={queued?.from===square||queued?.to===square}
                  className={`square ${placementArea.includes(square) ? 'placement-preview' : ''} ${flameChoices.some(a=>a.to===square) ? 'vesta-choice' : activeTarget.valid.has(square) ? 'active-target' : ''} ${activeTarget.chosen.has(square) ? 'judgment-chosen' : ''} ${activeTarget.area.includes(square) ? 'active-area' : ''} ${(file.charCodeAt(0) - 97 + rank) % 2 === 1 ? 'dark' : 'light'} ${selected === square ? 'selected' : ''} ${highlightsSquare(boardLastMove, square) ? 'last-move' : ''} ${checked ? 'in-check' : ''} ${piece?.color === boardGame.turn() && humanTurn ? 'can-drag' : ''} ${dragVisual?.from === square ? 'drag-origin' : ''} ${dragVisual?.over === square ? 'drop-target' : ''}`}
                  title={translateUi(abilityNote || undefined)} aria-label={translateUi(`${square}${fogged ? ' 시야 제한' : piece ? ` ${colorNames[piece.color]} ${pieceNames[piece.type]}` : ' 빈 칸'}${possible ? ' 이동 가능' : ''}${checked ? ' 체크' : ''}`)}
                  aria-pressed={placementOwner ? placementSquare===square : selected===square} disabled={placementOwner ? !canPlace : (!humanTurn&&!queueing) || (boardGame instanceof AbilityGame && !!boardGame.state.duel)}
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
                  {translateUi(boardGame instanceof AbilityGame && <BoardTerrain game={boardGame} square={square} row={row} column={column} flipped={flipped}/>)}
                  {translateUi((pieceTargets.has(square) || pieceArea.includes(square)) && <span className={`piece-target-mark ${pieceMode ? 'armed' : ''} ${pieceArea.includes(square) ? 'area' : ''}`} aria-label={translateUi(pieceMode ? '스킬 적용 대상' : '스킬 가능 대상')} />)}
                  {translateUi(activeTarget.area.includes(square) && <span className="target-mark" />)}{translateUi(column === 0 && <span className="rank-label">{translateUi(rank)}</span>)}
                  {translateUi(row === 7 && <span className="file-label">{translateUi(file)}</span>)}
                  {translateUi(!fogged && piece && <Piece key={`${square}-${piece.type}-${piece.color}`} type={piece.type} color={piece.color} civilization={players[piece.color]} revived={boardGame instanceof AbilityGame ? boardGame.unit(square)?.revived : undefined} lives={boardGame instanceof AbilityGame ? boardGame.unit(square)?.lives : undefined} skill={boardGame instanceof AbilityGame ? boardGame.loadouts[piece.color].piece : undefined} />)}
                  {translateUi(!fogged && boardGame instanceof AbilityGame && <PieceStatusEffects game={boardGame} square={square} />)}{translateUi(!fogged && cooldownUnit && boardGame instanceof AbilityGame && <BoardCooldown game={boardGame} unit={cooldownUnit}/>)}{translateUi(markerNote && !fogged && <span className="ability-marker">{translateUi(markerNote)}</span>)}{translateUi(possible && <span className={piece ? 'capture-ring' : 'move-dot'} />)}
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
                <span><b>{game.moveNumber()-1}</b>{ko?'턴 완료':localize(game.moveNumber()===2?' full move':' full moves')}</span>
                <span><b>{history.length}</b>{ko?'수':localize(history.length===1?' ply':' plies')}</span>
              </>}
            </span>
            <div>
            <button onClick={undo} disabled={settings.mode === 'online' || !started || (!canUndoTurn(game, settings) && !resigned)}><RotateCcw size={19} /> {translateUi(settings.mode === 'ai' ? '내 차례로 무르기' : '한 수 무르기')}</button>
            <button onClick={() => setFlipped(value => !value)}><ArrowLeftRight size={19} />{translateUi(" 보드 뒤집기")}</button>
          </div></div>
          </>}
        </section>

        <aside className="side-panel">
          <MatchAtmosphere showHome={!practice && settings.mode!=='online'} panel={historyPanel} entering={entering}
            guide={<MatchTools practice={!!practice} mode={settings.mode} abilities={game instanceof AbilityGame} />} audioState={{
            round: game, fresh: !practice && game !== restored?.game, ply: history.length + (pendingBoard ? 1 : 0),
            move: pendingBoard || !(game instanceof AbilityGame) || game.lastActionKind === 'move' || game.lastActionKind === 'duel' || game.lastActionKind === 'skill' || lastMove?.captured ? boardLastMove : undefined,
            skillAction: !pendingBoard && game instanceof AbilityGame && game.lastActionKind === 'skill' ? game.analysisStep(history.length-1).action : undefined,
            player: watching || settings.mode === 'local' ? undefined : settings.humanColor,
            check: pendingBoard ? pendingBoard.isCheck() : status.kind === 'check', over: status.over,
            mate: status.over && !resigned && !(game instanceof AbilityGame && game.winner()) && game.isCheckmate(),
            reviewing: reviewPly !== null, illegal: illegalAttempts,
            request: settings.mode === 'online' && !!online.room?.rematch && online.room.rematch.color !== online.session?.color,
            clocks: game instanceof AbilityGame && game.state.clocks ? {...game.state.clocks} : null,
          }} civilization={opponentCivilization(players, settings, game.turn())}/>
          <>
            {!watching && placementOwner && !choosingLaw && placementCard && reviewPly===null ?
              <TerrainPlacement owner={placementOwner} civilization={players[placementOwner]}
                name={placementCard.name} roads={placementCard.id==='roads'} human={placementHuman}
                square={placementTarget} locked={!!placementSquare} area={placementArea} axis={placementAxis}
                onAxis={setPlacementAxis} onClear={clearPlacement} onConfirm={confirmPlacement}/>
              : watching && !status.over && !ai.error ?
                <SpectatorStatus players={players} rank={rankName} active={activeOwner} paused={suspended}
                  reviewing={reviewPly !== null} placing={!!placementOwner} check={status.kind==='check'} duel={inDuel}/>
              : <TurnStatus status={status} turn={game.moveNumber()} color={placementOwner ?? game.turn()}
                  ai={aiTurn} error={ai.error} retry={ai.retry} reviewing={reviewPly !== null}
                  online={settings.mode !== 'online' ? null : !online.connected ? 'offline' :
                    online.busy ? 'sending' : game.turn() !== settings.humanColor ? 'waiting' : null}
                  placement={!placementOwner ? null : !placementHuman ? 'waiting' :
                    !choosingLaw ? 'terrain' : lawHidden ? 'hidden' : 'law'}
                  action={inDuel ? 'duel' : promotion ? 'promotion' : activeTarget.armed || pieceMode ? 'skill' :
                    game instanceof AbilityGame && (game.state.extraAction || game.state.vestaBonus) ? 'bonus' : null}
                  queued={queued?.to ? queued.from+' → '+queued.to : undefined}
                  onNew={practice ? undefined : ()=>setConfirm('new')}/>}
            {reviewPly!==null && !watching && !status.over && !practice && <div className="review-live">
              {game instanceof AbilityGame && game.state.clocks ? <>
                {(['w','b'] as const).map(color=><div key={color}>
                  {translateUi(colorNames[color])}
                  <MatchClock ms={game.state.clocks![color]} color={color} increment={0} running={!inDuel && game.turn()===color}/>
                </div>)}
              </> : <span>{ko?'복기 중에도 실전은 계속됩니다.':localize('The match continues during review.')}</span>}
            </div>}
            {reviewPly===null && <>
              {(!!flameChoices.length || flameBonus) && <SkillGuide
                card={skills[players[activeOwner]].active.find(card=>card.id==='vesta')}
                name="베스타" label={ko?'액티브 · 성화':localize('Active · Sacred flame')}
                hint={flameChoices.length ? (ko?'성화를 이어받을 아군을 선택하세요.':localize('Select an ally to inherit the flame.'))
                  : endFlameTurn ? (ko?'같은 기물로 한 번 더 이동하거나 턴을 종료하세요.':localize('Move the same piece again or end your turn.'))
                  : (ko?'성화 기물로 먼저 이동하세요. 이후 일반 수를 둡니다.':localize('Move the flame bearer first, then play your regular move.'))}>
                {endFlameTurn && <button className="guide-end" disabled={!!confirm || !!promotion} onClick={()=>performAbility(endFlameTurn)}>{translateUi('턴 종료')}</button>}
              </SkillGuide>}
              {translateUi(!watching && game instanceof AbilityGame && <ActiveGuide flipped={flipped} game={game} target={activeTarget} players={players} />)}
              {translateUi(game instanceof AbilityGame && selected && !activeTarget.armed && <PieceSkillGuide game={game} square={selected} players={players} mode={pieceMode} cargo={pieceCargo} onCargo={setPieceCargo} onCancel={()=>{setPieceMode('');setPieceCargo('');}} />)}
            </>}
            {practice && reviewPly===null && <PracticeGuide practice={practice} guide={guide} flipped={flipped}/>}
            {recordWarning}
            {storageError && !practice && settings.mode!=='online' && <SystemNotice kind="storage" onRetry={()=>retrySave(n=>n+1)}>
              {ko?'자동 저장 실패. 새로고침하면 대전이 사라질 수 있어요.':localize('Autosave failed. Reloading may lose this match.')}
            </SystemNotice>}
            {!practice && settings.mode!=='online' && <RecoveryNotice failed={storageError}>
              {ko?'자동 저장이 다시 작동합니다.':localize('Autosave is working again.')}
            </RecoveryNotice>}
            <MatchHistory completedTurns={game.moveNumber()-1} panelRef={setHistoryPanel} drawControl={!watching&&!practice&&!status.over&&!placementOwner&&!(game instanceof AbilityGame&&game.state.duel)&&
              <button className="draw-button" disabled={!!quiz||!!online.room?.quiz||online.busy||reviewPly!==null||(settings.mode==='ai'&&!humanTurn)}
                onClick={()=>onlineOffer?answerDraw(false):setDraw('offer')}>{onlineOffer?(ko?'제안 취소':localize('Cancel')):(ko?'무승부 제안':localize('Draw'))}</button>} onAnalyze={analyze} spectator={watching ? {paused:suspended, toggle:()=>{setReviewPly(null);setPaused(!suspended);}} : undefined} practiceControls={practice ? <>
              <button className="practice-reset" onClick={onReset}><RotateCcw size={22}/>{ko?'초기화':localize('Reset')}</button>
              <button className="practice-return" onClick={onExit}><Clapperboard size={22}/>{ko?'시연으로':localize('Back to demo')}</button>
            </> : undefined} onAction={setConfirm} moves={history} players={players} listRef={historyRef} onReview={ply=>{setSelected(null);setPieceMode('');activeTarget.cancel();setReviewPly(ply);}} reviewPly={reviewPly} onLive={exitReview} onFlip={()=>setFlipped(value=>!value)} live={!status.over} waiting={watching && paused ? (ko?'관전 일시정지':localize('Paused')) : watching && placementOwner ? (ko?'AI 배치 중':localize('AI placing pieces')) : placementOwner ? '먼저 시작 준비를 완료하세요.' : aiTurn ? 'AI가 첫 수를 고르고 있어요.' : '체스판에서 기물을 움직여 보세요.'}/>
            {translateUi(game instanceof AbilityGame && <AbilityPanel compact game={game} players={players} enabled={humanTurn && !confirm} onAction={performAbility} onUndo={watching || settings.mode === 'online' ? undefined : undo} undoEnabled={reviewPly===null && started && !confirm && canUndoTurn(game, settings)} undoLabel={settings.mode === 'ai' ? '내 차례로 무르기' : '한 수 무르기'} />)}

          </>
        </aside>
      </div>
      </>)}
      <footer><span>{translateUi("문명체스")}</span><span>{translateUi("같은 체스판, 서로 다른 문명의 시작.")}</span><span>{translateUi((watching ? 'AI VS AI' : settings.mode === 'online' ? 'ONLINE PVP' : settings.mode === 'ai' ? 'VS AI' : 'LOCAL PLAY') + (game instanceof AbilityGame && game.state.clocks ? ' · TIMED' : ' · NO TIMER'))}</span></footer>
    </main>
    {analyzing && analyze && <GameAnalysis analysis={analysis} game={game} players={players} flipped={flipped} onClose={()=>setAnalyzing(false)}/>}
    {translateUi(!practice && started && status.over && <VictoryScene rankResult={rankResult} notice={recordWarning} loadouts={loadouts} actions={history.length} completed={game.moveNumber()-1} perspective={settings.mode==='ai'||settings.mode==='online'?settings.humanColor:undefined} delay={resigned?0:lastMove?.captured==='k'?860:lastMove?.promotion?710:lastMove?.captured?420:0} onAnalyze={analyze} winner={status.kind === 'draw' ? null : resigned ? opposite(resigned) : game instanceof AbilityGame && game.winner() || opposite(game.turn())} players={players} detail={status.detail} onNew={() => setConfirm('new')} />)}
    {translateUi(dragVisual && <div className="drag-layer" aria-hidden="true"><div className="drag-piece" style={{ left: dragVisual.x, top: dragVisual.y, width: dragVisual.size, height: dragVisual.size }}><Piece type={dragVisual.type} color={dragVisual.color} civilization={players[dragVisual.color]} revived={game instanceof AbilityGame ? game.unit(dragVisual.from)?.revived : undefined} lives={game instanceof AbilityGame ? game.unit(dragVisual.from)?.lives : undefined} skill={game instanceof AbilityGame ? game.loadouts[dragVisual.color].piece : undefined} /></div></div>)}
    {translateUi(settings.mode === 'online' && <OnlineQuiz online={online}/>)}
    {translateUi(quiz && <SphinxChallenge onResolve={correct => performAbility({ ...quiz, quiz: correct })} />)}
    {promotion && !quiz && <PromotionDialog flipped={flipped} board={boardRef} {...promotion} color={game.turn()} civilization={players[game.turn()]}
      skill={game instanceof AbilityGame ? game.loadouts[game.turn()].piece : undefined}
      onClose={()=>setPromotion(null)} onChoose={type=>commit(promotion.from,promotion.to,type)}/>}
    {settings.mode==='online' && online.room?.rematch && !confirm && <MatchOffer
      mode={online.room.rematch.color===online.session?.color?'rematch-wait':'rematch-reply'}
      players={players} requester={online.room.rematch.color} keepSkills={online.room.rematch.mode==='loadouts'}
      blocked={online.busy||!online.connected} error={online.error}
      onClose={()=>void online.send({kind:'rematch-answer',accept:false})}
      onAccept={()=>void online.send({kind:'rematch-answer',accept:true})}/>}
    {!confirm && !status.over && (draw||incoming) && !(settings.mode==='online' && online.room?.rematch) && <MatchOffer
      mode={draw==='rejected'?'rejected':incoming||settings.mode==='local'?'draw-reply':'draw-offer'}
      players={players} requester={onlineOffer ?? (settings.mode==='local'?game.turn():settings.humanColor)}
      blocked={!!incoming && (online.busy||!online.connected)} error={incoming?online.error:null}
      onClose={()=>incoming?answerDraw(false):setDraw(null)} onAccept={()=>answerDraw(true)}/>}
    {confirm && <MatchDecision kind={confirm} players={players} resigning={resigningColor}
      over={status.over} hasSkills={!!loadouts} online={settings.mode==='online'}
      blocked={settings.mode==='online' && (online.busy || !online.connected)}
      pending={settings.mode==='online' && !!online.room?.rematch} closed={settings.mode==='online' && !!online.room?.closedBy}
      error={settings.mode==='online' ? online.error : null} onClose={()=>setConfirm(null)}
      onRestart={mode=>{
        if(mode!=='setup') rematch(mode==='repeat');
        else if(settings.mode==='online') void leaveOnline();
        else reset();
      }}
      onResign={()=>{
        if(settings.mode==='online') {
          void online.send({kind:'resign'}).then(ok=>{if(ok)setConfirm(null);});
        } else {
          ai.cancel(); setResigned(resigningColor); setSelected(null); setConfirm(null);
        }
      }}/>}

  </div>;
}
