// ================= YOUR OWN RUNS =================
// The game keeps every finished run in its history folder. The exe reads them (read only) and this
// turns them into: the History tab (filled in by itself), your own win rates with each card and
// relic (blended into the advice), your record against each boss, and boss prep from your wins.
const MINE = {runs:null, steamId:null, at:0, loading:null, stats:null};

async function loadMine(force){
  if (!EXE) return;
  if (MINE.loading) return MINE.loading;
  if (MINE.runs && !force && Date.now()-MINE.at < 120000) return;
  MINE.loading = (async () => {
    try { const j = await exeApi("/api/history"); MINE.runs = j.runs||[]; MINE.steamId = j.steamId||null; MINE.at = Date.now(); MINE.stats = buildMineStats(); }
    catch(e){ console.error(e); }
    finally { MINE.loading = null; }
  })();
  return MINE.loading;
}
const mineId = id => String(id||"").replace(/^[A-Z]+\./,"");
// which player in a run is you (solo: the only one; co-op: your Steam id)
const mineMe = run => run.players.length===1 ? run.players[0] : (run.players.find(p=>String(p.id)===String(MINE.steamId)) || run.players[0]);

// a game run as a History row (same shape as runs logged by hand)
function mineRecord(run){
  const me = mineMe(run), cls = mineId(me.char).toLowerCase(); if (!CLASSES[cls]) return null;
  const R = {deck:{}, relics:[], strikes:0, defends:0, curses:0};
  for (const id of me.deck||[]){ const k = mineId(id); if (/^STRIKE_/.test(k)) R.strikes++; else if (/^DEFEND_/.test(k)) R.defends++; else if (CURSES.has(k)) R.curses++; else { const x = SAVE_CARD[k]; if (x && !x.starter) R.deck[x.id] = (R.deck[x.id]||0)+1; } }
  for (const id of me.relics||[]){ const x = SAVE_RELIC[mineId(id)]; if (x) R.relics.push(x.id); }
  const an = analyzeRun(R, cls);
  return {date: run.start*1000, seed: run.seed, cls, clsLabel: CLASSES[cls].label, result: run.win?"win":"loss", act: run.acts||1, floor: run.floors,
    asc: run.asc||0, coop: run.players.length>1, engine: an.lead ? ENGINES[cls][an.lead][0] : "Undecided", engineKey: an.lead || null,
    cards: Object.keys(R.deck).map(id=>BY[id]?.name).filter(Boolean), relics: R.relics.map(id=>BY[id]?.name).filter(Boolean), size: an.size,
    abandoned: !!run.abandoned, killedBy: run.killedBy ? niceEnc(run.killedBy) : "", fromGame: true};
}
const niceEnc = id => mineId(id).replace(/_(WEAK|NORMAL|ELITE|BOSS)$/,"").toLowerCase().split("_").filter(Boolean).map(w=>w[0].toUpperCase()+w.slice(1)).join(" ");

// game runs + any logged by hand (by date), newest first
function mergedHistory(){
  const own = (typeof historyList==="function" ? historyList() : S.history) || [];
  if (!MINE.runs) return own;
  const game = MINE.runs.map(mineRecord).filter(Boolean), have = new Set(game.map(g=>g.date));
  return [...game, ...own.filter(h=>!have.has(h.date))].sort((a,b)=>b.date-a.date);
}

// ---- your own numbers: win rate with each card, relic and against each boss ----
function buildMineStats(){
  const st = {cls:{}, card:{}, relic:{}, boss:{}};
  for (const run of MINE.runs||[]){
    if (run.abandoned) continue;
    const me = mineMe(run), cls = mineId(me.char).toLowerCase(), w = run.win ? 1 : 0;
    const c = st.cls[cls] ||= {n:0, w:0, solo:{n:0,w:0}, coop:{n:0,w:0}}; c.n++; c.w += w;
    const mode = run.players.length>1 ? c.coop : c.solo; mode.n++; mode.w += w;
    const inDeck = new Set((me.deck||[]).map(mineId)), took = new Set((me.picks||[]).map(p=>mineId(p.p)).filter(Boolean));
    for (const k of inDeck){ if (/^(STRIKE|DEFEND)_/.test(k)) continue; const e = st.card[cls+"|"+k] ||= {n:0, w:0, picked:0, offered:0}; e.n++; e.w += w; }
    for (const p of me.picks||[]) for (const o of p.o){ const k = mineId(o), e = st.card[cls+"|"+k] ||= {n:0, w:0, picked:0, offered:0}; e.offered++; if (mineId(p.p)===k) e.picked++; }
    for (const id of new Set((me.relics||[]).map(mineId))){ const e = st.relic[id] ||= {n:0, w:0}; e.n++; e.w += w; }
    // bosses: the last boss of a lost run is the one that ended it (when it was a boss)
    const bosses = run.bosses||[], killer = mineId(run.killedBy);
    bosses.forEach((b, i) => { const k = mineId(b), e = st.boss[k] ||= {n:0, beat:0, lost:0, byCls:{}};
      const lost = !run.win && i===bosses.length-1 && killer===k; e.n++; if (lost) e.lost++; else e.beat++;
      const deckNow = [...inDeck].filter(x=>!/^(STRIKE|DEFEND)_/.test(x) && !CURSES.has(x));
      const cw = e.byCls[cls] ||= {beat:0, lost:0, wins:{}, losses:{}}; if (lost) cw.lost++; else cw.beat++;
      for (const x of deckNow){ const m = lost ? cw.losses : cw.wins; m[x] = (m[x]||0)+1; } });
  }
  return st;
}
// How your runs went with a card or relic, against your usual win rate (shrunk toward it when the
// sample is small). Only says something with 3+ runs.
function mineEdge(x){
  const st = MINE.stats; if (!st) return null;
  const cls = S.cls, base = st.cls[cls]; if (!base || base.n < 5) return null;
  // the save spells ids from the name (Dolly's Mirror -> DOLLYS_MIRROR); try each spelling
  let e = null; for (const k of saveKeys(x.name)){ e = x.relic ? st.relic[k] : st.card[cls+"|"+k]; if (e) break; }
  if (!e || e.n < 3) return null;
  const br = base.w/base.n, K = 6, shrunk = (e.w + K*br)/(e.n + K);
  return {n:e.n, w:e.w, rate:e.w/e.n, base:br, delta:shrunk-br};
}
// reasons line + a small nudge in the score (at most ±6), used by scoreCard and scoreRelic
function mineAdjust(x, add){
  const m = mineEdge(x); if (!m) return;
  const v = Math.max(-6, Math.min(6, Math.round(m.delta*40)));
  const txt = `Your runs with it: won ${m.w} of ${m.n} (${Math.round(m.rate*100)}% vs your usual ${Math.round(m.base*100)}%)`;
  if (v) add(v, txt); else add(0.01, txt);
}
function bossRecord(bossId){
  const st = MINE.stats; if (!st || !bossId) return null;
  const e = st.boss[mineId(bossId)]; if (!e || !e.n) return null;
  // with the character you're playing: cards over-represented in decks that beat it
  // (in 2+ of those wins, and in clearly more of the wins than of the losses)
  const c = e.byCls[S.cls]; let keys = [];
  if (c && c.lost && c.beat >= 2){
    keys = Object.keys(c.wins).filter(k=>SAVE_CARD[k] && !SAVE_CARD[k].starter && c.wins[k]>=2 && c.wins[k]/c.beat > (c.losses[k]||0)/c.lost + 0.15)
      .sort((a,b)=>c.wins[b]-c.wins[a]).slice(0,4).map(k=>SAVE_CARD[k].name);
  }
  return {n:e.n, beat:e.beat, lost:e.lost, helped: keys};
}
function bossLine(bossId){
  const b = bossRecord(bossId); if (!b) return "";
  return `${b.lost ? `You've beaten it ${b.beat} of ${b.n} times.` : `You've beaten it every time (${b.n}).`}${b.helped.length ? ` Decks that beat it often had ${listJoin(b.helped)}.` : ""}`;
}

// ---- potion reminders: the save knows the next elite and boss ----
function potionHint(nextType){
  const R = run(), held = (R.potionIds||[]).map(id=>BY[id]).filter(Boolean);
  if (!held.length || !/^[EB]$/.test(nextType||"")) return "";
  const good = held.slice().sort((a,b)=>(TIERV[b.tier]??0)-(TIERV[a.tier]??0)).map(p=>p.name);
  return `${nextType==="B" ? "Boss" : "Elite"} next: a good fight for ${listJoin(good.slice(0,3))}${nextType==="B" ? " (potions are worth spending on the boss)" : ""}.`;
}

// Which build wins most often for you with a character (needs 4+ finished runs with it, and beats
// your other builds), to lean toward before your deck has picked one.
function mineBestBuild(cls){
  if (!MINE.runs) return null;
  if (MINE._bb && MINE._bb.at===MINE.at && MINE._bb[cls]!==undefined) return MINE._bb[cls];
  const by = {};
  for (const run of MINE.runs){ if (run.abandoned) continue; const r = mineRecord(run); if (!r || r.cls!==cls || !r.engineKey) continue;
    const e = by[r.engineKey] ||= {k:r.engineKey, n:0, w:0}; e.n++; if (r.result==="win") e.w++; }
  const list = Object.values(by).filter(e=>e.n>=4).sort((a,b)=>(b.w+1)/(b.n+2)-(a.w+1)/(a.n+2));
  const best = list[0] && (!list[1] || (list[0].w+1)/(list[0].n+2) > (list[1].w+1)/(list[1].n+2)) ? list[0] : null;
  (MINE._bb && MINE._bb.at===MINE.at ? MINE._bb : (MINE._bb = {at:MINE.at}))[cls] = best;
  return best;
}
