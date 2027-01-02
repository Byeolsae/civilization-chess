import test from "node:test";
import assert from "node:assert/strict";
import { AbilityGame, highlightsSquare, type AbilityAction } from "../src/AbilityGame";
import type { Loadouts } from "../src/draft";
import { chooseAbilityAction } from "../src/abilityAi";
import { moveLabel } from "../src/turnNotation";
const blank = { passive: "pending", active: "pending", piece: "pending" };
const create = (
  w: Partial<typeof blank> = {},
  b: Partial<typeof blank> = {},
  fen?: string,
) =>
  new AbilityGame(
    { w: { ...blank, ...w }, b: { ...blank, ...b } } as Loadouts,
    fen,
  );
const skill = (g: AbilityGame, id: string, from?: string, to?: string) => {
  const a = g
    .actions()
    .find(
      (a) =>
        a.skill === id && (!from || a.from === from) && (!to || a.to === to),
    );
  assert.ok(a, `Missing ${id} ${from} ${to}`);
  g.perform(a);
};

test("six plies complete three turns and Black alone advances the number", () => {
  const g = create();
  assert.equal(g.moveNumber(), 1);
  for (const [from,to] of [["e2","e4"],["e7","e5"],["g1","f3"],["b8","c6"],["f1","b5"],["a7","a6"]]) {
    g.move({from,to});
  }
  assert.deepEqual(g.history({verbose:true}).map(moveLabel), ["1.","1...","2.","2...","3.","3..."]);
  assert.equal(g.moveNumber(),4);
  assert.equal(g.reviewPosition(4).moveNumber(),3);
  assert.equal(AbilityGame.restoreSave(g.save()).moveNumber(),4);
  g.undo();
  assert.equal(g.moveNumber(),3);
  assert.equal(g.turn(),"b");
});

test("castling is one ply and a black skill completes the same turn", () => {
  const g = create({}, {piece:"minotaur"}, "4k3/8/2n5/8/8/8/8/4K2R w K - 0 1");
  g.move({from:"e1",to:"g1"});
  assert.equal(g.get("f1")?.type,"r");
  skill(g,"minotaur","c6","c6");
  assert.deepEqual(g.history({verbose:true}).map(moveLabel),["1.","1..."]);
  assert.equal(g.moveNumber(),2);
  g.move({from:"g1",to:"h1"});
  assert.equal(g.unit("c6")!.cooldownUntil-g.state.turns.b,4);
  assert.equal(g.moveNumber(),2);
});

test("a black-to-move FEN keeps its full move number", () => {
  const g = create({}, {}, "4k3/8/8/8/8/8/8/4K3 b - - 0 17");
  assert.equal(moveLabel(g.move({from:"e8",to:"e7"})),"17...");
  assert.equal(g.moveNumber(),18);
});

test("variant starts with normal moves and restores board and abilities after undo", () => {
  const g = create();
  assert.equal(g.moves({ verbose: true }).length, 20);
  const before = g.fen();
  g.move({ from: "e2", to: "e4" });
  g.move({ from: "e7", to: "e5" });
  g.undo();
  g.undo();
  assert.equal(g.fen(), before);
});
test("Sparta loses a life without displacing either combatant", () => {
  const g = create(
    {},
    { piece: "sparta" },
    "4k3/8/8/8/3p4/2B5/8/4K3 w - - 0 1",
  );
  g.move({ from: "c3", to: "d4" });
  assert.equal(g.get("c3")?.type, "b");
  assert.equal(g.get("d4")?.color, "b");
  assert.equal(g.unit("d4")?.lives, 1);
  assert.equal(g.turn(), "b");
  g.undo();
  assert.equal(g.unit("d4")?.lives, 2);
});
test("democracy permits king capture and loses only when its last pawn is gone", () => {
  const g = create(
    {},
    { passive: "democracy" },
    "4k3/p7/8/8/8/8/4R3/4K3 w - - 0 1",
  );
  g.move({ from: "e2", to: "e8" });
  assert.equal(g.winner(), null);
  assert.equal(g.turn(), "b");
  g.move({ from: "a7", to: "a6" });
  assert.ok(g.moves({ verbose: true }).length);
});
test("Pilum prevents captures but permits quiet moves through the next affected turn", () => {
  const g = create(
    { active: "pilum" },
    {},
    "4k3/8/8/8/3r4/3P4/8/4K3 w - - 0 1",
  );
  skill(g, "pilum", undefined, "d4");
  const moves = g.moves({ square: "d4", verbose: true });
  assert.ok(moves.length);
  assert.equal(
    moves.some((m) => m.to === "d3"),
    false,
  );
  g.move({ from: "d4", to: "d5" });
  g.move({ from: "e1", to: "f1" });
  assert.equal(g.unit("d5")?.effects.disarm, undefined);
});
test("Zeus is once per game and pyramid blocks shock propagation", () => {
  const g = create({ active: "zeus" }, { passive: "pyramid" });
  skill(g, "zeus", undefined, "d7");
  assert.equal(g.history({verbose:true})[0].san, "제우스 d7 (차단)");
  assert.equal(g.unit("d7")?.effects.shock, undefined);
  assert.equal(g.state.activeUsed.w, true);
  g.undo();
  assert.equal(g.state.activeUsed.w, false);
});
test("ballista penetrates allies and imposes three intervening own turns of reload", () => {
  const g = create(
    { piece: "ballista" },
    {},
    "4k3/8/8/8/p7/8/P7/R3K3 w - - 0 1",
  );
  skill(g, "ballista", "a1", "a4");
  assert.equal(g.get("a4"), undefined);
  assert.equal(g.get("a1")?.type, "r");
  assert.equal(g.unit("a1")?.cooldownUntil, 5);
});
test("trojan carries and deploys pawns without creating graves", () => {
  const g = create({ piece: "trojan" });
  skill(g, "trojan", "b1", "b2");
  assert.equal(g.get("b2"), undefined);
  assert.equal(g.graves("w").length, 0);
  g.move({ from: "e7", to: "e5" });
  skill(g, "deploy", "b1", "b2");
  assert.equal(g.get("b2")?.type, "p");
});
test("mummy waits for the captor to leave and revives on the second owner turn; undo restores waiting", () => {
  const g = create({ piece: "mummy" }, {}, "4k3/8/8/8/1b6/P7/8/4K3 b - - 0 1");
  g.move({ from: "b4", to: "a3" });
  assert.equal(g.get("a3")?.color, "b");
  assert.equal(g.state.pieces["w-a3"].revived, false);
  assert.equal(g.state.pieces["w-a3"].square, null);
  g.move({from:'e1',to:'f1'});
  g.move({from:'a3',to:'b4'});
  assert.equal(g.get('a3')?.color,'w');
  assert.equal(g.state.pieces['w-a3'].revived,true);
  g.undo();
  assert.equal(g.state.pieces['w-a3'].square,null);
  assert.equal(g.state.pieces['w-a3'].revived,false);
});
test('mummy revival expires after three occupied owner-turn starts', () => {
  const g=create({piece:'mummy'},{},'4k3/8/8/8/1b6/P7/8/4K3 b - - 0 1');
  g.move({from:'b4',to:'a3'});
  g.move({from:'e1',to:'f1'});g.move({from:'e8',to:'f8'});
  assert.equal(g.state.pieces['w-a3'].revived,false);
  g.move({from:'f1',to:'g1'});g.move({from:'f8',to:'g8'});
  assert.equal(g.state.pieces['w-a3'].revived,true);
  assert.equal(g.state.pieces['w-a3'].mummyAt,undefined);
  assert.equal(g.state.pieces['w-a3'].square,null);
});
test("Osiris restores a dead ally and Hades can seal three distinct enemy graves", () => {
  const g = create(
    { active: "osiris" },
    {},
    "4k3/8/8/8/1b6/P7/8/4K3 b - - 0 1",
  );
  g.move({ from: "b4", to: "a3" });
  skill(g, "osiris", undefined, "a2");
  assert.equal(g.get("a2")?.type, "p");
  assert.equal(g.state.activeUsed.w, true);
  const h = create({ active: "hades" });
  for (const id of ["b-a7", "b-b7", "b-c7"]) h.state.pieces[id].square = null;
  skill(h, "hades");
  assert.equal(h.history({verbose:true})[0].san, "하데스 Pa7 · Pb7 · Pc7");
  assert.equal(h.state.pieces["b-a7"].sealed, true);
});
test("desert limits sliders while knights retain their leap; siege excludes kings", () => {
  const g = create({ active: "set" }, {}, "4k3/8/8/3r4/8/8/8/4K3 w - - 0 1");
  skill(g, "set", undefined, "d4");
  assert.equal(
    g.moves({ square: "d5", verbose: true }).some((m) => m.to === "d1"),
    false,
  );
  const s = create({ active: "alesia" });
  assert.equal(
    s.actions().some((a) => a.skill === "alesia" && a.to === "d1"),
    false,
  );
});
test("old Anubis trap saves replay but new casts cannot create traps", () => {
  const loadouts = {w:{...blank,active:'anubis'},b:{...blank}} as Loadouts;
  const oldCast: AbilityAction = {kind:'skill',skill:'anubis',from:'e1',to:'a6'};
  assert.throws(()=>new AbilityGame(loadouts).perform(oldCast));
  const g = AbilityGame.restoreSave({version:1,loadouts,actions:[oldCast,{kind:'move',from:'a7',to:'a6'}],clocks:null,clocksBefore:[]});
  assert.equal(g.get('a6'),undefined);
  assert.equal(g.state.zones.length,0);
  assert.equal(g.state.activeUsed.w,true);
});

test("Cleopatra changes allegiance temporarily without moving either piece", () => {
  const g = create(
    { piece: "cleopatra" },
    {},
    "4k3/8/8/8/3p4/2Q5/8/4K3 w - - 0 1",
  );
  skill(g, "cleopatra", "c3", "d4");
  assert.equal(g.get("d4")?.color, "w");
  assert.equal(g.get("c3")?.type, "q");
  g.move({ from: "e8", to: "f8" });
  g.move({ from: "e1", to: "f1" });
  assert.equal(g.get("d4")?.color, "b");
});
test("Sphinx failed answer cancels capture but spends the attackers turn", () => {
  const g = create(
    {},
    { piece: "sphinx" },
    "4k3/8/8/8/3n4/2B5/8/4K3 w - - 0 1",
  );
  assert.equal(g.needsQuiz("c3", "d4"), true);
  g.perform({ kind: "move", from: "c3", to: "d4", quiz: false });
  assert.equal(g.get("d4")?.type, "n");
  assert.equal(g.get("c3")?.type, "b");
  assert.equal(g.turn(), "b");
});
test("gladiator opens a bounded duel, resumes the main game and supports undo", () => {
  const g = create(
    { piece: "gladiator" },
    {},
    "4k3/8/8/8/3r4/2B5/8/4K3 w - - 0 1",
  );
  const before = g.fen();
  skill(g, "gladiator", "c3", "d4");
  assert.ok(g.state.duel);
  assert.equal(g.get("c3"), undefined);
  for (let n = 0; n < 8 && g.state.duel; n++) g.perform(g.actions()[0]);
  assert.equal(g.state.duel, null);
  assert.equal(g.moveNumber(),1);
  while (g.history().length) g.undo();
  assert.equal(g.fen(), before);
});
test("philosophy no longer enables a clock or a time bonus", () => {
  const g = create({ passive: "philosophy" });
  assert.equal(g.state.clocks, null);
  assert.equal(g.tick(780000), false);
  assert.equal(g.winner(), null);
  assert.ok(g.actions().length);
});
test("ability journal replay preserves effects and AI returns a legal action without mutation", () => {
  const g = create({ active: "pilum" });
  skill(g, "pilum", undefined, "b8");
  const data = g.save();
  const restored = AbilityGame.restoreSave(data);
  assert.equal(restored.fen(), g.fen());
  assert.deepEqual(restored.state, g.state);
  const before = JSON.stringify(g.state);
  const action = chooseAbilityAction(g, "easy");
  assert.ok(action);
  assert.equal(JSON.stringify(g.state), before);
  g.perform(action);
});
test("Olympics grants one same-piece action on the third successful capture", () => {
  const g = create(
    { passive: "olympics" },
    {},
    "4k3/8/8/8/3p4/2B5/8/4K3 w - - 0 1",
  );
  g.unit("c3")!.glory = 2;
  g.move({ from: "c3", to: "d4" });
  assert.equal(g.turn(), "w");
  assert.equal(g.state.extraAction, "w-c3");
  assert.ok(g.moves({ verbose: true }).every((m) => m.from === "d4"));
  g.move({ from: "d4", to: "c3" });
  assert.equal(g.turn(), "b");
  assert.equal(g.state.turns.w, 1);
  assert.equal(g.moveNumber(),1);
  assert.deepEqual(g.history({verbose:true}).map(moveLabel),["1.","1."]);
  g.move({from:"e8",to:"e7"});
  assert.equal(g.moveNumber(),2);
});
test("River Flow never grants the old fourth-turn bonus advance", () => {
  const g = create({ passive: "nile" });
  g.state.turns.w = 4;
  assert.equal(g.moves({ square: "a2", verbose: true }).some((m) => m.to === "a5"), false);
  g.state.turns.w = 5;
  assert.equal(
    g.moves({ square: "a2", verbose: true }).some((m) => m.to === "a5"),
    false,
  );
});
test("roads jump one ally onto a road but never jump an enemy", () => {
  const g = create({ passive: "roads" });
  assert.ok(
    g.moves({ square: "a1", verbose: true }).some((m) => m.to === "a3"),
  );
  g.state.pieces["w-a2"].owner = "b";
  assert.equal(
    g.moves({ square: "a1", verbose: true }).some((m) => m.to === "a3"),
    false,
  );
});
test("legion absorbs one shock per pawn and Minotaur stuns neighboring enemies", () => {
  const g = create({ active: "zeus" }, { passive: "legion" });
  skill(g, "zeus", undefined, "a7");
  assert.equal(g.unit("a7")?.effects.shock, undefined);
  assert.equal(g.unit("a7")?.legionSpent, true);
  const m = create(
    { piece: "minotaur" },
    {},
    "4k3/8/8/8/3p4/3N4/8/4K3 w - - 0 1",
  );
  skill(m, "minotaur", "d3", "d3");
  assert.equal(m.moves({ square: "d4", verbose: true }).length, 0);
  assert.equal(m.unit("d3")?.cooldownUntil, 6);
});
test("Praetorian blocks a king attack without killing either participant", () => {
  const g = create(
    { piece: "praetorian" },
    {},
    "4k3/8/8/8/8/4r3/3N4/4K3 b - - 0 1",
  );
  g.move({ from: "e3", to: "e1" });
  assert.equal(g.get("e1")?.type, "k");
  assert.equal(g.get("d2")?.type, "n");
  assert.equal(g.unit("d2")?.lives,1);
  assert.equal(g.get("e3")?.type,"r");
  assert.equal(g.turn(),"w");
  assert.equal(g.isCheck(),true);
  assert.equal(g.graves("w").length,0);
  assert.equal(g.graves("b").length,0);
});
test("sandstorm starts at four deaths and lasts two opponent turns", () => {
  const g = create({ passive: "sandstorm" });
  for (const id of ["w-a2", "w-b2", "w-c2", "w-d2"])
    g.state.pieces[id].square = null;
  g.move({ from: "e2", to: "e4" });
  assert.equal(g.state.stormUsed.w, true);
  assert.equal(g.state.stormUntil.b, 2);
});
test("Poseidon cannot push off-board and Vesta no longer blocks shock", () => {
  const g = create(
    { active: "poseidon" },
    {},
    "4k3/8/8/8/7p/8/8/4K3 w - - 0 1",
  );
  const a = g
    .actions()
    .find((a) => a.skill === "poseidon" && a.to === "a4" && a.direction === 0)!;
  g.perform(a);
  assert.equal(g.get("h4")?.type, "p");
  const v = create({ active: "vesta" }, { active: "zeus" });
  skill(v, "vesta", undefined, "a2");
  skill(v, "zeus", undefined, "a2");
  assert.ok(v.unit("a2")?.effects.shock);
});
test("online preview is isolated until the confirmed save arrives", () => {
  const game = create();
  const server = create();
  for (const [from,to] of [["e2","e4"],["a7","a6"],["e4","e5"],["d7","d5"],["e5","d6"]]) {
    const before = game.snapshot();
    const saved = game.save();
    const action = game.actions().find(a=>a.kind==="move" && a.from===from && a.to===to)!;
    const preview = game.previewOnlineMove(action)!;
    assert.deepEqual(game.snapshot(),before);
    assert.deepEqual(game.save(),saved);
    server.perform(action);
    game.acceptOnlineSave(server.save());
    assert.equal(preview.fen(),game.fen());
    assert.equal(game.history().length,server.history().length);
  }
});
test("online preview moves both castling pieces, respects promotion and waits for Sphinx", () => {
  const castle = create({}, {}, "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
  const board = castle.previewOnlineMove({kind:"move",from:"e1",to:"g1"})!;
  assert.equal(board.get("f1")?.type,"r");
  assert.equal(board.get("g1")?.type,"k");
  assert.equal(castle.get("h1")?.type,"r");
  const pawn = create({}, {}, "4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
  assert.equal(pawn.previewOnlineMove({kind:"move",from:"a7",to:"a8",promotion:"n"})?.get("a8")?.type,"n");
  const sphinx = create({}, {piece:"sphinx"}, "4k3/8/8/8/3n4/2B5/8/4K3 w - - 0 1");
  assert.equal(sphinx.previewOnlineMove({kind:"move",from:"c3",to:"d4"}),null);
});
test("variant castling and en passant preserve ordinary chess behavior", () => {
  const g = create({}, {}, "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
  g.move({ from: "e1", to: "g1" });
  assert.equal(g.get("f1")?.type, "r");
  assert.equal(g.get("h1"), undefined);
  const e = create();
  for (const [from, to] of [
    ["e2", "e4"],
    ["a7", "a6"],
    ["e4", "e5"],
    ["d7", "d5"],
  ])
    e.move({ from, to });
  e.move({ from: "e5", to: "d6" });
  assert.equal(e.get("d5"), undefined);
  assert.equal(e.get("d6")?.color, "w");
});
test("untimed philosophy games remain untimed after reload and undo", () => {
  const g = create({ passive: "philosophy" });
  g.tick(1500);
  g.move({ from: "e2", to: "e4" });
  g.tick(2000);
  g.move({ from: "e7", to: "e5" });
  g.tick(1000);
  const restored = AbilityGame.restoreSave(g.save());
  assert.deepEqual(restored.state.clocks, g.state.clocks);
  restored.undo();
  assert.equal(restored.state.clocks, null);
});
test("mixed ability matches keep legal royal positions and replay complete action journals", () => {
  const loadouts: Loadouts[] = [
    {
      w: { passive: "democracy", active: "poseidon", piece: "trojan" },
      b: { passive: "nile", active: "osiris", piece: "mummy" },
    },
    {
      w: { passive: "roads", active: "alesia", piece: "gladiator" },
      b: { passive: "pyramid", active: "set", piece: "sphinx" },
    },
    {
      w: { passive: "olympics", active: "zeus", piece: "minotaur" },
      b: { passive: "legion", active: "vesta", piece: "praetorian" },
    },
  ];
  for (const loadout of loadouts) {
    const g = new AbilityGame(loadout);
    for (let n = 0; n < 18; n++) {
      const actions = g.actions();
      if (!actions.length) break;
      const a = actions[(n * 37 + 13) % actions.length];
      g.perform(a);
    }
    const replay = AbilityGame.restoreSave(g.save());
    assert.deepEqual(replay.state, g.state);
    assert.equal(replay.fen(), g.fen());
    while (g.history().length) g.undo();
    assert.equal(g.history().length, 0);
  }
});
test("variant checkmate remains checkmate and failed captures do not animate the defender", () => {
  const g = create();
  for (const [from, to] of [
    ["f2", "f3"],
    ["e7", "e5"],
    ["g2", "g4"],
    ["d8", "h4"],
  ])
    g.move({ from, to });
  assert.equal(g.isCheckmate(), true);
  const s = create(
    {},
    { piece: "sparta" },
    "4k3/8/8/8/3p4/2B5/8/4K3 w - - 0 1",
  );
  const move = s.move({ from: "c3", to: "d4" });
  assert.equal(move.captured, undefined);
  assert.equal(move.flags, "s");
});
test('a democracy pawn remains alive while participating in a duel',()=>{
 const g=create({piece:'gladiator'}, {passive:'democracy'},'4k3/8/8/8/3p4/2B5/8/4K3 w - - 0 1');skill(g,'gladiator','c3','d4');assert.equal(g.winner(),null);assert.ok(g.actions().length);
});

test('unshielded guards move forward and capture diagonally for both colors',()=>{
 const white=create({piece:'praetorian'}, {}, '7k/8/8/8/8/2p1p3/3N4/K7 w - - 0 1');
 assert.ok(white.moves({square:'d2',verbose:true}).some(m=>m.to==='f3'));
 white.unit('d2')!.lives=1;
 assert.deepEqual(white.moves({square:'d2',verbose:true}).map(m=>m.to).sort(),['c3','d3','e3']);
 const black=create({}, {piece:'praetorian'}, 'k7/3n4/2P1P3/8/8/8/8/7K b - - 0 1');
 black.unit('d7')!.lives=1;
 assert.deepEqual(black.moves({square:'d7',verbose:true}).map(m=>m.to).sort(),['c6','d6','e6']);
});
test('direct hit spends guard shield; snapshot and undo preserve its movement form',()=>{
 const g=create({piece:'praetorian'}, {}, '7k/8/8/8/3r4/8/3N4/K7 b - - 0 1');
 g.move({from:'d4',to:'d2'});
 assert.equal(g.unit('d2')!.lives,1);assert.equal(g.get('d4')?.type,'r');
 const restored=create({piece:'praetorian'});restored.restore(g.snapshot());
 assert.equal(restored.unit('d2')!.lives,1);
 assert.deepEqual(restored.moves({square:'d2',verbose:true}).map(m=>m.to),['d3']);
 g.undo();assert.equal(g.unit('d2')!.lives,2);
});
test('spent guard cannot protect the king a second time',()=>{
 const g=create({piece:'praetorian'}, {}, '4k3/8/8/8/8/4r3/3N4/4K3 w - - 0 1');
 assert.equal(g.isCheck(),false);
 g.unit('d2')!.lives=1;
 assert.equal(g.isCheck(),true);
});

test("Zeus records each shock in order and restores matching highlights", () => {
  const g = create({active:"zeus"});
  skill(g,"zeus",undefined,"a7");
  for (const board of [g,AbilityGame.restoreSave(g.save())]) {
    const move = board.history({verbose:true})[0];
    assert.equal(move.san,"제우스 Pa7 → Ra8 → Pb7 → Nb8");
    for (const s of ["a7","a8","b7","b8"] as const) {
      assert.ok(highlightsSquare(move,s));
      assert.ok(board.unit(s)?.effects.shock);
    }
    assert.ok(!highlightsSquare(move,"e1"));
  }
});

test("Zeus includes friendly jumps but stops before a protected target", () => {
  const g = create({active:"zeus"}, {}, "7k/8/8/8/3pPp2/8/8/K7 w - - 0 1");
  g.state.zones.push({id:"shield",kind:"pyramid",owner:"b",center:"f4",squares:["f4"],expiresAfter:null,protectedPieces:[]});
  skill(g,"zeus",undefined,"d4");
  const move = g.history({verbose:true})[0];
  assert.equal(move.san,"제우스 Pd4 → Pe4");
  assert.ok(!highlightsSquare(move,"f4"));
});
