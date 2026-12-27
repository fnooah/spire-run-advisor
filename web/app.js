"use strict";
// ================= DATA =================
const DATA_DATE = "Nov 29, 2026", PATCH = "v0.111.1";
// Advisor version: goes up with every update, and the .exe and zip carry it in their names.
const APP_VERSION = "1.40";
const CLASSES = {
  ironclad:{label:"Ironclad", strikes:5, defends:4, hp:80},
  silent:{label:"Silent", strikes:5, defends:5, hp:70},
  defect:{label:"Defect", strikes:4, defends:4, hp:75},
  regent:{label:"Regent", strikes:4, defends:4, hp:75},
  necrobinder:{label:"Necrobinder", strikes:4, defends:4, hp:66},
};
const ENGINES = {
  silent:{shiv:["Shivs","makers","payoffs"],psn:["Poison","sources","payoffs"],disc:["Discard","discarders","Sly/payoffs"]},
  ironclad:{str:["Strength","sources","multi-hits"],exh:["Exhaust","exhausters","payoffs"],wall:["Block","big Block","payoffs"],vuln:["Vulnerable","appliers","payoffs"],hp:["Self-damage","HP costs","payoffs"]},
  defect:{orb:["Orbs","channelers","Focus/payoffs"],stat:["Status","makers","payoffs"],zero:["0-cost","0-cost cards","payoffs"],pwr:["Powers","Powers","payoffs"]},
  regent:{forge:["Sovereign Blade","Forge","payoffs"],star:["Stars","★ gain","★ spenders"],make:["Card creation","creators","payoffs"]},
  necrobinder:{osty:["Osty","Summon","Osty attacks"],doom:["Doom","Doom","payoffs"],eth:["Ethereal","Ethereal","payoffs"],soul:["Souls","Soul makers","payoffs"]},
};
const COOP = {
  ironclad:["Tank","Blaze","Outrage","Midnight","Demonic Shield"],
  silent:["Blade Symphony","Concoct","Fade","Flanking","Sneaky"],
  defect:["Hibernate","One for All","Imitation Learning","Energy Surge","Ignition"],
  regent:["Plot","Constellation","Tutor","Largesse","Hammer Time"],
  necrobinder:["Legion of Bone","Underworld","Soulbound","Cacophony","Glimpse Beyond"],
};
const ACT_NAMES = {1:"Act 1 (Overgrowth / Underdocks)",2:"Act 2 (Hive)",3:"Act 3 (Glory)"};

function parseCards(str, cls){
  return str.trim().split("\n").map(line=>{
    const [name,cost,type,text,d,tags,ucost,utext] = line.split("|");
    const low = !!d && d.startsWith("~");
    const dn = !d ? null : parseFloat(d.replace("~",""));
    const tg = (tags||"").split(" ").filter(t=>t && t!=="uniq0");
    return {id:(cls==="colorless"?"C:":"")+name, name, cost, type, text, d:dn, low, tags:tg, ucost:ucost||"", utext:utext||"", cls,
      colorless: cls==="colorless", starter: tg.includes("starter"), coop: tg.includes("coop")};
  });
}
const CARDS = {};
for (const c of Object.keys(CLASSES)) CARDS[c] = parseCards(SA_DATA[c], c);
const COLORLESS = parseCards(SA_DATA.colorless, "colorless");
const RELICS = SA_DATA.relics.trim().split("\n").map(line=>{
  const [name,pool,rarity,text,d,tags,est] = line.split("|");
  return {id:"R:"+name, name, pool, rarity, text, d: d===""?null:parseFloat(d), est: !est?null:parseFloat(est), tags:(tags||"").split(" ").filter(Boolean), relic:true};
});
RELICS.find(r=>r.name==="Velvet Choker").tags.push("fewcards");
const TIERV = {S:22,A:12,B:4,C:-6};
const POTIONS = SA_DATA.potions.trim().split("\n").map(line=>{
  const [name,pool,rarity,text,tier,note] = line.split("|");
  return {id:"P:"+name, name, pool, rarity, text, tier, note, potion:true, tags:[]};
});
const EVENTS = [];
for (const line of SA_DATA.events.trim().split("\n")){
  if (line.startsWith(">")){ const [t0,e,spec] = line.slice(1).split("|"); const gm = t0.match(/^\{(.+?)\}(.*)$/);
    EVENTS[EVENTS.length-1].choices.push({t: gm ? gm[2] : t0, grp: gm ? gm[1] : null, e, spec:(spec||"").split(" ").filter(Boolean)}); }
  else { const [name,acts,note] = line.split("|"); EVENTS.push({name, acts:acts.split(",").map(Number), note, choices:[]}); }
}
const BY = {};
[...Object.values(CARDS).flat(), ...COLORLESS, ...RELICS, ...POTIONS].forEach(x=>BY[x.id]=x);

// ================= STATE =================
const KEY = "spire-advisor-v2";
// Ascension (each level adds to the ones below): what changes for the advice
const ASC_RULES = [[1,"Swarming Elites","about 60% more Elites"],[2,"Weary Traveler","Ancients (Neow too) heal only 80% of missing HP"],[3,"Poverty","25% less Gold from fights and chests"],
  [4,"Tight Belt","one fewer potion slot"],[5,"Ascender's Bane","start with an unremovable-by-events curse"],[6,"Inflation","card removal starts at 100 Gold, +50 each"],
  [7,"Scarcity","Rare and Upgraded cards show up half as often"],[8,"Tough Enemies","enemies have more HP"],[9,"Deadly Enemies","enemies hit harder"],[10,"Double Boss","two Bosses at the end of Act 3"]];
const ascTitle = () => ascNow() ? "\n\nAscension "+ascNow()+":\n"+ASC_RULES.filter(r=>r[0]<=ascNow()).map(r=>`A${r[0]} ${r[1]}: ${r[2]}`).join("\n") : "";
const ascNow = () => (typeof S!=="undefined" && S && S.asc) || 0;
const ascRemoval = used => (ascNow()>=6 ? 100 : 75) + (ascNow()>=6 ? 50 : 25)*(used||0);
function blankRun(cls){ const A = ascNow(); return {deck:{}, relics:[], offers:[], act:1, strikes:CLASSES[cls].strikes, defends:CLASSES[cls].defends, upS:0, upD:0, curses: A>=5?1:0,
  hp:CLASSES[cls].hp, maxhp:CLASSES[cls].hp, gold:99, potions:0, potionSlots: A>=4?2:3, upg:{}, log:[], offerUpg:{}, shop:{items:[], removal:ascRemoval(0)}, example:false, started:Date.now()}; }
function exampleState(){
  const s = {cls:"silent", coop:true, view:"advisor", asc:0, share:true, aOffers:[], runs:{}, history:[], team:[{cls:"defect",cards:["One for All"],host:true,slot:1},{cls:"ironclad",cards:["Tank"],slot:3}]};
  for (const c of Object.keys(CLASSES)) s.runs[c] = blankRun(c);
  s.runs.silent = {...blankRun("silent"), deck:{"Blade of Ink":1,"Accuracy":1,"Footwork":1,"Backflip":1}, relics:["R:Ninja Scroll"], offers:["Infinite Blades","Noxious Fumes","Leg Sweep"], example:true};
  return s;
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch(e) { S = null; }
if (!S || !S.runs) S = exampleState();
for (const c of Object.keys(CLASSES)){ const b = blankRun(c); S.runs[c] = Object.assign(b, S.runs[c]||{}); if (!S.runs[c].shop) S.runs[c].shop = b.shop; }
if (!Array.isArray(S.team)) S.team = [{cls:"defect",cards:[]}];
for (const m of S.team) delete m.name; // players are Host / Player N, no names
S.ui ||= {pool:"class", sort:"fit"}; S.ui.mtab ||= "advice";
document.documentElement.dataset.theme = S.ui.theme || "spire"; S.aOffers ||= []; S.history ||= []; if (S.asc==null) S.asc = 0; if (S.share==null) S.share = true;
let pool = S.ui.pool||"class", query = "", aQuery = "", tQuery = "", tierType = "all", evQuery = "", evAct = "mine", openEvent = null, evGrpOpen = null, shopQuery = "", finishing = false;
const run = () => S.runs[S.cls];
function logPick(txt){ const R = run(); R.log ||= []; R.log.unshift({t:txt, act:R.act}); R.log = R.log.slice(0,60); }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} syncSeatSoon(); if (typeof exeStatePushSoon==="function") exeStatePushSoon(); }

// ================= PLATFORM (shared party, history, screenshots) =================
const P = {db:null, user:null, sample:null, me:null, seats:{}, names:{}, imgOK:false, dbHistory:null};
// ---- the .exe copy: screenshots go through Claude Code or the user's own API key on this PC ----
const EXE = window.__ADVISOR_EXE || null;
if (EXE) document.documentElement.classList.add("exe");
function exeReload(){
  let last = 0; try { last = +sessionStorage.getItem("advReload")||0; sessionStorage.setItem("advReload", Date.now()); } catch(e){}
  if (Date.now()-last > 15000) location.reload();
}
async function exeApi(path, body, signal){
  let r;
  try { r = await fetch(path, {method: body ? "POST" : "GET", headers: {"Content-Type":"application/json", "X-Advisor-Token": EXE.token}, body: body ? JSON.stringify(body) : undefined, signal}); }
  catch(e){ throw {code: e?.name==="AbortError" ? "cancelled" : "upstream_error", message: "The advisor window seems to be closed. Start Spire Run Advisor.exe again."}; }
  const j = await r.json().catch(()=>({}));
  if (j.error?.code==="stale_page") exeReload(); // a newer copy of the app took over: load its page
  if (!r.ok || j.error) throw {code: j.error?.code || "upstream_error", message: j.error?.message || `Error ${r.status}`};
  return j;
}
const blobToB64 = b => new Promise((ok,no)=>{ const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(",")[1]); fr.onerror = no; fr.readAsDataURL(b); });
function exeSample(){
  const call = async (input, opts={}) => {
    const prompt = typeof input==="string" ? input : input.map(m=>m.content).join("\n\n");
    const images = [];
    for (const b of [].concat(opts.images ? [...(opts.images.length!=null && !(opts.images instanceof Blob) ? opts.images : [opts.images])] : [])) images.push({media_type: /^image\/(jpeg|png|gif|webp)$/.test(b.type) ? b.type : "image/jpeg", data: await blobToB64(b)});
    const j = await exeApi("/api/claude", {prompt, images}, opts.signal);
    return {text: j.text, truncated: !!j.truncated};
  };
  call.json = async (input, opts) => { const r = await call(input, opts); let v = null; try { v = JSON.parse(r.text); } catch(e){ v = parseLooseJSON(r.text); } if (v==null) throw {code:"invalid_json", message:"No JSON in the reply", text:r.text}; return v; };
  call.limits = async () => ({maxPromptBytes: 200000, images: {maxCount: 5, maxInputBytes: 5e6, mediaTypes: ["image/jpeg","image/png","image/gif","image/webp"]}});
  return call;
}
// Hybrid: Windows' free text reading first (instant, no Claude), Claude only when that isn't enough.
// Text screens it reads well: card rewards, card picks, events, Ancients, rest sites, the map.
// Shops, chests (icons), fights with combat tips and anything unclear go to Claude.
function hybridGood(res){
  if (!res) return false;
  switch (res.screen){
    case "card_reward": return (res.items||[]).filter(i=>i.name).length >= 2;
    case "card_select": return (res.select?.cards||[]).length >= 1;
    case "event": return !!res.event?.name;
    case "ancient": return (res.items||[]).length >= 2;
    case "relic_choice": return (res.items||[]).length >= 1 && res.items.every(i=>i.name);
    case "rest": case "map": return true;
    case "combat": return !S.ui.combatTips;
    default: return false;
  }
}
function hybridSample(){
  const ocr = ocrSample(), cl = exeSample();
  const call = (input, opts) => cl(input, opts); // plain questions (no screenshot) always go to Claude
  call.json = async (input, opts={}) => {
    if ([].concat(opts.images||[]).length){
      try { const r = await ocr.json(input, opts); if (hybridGood(r)){ r.by = "windows"; return r; } } catch(e){}
    }
    const r = await cl.json(input, opts); if (r && typeof r==="object") r.by = "claude"; return r;
  };
  call.limits = cl.limits; call.hybrid = true;
  return call;
}
function hybridOn(){ return (S.ui.hybrid ?? true) && (P.exe?.engine==="claude-code" || P.exe?.engine==="api") && P.exe?.os==="windows"; }
async function exeRefresh(){
  try { P.exe = await exeApi("/api/status"); } catch(e){ P.exe = {hasKey:false, err:e.message}; }
  { const want = !!S.ui.combatTips && P.exe?.engine!=="ocr"; if (P.exe && P.exe.combatTips!=null && !!P.exe.combatTips!==want) exeApi("/api/ovl", {combatTips: want}).catch(()=>{}); } // keep the exe's copy of the setting in step
  if (P.exe.engine==="ocr"){ P.sample = ocrSample(); P.imgOK = true; P.imgTypes = null; P.imgMax = 1; } // free: Windows' own text recognition
  else if (P.exe.engine){ P.sample = hybridOn() ? hybridSample() : exeSample(); P.imgOK = true; P.imgTypes = null; P.imgMax = 5; } else { P.sample = null; P.imgOK = false; }
  P.ready = true; render(); renderExe();
}
// ---- the .exe also reads your save by itself and keeps the overlay in step ----
const OVERLAY = !!EXE && location.pathname === "/overlay";
const GL = {ok:false, last:null, key:"", map:null, turnKey:"", seq:0}; // game link state (gamelink.js)
const EXL = {since:0, last:0, none:false, me: Math.random().toString(36).slice(2), ver:0, remote:false, pushT:null, mainAlive:false, err:""};
if (OVERLAY){ document.documentElement.classList.add("overlay"); document.title = "Spire Overlay"; } // the exe finds the overlay window by this exact title
else document.title = `Spire Run Advisor v${APP_VERSION}`;
{ const v = document.getElementById("appVer"); if (v) v.textContent = "v" + APP_VERSION; }
function exeStatePushSoon(){ if (!EXE || EXL.remote) return; clearTimeout(EXL.pushT); EXL.pushT = setTimeout(exeStatePush, 350); }
async function exeStatePush(){
  try { const st = JSON.parse(JSON.stringify(S)); delete st.view; if (st.ui) delete st.ui.mtab;
    const j = await exeApi(`/api/state?role=${OVERLAY?"overlay":"main"}`, {by:EXL.me, state:st}); EXL.ver = Math.max(EXL.ver, j.ver||0); } catch(e){}
}
async function exeStatePull(){
  try { const j = await exeApi(`/api/state?role=${OVERLAY?"overlay":"main"}&since=${EXL.ver}`); EXL.mainAlive = !!j.mainAlive; EXL.ovlAlive = !!j.ovlAlive;
    if (j.state && j.by!==EXL.me){ EXL.ver = j.ver; const view = S.view, tab = S.ui?.mtab;
      EXL.remote = true; try { S = j.state; S.view = view || "advisor"; S.ui = Object.assign({}, S.ui, {mtab: tab || "advice"}); render(); } finally { EXL.remote = false; } }
    else if (j.ver > EXL.ver && j.by===EXL.me) EXL.ver = j.ver;
  } catch(e){}
}
// The exe watches the save and the game's log and answers the moment something changes
// (a long-poll, so a background tab stays current too). S.live remembers which save and
// which log events this state already holds, so two windows never count an event twice.
const sleep = ms => new Promise(ok=>setTimeout(ok, ms));
// in the overlay, "read" means grab the game screen; elsewhere you pick or paste a screenshot
const SHOT_LBL = () => EXE && OVERLAY ? "Read the screen" : "Read a screenshot";
async function exeLiveLoop(){
  let seq = 0, first = true;
  for (;;){
    let j;
    try { const L = S.live || {}; j = await exeApi(`/api/live?seq=${seq}&have=${L.mtime||0}&sid=${encodeURIComponent(L.sid||"")}&relayRun=${EXL.relayRun||0}&gseq=${GL.seq||0}`); EXL.err = ""; }
    catch(e){ EXL.err = e.message || "Can't reach the advisor"; renderExeLive(); await sleep(2500); continue; }
    seq = j.seq||0;
    try { exeLiveApply(j, first); } catch(e){ console.error(e); }
    try { if (j.game){ GL.ok = !!j.game.ok; GL.mode = j.game.mode; if (j.game.data!=null){ GL.seq = j.game.seq; const g = JSON.parse(j.game.data); GL.last = g; if (applyGameLink(g)){ EXL.last = Date.now(); save(); render(); } } else if (!j.game.ok) GL.seq = j.game.seq; } } catch(e){ console.error(e); }
    first = false; renderExeLive(); renderRunBar();
  }
}
function exeLiveApply(j, first){
  if (j.room && j.room!==EXL.room){ EXL.rwTries = 0;
    if (j.room==="RestSite") setTimeout(()=>watchRest(), 0);
    if (j.room==="Merchant") setTimeout(()=>watchShop(), 0); }
  if ((j.room||"")==="Merchant" && EXL.room!=="Merchant"){ EXL.shopAuto = true; EXL.shopTries = 0; } else if ((j.room||"")!=="Merchant") EXL.shopAuto = false;
  if ((j.room||"") !== EXL.room) EXL.roomAt = Date.now(); // when you walked into this room
  EXL.room = j.room||""; EXL.enc = j.enc||""; EXL.logOK = !!j.log; EXL.neow = !!j.neow;
  // your latest card reward settled in the game (card taken, skipped, or moved on): clear its cards
  { const id = rwMe(j), open = j.rwOpen?.[id]||0, done = j.rwDone?.[id]||0, was = EXL.rwDone;
    EXL.rwOpenN = open; EXL.rwDoneN = done; EXL.rwDone = done;
    if (!first && was!=null && done > was){ const R = run(); if (R.offers.some(id=>BY[id] && !BY[id].relic && !BY[id].potion)){ R.offers = []; R.offerUpg = {}; R.offersFromSave = false; save(); render(); } } }
  if (!first && P.exe && j.engine!=null && j.engine !== (P.exe.pref||"")) exeRefresh(); // changed in another window
  if (first) EXL.shotSeen = j.shot||0; // don't re-read a capture from before this window opened
  else if ((j.shot||0) > (EXL.shotSeen||0)){ EXL.shotSeen = j.shot; EXL.readWhy = j.shotWhy || EXL.retryWhy || ""; EXL.retryWhy = ""; exeTakeShot(j.shot, OVERLAY ? 0 : 600); }
  if (j.shotErr && j.shotErr!==EXL.shotErr && !first){ shotStatus(j.shotErr, true); toast(j.shotErr); }
  EXL.shotErr = j.shotErr||"";
  EXL.localId = j.localId || EXL.localId || null;
  EXL.guest = !!j.guest; EXL.relay = j.relay || null; EXL.embarkInfo = j.embark || EXL.embarkInfo || null;
  // Ascension from the game log ("Embarking on a ... run. Ascension: N"), once per run so you can still change it by hand
  if (j.embark && typeof j.embark.asc==="number" && j.embark.seed!==S.ui.ascSeed){ S.ui.ascSeed = j.embark.seed; S.aOffers = []; EXL.neowTries = 0; const A = Math.min(10, j.embark.asc);
    if (S.asc!==A){ S.asc = A; if (!first) toast(`Ascension ${A}: advice adjusted`); setTimeout(render, 0); } }
  const hostRun = j.relayText && j.relayRun!==EXL.relayRun ? j.relayText : null;
  if (j.relayRun) EXL.relayRun = j.relayRun;
  if (j.guest){ EXL.none = false; let ch = guestApply(j); if (hostRun && applyHostRun(hostRun, {quiet:true, sid:j.sid})) ch = true; roomChanged(); if (ch){ EXL.last = Date.now(); render(); } else renderRelay(); return; }
  if (j.none && hostRun && EXL.localId){ EXL.guest = true; EXL.none = false; if (applyHostRun(hostRun, {quiet:true, sid:j.sid})){ EXL.last = Date.now(); render(); } return; }
  if (j.none){ if (!EXL.none && !first && run().floor && !run().ended){ run().ended = true; render(); } EXL.none = true; return; }
  EXL.none = false;
  let changed = false;
  if (j.text && (j.mtime !== S.live?.mtime || j.sid !== S.live?.sid)){
    LIVE.steamId = j.steamId || null;
    if (importSave(j.text, "current_run.save", {live:true})){ S.live = {mtime:j.mtime, sid:j.sid, ev:0}; changed = true; }
  }
  if (!S.live || S.live.sid !== j.sid) return; // waiting for this exe's copy of the save
  for (const e of j.events||[]){ if (e.id > (S.live.ev||0)){ S.live.ev = e.id; if (applyLiveEvent(e)) changed = true; } }
  // at Neow (first room of a new run): show the Neow panel while the screen is read
  if (j.neow && !run().evNow?.ancient && !S.aOffers.length){ run().evNow = {ancient:true, name:"Neow", src:"log"}; if (!SHOT.busy && !SHOT.msg) shotStatus("Reading Neow's offers…"); changed = true; }
  roomChanged();
  if (changed){ EXL.last = Date.now(); render(); }
}
function roomChanged(){ // you moved on: drop the last screen read's message and its leftovers
  const R = run(), key = `${R.act}:${R.floor}:${EXL.room}`;
  if (EXL.roomKey && EXL.roomKey!==key){ if (SHOT.msg && !SHOT.busy) shotStatus(""); R.pickNow = null;
    if (R.offers.length && !R.offersFromSave) { R.offers = []; R.offerUpg = {}; } }
  EXL.roomKey = key;
  if (!EXL.enc && R.combatNow) R.combatNow = null; // the fight is over
}
// ---- co-op guest: the host's PC keeps current_run_mp.save, so a guest's run is rebuilt from its own game log ----
function guestTeam(players, meId){
  // the run lists the host first; everyone else is Player 2, 3, ...
  return players.map((p,i)=>({p,i})).filter(x=>x.p.id!==meId).map(({p,i})=>{ const pc = String(p.char||"").toLowerCase();
    const old = S.team.find(t=>t.id===p.id);
    return {cls: CLASSES[pc]?pc:"ironclad", cards: old?.cls===pc ? (old.cards||[]) : [], id:p.id, host:i===0, slot:i+1}; });
}
function guestApply(j){
  const G = j.guest, E = G.embark, meId = j.localId;
  const me = E.players.find(p=>p.id===meId);
  if (!me){ EXL.guestErr = "This PC's player isn't in the co-op run"; return false; }
  const cls = String(me.char).toLowerCase();
  if (!CLASSES[cls]){ EXL.guestErr = `${niceId(me.char)} isn't in the advisor yet`; return false; }
  EXL.guestErr = "";
  const L = S.live, sameRun = L?.guest===E.seed, sameLog = sameRun && L.sid===j.sid && L.gen===G.gen;
  const maxEv = G.events.length ? G.events[G.events.length-1].id : 0;
  let changed = false;
  if (!sameLog){
    lastSave = null; S.ui.netId = meId; LIVE.steamId = meId;
    S.cls = cls; S.coop = true; S.asc = Math.min(10, E.asc||0); S.team = guestTeam(E.players, meId);
    if (!sameRun || (E.inLog && !L.pasted)){ // start fresh and replay the log from the run's first room
      const prev = S.runs[cls]; S.runs[cls] = Object.assign(blankRun(cls), {seed:E.seed, guest:true, floor:0, mates:{}, log: sameRun ? (prev.log||[]) : []});
      S.live = {guest:E.seed, sid:j.sid, gen:G.gen, ev:0, mtime:0};
      if (!sameRun) toast(`Co-op run found: following your ${CLASSES[cls].label} from the game log`);
    } else S.live = {...L, sid:j.sid, gen:G.gen, ev: L.pasted && E.inLog ? maxEv : 0}; // a host's save, or a game restart mid-run: keep what we have
    changed = true;
  }
  for (const e of G.events){ if (e.id > (S.live.ev||0)){ S.live.ev = e.id; if (applyLiveEvent(e)) changed = true; } }
  if (changed) save();
  return changed;
}
// The host shares the run as a short code; a guest pastes it (Ctrl+V) or drops the file to load their own player from it.
async function packRun(d){
  const ai = d.current_act_index||0, hist = d.map_point_history||[];
  const keepP = ["character_id","current_hp","deck","gold","max_hp","max_potion_slot_count","net_id","potions","relics","extra_fields"];
  const t = {ascension:d.ascension, current_act_index:ai, acts:d.acts, visited_map_coords:d.visited_map_coords, start_time:d.start_time, pre_finished_room:d.pre_finished_room,
    seed: d.seed || d.rng?.seed, map_point_history: hist.map((a,i)=>i===ai||i===hist.length-1 ? a : a.map(()=>({}))),
    players: d.players.map(p=>Object.fromEntries(keepP.filter(k=>k in p).map(k=>[k,p[k]])))};
  const gz = await new Response(new Blob([JSON.stringify(t)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
  let bin = ""; const u = new Uint8Array(gz); for (let i=0;i<u.length;i+=8192) bin += String.fromCharCode(...u.subarray(i,i+8192));
  return "SRA-RUN:" + btoa(bin);
}
async function unpackRun(code){
  const b = atob(code.trim().replace(/^SRA-RUN:/,"").replace(/\s+/g,"")), u = Uint8Array.from(b, c=>c.charCodeAt(0));
  return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
}
async function loadSharedRun(code){
  let text; try { text = await unpackRun(code); } catch(e){ toast("That run code didn't come through whole. Copy it again"); return; }
  if (applyHostRun(text, {})) render();
}
// The host's run (pasted, or sent through the co-op link): load this PC's player from it.
function applyHostRun(text, o){
  const meId = EXL.localId || LIVE.steamId; if (meId) LIVE.steamId = meId;
  let d; try { d = parseSave(text); } catch(e){ return false; }
  const mine = meId ? findPlayer(d.players, meId) : null;
  if (meId && !mine){ if (!o.quiet) toast("You're not in that run"); return false; }
  if (mine && String(mine.net_id)!==String(meId)) text = JSON.stringify({...d, players: d.players.map(p=>p===mine ? {...p, net_id:String(meId)} : p)});
  if (!importSave(text, "host run", {live:true})){ if (!o.quiet) toast("That isn't a run code"); return false; }
  if (meId) S.ui.netId = String(meId); // the exact id from this PC (an older host may have sent it rounded)
  if (!o.quiet) toast(`Loaded your ${CLASSES[S.cls]?.label||""} from the host's run`);
  const seed = d.seed || d.rng?.seed;
  if (S.live?.guest) S.live = {...S.live, pasted: seed, guest: seed};
  else if (o.sid) S.live = {guest: seed, pasted: seed, sid: o.sid, gen: -1, ev: 0, mtime: 0};
  run().guest = !!S.live?.guest; run().gLoc = null;
  save(); return true;
}
async function shareRun(){
  if (!lastSave || lastSave.players.length<2){ toast("Start a co-op run as the host first"); return; }
  try { await navigator.clipboard.writeText(await packRun(lastSave)); toast("Run copied. Paste it to your teammates; they press Ctrl+V in their advisor", false); }
  catch(e){ toast("Couldn't copy the run"); }
}
// ---- co-op link UI (More menu) ----
function renderRelay(){
  const box = $("relayBox"); if (!box || !EXE) return;
  const r = EXL.relay, ago = n => n==null ? "" : n<10 ? "just now" : n<60 ? n+"s ago" : Math.round(n/60)+"m ago";
  if (!r){ if (box.dataset.mode!=="off"){ box.dataset.mode = "off"; box.innerHTML = `<span class="menu-h">Co-op link</span>
    <p class="small muted" style="margin:0 0 6px">Links your group's advisors so the host's run reaches everyone. One of you makes a code; the others join with it. Once is enough: it stays linked.</p>
    <div class="menu-row"><button class="btn" type="button" id="relayNew">Make a code</button><input id="relayCode" placeholder="ABCD-EFGH-JKLM" aria-label="Link code" size="15" autocomplete="off"><button class="btn" type="button" id="relayJoin">Join</button></div>`; } return; }
  const host = !!(lastSave && lastSave.players.length>1 && !S.live?.guest);
  const line = r.state==="error" ? `<span class="neg">${esc(r.err)}</span>` : r.state!=="on" ? "Connecting…" :
    host ? (r.sentAgo!=null ? `You're the host: sent your run ${ago(r.sentAgo)}.` : "You're the host: your run goes out on the next room.") :
    r.gotAgo!=null ? `Got the host's run ${ago(r.gotAgo)}.` : "Linked. Waiting for the host's advisor to send the run.";
  box.dataset.mode = "on";
  box.innerHTML = `<span class="menu-h">Co-op link</span><div class="menu-row"><b class="relaycode">${esc(r.code)}</b><button class="btn" type="button" id="relayCopy">Copy code</button><button class="btn" type="button" id="relayLeave">Unlink</button></div><p class="small muted" style="margin:0">${line}</p>`;
}
async function relaySet(code){
  try { const j = await exeApi("/api/relay", {code}); if (j.code){ try { await navigator.clipboard.writeText(j.code); } catch(e){} toast(code==="new" ? `Code ${j.code} copied. Send it to your group` : "Linked"); } else toast("Unlinked");
    EXL.relay = j.code ? {code:j.code, state:"connecting"} : null; EXL.relayRun = 0; renderRelay(); }
  catch(e){ toast(e.message || "Couldn't change the link"); }
}
const ANCIENT_EVENTS = new Set(["NEOW","OROBAS","PAEL","TEZCATARA","NONUPEIPE","TANX","VAKUU","DARV"]);
// ---- teammates: what they picked up, from your own game log (co-op logs every player) ----
function trackMate(e){
  const R = run(); if (!S.live?.guest && !(lastSave && lastSave.players.length>1)) return false;
  R.mates ||= {}; const m = R.mates[e.p] ||= {gold:0, cards:{}, relics:[], pots:0, removed:{}};
  const k = String(e.x||"").replace(/^[A-Z]+\./,"");
  if (e.k==="gold") m.gold += e.n||0;
  else if (e.k==="obtain" && /^CARD\./.test(e.x)){ const x = SAVE_CARD[k]; if (x && !x.starter) m.cards[x.id] = (m.cards[x.id]||0)+1; }
  else if (e.k==="obtain" && /^RELIC\./.test(e.x)){ const x = SAVE_RELIC[k]; if (x && !m.relics.includes(x.id)) m.relics.push(x.id); }
  else if (e.k==="obtain" && /^POTION\./.test(e.x)) m.pots++;
  else if (e.k==="potuse") m.pots = Math.max(0, m.pots-1);
  else if (e.k==="chose" && e.room==="Merchant") for (const c of e.cards||[]){ const ck = c.replace(/^CARD\./,""), id = /^STRIKE_/.test(ck) ? "strike" : /^DEFEND_/.test(ck) ? "defend" : SAVE_CARD[ck]?.id; if (id){ if (m.cards[id]) m.cards[id]--; else m.removed[id] = (m.removed[id]||0)+1; } }
  else return false;
  m.at = Date.now();
  if (S.view==="party") setTimeout(render, 0);
  return false; // your own advice doesn't change
}
// Everyone else in the run: from the host's save when there is one, otherwise from your game log.
function partyList(){
  const R = run(), out = [];
  if (lastSave && lastSave.players.length>1){
    lastSave.players.forEach((p,i)=>{ if (sameId(p.net_id, S.ui.netId)) return; const cls = strip(p.character_id).toLowerCase(); if (!CLASSES[cls]) return;
      const r = playerRun(p), log = R.mates?.[String(p.net_id)];
      out.push({label: i===0 ? "Host" : `Player ${i+1}`, cls, r, hp:p.current_hp, maxhp:p.max_hp, gold:p.gold, pots:(p.potions||[]).length, slots:p.max_potion_slot_count, src:"save"}); });
    return out;
  }
  const E = EXL.embarkInfo; if (!E?.players) return out;
  E.players.forEach((p,i)=>{ if (p.id===EXL.localId) return; const cls = String(p.char).toLowerCase(); if (!CLASSES[cls]) return;
    const m = R.mates?.[p.id] || {gold:0, cards:{}, relics:[], pots:0, removed:{}}, b = blankRun(cls);
    const r = {...b, deck:{...m.cards}, relics:[...m.relics], strikes: Math.max(0, b.strikes-(m.removed.strike||0)), defends: Math.max(0, b.defends-(m.removed.defend||0)), act:R.act};
    for (const [id,n] of Object.entries(r.deck)) if (n<=0) delete r.deck[id];
    out.push({label: i===0 ? "Host" : `Player ${i+1}`, cls, r, gold: 99 + m.gold, pots: m.pots, src:"log"}); });
  return out;
}
function renderParty(){
  const box = $("partyList"); if (!box) return;
  const list = partyList();
  $("partyNote").textContent = !S.coop ? "This is a solo run." : lastSave && lastSave.players.length>1 ? (S.live?.guest ? "From the host's run (sent over the co-op link) plus what your game log saw since." : "From your save: you're the host.") : "From your game log: cards, relics, Gold and potions they've picked up since the run started. Link your advisors for HP, relics from events and the full decks.";
  if (!list.length){ box.innerHTML = `<div class="empty">${S.coop ? "No teammates found yet. Start a co-op run and they show up here." : "Teammates show up here in co-op runs."}</div>`; return; }
  box.innerHTML = list.map(t=>{ const an = analyzeRun(t.r, t.cls), eng = ENGINES[t.cls], lead = an.lead, size = an.size;
    const cards = Object.entries(t.r.deck||{}).filter(([id,n])=>n>0).sort((x,y)=>(BY[x[0]]?.name||x[0]).localeCompare(BY[y[0]]?.name||y[0]));
    const coop = (COOP[t.cls]||[]).filter(n=>t.r.deck?.[n] || Object.keys(t.r.deck||{}).some(id=>BY[id]?.name===n));
    const need = []; if (an.aoe===0) need.push("AoE"); if (an.block<3) need.push("Block"); if (an.draw<2) need.push("draw");
    return `<article class="mate-card"><div class="mate-h"><b>${esc(t.label)}</b> <span class="muted">${esc(CLASSES[t.cls].label)}</span>
      ${t.hp!=null?`<span class="mate-hp"><i style="width:${Math.round(100*t.hp/Math.max(1,t.maxhp))}%"></i></span><span>${t.hp}/${t.maxhp} HP</span>`:""}<span>${t.gold} Gold</span><span>${t.pots||0} potion${t.pots===1?"":"s"}</span></div>
      <p class="small" style="margin:6px 0">Build: <b>${lead?esc(eng[lead][0]):"not set yet"}</b>${lead?` <span class="muted">(${Math.round(an.gen[lead])} ${esc(eng[lead][1])}, ${Math.round(an.pay[lead])} payoffs)</span>`:""} · ${size} cards${need.length?` · <span class="muted">light on ${esc(need.join(", "))}</span>`:""}</p>
      <div class="small"><span class="muted">Cards added:</span> ${cards.length ? cards.map(([id,n])=>`<button type="button" class="tiplink" data-tip="${esc(id)}">${esc(BY[id]?.name||id)}</button>${n>1?` ×${n}`:""}`).join(", ") : "none yet"}</div>
      <div class="small" style="margin-top:4px"><span class="muted">Relics:</span> ${(t.r.relics||[]).filter(id=>BY[id]).length ? t.r.relics.filter(id=>BY[id]).map(id=>`<button type="button" class="tiplink" data-tip="${esc(id)}">${esc(BY[id].name)}</button>`).join(", ") : (t.src==="log"?"none seen yet":"starter only")}</div>
      ${coop.length?`<div class="small" style="margin-top:4px"><span class="muted">Co-op cards:</span> ${coop.map(esc).join(", ")}</div>`:""}</article>`; }).join("");
}
// Which player in the log is you: the only one in solo, your network id in co-op.
function rwMe(j){ const ks = Object.keys(j.rwOpen||{}); if (ks.length<=1) return ks[0]; const me = ks.find(k=>sameId(k, S.ui.netId)); return me ?? ks[0]; }
const rwSettled = () => (EXL.rwOpenN||0) > 0 && (EXL.rwDoneN||0) >= (EXL.rwOpenN||0);
// A change the game logged between save writes: rewards, potions, card picks.
function applyLiveEvent(e){
  const R = run(), guest = !!S.live?.guest, mine = guest ? sameId(e.p, S.ui.netId) : (!lastSave || lastSave.players.length<2 || sameId(e.p, S.ui.netId));
  if (e.p && !mine) return trackMate(e);
  if (guest && e.k==="room" && e.room!=="Merchant") clearShop(R);
  if (guest && e.k==="room") return true;
  if (guest && e.k==="loc"){ // each new map spot is a floor; Neow is floor 1, like the game's counter
    if (R.gLoc===e.x) return false; const act = +String(e.x).split("|")[0]+1;
    if (R.gLoc!=null || !lastSave) R.floor = (R.floor||0)+1; R.gLoc = e.x; if (act>=1 && act<=3) R.act = act; return true; }
  if (guest && e.k==="act") return false;
  const k = String(e.x||"").replace(/^[A-Z]+\./,"");
  if (e.k==="gold"){ R.gold += e.n||0; return true; }
  if (e.k==="obtain"){
    if (/^CARD\./.test(e.x)){
      if (/^STRIKE_/.test(k)) R.strikes++; else if (/^DEFEND_/.test(k)) R.defends++; else if (CURSES.has(k)) R.curses++;
      else { const x = SAVE_CARD[k]; if (!x) return false; if (!x.starter) R.deck[x.id] = (R.deck[x.id]||0)+1; }
      const nm = SAVE_CARD[k]?.name || niceId(k);
      EXL.cardTookAt = Date.now();
      if (R.offers.some(id=>BY[id] && !BY[id].relic && !BY[id].potion)){ R.offers = []; R.offerUpg = {}; R.offersFromSave = false; } // you took one: the reward is done
      logPick(`Took ${nm}`); toast(`Live: took ${nm}`); noteGot([nm]); return true;
    }
    if (/^RELIC\./.test(e.x)){ const x = SAVE_RELIC[k]; if (!x) return false; if (!R.relics.includes(x.id)){ R.relics.push(x.id); if (typeof startPend==="function") startPend(x.name); }
      ancientTaken(R); R.offers = R.offers.filter(id=>id!==x.id);
      logPick(`Got ${x.name}`); toast(`Live: got ${x.name}`); noteGot([x.name]); return true; }
    if (/^POTION\./.test(e.x)){ const x = SAVE_POTION[k]; R.potions = Math.min(R.potionSlots||5, (R.potions||0)+1); if (x) (R.potionIds ||= []).push(x.id); return true; }
    return false;
  }
  if (e.k==="potuse"){ const x = SAVE_POTION[k]; R.potions = Math.max(0, (R.potions||0)-1); if (x && R.potionIds){ const i = R.potionIds.indexOf(x.id); if (i>=0) R.potionIds.splice(i,1); } return true; }
  if (e.k==="chose" && (e.room==="RestSite" || e.room==="Merchant")){
    for (const c of e.cards||[]){ const ck = c.replace(/^CARD\./,""), x = SAVE_CARD[ck];
      if (e.room==="RestSite"){ // the smith upgrades the card you pick
        if (/^STRIKE_/.test(ck)){ R.upS = Math.min(R.strikes, (R.upS||0)+1); logPick("Upgraded a Strike"); continue; }
        if (/^DEFEND_/.test(ck)){ R.upD = Math.min(R.defends, (R.upD||0)+1); logPick("Upgraded a Defend"); continue; }
        const id = x?.id; if (!id || !x.utext) continue; const n = /^STRIKE_|^DEFEND_/.test(ck) ? 1 : (R.deck[id]||1); R.upg[id] = Math.min(n, (R.upg[id]||0)+1); logPick(`Upgraded ${x.name}`);
      } else { // the merchant's card removal
        const key = /^STRIKE_/.test(ck) ? "strike" : /^DEFEND_/.test(ck) ? "defend" : CURSES.has(ck) ? "curse" : x?.id; if (!key) continue;
        applyRemoval(key); logPick(`Removed ${x?.name || niceId(ck)}`);
      }
    }
    return true;
  }
  if (e.k==="room" && e.room!=="Merchant" && R.shop.items.length && clearShop(R)) return true;
  if (e.k==="room"){ // a ? room turned into a shop, a fight or a chest
    const M = R.map, cur = M && typeof curNode==="function" ? curNode(M) : null, t = {Merchant:"$", Combat:"M", Treasure:"T"}[e.room];
    if (!M || cur==null || M.pts[cur]?.t!=="?" || !t || (R.roomAs && R.roomAs.key===cur && R.roomAs.act===M.act)) return false;
    R.roomAs = {key:cur, act:M.act, t};
    if (t==="$"){ R.shop.items = []; R.shop.unknown = []; R.shop.missed = []; R.shop.room = null; if (!OVERLAY) S.view = "shop"; toast("Live: this ? room is the Merchant"); }
    else R.roomDone = cur;
    return true;
  }
  if (e.k==="evopts"){ // the options an event or Ancient just showed you (co-op logs them)
    const titles = e.cards||[], descs = e.desc||[], nm = niceId(e.x||"");
    const rel = titles.map(t=>RELICS.find(r=>r.name.toLowerCase()===t.toLowerCase()));
    const ancient = ANCIENT_EVENTS.has(String(e.x||"").toUpperCase()) || rel.some(r=>r && r.pool==="ancient");
    if (ancient){ S.aOffers = rel.filter(Boolean).map(r=>r.id).slice(0,4);
      R.evNow = {ancient:true, name:nm, unknown: titles.map((t,i)=>rel[i] ? null : {t, e:(descs[i]||"").replace(/\{[^}]*\}/g,"X")}).filter(Boolean)};
      toast(`${nm} offers ${titles.join(", ")}`); }
    else R.evNow = {name:nm, opts: titles.map((t,i)=>({t, e:(descs[i]||"").replace(/\{[^}]*\}/g,"X")}))};
    if (!OVERLAY) S.view = "advisor";
    return true;
  }
  if (e.k==="rest"){ // you used the rest site: the advice is done
    const M = R.map; R.roomDone = M && typeof curNode==="function" ? curNode(M) : R.roomDone; R.restDone = R.floor;
    if (e.x==="HEAL" && R.maxhp) R.hp = Math.min(R.maxhp, R.hp + Math.floor(R.maxhp*0.3));
    logPick(e.x==="HEAL" ? "Rested" : `Rest site: ${niceId(e.x)}`); return true;
  }
  if (e.k==="vote"){ // picked the next room on the map: this room is over
    let ch = false;
    EXL.voteAt = Date.now();
    if (R.offers.length){ const cards = R.offers.some(id=>BY[id] && !BY[id].relic && !BY[id].potion);
      R.offers = []; R.offerUpg = {}; R.offersFromSave = false; if (cards) logPick("Skipped the reward"); ch = true; }
    if (R.shop.items.length && clearShop(R)) ch = true;
    if (R.evNow && !R.evNow.ancient){ R.evNow = null; ch = true; }
    if (EXL.room==="RestSite" && R.restDone!==R.floor){ R.restDone = R.floor; if (R.map && typeof curNode==="function") R.roomDone = curNode(R.map); ch = true; }
    if (typeof RBAR!=="undefined") RBAR.key = null;
    if (SHOT.msg && !SHOT.busy){ shotStatus(""); ch = true; }
    return ch;
  }
  if (e.k==="skip"){ if (R.offers.length){ R.offers = []; R.offerUpg = {}; R.offersFromSave = false; logPick("Skipped the reward"); return true; } return false; }
  if (e.k==="runend"){ if (typeof loadMine==="function") setTimeout(()=>loadMine(true), 4000); // the game writes the run's history file
    if (!R.ended){ R.ended = true; return true; } return false; }
  return false;
}
// A screen capture from Ctrl+Shift+X or the Read screen button: the first window to claim it reads it.
async function exeTakeShot(id, delay){
  if (delay) await sleep(delay);
  try { const c = await exeApi(`/api/shot?id=${id}`, {}); if (!c.ok) return; } catch(e){ return; }
  try { const r = await fetch(`/api/shot?id=${id}`, {headers:{"X-Advisor-Token": EXE.token}}); if (!r.ok) throw 0;
    const blob = await r.blob(); readShot(new Blob([blob], {type:"image/jpeg"})); }
  catch(e){ shotStatus("Couldn't get the screen capture. Try again.", true); }
}
async function exeCapture(){
  shotStatus("Reading the game screen…");
  try { const j = await exeApi("/api/capture", {}); EXL.shotSeen = Math.max(EXL.shotSeen||0, j.id); EXL.readWhy = EXL.retryWhy || ""; EXL.retryWhy = ""; exeTakeShot(j.id, 0); }
  catch(e){ shotStatus(e.message || "Couldn't read the screen.", true); }
}
// Your save lists the relics a shop can have. For a relic it couldn't name, guess only from that list,
// and fill the guesses with the listed relics not found on screen yet.
function shopHintGuesses(u, R){
  if (u.kind!=="relic" || R.shop.fake || res_fake(u) || typeof iconPool!=="function" || !R.relicHint) return u;
  const pool = iconPool("relic", "shop").map(x=>x.id); if (pool.length < 3) return u;
  const ok = new Set(pool), taken = new Set([...R.shop.items.map(s=>s.id), ...(R.shop.bought||[])]);
  const guess = u.guess && ok.has(u.guess) && !taken.has(u.guess) ? u.guess : null;
  const list = [...(u.guesses||[]).filter(id=>ok.has(id) && !taken.has(id)), ...pool.filter(id=>!taken.has(id))].filter((id,i,a)=>id!==guess && a.indexOf(id)===i);
  return {...u, guess, guesses: list.slice(0, guess ? 3 : 4)};
}
const res_fake = u => /^R:Fake /.test(u.guess||"");
// Marks a shop item bought (the Bought button, or a Gold drop that matches its price).
function shopBuy(idx, paid){
  const R = run(), it = R.shop.items[idx], x = it && BY[it.id]; if (!x) return false;
  if (x.relic){ if (!R.relics.includes(x.id)) R.relics.push(x.id); if (typeof startPend==="function") startPend(x.name); }
  else if (x.potion) R.potions = Math.min(R.potionSlots||5, R.potions+1);
  else { R.deck[x.id] = (R.deck[x.id]||0)+1; if (it.upg || (hasRelic("Toxic Egg") && x.type==="Skill")) R.upg[x.id] = Math.min(R.deck[x.id], (R.upg[x.id]||0)+1); }
  R.gold = Math.max(0, paid!=null ? R.gold - paid : R.gold - (it.price||0)); R.shop.items.splice(idx,1); if (hasRelic("Maw Bank")) R.mawActive = false; (R.shop.bought ||= []).push(x.id);
  logPick(`Bought ${x.name}${it.upg?"+":""}${it.price?` (${paid ?? it.price} Gold)`:""}`); toast(`Bought ${x.name}`, true);
  noteGot([x.name]);
  render(); return true;
}
// Shops without the game link: watch your Gold in the top bar (Windows' free text reading). When it
// drops by an item's price (half price after a Membership Card), that item was bought.
const SHOPW = {key:null, t:null, lastGold:null};
function watchShop(){
  if (!checksHere() || P.exe?.os!=="windows") return;
  const key = `${run().act}:${run().floor}`; if (SHOPW.key===key) return; SHOPW.key = key; clearTimeout(SHOPW.t);
  const started = Date.now();
  const tick = async () => {
    if (SHOPW.key!==key || EXL.room!=="Merchant" || Date.now()-started > 900000) return;
    if (!GL.ok && run().shop.items.length && !SHOT.busy) try {
      const r = await fetch("/api/peek", {headers:{"X-Advisor-Token": EXE.token}});
      if (r.ok){
        const o = await exeApi("/api/ocr", {image: await blobToB64(await r.blob())}), res = OCR.interpret(o), R = run();
        // the same Gold read twice in a row before believing a drop (a hand or effect over the number misreads it)
        const g = res.gold, sure = typeof g==="number" && SHOPW.lastGold===g; SHOPW.lastGold = g;
        if (sure && g < R.gold && R.gold - g <= 600){
          const dropped = R.gold - res.gold, half = hasRelic("Membership Card");
          const idx = R.shop.items.findIndex(i=>i.price && [i.price, Math.ceil(i.price/2), Math.floor(i.price/2)].slice(0, half?3:1).some(p=>Math.abs(p-dropped)<=1));
          if (idx>=0) shopBuy(idx, dropped);
          else if (R.shop.removal && Math.abs((half?Math.ceil(R.shop.removal/2):R.shop.removal) - dropped)<=1){ R.gold = res.gold; logPick(`Card removal (${dropped} Gold)`); toast("Card removal bought"); render(); }
          else if (g>0){ R.gold = g; render(); }
        }
      }
    } catch(e){}
    SHOPW.t = setTimeout(tick, 3000);
  };
  SHOPW.t = setTimeout(tick, 4000);
}
// One window does the background screen checks: the overlay if it's open, else the full advisor.
const checksHere = () => !!EXE && (OVERLAY || !EXL.ovlAlive);
// Rest sites: solo games don't log Rest or Smith, so look at the screen (Windows' free text reading,
// on this PC): once "Proceed" shows and the Rest/Smith buttons are gone, you've used the campfire.
const RESTW = {key:null, t:null};
function watchRest(){
  if (!checksHere() || P.exe?.os!=="windows") return;
  const key = `${run().act}:${run().floor}`; if (RESTW.key===key) return; RESTW.key = key; clearTimeout(RESTW.t);
  const started = Date.now();
  const tick = async () => {
    if (RESTW.key!==key || EXL.room!=="RestSite" || Date.now()-started > 240000) return;
    try {
      const r = await fetch("/api/peek", {headers:{"X-Advisor-Token": EXE.token}});
      if (r.ok){
        const o = await exeApi("/api/ocr", {image: await blobToB64(await r.blob())});
        const words = (o.lines||[]).map(l=>l.text.trim().toLowerCase());
        const proceed = words.some(w=>/^proceed$/.test(w)), buttons = words.some(w=>/^(rest|smith|lift|toke|dig|recall|cook)$/.test(w));
        if (proceed && !buttons){
          const R = run(), res = OCR.interpret(o);
          if (res.hp && res.hp[1]===R.maxhp && res.hp[0]>R.hp){ logPick(`Rested: ${R.hp} → ${res.hp[0]} HP`); R.hp = res.hp[0]; }
          R.restDone = R.floor; if (R.map && typeof curNode==="function") R.roomDone = curNode(R.map);
          if (SHOT.msg && !SHOT.busy) shotStatus("");
          save(); render(); RESTW.key = key+":done"; return;
        }
      }
    } catch(e){}
    RESTW.t = setTimeout(tick, 3000);
  };
  RESTW.t = setTimeout(tick, 2500);
}
// ---- combat tips (optional, off by default) ----
async function setCombatTips(on){
  S.ui.combatTips = !!on; save(); render(); if (OVERLAY) renderOverlayBar();
  if (EXE) try { await exeApi("/api/ovl", {combatTips: !!on}); } catch(e){}
  toast(on ? "Combat tips on: each turn the advisor reads the fight and suggests a play" : "Combat tips off");
}
document.addEventListener("change", e=>{ const t = e.target; if (t.dataset && t.dataset.combattips!=null) setCombatTips(t.checked);
  if (t.dataset && t.dataset.buildpin!=null){ (S.ui.build ||= {})[S.cls] = t.value || null; save(); render(); if (OVERLAY) renderOverlayBar();
    toast(t.value ? `Build set to ${ENGINES[S.cls][t.value][0]}: picks follow it now` : "Build: Auto (worked out from your deck)"); } });
function combatHTML(){
  const R = run(), c = R.combatNow, fresh = c && (Date.now()-c.at < 3*60*1000) && (!c.enc || c.enc===EXL.enc);
  const head = `<div class="room-h"><span class="eyebrow">Fight${EXL.enc?` · ${esc(ENC_NAME(EXL.enc))}`:""}</span><b>This turn</b></div>`;
  if (P.exe?.engine==="ocr" && !GL.ok) return ""; // Windows reading only: no turn plans, and no nagging about it
  if (!fresh) return head + `<p class="small keep-note" style="margin:6px 0">${SHOT.busy ? "Reading the fight…" : P.sample ? "Your turn plan shows up here when your turn starts. Press Read screen (Ctrl+Shift+X) to read it now." : "Set up screenshot reading (top right) to get turn plans."}</p>`;
  return head + `<ol class="choices combatplan">${c.plan.map((x,i)=>`<li${i===0?' class="bestc"':""}>${esc(x)}</li>`).join("")}</ol>
    ${c.why?`<p class="small reason" style="margin:4px 0 0">${esc(c.why)}</p>`:""}${c.danger?`<p class="small neg" style="margin:4px 0 0">${esc(c.danger)}</p>`:""}
    <p class="small muted" style="margin:4px 0 0">${c.local ? "Free planner (from the game link): it follows simple rules, so trust your own read on tricky turns." : `Read ${Math.max(0,Math.round((Date.now()-c.at)/1000))}s ago. The plan is a suggestion: check it against the screen.`}</p>`;
}
// ---- one-click updates (from the GitHub Releases page) ----
const UPD = {info:null, busy:false, msg:""};
async function updCheck(force){
  try { UPD.info = await exeApi(`/api/update${force?"?force=1":""}`); } catch(e){ UPD.info = null; }
  renderUpdate(); if (OVERLAY) renderOverlayBar();
  if (force) toast(UPD.info?.newer ? `v${UPD.info.latest} is available` : UPD.info?.err || `You're on the newest version (v${APP_VERSION})`);
}
async function updRun(){
  if (UPD.busy) return; UPD.busy = true; UPD.msg = "Downloading the update…"; renderUpdate(); if (OVERLAY) renderOverlayBar();
  try { const j = await exeApi("/api/update", {}); UPD.msg = `Installed v${j.version}. The advisor restarts in a moment…`; }
  catch(e){ UPD.msg = e.message || "Update failed."; UPD.busy = false; }
  renderUpdate(); if (OVERLAY) renderOverlayBar();
}
function renderUpdate(){
  const el = $("updBar"); if (!el) return; const u = UPD.info;
  const show = !!(UPD.msg || (u?.newer && S.ui.updSkip!==u.latest));
  el.hidden = !show; if (!show) return;
  el.innerHTML = UPD.msg ? `<span>${esc(UPD.msg)}</span>` : `<span><b>v${esc(u.latest)} is out.</b> <span class="muted">You have v${esc(APP_VERSION)}.</span></span>
    <button class="btn primary" type="button" data-updrun>Update</button><a class="small" href="https://github.com/fnooah/spire-run-advisor/releases/latest" target="_blank" rel="noopener">What's new</a><button class="mini" type="button" data-updskip>Not now</button>`;
}
document.addEventListener("click", e=>{
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.updrun!=null){ updRun(); }
  else if (b.dataset.updskip!=null){ S.ui.updSkip = UPD.info?.latest; save(); renderUpdate(); }
  else if (b.id==="updCheck"){ $("moreMenu").hidden = true; updCheck(true); }
});
function exeStartLive(){
  setTimeout(()=>updCheck(false), 4000); setInterval(()=>updCheck(false), 3*60*60*1000);
  exeStatePull(); exeLiveLoop();
  setInterval(exeStatePull, 1500); setInterval(renderExeLive, 5000);
}
const ENC_NAME = id => niceId(String(id||"").replace(/_(NORMAL|WEAK|STRONG|ELITE|BOSS)$/,""));
const ROOM_NAME = {Combat:"a fight", Event:"an event", RestSite:"a rest site", Merchant:"the shop", Treasure:"a treasure room"};
function renderExeLive(){
  const box = $("liveBox"); if (!box || !EXE) return; box.hidden = false; $("importRuns").hidden = true;
  const ago = EXL.last ? Math.max(0, Math.round((Date.now()-EXL.last)/1000)) : null;
  const where = EXL.enc ? ` · fighting ${ENC_NAME(EXL.enc)}` : EXL.room && ROOM_NAME[EXL.room] ? ` · in ${ROOM_NAME[EXL.room]}` : "";
  if (EXL.guest){
    box.innerHTML = `<span class="livedot${EXL.guestErr?"":" on"}" aria-hidden="true"></span><span><b>Co-op guest</b> <span class="muted">${EXL.guestErr ? esc(EXL.guestErr) : `Following your game log${run().floor?` · floor ${run().floor}`:""}${esc(where)}${lastSave?"":" · link your group under More → Co-op link for HP and the map"}`}</span></span>${OVERLAY?"":`<button class="mini" type="button" data-exeoverlay>Open overlay</button>`}`;
    renderOverlayBar(); renderRelay(); return;
  }
  renderRelay();
  const txt = EXL.err ? esc(EXL.err) : EXL.none ? "Start a run and the advisor follows it." : ago==null ? "Reading your save…" : `Updated ${ago<5?"just now":ago<60?ago+"s ago":Math.round(ago/60)+"m ago"}${run().floor?` · floor ${run().floor}`:""}${esc(where)}`;
  box.innerHTML = `<span class="livedot${EXL.none||EXL.err?"":" on"}" aria-hidden="true"></span><span><b>${EXL.none?"Waiting for a run":"Live"}</b> <span class="muted">${txt}</span></span>${OVERLAY?"":`<button class="mini" type="button" data-exeoverlay>Open overlay</button>`}`;
  renderOverlayBar();
}
// Build: Auto (the advisor works it out) or the build you're going for; every pick then follows it.
function buildPickHTML(){
  const eng = ENGINES[S.cls]; if (!eng) return "";
  const pin = pinnedBuild(), a = analyzeRun(run(), S.cls), auto = a.lead ? eng[a.lead][0] : "not set yet";
  return `<label class="small" title="Auto: the advisor works out your build from your deck. Pick one to make every card, relic and shop choice follow it.">Build <select data-buildpin aria-label="Your build">
    <option value="">Auto (${esc(auto)})</option>${Object.entries(eng).map(([k,v])=>`<option value="${k}"${pin===k?" selected":""}>${esc(v[0])}</option>`).join("")}</select></label>`;
}
function renderOverlayBar(){
  if (!OVERLAY) return; let bar = $("ovlBar");
  if (!bar){ bar = document.createElement("div"); bar.id = "ovlBar"; bar.className = "ovlbar"; document.body.prepend(bar); }
  const R = run(), live = !EXL.none && !EXL.err;
  const U = S.ui;
  bar.innerHTML = `<div class="ovl-row"><span class="livedot${live?" on":""}" aria-hidden="true"></span><b>${esc(CLASSES[S.cls].label)}</b><span>${R.hp}/${R.maxhp} HP</span><span>${R.gold} Gold</span>${R.floor?`<span>Floor ${R.floor}</span>`:""}
    <span class="ovl-acts">${P.sample?`<button class="mini primary" type="button" data-capture title="Or press Ctrl+Shift+X in the game">Read screen</button>`:""}<button class="mini" type="button" data-ovlset aria-expanded="${!!EXL.setOpen}" title="Overlay settings">⚙</button></span></div>
    <div class="ovl-ct">${buildPickHTML()}${P.exe?.engine==="ocr" && !GL.ok ? "" : ` <label title="Off by default. In fights it reads your screen each turn and suggests what to play (uses Claude Code or your API key each turn)."><input type="checkbox" data-combattips ${S.ui.combatTips?"checked":""}> Combat tips</label>`}</div>
    ${UPD.msg ? `<div class="ovl-stat" role="status">${esc(UPD.msg)}</div>` : UPD.info?.newer && S.ui.updSkip!==UPD.info.latest ? `<div class="ovl-stat">v${esc(UPD.info.latest)} is out. <button class="mini primary" type="button" data-updrun>Update</button> <button class="mini" type="button" data-updskip>Not now</button></div>` : ""}
    ${EXL.enc?`<div class="ovl-where">Fighting <b>${esc(ENC_NAME(EXL.enc))}</b></div>`:""}
    ${EXL.got && Date.now()-EXL.got.at < 5000 ? `<div class="ovl-got" role="status">${EXL.got.parts.map(p=>`<div><b>Got ${esc(p.n)}</b>${p.lab?` <span class="muted">(${esc(p.lab.toLowerCase())} for your deck)</span>`:""}${p.text?`<div class="small muted">${esc(p.text)}</div>`:""}</div>`).join("")}</div>` : ""}
    ${SHOT.msg?`<div class="ovl-stat${SHOT.err?" neg":""}" role="status">${esc(SHOT.msg)}${SHOT.busy?` <button class="mini" type="button" data-shotcancel>Stop</button>`:EXL.lastRead && Date.now()-EXL.lastRead.at < 300000 ? ` <button class="mini" type="button" data-savecap title="Saves this capture and what the advisor read from it in the captures folder next to the app, so a wrong read can be checked">Save this read</button>`:""}</div>`:""}
    ${EXL.setOpen?`<div class="ovl-set">
      <label><input type="checkbox" data-ovlcompact ${U.ovlCompact?"checked":""}> Compact</label>
      <label><input type="checkbox" data-ovlwhy ${U.why?"checked":""}> Reasons</label>
      ${engineSelectHTML()}
      ${P.exe?.engine?`<label title="When a card reward, shop, chest or Neow appears, the advisor reads the screen by itself"><input type="checkbox" data-autoread ${P.exe?.autoRead===false?"":"checked"}> Read rewards, shops, chests and Neow by themselves</label>`:""}
      ${P.exe?.os==="windows"?`<label title="About 10 seconds after Slay the Spire 2 closes, the advisor and the overlay close too"><input type="checkbox" data-quitgame ${P.exe?.quitWithGame===false?"":"checked"}> Close with the game</label>`:""}
      ${P.exe?.os==="windows"?`<label title="The overlay disappears when a fight starts and comes back for the rewards"><input type="checkbox" data-ovlfights ${P.exe?.ovlKeepFights?"":"checked"}> Hide in fights</label>`:""}
      <label>See-through <input type="range" min="90" max="255" step="5" value="${P.exe?.ovlAlpha||238}" data-ovlalpha aria-label="Overlay opacity"></label>
      <span>Text <button class="mini" type="button" data-ovlzoom="-1" aria-label="Smaller text">A−</button><button class="mini" type="button" data-ovlzoom="1" aria-label="Bigger text">A+</button></span>
      <button class="mini" type="button" data-exeopen>Full advisor</button><span class="muted">v${APP_VERSION} · Ctrl+Shift+O hides · Ctrl+Shift+X reads the screen</span></div>`:""}`;
  applyOvlLook();
}
// Which reader turns screenshots into advice: Claude (Claude Code or an API key) or Windows' own text recognition.
function engineOptions(){
  const e = P.exe; if (!e) return [];
  const o = [];
  if ((e.ccPath || e.hasKey) && e.os==="windows") o.push(["hybrid", "Hybrid: Windows first, Claude when needed"]);
  if (e.ccPath) o.push(["claude-code", "Claude (Claude Code)"]);
  if (e.hasKey) o.push(["api", "Claude (API key)"]);
  if (e.os==="windows") o.push(["ocr", "Windows (free, offline)"]);
  return o;
}
function engineSelectHTML(id){
  const o = engineOptions(); if (o.length < 2) return "";
  return `<label${id?` for="${id}"`:""} title="Claude reads every screen, including icons, and gives combat tips. Windows' text recognition is free and offline but reads text only.">Screen reading <select ${id?`id="${id}" `:""}data-engine>${o.map(([v,l])=>`<option value="${v}"${(hybridOn() ? v==="hybrid" : P.exe.engine===v)?" selected":""}>${esc(l)}</option>`).join("")}</select></label>`;
}
function applyOvlLook(){
  if (!OVERLAY) return;
  document.documentElement.classList.toggle("compact", !!S.ui.ovlCompact);
  document.documentElement.style.zoom = String(S.ui.ovlZoom || 1);
}
async function renderStatus(){
  const list = $("statusList"); if (!list) return;
  list.innerHTML = '<li class="warn"><span></span><b>Status</b><span>Checking…</span></li>';
  const within = (p, ms) => Promise.race([p, new Promise(ok=>setTimeout(()=>ok(null), ms))]);
  const lm = await within(exeApi("/api/gamelink/mod").catch(()=>null), 2500);
  let d; try { d = await within(exeApi("/api/diag"), 6000); if (!d) throw {message: "The advisor took too long to answer. Press Refresh."}; } catch(e){ list.innerHTML = `<li class="bad"><span></span><b>Advisor</b><span>${esc(e.message)}</span></li>`; return; }
  const ago = s => s<60 ? `${s}s ago` : s<3600 ? `${Math.round(s/60)} min ago` : `${Math.round(s/3600)} h ago`;
  const row = (cls, label, txt) => `<li class="${cls}"><span></span><b>${esc(label)}</b><span>${txt}</span></li>`;
  try { list.innerHTML = [
    row("ok", "Version", `v${esc(d.version)} on ${esc(d.os)}`),
    d.saveFound ? row("ok", "Save", `Changed ${ago(d.saveAgoSec)} <code>${esc(d.savePath)}</code>`) : row("warn", "Save", `No run in progress. Looking in <code>${esc(d.saveRoot)}</code>`),
    d.logFound ? row("ok", "Game log", `Changed ${ago(d.logAgoSec)}${d.pendingEvents?`, ${d.pendingEvents} update${d.pendingEvents>1?"s":""} since the last save`:""} <code>${esc(d.logPath)}</code>`) : row("warn", "Game log", `Not found, so rewards show up a room later. <code>${esc(d.logPath)}</code>`),
    row(d.fight||d.room ? "ok" : "warn", "Right now", d.fight ? `Fighting ${esc(ENC_NAME(d.fight))}` : d.room ? `In ${esc(ROOM_NAME[d.room]||d.room)}` : "Nothing yet (start the game)"),
    row(GL.ok ? "ok" : "warn", "Game link", linkRowHTML(lm)),
    row(d.engine ? "ok" : "warn", "Screen reading", (hybridOn() ? "Hybrid: Windows text reading first, then " : "") + (d.engine==="claude-code" ? `Claude Code <code>${esc(d.claudePath)}</code>` : d.engine==="api" ? "Your API key" : d.engine==="ocr" ? "Windows text reading (free, offline)" : "Off. Set it up under Screenshots.")),
    row(d.iconsCached || /^\d/.test(d.gameIcons||"") ? "ok" : "warn", "Icons", `${/^\d/.test(d.gameIcons||"") ? d.gameIcons : d.gameIcons==="working" ? "Reading the game's icons…" : d.gameIcons ? `Game icons ${d.gameIcons}` : "Game icons not read yet"}; ${d.iconsCached} downloaded${ICONS.test?.relic ? `; self-test: ${ICONS.test.relic.alike + (ICONS.test.potion?.alike||0)} look-alike pairs, double-checked when matching` : ""}${GAME_TEXT.loaded?`; ${GAME_TEXT.added} relics and potions added from the game's text`:""}${typeof iconLearnedCount==="function"&&iconLearnedCount()?`, ${iconLearnedCount()} learned from you <button class="mini" type="button" id="forgetIcons">Forget learned</button>`:""}`),
    row(d.os!=="windows" ? "warn" : d.overlayBrowser ? "ok" : "bad", "Overlay", d.os!=="windows" ? "Stays on top only on Windows" : d.overlayBrowser ? `${d.overlayOpen?"Open":"Closed"} · ${esc(d.overlayBrowser.split(/[\\/]/).slice(-1)[0])}` : "Needs Edge or Chrome"),
  ].join(""); } catch(e){ console.error(e); list.innerHTML += row("bad", "Status", "Part of this check failed: " + esc(e.message||e) + ". Press Refresh."); }
}
// Spire Advisor Link: our own read-only mod for exact game state.
function linkRowHTML(lm){
  // The advisor works from your normal saves (log, save file and screen reading). A game mod is
  // optional: if STS2MCP is running it's used for exact readings; the old Spire Advisor Link can be removed here.
  if (lm?.installed) return `Spire Advisor Link (the mod from v1.29) is still installed, so the game keeps separate modded saves. <button class="mini" type="button" data-linkremove>Remove it</button> <span class="small muted">Close the game first.</span>`;
  if (GL.ok) return `Connected (${esc(GL.mode||"")}) to a game mod: exact readings, no screen reading needed.`;
  return "Not used: the advisor reads your save, the game log and the screen, so your normal saves stay as they are.";
}
document.addEventListener("click", e=>{ const b = e.target.closest("[data-linkremove]"); if (!b) return;
  if (!confirmLinkRemove) { confirmLinkRemove = true; b.textContent = "Remove? Your game goes back to your normal saves"; setTimeout(()=>{ confirmLinkRemove = false; }, 6000); return; }
  confirmLinkRemove = false; b.disabled = true;
  exeApi("/api/gamelink/remove", {}).then(()=>{ toast("Spire Advisor Link removed. Restart the game."); renderStatus(); })
    .catch(err=>{ b.disabled = false; toast(err.message); }); });
let confirmLinkRemove = false;
document.addEventListener("click", e=>{ const b = e.target.closest("[data-modsfolder]"); if (!b) return;
  exeApi("/api/gamelink/folder", {}).then(j=>toast("Opened " + j.path)).catch(err=>toast(err.message)); });
function renderExe(){
  const btn = $("exeSetupBtn"), box = $("exePanel"); if (!btn || !box) return;
  btn.hidden = !EXE || OVERLAY; if ($("exeOverlayBtn")) $("exeOverlayBtn").hidden = !EXE || OVERLAY; if (!EXE) { box.hidden = true; return; }
  const eng = P.exe?.engine, cc = P.exe?.ccPath;
  btn.textContent = hybridOn() ? "Screenshots: on (hybrid)" : eng==="claude-code" ? "Screenshots: on (Claude Code)" : eng==="api" ? "Screenshots: on (API key)" : eng==="ocr" ? "Screenshots: on (free, Windows)" : "Set up screenshots";
  $("exeState").innerHTML = eng==="claude-code" ? "Screenshot reading is <b>on</b>, through Claude Code."
    : eng==="api" ? `Screenshot reading is <b>on</b> with API key ${esc(P.exe.keyHint||"")} (model ${esc(P.exe.model||"")}).`
    : eng==="ocr" ? "Screenshot reading is <b>on</b> with Windows' built-in text recognition: free and offline. It reads card names, shops, events and Ancients; relics and potions shown only as icons go through the icon matcher. Claude Code or an API key reads more (and plans fights)."
    : "Screenshot reading is <b>off</b>. Use Claude Code or add an API key to turn it on.";
  $("exeCC").innerHTML = cc ? `Found Claude Code at <code>${esc(cc)}</code>.${eng==="claude-code"?" In use.":""}` : "Claude Code isn't installed on this PC (no <code>claude</code> command found). Install it from claude.com/claude-code, sign in once, then click Test.";
  $("exeUseCC").hidden = !(cc && eng!=="claude-code");
  if ($("exeUseOcr")) $("exeUseOcr").hidden = !(P.exe?.os==="windows" && eng!=="ocr");
  $("exeUseKey").hidden = !(P.exe?.hasKey && eng!=="api");
  $("exeRemove").hidden = !P.exe?.hasKey;
}
(async ()=>{
  if (EXE){ exeRefresh(); exeStartLive(); if (typeof loadMine==="function") setTimeout(()=>loadMine().then(()=>render()), 1500); return; }
  if (!window.claude?.use){ P.ready = true; return; }
  // screenshots first, on their own, so a party/history hiccup can't hide them
  try { const sample = await claude.use("sample"); P.sample = sample;
    if (sample){ const lim = await sample.limits().catch(()=>null); P.imgOK = !!lim?.images; P.imgTypes = lim?.images?.mediaTypes || null; P.imgMax = lim?.images?.maxCount || 1; }
  } catch(e) {}
  P.ready = true; render();
  try { const [db,user] = await Promise.all([claude.use("db"), claude.use("user")]);
    P.user = user;
    if (db && user){ P.db = db; P.me = await user.id(); startParty(); loadHistory(); }
    render();
  } catch(e) { /* runs fine without platform features */ }
})();
function docsOf(snap){
  if (!snap) return [];
  if (Array.isArray(snap)) return snap.map(d=>d.data ? {id:d.id, ...d.data()} : d);
  if (snap.docs) return snap.docs.map(d=>({id:d.id, ...(typeof d.data==="function"?d.data():d.data)}));
  return [];
}
function startParty(){
  try {
    const t = setTimeout(()=>{ P.partyTimeout = true; render(); }, 10000);
    P.db.collection("seats").onSnapshot(snap=>{
      clearTimeout(t);
      const seats = {};
      for (const d of docsOf(snap)) if (d && d.id) seats[d.id] = d;
      P.seats = seats; resolveNames(); render();
    }, ()=>{ clearTimeout(t); });
  } catch(e){}
}
async function resolveNames(){
  const ids = Object.keys(P.seats).filter(id=>id!==P.me);
  if (!ids.length || !P.user?.profiles) return;
  try { const ps = await P.user.profiles(ids); for (const id of ids) P.names[id] = (ps?.[id]?.name) || ""; render(); } catch(e){}
}
function liveMates(){
  const now = Date.now();
  return Object.values(P.seats).filter(s=>s.id!==P.me && s.cls && CLASSES[s.cls] && now-(s.updated||0) < 12*3600e3);
}
let seatTimer=null, lastSeat="";
function syncSeatSoon(){ if (!P.db || !P.me) return; clearTimeout(seatTimer); seatTimer = setTimeout(syncSeat, 1500); }
async function syncSeat(){
  const R = run();
  const seat = S.share ? {cls:S.cls, act:R.act, asc:S.asc, deck:R.deck, relics:R.relics, strikes:R.strikes, defends:R.defends, hp:R.hp, maxhp:R.maxhp, updated:Date.now()} : {cls:null, updated:0};
  const key = JSON.stringify({...seat, updated:0});
  if (key===lastSeat) return; lastSeat = key;
  try { await P.db.doc("seats/"+P.me).set(seat); } catch(e){ lastSeat=""; }
}
async function loadHistory(){
  try {
    const snap = await P.db.collection("data/users/"+P.me).get();
    P.dbHistory = docsOf(snap).filter(d=>d.result).sort((a,b)=>(b.date||0)-(a.date||0));
    render();
  } catch(e){ P.dbHistory = null; }
}
const historyList = () => P.dbHistory || S.history;
async function addHistory(rec){
  if (P.db && P.me){ try { await P.db.collection("data/users/"+P.me).doc("run-"+rec.date).set(rec); P.dbHistory = [rec, ...(P.dbHistory||[])]; return; } catch(e){} }
  S.history.unshift(rec);
}

// ================= UNDO =================
let undoSnap = null;
function snap(){ undoSnap = JSON.stringify({cls:S.cls, run:S.runs[S.cls], aOffers:S.aOffers, view:S.view}); }
function undo(){ if (!undoSnap) return; const u = JSON.parse(undoSnap); S.runs[u.cls] = u.run; S.aOffers = u.aOffers; S.cls = u.cls; S.view = u.view; undoSnap = null; hideToast(); render(); }

// ================= ANALYSIS =================
function teamFromSources(){
  const live = liveMates();
  if (live.length) return live.map((s,i)=>({id:s.id, slot:i+2, cls:s.cls, cards:COOP[s.cls].filter(n=>s.deck && s.deck[n]), live:true, seat:s}));
  return S.team.map(m=>({...m, live:false}));
}
function teamCards(){ return S.coop ? new Set(teamFromSources().flatMap(t=>t.cards)) : new Set(); }
function analyzeRun(R, cls){
  const eng = ENGINES[cls];
  const a = {gen:{}, pay:{}, atk:0, block:0, draw:0, weak:0, vuln:0, powers:0, exh:0, x:0, aoe:0, nrg:0, front:0, size:R.strikes+R.defends+(R.curses||0), cls};
  for (const k in eng){ a.gen[k]=0; a.pay[k]=0; }
  const addTags = (tags, n, type, cost) => {
    for (const t of tags){ const k = t.slice(1); if (t[0]==="+" && k in a.gen) a.gen[k]+=n; if (t[0]==="*" && k in a.pay) a.pay[k]+=n; }
    if (cls==="ironclad" && tags.includes("multi")) a.pay.str += n;
    if (cls==="defect" && type==="Power") a.gen.pwr += n;
    if (cls==="defect" && cost==="0" && type==="Attack" && !tags.includes("+zero")) a.gen.zero += n;
    for (const [t,f] of [["blk","block"],["drw","draw"],["weak","weak"],["vuln","vuln"],["exh","exh"],["x","x"],["aoe","aoe"],["nrg","nrg"],["front","front"]]) if (tags.includes(t)) a[f]+=n;
    if (type==="Power") a.powers+=n;
    if (type==="Attack") a.atk+=n;
  };
  for (const [id,n] of Object.entries(R.deck||{})){ const c = BY[id] || BY["C:"+id]; if (!c) continue; a.size += n; addTags(c.tags, n, c.type, c.cost); }
  // starter cards count for Block, draw and so on, but don't point at a build (every deck has Survivor)
  for (const c of CARDS[cls].filter(c=>c.starter)) { if (!(R.deck||{})[c.id]) { a.size+=1; addTags(c.tags.filter(t=>!/^[+*]/.test(t)),1,c.type,c.cost); if (c.type==="Attack") a.atk-=1; } }
  for (const rid of R.relics||[]){ const r = BY[rid]; if (!r) continue;
    for (const t of r.tags){ const k=t.slice(1); if (t[0]==="+"&&k in a.gen) a.gen[k]+=1.5; if (t[0]==="*"&&k in a.pay) a.pay[k]+=1; } }
  // which of your cards make up each engine (named in the advice), and the cards that define one
  a.by = {}; a.keys = {}; for (const k in eng){ a.by[k] = {gen:[], pay:[]}; a.keys[k] = 0; }
  for (const [id,n] of Object.entries(R.deck||{})){ const c = BY[id] || BY["C:"+id]; if (!c) continue;
    for (const t of c.tags){ const k = t.slice(1); if (!(k in eng)) continue; if (t[0]==="+") a.by[k].gen.push(c.name); if (t[0]==="*") a.by[k].pay.push(c.name); }
    for (const k in eng) if ((KEY_CARDS[cls]?.[k]||[]).includes(c.name)) a.keys[k] += n; }
  // An engine's strength: its pieces, its payoffs, and the cards a deck is built around. Engines whose
  // pieces do the damage themselves (Poison, Orbs, Doom...) count each piece for more: a Poison deck
  // with no payoff yet is still a Poison deck, while a few Shivs without payoffs are just chip damage.
  a.eng = {}; for (const k in eng) a.eng[k] = a.gen[k]*(SELF_DMG[k]||1) + 1.5*a.pay[k] + 2*a.keys[k];
  const sorted = Object.entries(a.eng).sort((x,y)=>y[1]-x[1]);
  a.lead = sorted[0][1] >= 3 ? sorted[0][0] : null;
  a.second = sorted[1] && sorted[1][1] > 0 ? sorted[1][0] : null;
  return a;
}
const SELF_DMG = {psn:1.5, orb:1.3, doom:1.3, osty:1.2, forge:1.2, star:1.1};
// the cards a build is built around: holding one says which plan you're on
const KEY_CARDS = {
  silent: {psn:["Noxious Fumes","Accelerant","Bubble Bubble","Outbreak","Corrosive Wave","Deadly Poison","Bouncing Flask","Mirage"],
           shiv:["Accuracy","Infinite Blades","Blade Dance","Finisher","Knife Trap","Fan of Knives","Afterimage","Serpent Form","Phantom Blades"],
           disc:["Tactician","Reflex","Tools of the Trade","Calculated Gamble","Acrobatics","Memento Mori","Abrasive"]},
  ironclad: {str:["Demon Form","Inflame","Rupture","Thrash"], exh:["Feel No Pain","Dark Embrace","Corruption"], wall:["Barricade","Body Slam","Juggernaut","Unmovable"], hp:["Rupture","Inferno","Bloodletting","Hemokinesis","Crimson Mantle"], vuln:["Cruelty","Dominate","Bully"]},
  defect: {orb:["Defragment","Capacitor","Biased Cognition","Loop"], pwr:["Creative AI","Echo Form","Synthesis"]},
  necrobinder: {doom:["Neurosurge","No Escape"], osty:["Necro Mastery"]},
  regent: {forge:["Sword Sage","Seeking Edge","Conqueror"], star:["Genesis","Black Hole","Seven Stars"]},
};
// The build you set yourself (Build: on the overlay) wins over what the advisor works out.
const pinnedBuild = () => { const b = S.ui.build?.[S.cls]; return b && ENGINES[S.cls]?.[b] ? b : null; };
function analyze(){
  const a = analyzeRun(run(), S.cls);
  const pin = pinnedBuild(); if (pin){ a.auto = a.lead; a.lead = pin; a.pinned = true; }
  const tc = teamCards();
  a.tc = tc;
  a.teamDefense = tc.has("Tank") || tc.has("Hibernate") || tc.has("Legion of Bone");
  // deck health
  const act = run().act;
  a.gaps = {
    aoe: a.aoe===0 && !(a.lead==="shiv" && a.pay.shiv>0 && Object.keys(run().deck).includes("Fan of Knives")),
    scale: act>=2 ? (a.powers===0 && !a.lead) : false,
    // Defends count for half a Block card; in Act 1 the starting Defends are enough
    block: !a.teamDefense && a.block + run().defends*0.5 < (act>=2 ? (S.asc>=5?5:4) : 2),
    // Act 1 fights and elites are won with damage: a deck still hitting with Strikes needs some
    damage: act===1 && a.atk < 2,
    draw: a.draw < 2,
  };
  return a;
}
const hasRelic = n => run().relics.includes("R:"+n);
// Something you just got (from a reward, an event, a shop): say what it is in the overlay, so
// nothing has to be entered by hand. Shown for 5 seconds.
function noteGot(names){
  names = names.filter(Boolean); if (!names.length) return;
  const a = analyze(), parts = names.slice(0,3).map(n=>{
    const x = RELICS.find(r=>r.name===n) || POTIONS.find(p=>p.name===n) || [...(CARDS[S.cls]||[]), ...COLORLESS].find(c=>c.name===n.replace(/\+$/,""));
    if (!x) return {n};
    const sc = scoreAny(x, a).s, [, lab] = verdict(sc);
    return {n, text: x.text, lab: x.relic ? null : lab, relic: !!x.relic}; });
  EXL.got = {at: Date.now(), parts};
  if (OVERLAY && typeof renderOverlayBar==="function"){ renderOverlayBar(); clearTimeout(EXL.gotT); EXL.gotT = setTimeout(renderOverlayBar, 5100); }
}
// A card described instead of named ("orange-bordered 3-cost Skill: Apply 9 Poison to ALL enemies"):
// find the card whose cost, type and text fit the description best, if one clearly wins.
function cardFromText(desc){
  const d = desc.toLowerCase(), words = new Set(d.match(/[a-z]{3,}|\d+/g)||[]);
  const cost = (d.match(/(\d)[- ]cost/)||[])[1], type = (d.match(/\b(attack|skill|power)\b/)||[])[1];
  // the description's own words (without the cost and type), so a card whose text is only part of
  // it ("Gain 2 Dexterity." inside "Gain 2 Dexterity this turn.") scores lower than the full match
  const own = new Set(d.replace(/\d[- ]cost/g," ").replace(/\b(attack|skill|power)\b/g," ").match(/[a-z]{3,}|\d+/g)||[]);
  let best = null, second = 0;
  for (const c of [...(CARDS[S.cls]||[]), ...COLORLESS]){
    const t = c.text.toLowerCase(), tw = t.match(/[a-z]{3,}|\d+/g)||[]; if (!tw.length) continue;
    const hit = tw.filter(w=>words.has(w)).length, cover = own.size ? new Set(tw.filter(w=>own.has(w))).size / own.size : 1;
    let sc = hit / tw.length * 10 * (0.6 + 0.4*Math.min(1, cover));
    if (cost && String(c.cost).split("/")[0]===cost) sc += 2;
    if (type && c.type.toLowerCase()===type) sc += 2;
    if (!best || sc > best.sc){ second = best?.sc||0; best = {c, sc}; } else if (sc > second) second = sc;
  }
  return best && best.sc >= 8.5 && best.sc - second >= 2 ? best.c : null;
}
// You took one of the Ancient's relics (seen in the save or the game log): that choice is over.
function ancientTaken(R){
  if (!S.aOffers.length || !S.aOffers.some(id=>R.relics.includes(id))) return false;
  S.aOffers = []; if (R.evNow?.ancient) R.evNow = null;
  if (typeof SHOT!=="undefined" && SHOT.msg && !SHOT.busy) shotStatus(""); return true;
}
const mateWith = card => teamFromSources().find(m=>m.cards.includes(card));
const mateLabel = (m, i) => m?.host ? "Host" : `Player ${m?.slot || (i!=null ? i+2 : "")}`.trim();
const mateName = card => { const m = mateWith(card); return m ? mateLabel(m, teamFromSources().indexOf(m)) : "A teammate"; };

// A card's online stats for this act (card rewards; shops when asked), from data-online.js.
function onlineStat(c, act, shop){
  if (typeof ONLINE==="undefined" || !c || window.NO_ONLINE) return null;
  const s = ONLINE[(c.colorless?"colorless":S.cls)+"|"+c.name] || ONLINE["colorless|"+c.name] || Object.entries(ONLINE).find(([k])=>k.endsWith("|"+c.name))?.[1];
  if (!s) return null;
  const part = s.split("/")[shop?1:0]; if (!part) return null;
  const rows = part.split(",").filter(Boolean).map(x=>{ const [a,n,p,ac,ru] = x.split(":"); return {act:+a, n:+n, pick:+p, actwr: ac===""?null:+ac, run: ru===""?null:+ru}; });
  if (!rows.length) return null;
  return rows.find(r=>r.act===act) || rows.sort((x,y)=>Math.abs(x.act-act)-Math.abs(y.act-act))[0];
}
function scoreCard(c, a){
  const R=[]; const add=(v,why)=>{ if (v && why) R.push([v,why]); };
  const w = c.low ? 1.5 : 3;
  if (c.d==null) R.push([0,"No win-rate data yet"]);
  else R.push([c.d*w, `Runs that take it win ${c.d>0?"+":""}${c.d}%${c.low?" (small sample)":""}`]);
  // This act's online numbers, for you to see. Tested on your runs, scoring with them made the picks
  // worse than the overall win rate above (they're singleplayer; most of your runs are co-op).
  const os = onlineStat(c, run().act);
  if (os) R.push([0.0001, `Online, Act ${os.act}: picked ${os.pick}%${os.run!=null?`, runs that take it win ${os.run>0?"+":""}${os.run}%`:""}${os.n<3000?" (small sample)":""}`]);
  const t = c.tags, eng = ENGINES[S.cls], owned = run().deck[c.id] || 0, tc = a.tc, act = run().act;
  if (t.includes("uniq") && owned) add(-30, "A second copy adds little");
  else if (owned){
    const core = a.lead && (t.includes("+"+a.lead) || t.includes("*"+a.lead)), lab = core ? eng[a.lead][0] : "";
    if (owned===1) add(core ? 2 : -3, core ? `Copy #2: your ${lab} shows up more often` : "You already have one; a 2nd copy adds less than a new piece");
    else add(core ? -4*(owned-1) : -9*(owned-1), core ? `Copy #${owned+1}: steadier ${lab}, but each extra copy adds less` : `You already have ${owned}. Copy #${owned+1} crowds out the pieces your deck still needs`);
  }
  if (c.starter) add(-8, "Starter card: you already have one");
  let offPlan = 0, onPlan = false;
  for (const k in eng){
    const [label] = eng[k];
    const isGen = t.includes("+"+k) || (S.cls==="defect" && k==="pwr" && c.type==="Power") || (S.cls==="defect" && k==="zero" && c.cost==="0" && c.type==="Attack");
    const isPay = t.includes("*"+k) || (S.cls==="ironclad" && k==="str" && t.includes("multi"));
    // Once one engine leads, a side engine's pieces count for much less (a deck split between two
    // plans does neither well). Act 1 stays open; from Act 2, or once you've set the build, it commits.
    const side = a.lead && a.lead!==k && !c.coop, lead = a.lead===k, ahead = side ? a.eng[a.lead] / Math.max(1, a.eng[k]) : 1;
    const commit = a.pinned || act>=2;
    const sideW = !side ? 1 : a.pinned ? 0.15 : ahead >= 2 ? (commit ? 0.2 : 0.4) : ahead >= 1.3 ? (commit ? 0.45 : 0.6) : 0.85;
    const names = xs => xs.length ? ` (${[...new Set(xs)].slice(0,3).join(", ")}${new Set(xs).size>3?"…":""})` : "";
    if (isGen && a.pay[k]>0) add(Math.round(Math.min(a.pay[k],3)*6*sideW), `Feeds your ${label} payoffs${names(a.by[k].pay)}`);
    // the lead engine's own pieces: more of the plan, even before it has payoffs
    // no build yet: a piece of one is a way to start it (strongest early, when there's time to build)
    if (isGen && !a.lead && act<=2) add(act===1 ? 6 : 4, `More ${label}: could start a ${label} build`);
    if (isGen && lead) add(a.pay[k]>0 ? 3 : (commit ? 9 : 6), a.pay[k]>0 ? `More ${label} for your plan` : `More ${label}: your plan${names(a.by[k].gen)}`);
    if (isPay && !isGen){
      if (a.gen[k]>=2) add(Math.round(Math.min(a.gen[k],4)*5*(lead ? 1.3 : sideW)), `Cashes in your ${Math.round(a.gen[k])} ${label} sources${names(a.by[k].gen)}`);
      else if (a.gen[k]===0) add(-12, `Nothing in your deck feeds ${label} yet`);
    }
    if ((isGen||isPay) && side && (a.pinned || ahead >= 1.3)) offPlan = Math.min(offPlan, -(commit ? 9 : 5) * (a.pinned || ahead >= 2 ? 1.5 : 1));
    if ((isGen||isPay) && lead) onPlan = true;
  }
  // a run-defining card (a big win-rate on its own) can still be worth a turn: half the penalty
  if (offPlan && !onPlan) add(Math.round((c.d>=4 && !a.pinned) ? offPlan/2 : offPlan), `Off your ${eng[a.lead][0]} plan${a.pinned?" (you set it)":""}`);
  // what the build still lacks, named for this build
  for (const [g, gap, why] of buildNeeds(a)) if (t.includes(g)) add(5, why);
  // no build yet: lean toward the build that wins most often for you with this character
  if (!a.lead && typeof mineBestBuild==="function"){ const bb = mineBestBuild(S.cls); if (bb && (t.includes("+"+bb.k) || t.includes("*"+bb.k))) add(3, `Your best ${CLASSES[S.cls].label} build: ${eng[bb.k][0]} (won ${bb.w} of ${bb.n})`); } // once per card, and never for a card that also fits the plan
  { const R0 = run(); if (t.includes("blk") && R0.maxhp && R0.hp/R0.maxhp < 0.35) add(5, "You're low on HP: more Block keeps you alive"); }
  if (t.includes("weak") && hasRelic("Paper Krane")) add(6, "Paper Krane makes Weak stronger");
  if (t.includes("vuln") && hasRelic("Paper Phrog")) add(5, "Paper Phrog makes Vulnerable stronger");
  if (t.includes("*weak")) add(a.weak>=3?Math.min(a.weak,4)*3:-6, a.weak>=3?"You apply plenty of Weak":"Not enough Weak yet");
  if (t.includes("x") && hasRelic("Chemical X")) add(15, "Chemical X adds +2");
  if (t.includes("minion") && hasRelic("Vitruvian Minion")) add(10, "Vitruvian Minion doubles it");
  if (c.type==="Power"){ if (hasRelic("Game Piece")) add(4,"Game Piece draws a card"); if (hasRelic("Mummified Hand")) add(4,"Mummified Hand makes a card free"); if (hasRelic("Frozen Egg")) add(3,"Frozen Egg upgrades it"); }
  if (c.type==="Skill" && hasRelic("Toxic Egg")) add(3, "Toxic Egg upgrades it");
  if (c.type==="Attack" && hasRelic("Molten Egg")) add(3, "Molten Egg upgrades it");
  if ((t.includes("exh")||t.includes("+exh")) && (hasRelic("Charon's Ashes")||hasRelic("Joss Paper"))) add(3, "Your relics reward Exhausting");
  if (t.includes("*shiv") && (hasRelic("Shuriken")||hasRelic("Kunai")||hasRelic("Ornamental Fan"))) add(2, "Your 3-Attack relics trigger more");
  if (S.coop){
    const zatk = c.cost==="0" && c.type==="Attack";
    if ((zatk || t.includes("+shiv")) && tc.has("One for All")) add(t.includes("+shiv")?8:6, `${mateName("One for All")}'s One for All buffs it`);
    if ((t.includes("multi")||t.includes("+shiv")) && tc.has("Blaze")) add(5, `${mateName("Blaze")}'s Blaze Strength hits every time`);
    if (t.includes("multi") && tc.has("Concoct")) add(4, "Concoct poisons on every hit");
    if (t.includes("multi") && tc.has("Underworld")) add(3, "Underworld turns each hit into Doom");
    if (c.type==="Power" && tc.has("Imitation Learning")) add(5, `${mateName("Imitation Learning")}'s Imitation Learning copies it`);
    if ((t.includes("exh")||t.includes("+exh")) && tc.has("Midnight")) add(3, `Makes ${mateName("Midnight")}'s Midnight cheaper`);
    if (t.includes("*zero") && (tc.has("Blade Symphony")||tc.has("Outrage"))) add(4, "Teammates hand you free 0-cost Attacks");
    if (t.includes("*soul") && (tc.has("Soulbound")||tc.has("Glimpse Beyond"))) add(5, "A teammate gives you Souls");
    if (t.includes("*forge") && tc.has("Hammer Time")) add(3, "Hammer Time adds Forge");
    if (t.includes("*orb") && tc.has("Ignition")) add(3, "Ignition gives you Plasma");
    if (t.includes("drw") && tc.has("Cacophony")) add(2, "Draws count toward Cacophony");
    if (t.includes("front") && tc.has("Flanking")) add(3, "Big hits pair with Flanking");
    if (c.name==="Blade Symphony" && tc.has("Outrage")) add(4, "Stacks with Outrage");
  }
  if (t.includes("blk") && !c.coop){
    if (a.teamDefense) add(-6, "Your team is already covering defense");
    else if (a.gaps.block) add(6 + (S.asc>=5?3:0), "Fills a gap: you're light on Block");
  }
  if (t.includes("aoe") && a.gaps.aoe) add(act>=2?8:6, "Fills a gap: no AoE yet");
  if (c.type==="Attack" && !c.starter && a.gaps.damage) add(4, "Act 1 fights and elites need damage, and you're still on Strikes");
  if (a.gaps.scale && (c.type==="Power" || Object.keys(eng).some(k=>t.includes("+"+k)))) add(5, "Fills a gap: your deck doesn't scale yet");
  if (t.includes("drw") && a.gaps.draw) add(3, "Fills a gap: little card draw");
  if (t.includes("front")) add(act==1?6:act==3?-4:0, act==1?"Act 1 rewards upfront damage":"Falls off late");
  if (t.includes("aoe") && act>=2 && !a.gaps.aoe) add(2, "Act 2+ has more multi-enemy fights");
  // How much each kind of reason counts, learned from your own runs (see CARD_W): reasons scaled to match
  for (const x of R){ if (x[0]===0.0001) continue; const w = CARD_W[cardWhyCat(x[1])]; if (w!=null) x[0] = Math.round(x[0]*w*10)/10; }
  for (const [k, ok, why] of [["power", c.type==="Power", "Powers pay off in your winning runs"], ["attack", c.type==="Attack", "Your winning runs take fewer Attacks"],
    ["cost0", String(c.cost)==="0", "Free to play"], ["cost2p", /^[2-9]/.test(String(c.cost)), "Costs 2+, harder to fit in a turn"],
    ["act1power", act===1 && c.type==="Power", ""], ["act3power", act===3 && c.type==="Power", ""]]){
    const v = Math.round(CARD_W[k]*10); if (ok && v) R.push([v, why || (k==="act1power" ? (v>0?"Powers pay off early":"Powers take a while to pay off in Act 1") : (v>0?"Still time for a Power":"Late for a new Power"))]); }
  // Your own win rate with the card is shown but no longer moves the score: tested on runs it didn't
  // learn from, it made the picks worse (a few runs per card is mostly luck).
  if (typeof mineAdjust==="function") mineAdjust(c, (v, why)=>{ if (why) R.push([0.0001, why]); });
  let s = 50 + R.reduce((p,x)=>p+(x[0]===0.0001?0:x[0]),0);
  return {s:Math.round(s*10)/10, R:R.filter(x=>x[0]===0.0001 || Math.abs(x[0])>=0.5).map(x=>[x[0]===0.0001?0:Math.round(x[0]), x[1]])};
}
// Card scoring weights, fitted on every card reward in your past runs: which kinds of reasons the picks
// in your winning runs followed (bt/fit4.py). On runs it didn't learn from, the advisor matches the
// winning pick 51% of the time vs 44% before, and agrees 8 points more with picks that won than lost.
const CARD_W = {"wr": 0.02, "copy": 0.5, "feeds": 0.45, "more": 0.62, "cash": 0.45, "nofeed": 0.18, "off": 0.56, "need": 0.65, "gapblk": 0.69, "gapaoe": 0.85, "gapdmg": 0.48, "gapscale": 1.06, "gapdraw": 0.75, "front": 0.37, "aoe2": 1.06, "dilute": 1.0, "team": 0.29, "other": 1.17, "power": 0.37, "skill": 0.04, "attack": -0.41, "cost0": 0.3, "cost2p": -0.22, "act1power": -0.06, "act3power": -0.12};
const CARD_WHY = [["wr",/^Runs that take it|^No win-rate|^Online, Act/],["copy",/[Cc]opy|already have|second copy|Starter card/],["feeds",/^Feeds your/],["more",/^More /],["cash",/^Cashes in/],["nofeed",/^Nothing in your deck feeds/],["off",/^Off your/],
  ["need",/takes turns to kill|Spreads damage|need draw|light on Block for Act|low on HP/],["gapblk",/light on Block$/],["gapaoe",/no AoE yet/],["gapdmg",/need damage/],["gapscale",/doesn't scale/],["gapdraw",/little card draw/],["front",/upfront damage|Falls off late/],["aoe2",/multi-enemy/],
  ["team",/One for All|Blaze|Concoct|Underworld|Imitation|Midnight|Teammates|teammate|Hammer Time|Ignition|Cacophony|Flanking|Outrage|covering defense/]];
const cardWhyCat = w => { for (const [k,re] of CARD_WHY) if (re.test(w)) return k; return "other"; };
function scoreRelic(r, a){
  const R=[]; const add=(v,why)=>{ if (v && why) R.push([v,why]); };
  if (r.d!=null) R.push([r.d*3, `Runs that take it win ${r.d>0?"+":""}${r.d}%`]);
  else R.push([(r.est||0)*3, r.est!=null?`No data yet. My estimate: ${r.est>0?"+":""}${r.est}%`:"No data yet"]);
  const eng = ENGINES[S.cls], deck = run().deck;
  for (const t of r.tags){ const k=t.slice(1);
    if ((t[0]==="+"||t[0]==="*") && k in eng){ const inv = a.gen[k]+a.pay[k];
      if (inv>=3) add(10, `Fits your ${eng[k][0]}`); else if (a.lead && a.lead!==k) add(-6, `Off your ${eng[a.lead][0]} plan`); } }
  for (const t of r.tags){ const k = t.slice(1); if ((t[0]==="+"||t[0]==="*") && !(k in eng)){ const owner = Object.entries(ENGINES).find(([c,e])=>k in e);
    if (owner) add(-12, `Your deck doesn't use ${owner[1][k][0]}`); } }
  const hasMinion = Object.keys(deck).some(id=>BY[id]?.tags.includes("minion"));
  if (r.tags.includes("weakpay")) add(a.weak>=3?8:0, "You apply plenty of Weak");
  if (r.tags.includes("minionpay")) add(hasMinion?14:-8, hasMinion?"Doubles your Minion cards":"No Minion cards yet");
  if (r.tags.includes("xpay")) add(a.x?12:-8, a.x?"Boosts your X-cost cards":"No X-cost cards yet");
  if (r.tags.includes("pow")) add(a.powers>=3?6:0, "You run several Powers");
  if (r.tags.includes("fewcards")) add((a.lead==="shiv"||a.lead==="zero")?-12:0, "Your deck plays many cards a turn");
  if (r.tags.includes("retain")) add(Object.keys(deck).some(id=>BY[id]?.tags.includes("retain"))?4:0, "Works with your Retain cards");
  if (r.tags.includes("skill")||r.tags.includes("atk")) add(run().act==1?4:run().act==3?-4:0, run().act==1?"Lots of picks still ahead":"Few picks left this run");
  const n=r.name;
  if (/[Rr]emove \d/.test(r.text) && (run().strikes+run().defends)>=6) add(4, "You still have plenty of starter cards to cut");
  if (/Upgrade/.test(r.text) && r.pool==="ancient" && a.size>14) add(2, "More cards in your deck to upgrade");
  if (n==="Runic Pyramid" && a.lead) add(2, "Holding cards helps set up your engine");
  if (n==="Fiddle" && a.draw>=3) add(-8, "You rely on mid-turn draw");
  if (n==="Spiked Gauntlets" && a.powers>=3) add(-6, "You play many Powers");
  if (n==="Throwing Axe" && a.powers>=1) add(2, "Can double an opening Power");
  if (/Max HP/.test(r.text) && /raise/.test(r.text) && S.asc>=8) add(2, "Max HP matters more against tougher enemies (A8+)");
  // read the relic's text against this deck, so the same relic can suit one player and not another
  { const Rr = run(), tx = r.text, types = {Attack:Rr.strikes||0, Skill:Rr.defends||0, Power:0};
    for (const [id,k] of Object.entries(Rr.deck||{})){ const c = BY[id]; if (c && types[c.type]!=null) types[c.type] += k; }
    const tot = Math.max(1, types.Attack+types.Skill+types.Power), multi = Object.entries(Rr.deck||{}).reduce((q,[id,k])=>q+(BY[id]?.tags.includes("multi")?k:0),0);
    if (r.pool && r.pool!=="shared" && r.pool!=="ancient" && r.pool!==S.cls && CLASSES[r.pool]) add(-25, `Made for ${CLASSES[r.pool].label}`);
    if (/Strength/.test(tx)) add(multi>=2 || (eng.str && a.gen.str>=2) ? 6 : 0, multi>=2 ? "Strength hits harder with your multi-hit cards" : "Feeds your Strength");
    if (/Dexterity|gain \d+ Block/i.test(tx)) add(a.block>=5 ? 5 : a.block<=2 ? -2 : 0, a.block>=5 ? "You play lots of Block cards" : "You have few Block cards to use it");
    if (/play(ed)? \d* ?Attacks?|Attack you play|an Attack/.test(tx)) add(types.Attack/tot>=0.55 ? 5 : types.Attack/tot<0.35 ? -4 : 0, types.Attack/tot>=0.55 ? "Your deck is mostly Attacks" : "You play few Attacks");
    if (/play(ed)? \d* ?Skills?|Skill you play|a Skill/.test(tx)) add(types.Skill/tot>=0.5 ? 5 : types.Skill/tot<0.3 ? -4 : 0, types.Skill/tot>=0.5 ? "Your deck is mostly Skills" : "You play few Skills");
    if (/Power/.test(tx) && !r.tags.includes("pow")) add(types.Power>=3 ? 5 : 0, "You run several Powers");
    if (/Exhaust/.test(tx) && !r.tags.some(x=>/exh/.test(x))) add(a.exh>=3 ? 5 : 0, "You Exhaust a lot");
    if (/Focus|Channel|Orb/.test(tx) && !r.tags.some(x=>/orb/.test(x))) add(eng.orb ? (a.gen.orb>=2 ? 8 : 3) : -10, eng.orb ? "Works with your Orbs" : "Only Defect uses Orbs");
    if (/Poison/.test(tx) && !r.tags.some(x=>/psn/.test(x))) add(eng.psn && a.gen.psn>=2 ? 7 : eng.psn ? 2 : -6, eng.psn ? "Works with your Poison" : "You don't apply Poison");
    if (/Shiv/.test(tx) && !r.tags.some(x=>/shiv/.test(x))) add(eng.shiv && a.gen.shiv>=2 ? 7 : -6, eng.shiv && a.gen.shiv>=2 ? "Works with your Shivs" : "You don't make Shivs");
    if (/[Dd]iscard/.test(tx) && !r.tags.some(x=>/disc/.test(x))) add(eng.disc && a.gen.disc>=2 ? 6 : 0, "You discard a lot");
    if (/heal|Heal|Max HP/.test(tx) && Rr.maxhp) add(Rr.hp/Rr.maxhp < 0.5 ? 4 : 0, "Your HP is low");
    if (/[Dd]raw/.test(tx)) add(a.size>=22 ? 3 : 0, "A big deck wants more draw");
  }
  const A = S.asc||0, t = r.text;
  if (A>=5 && /[Rr]emove \d/.test(t) && run().curses>0) add(4, "Can cut Ascender's Bane (A5)");
  else if (A>=6 && /[Rr]emove \d/.test(t)) add(3, "Removals cost more at the Merchant (A6)");
  if (A>=7 && /Upgraded/.test(t) && /card reward/.test(t)) add(6, "Upgraded cards are rare at A7");
  else if (A>=7 && /card reward|Colorless card|Rare card/.test(t)) add(3, "Good cards show up less often at A7");
  if (A>=3 && /Gain \d+ Gold/.test(t)) add(3, "Gold drops are 25% smaller (A3)");
  if (A>=3 && /lose all Gold/i.test(t)) add(-2, "Gold is scarcer at A3");
  if (A>=1 && /Elite/.test(t)) add(3, "About 60% more Elites (A1)");
  if (A>=2 && /[Hh]eal/.test(t)) add(2, "Ancients heal less (A2)");
  if (A>=4 && /procure|Potion slot/i.test(t)) add(/Potion slot/i.test(t)?4:-1, /Potion slot/i.test(t)?"Gives back the slot A4 takes":"One fewer potion slot (A4)");
  if (typeof mineAdjust==="function") mineAdjust(r, add); // your own runs with this relic
  return {s:Math.round(50 + R.reduce((p,x)=>p+x[0],0)), R, est:r.d==null};
}
function scorePotion(p, a){
  const R=[[TIERV[p.tier]||0, `My ranking: ${p.tier} tier. ${p.note}`]];
  if (p.pool!=="shared" && p.pool!==S.cls) R.push([-15, "Made for another character"]);
  const slots = run().potionSlots, held = (run().potionIds||[]).map(id=>BY[id]).filter(Boolean);
  if (slots && run().potions>=slots){
    // full: it's only worth it if it beats the weakest potion you'd throw out
    const worst = held.slice().sort((x,y)=>(TIERV[x.tier]??0)-(TIERV[y.tier]??0))[0];
    if (worst){ const d = (TIERV[p.tier]??0) - (TIERV[worst.tier]??0);
      R.push(d>0 ? [d, `Slots full: worth throwing out your ${worst.name} for it`] : [-20, `Slots full, and it's no better than your ${worst.name}`]); }
    else R.push([-20, `Your ${slots} potion slots are full`]);
  }
  else if (!slots && run().potions>=3) R.push([-6, "Your potion slots may be full"]);
  return {s:Math.round(50 + R.reduce((q,x)=>q+x[0],0)), R, est:true};
}
const scoreAny = (x,a) => x.relic ? scoreRelic(x,a) : x.potion ? scorePotion(x,a) : scoreCard(x,a);
const skipBar = () => { const now = Date.now(); if (skipBar.at && now-skipBar.at < 500) return skipBar.v;
  let v = 50; try { v = analyze().size >= 22 ? 53 : 49; } catch(e){} skipBar.at = now; skipBar.v = v; return v; };
const verdict = s => s>=VERDICT_TAKE?["take","Take"]:s>=skipBar()?["ok","Good"]:["skip","Pass"];
const VERDICT_TAKE = 60;

// upgrade impact
const nums = s => (s.match(/\d+/g)||[]).map(Number);
function upgradeInfo(c){
  if (!c.utext) return {impact:0, why:"No upgrade info"};
  const why=[]; let impact=0;
  const bc = parseInt(c.cost), uc = parseInt(c.ucost);
  if (!isNaN(bc) && !isNaN(uc) && uc<bc){ impact+=14*(bc-uc); why.push(`Cost ${bc} → ${uc}`); }
  for (const k of ["Innate","Retain"]) if (c.utext.includes(k) && !c.text.includes(k)){ impact+=8; why.push(`Gains ${k}`); }
  if (c.text.includes("Exhaust.") && !c.utext.includes("Exhaust.")){ impact+=8; why.push("No longer Exhausts"); }
  if (c.text.startsWith("Ethereal") && !c.utext.startsWith("Ethereal")){ impact+=8; why.push("Loses Ethereal"); }
  const A=nums(c.text), B=nums(c.utext);
  if (A.length && A.length===B.length){ let pct=0, n=0; A.forEach((v,i)=>{ if (B[i]!==v && v>0){ pct+=(B[i]-v)/v; n++; } });
    if (n){ impact+=Math.min(40, pct/n*100)*0.35; why.push(`Numbers up about ${Math.round(pct/n*100)}%`); } }
  else if (c.utext!==c.text && !why.length){ impact+=6; why.push("Stronger effect"); }
  return {impact, why: why.join(", ") || "Small change"};
}
function diffHTML(base, up){
  const A = base.split(" "), B = up.split(" "), set = new Set(A);
  return B.map((w,i)=> (A[i]===w || (A.length!==B.length && set.has(w))) ? esc(w) : `<mark>${esc(w)}</mark>`).join(" ");
}

// event choice scoring
// "+300 Gold" already carries its sign, so don't print "+ +300 Gold"
const outTxt = (v, w) => /^[+−-]/.test(w) ? esc(w) : `${v>0?"+":v<0?"−":""} ${esc(w)}`;
function scoreChoice(ch, a){
  const R = run(), out=[]; let v=0, blocked=null, ench=null;
  const missing = Math.max(0, R.maxhp-R.hp), hpRisk = 1 + S.asc*0.05 + (R.hp/R.maxhp<0.5?0.6:0);
  const add=(x,why)=>{ v+=x; out.push([x,why]); };
  for (const tok of ch.spec){
    const [k,raw] = tok.split(":"); const n = parseFloat(raw);
    const m = k.match(/^(rm|up|ur|tf)(\d)$/);
    if (m){ const q=+m[2];
      if (m[1]==="rm") add(q*(R.curses>0?20:(R.strikes+R.defends)>0?14:8), `Removes ${q} card${q>1?"s":""}`);
      if (m[1]==="up") add(q*9, `Upgrades ${q} card${q>1?"s":""} you choose`);
      if (m[1]==="ur") add(q*6, `Upgrades ${q} random card${q>1?"s":""}`);
      if (m[1]==="tf") add(q*((R.strikes+R.defends)>0?9:6), `Transforms ${q} card${q>1?"s":""}`);
      continue; }
    if (k==="rmS"){ add(R.strikes>=n? 15*n : 4*n, R.strikes>=n?`Cuts ${n} Strikes`:"You lack Strikes to cut"); if (R.strikes<n) blocked="Not enough Strikes"; }
    if (k==="rmD"){ const per = a.teamDefense?15:(a.gaps.block?9:12); add(R.defends>=n? per*n : 4*n, R.defends>=n?`Cuts ${n} Defends`:"You lack Defends to cut"); if (R.defends<n) blocked="Not enough Defends"; }
    if (k==="heal"){ const h=Math.min(n,missing); add(h/R.maxhp*45, h?`Heals ${Math.round(h)} HP`:"You're at full HP"); }
    if (k==="healpct"){ const h=Math.min(R.maxhp*n/100,missing); add(h/R.maxhp*45, h?`Heals about ${Math.round(h)} HP`:"You're at full HP"); }
    if (k==="healfull"){ add(missing/R.maxhp*45, missing?`Heals ${missing} HP`:"You're at full HP"); }
    if (k==="mhp") add(n*1.1*(S.asc>=5?1.2:1), `+${n} Max HP`);
    if (k==="mhpl") add(-n*1.4, `−${n} Max HP`);
    if (k==="gold") add(n/10, `+${n} Gold`);
    if (k==="cost"){ if (R.gold<n) blocked=`Needs ${n} Gold (you have ${R.gold})`; add(-n/12, `Costs ${n} Gold`); }
    if (k==="costall") add(-R.gold/12, `Costs all ${R.gold} Gold`);
    if (k==="hp"){ if (n>=R.hp) blocked="Would kill you"; add(-(n/Math.max(R.hp,1))*45*hpRisk, `Costs ${n} HP`); }
    if (k==="relic") add(20, "A relic");
    if (k==="relicpick") add(26, "A relic you choose");
    if (k==="card") add(run().act===1?8:6, "A card");
    if (k==="cardpick") add(9, "A card you choose");
    if (k==="colorless") add(5, "A Colorless card (skippable)");
    if (k==="rare") add(10, "A Rare card");
    if (k==="potion"){ if (n<0 && R.potions<-n) blocked="Needs a potion"; add(n*5, n>0?`${n} potion${n>1?"s":""}`:"Costs a potion"); }
    if (k==="curse") add(-15*n*(S.asc>=5?1.15:1), `Adds ${n>1?n+" curses":"a curse"}`);
    if (k==="buff") add(n, n>0 ? "Boosts your next fights" : "Hurts your next fight");
    if (k==="ench" && typeof enchantValue==="function"){ const en = ench = enchantValue(raw, a);
      if (!en.list.length) blocked = `No card in your deck can take ${enchLabel(en)}`;
      else add(Math.min(18, en.v), `${enchLabel(en)} enchant${en.n>1?" on 2 cards":""}`); }
    if (k==="fight") add(-4, "A fight");
    if (k==="meh") add(-10, "A weak relic for most decks");
    if (k==="badrelic") add(-38, "A relic that hurts you every fight");
    if (k==="attackdeck"){ const atk = Object.entries(R.deck).reduce((s,[id,n])=>s+(BY[id]?.type==="Attack"?n:0),0) + R.strikes + (a.lead==="shiv"?4:0); add(atk>=6?14:0, atk>=6?"You play lots of Attacks":""); }
    if (k==="risky") add(R.hp/R.maxhp<0.5?-12:-5, R.hp/R.maxhp<0.5?"Risky at your HP":"Some risk");
  }
  return {v:Math.round(v), out, blocked, ench};
}

// shop plan: why each item is good or bad for you
function shopProsCons(it, x, a, R){
  const sc = scoreAny(x, a), pros = [], cons = [];
  for (const [v,why] of sc.R){ if (!why || /^No (win-rate )?data/.test(why)) continue; if (v>0.5) pros.push([v,why]); else if (v<-0.5) cons.push([v,why]); }
  if (it.upg && x.utext && !x.relic && !x.potion) pros.push([8, `Comes upgraded (${upgradeInfo(x).why.toLowerCase()})`]);
  if (x.relic && typeof DUPE_RELICS!=="undefined" && DUPE_RELICS[x.name]){ const d = dupTargets(a)[0]; if (d) pros.push([9, `You'd copy ${d.name}`]); }
  if (x.relic && typeof ENCH_RELICS!=="undefined" && ENCH_RELICS[x.name]){ const m = ENCH_RELICS[x.name]; const en = enchantValue(`${m[0].replace(/ /g,"_")}/${m[1]}/${m[2]}/${m[3]}`, a); const g = en.list.filter(t=>t.v>0.3);
    if (g.length) pros.push([6, `${enchLabel(en)} would go on ${g.slice(0,m[3]).map(t=>t.name).join(", ")}`]); else cons.push([-6, `Nothing in your deck gains much from ${enchLabel(en)}`]); }
  if (x.potion && x.note) pros.push([1, x.note]);
  if (it.price > R.gold) cons.push([-9, `You can't afford it (${R.gold} Gold)`]);
  else if (it.price && it.price/Math.max(1,R.gold) > 0.5) cons.push([-3, `Uses ${Math.round(it.price/Math.max(1,R.gold)*100)}% of your Gold`]);
  if (hasRelic("Maw Bank") && R.mawActive!==false) cons.push([-4, "Buying it switches off Maw Bank"]);
  if (!x.relic && !x.potion && !cons.length && a.size>=20) cons.push([-1, `One more card in a ${a.size}-card deck`]);
  if (!pros.length) pros.push([0, "Nothing that fits your deck"]);
  const top = (l, f) => l.sort(f).slice(0,2).map(p=>p[1]);
  return {pros: top(pros, (p,q)=>q[0]-p[0]), cons: top(cons, (p,q)=>p[0]-q[0])};
}
const SHOP_MAX = 20; // a Merchant has 7 cards, 3 relics, 3 potions and a removal, with room to spare
function shopItemValue(it, a){
  if (it.id==="REMOVE"){ const R=run(); const v = R.curses>0?30:(R.strikes+R.defends)>0?16:8; const top = removalCandidates(a)[0]; return {v, label:`Card removal${top?` (${top.n})`:""}`}; }
  const x = BY[it.id]; if (!x) return {v:0,label:"?"};
  const sc = scoreAny(x,a).s;
  let base = x.relic ? sc-38 : x.potion ? (sc-50)*0.6 : sc-52;
  if (it.upg && !x.relic && !x.potion && x.utext){ const u = upgradeInfo(x); base += Math.min(15, u.impact*0.6) + 3; }
  return {v:Math.max(0, base), label:x.name+(it.upg && !x.relic && !x.potion ? "+" : "")};
}
function planShop(a){
  const R = run(), items = R.shop.items.filter(i=>i.price>0).slice(0,SHOP_MAX);
  const all = [...items];
  if (R.shop.removal>0) all.push({id:"REMOVE", price:R.shop.removal});
  // Gold you keep isn't worthless: it pays for the next removal, relic or good card. Each item has to
  // beat what its price would buy later, which matters most early in the run and fades toward the end.
  const goldVal = 0.07 * Math.max(0.1, 1 - (R.floor||0)/50);
  const vals = all.map(i=>{ const sv = shopItemValue(i,a); return {...i, ...sv, gross: sv.v, v: sv.v - i.price*goldVal}; });
  // 0/1 knapsack over Gold: best total value you can afford, cheapest on ties
  const G = Math.max(0, Math.min(9999, Math.floor(R.gold||0)));
  const solve = (list, G) => {
    const pos = list.filter(v=>v.v>0 && v.price<=G);
    const dp = new Float64Array(G+1).fill(-Infinity); dp[0] = 0;
    const keep = pos.map(()=>new Uint8Array(G+1));
    pos.forEach((it,i)=>{ for (let c=G; c>=it.price; c--){ const v = dp[c-it.price] + it.v; if (v > dp[c] + 1e-9){ dp[c] = v; keep[i][c] = 1; } } });
    let bc = 0; for (let c=1; c<=G; c++) if (dp[c] > dp[bc] + 1e-9) bc = c;
    const set = []; for (let i=pos.length-1, c=bc; i>=0; i--) if (keep[i][c]){ set.unshift(pos[i]); c -= pos[i].price; }
    return {v: dp[bc]>0 ? dp[bc] : 0, set: dp[bc]>0 ? set : [], cost: dp[bc]>0 ? bc : 0};
  };
  // never more potions than free slots: drop the weakest potion and plan again until it fits
  const freeSlots = Math.max(0, (R.potionSlots||3) - (R.potions||0));
  const solveSlots = (list, G) => { let l = list, r = solve(l, G);
    for (let n=0; n<6 && r.set.filter(x=>BY[x.id]?.potion).length > freeSlots; n++){
      const worst = r.set.filter(x=>BY[x.id]?.potion).sort((a,b)=>a.v-b.v)[0]; l = l.filter(x=>x!==worst); r = solve(l, G); }
    return r; };
  let best = solveSlots(vals, G);
  // Membership Card: buy it FIRST and everything after it is half price. Plan the rest at those prices.
  const mc = vals.find(v=>v.id==="R:Membership Card");
  if (mc && mc.price<=G && !hasRelic("Membership Card")){
    const rest = vals.filter(v=>v!==mc).map(v=>{ const price = Math.ceil(v.price/2); return {...v, price, full: v.price, v: v.gross - price*goldVal}; });
    const after = solveSlots(rest, G - mc.price), withMc = {v: mc.gross - mc.price*goldVal + after.v, set: [{...mc, label: "Membership Card (buy it first)"}, ...after.set], cost: mc.price + after.cost, member: true};
    if (withMc.v > best.v) best = withMc;
  }
  let maw = null;
  if (hasRelic("Maw Bank") && R.mawActive!==false){
    const left = Math.max(0, 51 - (R.floor||0)), gold = Math.round(12*left*(S.asc>=3?0.75:1));
    maw = {gold, v: gold*0.045, left};
    if (best.set.length && best.v < maw.v){ maw.skipped = best; best = {v:0, set:[], cost:0}; }
  }
  return {best, vals, maw};
}

// ================= RENDER HELPERS =================
const $ = id => document.getElementById(id);
const esc = s => String(s??"").replace(/[&<>"']/g, m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
function deltaHTML(d, low, est){
  if (d==null) return est!=null ? `<span class="delta zero" title="My estimate, no data">~${est>0?"+":""}${est}%</span>` : '<span class="delta zero">n/a</span>';
  const cl = d>0?"pos":d<0?"neg":"zero";
  return `<span class="delta ${cl}" ${low?'title="Small sample"':""}>${d>0?"+":""}${d}%${low?"*":""}</span>`;
}
const pl = (w,n) => Math.round(n)===1 ? w.replace(/s$/,"") : w;
const visibleCards = list => list.filter(c=>S.coop || !c.coop);
const sellable = c => !(c.tags||[]).includes("special"); // event/Ancient cards: never in shops or normal rewards
function rowHTML(x, opts={}){
  const R = run();
  const isRelic = !!x.relic, isPot = !!x.potion;
  const haveOn = isRelic ? R.relics.includes(x.id) : !!R.deck[x.id];
  const offList = opts.ancient ? S.aOffers : R.offers;
  const offOn = offList.includes(x.id);
  const haveLabel = isRelic ? (haveOn?"Have ✓":"Have") : (R.deck[x.id]?`Have ×${R.deck[x.id]}`:"Have");
  const sub = isPot ? `${x.pool==="shared"||!CLASSES[x.pool]?"":CLASSES[x.pool]?.label+" "}potion · ${x.tier} tier` : isRelic ? (x.pool==="shared"||x.pool==="ancient"||x.pool==="unknown" ? x.rarity : `${CLASSES[x.pool]?.label} ${x.rarity.toLowerCase()}`) : `${x.type}${x.colorless?" · colorless":""}${x.coop?" · co-op":""}${x.starter?" · starter":""}`;
  const upg = opts.showUpg && x.utext && (x.utext!==x.text || (x.ucost && x.ucost!==x.cost)) ? `<span class="upg">Upgraded${x.ucost&&x.ucost!==x.cost?` (cost ${esc(x.ucost)})`:""}: ${diffHTML(x.text,x.utext)}</span>` : "";
  const badge = (opts.fit!=null ? `<span class="fit ${verdict(opts.fit)[0]}" title="Score for your deck">${opts.fit}</span>` : "") + (isPot ? `<span class="delta zero">${esc(x.tier)}</span>` : deltaHTML(x.d, x.low, x.est));
  const shopBtn = opts.shop ? `<button class="mini" data-shopadd="${esc(x.id)}" type="button" aria-label="Add ${esc(x.name)} to the shop">Add</button>` : "";
  return `<div class="row">
    <span class="cost${isRelic?" relic":""}${isPot?" pot":""}" aria-hidden="true">${isRelic?"R":isPot?"P":esc(x.cost)}</span>
    <span class="name"><span class="tipname" data-tip="${esc(x.id)}">${esc(x.name)}</span><small>${esc(sub)}</small></span>
    <span class="acts">${badge}
      ${opts.shop?shopBtn:`${opts.noHave||isPot?"":`${!isRelic&&haveOn?`<button class="mini" data-dec="${esc(x.id)}" type="button" aria-label="Remove a copy of ${esc(x.name)}">−</button>`:""}<button class="mini${haveOn?" on":""}" data-have="${esc(x.id)}" type="button" aria-label="Have ${esc(x.name)}">${haveLabel}</button>`}
      <button class="mini${offOn?" on":""}" data-${opts.ancient?"aoffer":"offer"}="${esc(x.id)}" type="button" aria-label="Offered ${esc(x.name)}">Offered</button>`}</span>
    <span class="txt">${esc(x.text)}</span>${upg}
  </div>`;
}
const LINKABLE = [...RELICS, ...Object.values(CARDS).flat().filter(c=>c.coop)].sort((a,b)=>b.name.length-a.name.length);
function linkify(text){
  let out = esc(text);
  for (const x of LINKABLE){ const n = esc(x.name); if (out.includes(n) && !out.includes('data-tip="'+esc(x.id)+'"')) out = out.replace(n, `<span class="tipname" data-tip="${esc(x.id)}">${n}</span>`); }
  return out;
}
function tileHTML(it, i, best, opts={}){
  const c = it.c, [cl,lab] = verdict(it.s);
  const kind = c.potion ? "potion" : c.relic ? "relic" : (c.colorless ? "colorless" : (c.type||"").toLowerCase());
  const pros = it.R.filter(r=>r[1]);
  const top = pros.slice(0,3), more = pros.slice(3);
  const li = ([v,w]) => `<li class="${v>0?"plus":v<0?"minus":""}">${linkify(w)}</li>`;
  let face;
  if (c.relic || c.potion){
    const sub = c.potion ? `${c.tier} tier potion` : (c.pool==="shared"||c.pool==="ancient"||c.pool==="unknown" ? `${c.rarity} relic` : `${CLASSES[c.pool]?.label} relic`);
    face = `<div class="face ${kind}"><div class="medal" aria-hidden="true">${c.potion?"⚗&#xFE0E;":"✦&#xFE0E;"}</div><div class="fname">${esc(c.name)}</div><div class="ftype">${esc(sub)}</div><p class="ftext">${esc(c.text)}</p></div>`;
  } else {
    const up = it.upg && c.utext;
    const [en, st] = String(up && c.ucost ? c.ucost : c.cost).split("/");
    face = `<div class="face card ${kind}${up?" upgraded":""}">
      <div class="orb" aria-label="Costs ${esc(en)} Energy">${esc(en)}</div>${st?`<div class="star" aria-label="Costs ${esc(st)}">${esc(st)}</div>`:""}
      <div class="fname">${esc(c.name)}${up?'<span class="plus">+</span>':""}</div>
      <div class="ftype">${esc(c.colorless?"Colorless ":"")}${esc(c.type)}</div>
      <p class="ftext">${up ? diffHTML(c.text, c.utext) : esc(c.text)}</p>
      ${c.utext && !opts.ancient ? `<button type="button" class="upgtoggle" data-offupg="${esc(c.id)}" aria-pressed="${!!it.upg}">${it.upg?"✓ Upgraded":"Upgraded?"}</button>` : ""}</div>`;
  }
  return `<article class="tile${best?" best":""} v-${cl}" aria-label="${esc(c.name)}, ${it.est&&!c.potion?"estimate":lab}, ${Math.round(it.s)} points">
    ${best?'<div class="ribbon">Best pick</div>':""}
    ${face}
    <div class="tmeta"><span class="pill ${cl}${it.est&&!c.potion?" est":""}">${it.est&&!c.potion?"estimate":lab}</span><span class="score">#${i+1} · ${Math.round(it.s)} pts</span></div>
    ${it.bestFor ? `<p class="bestfor${it.bestFor.me?" me":""}">${esc(it.bestFor.me ? "Best for you" : `Better for ${it.bestFor.label} (${CLASSES[it.bestFor.cls]?.label||""})`)}${it.bestFor.why?`: ${esc(it.bestFor.why)}`:""}</p>` : ""}
    <ul class="why">${top.map(li).join("")}</ul>
    ${more.length?`<details class="whymore"><summary>${more.length} more reason${more.length>1?"s":""}</summary><ul class="why">${more.map(li).join("")}</ul></details>`:""}
    <button class="btn takebtn${best?" primary":""}" type="button" data-took="${esc(c.id)}" data-src="${opts.ancient?"a":"o"}">Take</button>
  </article>`;
}
function skipTileHTML(best){
  return `<article class="tile skiptile${best?" best":""}" aria-label="Skip">${best?'<div class="ribbon">Best pick</div>':""}
    <div class="face skipface"><div class="medal" aria-hidden="true">✕&#xFE0E;</div><div class="fname">Skip</div><div class="ftype">Take nothing</div><p class="ftext">A lean deck draws your best cards more often.</p></div>
    <ul class="why"><li class="${best?"plus":"minus"}">${best?"Nothing here beats your current deck":"Something here fits your deck"}</li></ul>
    <button class="btn takebtn${best?" primary":""}" type="button" id="skipTile">Skip</button></article>`;
}
function offerHTML(it, i, best, opts={}){
  const [cl,lab] = verdict(it.s);
  const reasons = it.R.filter(r=>r[1]).map(([v,w])=>`<li class="${v>0?"plus":v<0?"minus":""}">${linkify(w)}</li>`).join("");
  const meta = it.c.potion ? "potion" : it.c.relic ? (it.c.pool==="ancient"?"Ancient":"relic") : `${esc(it.c.cost)} · ${esc(it.c.type)}`;
  return `<div class="offer${best?" best":""}">
    <span class="rank">${i+1}</span>
    <div><h4>${esc(it.c.name)} <span class="muted" style="font-weight:400;font-size:12px">${meta}</span></h4>
      <div class="muted" style="font-size:12.5px">${esc(it.c.text)}</div><ul>${reasons}</ul></div>
    <div><span class="pill ${cl}${it.est&&!it.c.potion?" est":""}">${it.est&&!it.c.potion?"estimate":lab}</span><div class="score">${Math.round(it.s)} pts</div>
      <button class="mini" style="margin-top:6px" data-took="${esc(it.c.id)}" data-src="${opts.ancient?"a":"o"}" type="button">I took it</button></div>
  </div>`;
}

// ================= RENDER: SHELL =================
const VIEWS = ["advisor","route","party","tiers","ancients","events","shop","history"];
const REF_VIEWS = ["tiers","ancients","events"];
// One line across the top: who you are, HP, Gold, potions, where you are and what's next.
let rbCache = {key:"", next:""};
function renderRunBar(){
  const bar = $("runBar"); if (!bar) return;
  const R = run(), a = null, M = R.map;
  const hpPct = Math.max(0, Math.min(100, Math.round(100*R.hp/Math.max(1,R.maxhp))));
  const slots = R.potionSlots || 3, pots = Math.min(slots, R.potions||0);
  const potHTML = Array.from({length:slots}, (_,i)=>`<i class="pot${i<pots?" full":""}"></i>`).join("");
  // what's next on the planned route (cached: planning walks every path)
  let next = "";
  if (M && typeof planRoutes==="function" && M.act===R.act){
    const key = [M.act, M.visited.length, R.hp, R.maxhp, R.gold, Object.keys(R.deck).length, S.ui.rStyle||"", S.ui.rVia||""].join("|");
    if (rbCache.key !== key){
      let txt = "";
      try { const plan = planRoutes(M, analyze()); if (plan.list.length) txt = plan.best.p.slice(0,4).map(k=>{ const t = M.pts[k].t; return `<i class="f-${TYPE_CLS[t]}" title="${esc(TYPE_NAME[t])}">${t==="$"?"$":t}</i>`; }).join('<span class="arr">›</span>'); } catch(e){}
      rbCache = {key, next: txt};
    }
    next = rbCache.next;
  }
  const live = EXE ? (EXL.err ? `<span class="livedot"></span>Not connected` : EXL.none ? `<span class="livedot"></span>No run yet` : `<span class="livedot on"></span>Live`) : "";
  const where = EXE && EXL.enc ? `Fighting <b>${esc(ENC_NAME(EXL.enc))}</b>` : "";
  bar.innerHTML = `<button class="rb-cls" type="button" id="rbCls" title="Change character, co-op, Ascension${esc(ascTitle())}">${esc(CLASSES[S.cls].label)}${S.coop?' <span class="muted">co-op</span>':""}${S.asc?` <span class="muted">A${S.asc}</span>`:""}</button>
    <span class="rb-hp" title="HP"><span class="hpbar"><i style="width:${hpPct}%"></i></span><b>${R.hp}</b><span class="muted">/${R.maxhp}</span></span>
    <span class="rb-gold" title="Gold"><i class="coin"></i><b>${R.gold}</b></span>
    <span class="rb-pots" title="Potions: ${pots} of ${slots}">${potHTML}</span>
    <span class="rb-act">Act ${R.act}${R.floor?` · Floor ${R.floor}`:""}</span>
    ${next?`<span class="rb-next"><span class="muted">Next</span> <span class="rc">${next}</span></span>`:""}
    ${M && M.bossId && M.act===R.act && typeof niceId==="function"?`<span class="rb-boss"><span class="muted">Boss</span> <b>${esc(niceId(M.bossId))}</b>${M.boss2?` <span class="muted">+</span> <b>${esc(niceId(M.boss2))}</b>`:""}</span>`:""}
    ${where?`<span class="rb-where">${where}</span>`:""}
    <span class="rb-end">${S.view==="advisor"?`<button class="whybtn" type="button" data-why aria-pressed="${!!S.ui.why}">${S.ui.why?"Hide reasons":"Show reasons"}</button>`:""}${live?`<span class="rb-live">${live}</span>`:""}</span>`;
}
function renderShell(){
  $("classes").innerHTML = Object.entries(CLASSES).map(([k,v])=>`<button class="cls" type="button" data-cls="${k}" aria-pressed="${S.cls===k}">${v.label}</button>`).join("");
  document.documentElement.dataset.cls = S.cls;
  $("coop").checked = !!S.coop; $("asc").value = String(S.asc); if ($("combatTipsMain")) $("combatTipsMain").checked = !!S.ui.combatTips;
  const isRef = REF_VIEWS.includes(S.view);
  if (isRef) S.ui.refView = S.view;
  document.querySelectorAll("[data-view]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.view===S.view || (b.dataset.view==="ref" && isRef)));
  for (const v of VIEWS) $("v-"+v).hidden = S.view!==v;
  document.body.className = "v-"+S.view;
  $("refNav").hidden = !isRef;
  const html = document.documentElement;
  html.classList.toggle("reasons", !!S.ui.why);
  { const cb = $("combatTipsMain"); if (cb){ const off = P.exe?.engine==="ocr" && !GL.ok; cb.disabled = off; cb.closest("label").hidden = off; } }
  { const bp = $("buildPinMain"); if (bp) bp.innerHTML = buildPickHTML(); }
  { const slot = $("engineSlot"); if (slot){ const h = engineSelectHTML("engineMain"); if (slot.dataset.h !== h){ slot.dataset.h = h; slot.innerHTML = h; } slot.hidden = !h; } }
  document.querySelectorAll("[data-why]").forEach(b=>{ b.setAttribute("aria-pressed", !!S.ui.why); b.textContent = S.ui.why ? "Hide reasons" : "Show reasons"; });
  const M = run().map, inShop = !!(M && M.inRoom && typeof roomTypeNow==="function" && roomTypeNow(M, run())==="$");
  $("shopDot").hidden = !inShop;
  $("partyTab").hidden = !S.coop; if (!S.coop && S.view==="party") S.view = "advisor";
  if ($("themeSel")) $("themeSel").value = S.ui.theme || "spire";
  renderRunBar();
  document.querySelectorAll(".mpanel").forEach(el=>el.classList.toggle("mshow", el.dataset.m===S.ui.mtab));
  document.querySelectorAll("[data-mtab]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.mtab===S.ui.mtab));
  const nOff = run().offers.length; $("mtOffers").hidden = !nOff; $("mtOffers").textContent = nOff;
  $("mtDeck").textContent = Object.values(run().deck).reduce((p,n)=>p+n,0) || ""; $("mtDeck").hidden = !$("mtDeck").textContent;
  $("poolClass").textContent = CLASSES[S.cls].label;
  const showShot = !!P.sample;
  document.querySelectorAll(".shotBtn").forEach(b=>b.hidden=!showShot);
  $("dataNote").textContent = `Data: main branch ${PATCH}, checked ${DATA_DATE}.`;
}

// ================= RENDER: ADVISOR =================
function renderLib(){
  const q = query.trim().toLowerCase();
  const relicPool = RELICS.filter(r=>r.pool==="shared"||r.pool===S.cls);
  const potPool = POTIONS.filter(p=>p.pool==="shared"||p.pool===S.cls);
  let list;
  if (q) list = [...visibleCards(CARDS[S.cls]), ...visibleCards(COLORLESS), ...relicPool, ...potPool].filter(x=>x.name.toLowerCase().includes(q)||x.text.toLowerCase().includes(q));
  else list = pool==="class" ? visibleCards(CARDS[S.cls]) : pool==="colorless" ? visibleCards(COLORLESS) : pool==="relic" ? relicPool : potPool;
  const a = analyze(), sort = S.ui.sort;
  const fit = new Map(list.map(x=>[x.id, scoreAny(x,a).s]));
  const wr = x => x.potion ? TIERV[x.tier] : (x.d ?? x.est ?? -99);
  list = [...list].sort(sort==="az" ? (x,y)=>x.name.localeCompare(y.name) : sort==="wr" ? (x,y)=>wr(y)-wr(x) : (x,y)=>fit.get(y.id)-fit.get(x.id));
  document.querySelectorAll("[data-sort]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.sort===sort));
  $("lib").innerHTML = list.map(x=>rowHTML(x,{fit:fit.get(x.id)})).join("") || '<div class="empty">Nothing matches that search.</div>';
}
function renderEngine(a){
  const eng = ENGINES[S.cls], max = Math.max(8, ...Object.values(a.eng));
  $("engine").innerHTML = Object.entries(eng).map(([k,[label,g,p]])=>`<div class="eng${a.lead===k?" lead":""}"><b>${label}${a.lead===k?" ✓":""}</b><small>${Math.round(a.gen[k])} ${pl(g,a.gen[k])} · ${Math.round(a.pay[k])} ${pl(p,a.pay[k])}</small><div class="bar"><i style="width:${Math.min(100,a.eng[k]/max*100)}%"></i></div></div>`).join("");
  const chk = [
    ["AoE", a.gaps.aoe?"bad":"ok", a.gaps.aoe?"None yet":`${a.aoe} card${a.aoe>1?"s":""}`],
    ["Scaling", a.gaps.scale?"bad":(a.lead||a.powers)?"ok":"warn", a.lead?ENGINES[S.cls][a.lead][0]:a.powers?`${a.powers} Power${a.powers>1?"s":""}`:"None yet"],
    ["Block", a.teamDefense?"ok":a.gaps.block?"warn":"ok", a.teamDefense?"Team covers it":`${a.block} card${a.block===1?"":"s"}`],
    ["Draw", a.gaps.draw?"warn":"ok", `${a.draw} card${a.draw===1?"":"s"}`],
    ["Energy", a.nrg?"ok":"info", a.nrg?`${a.nrg} card${a.nrg>1?"s":""}`:"None"],
  ];
  const lead = a.lead, ord = Object.entries(a.eng).sort((x,y)=>y[1]-x[1]);
  const bars = ord.map(([k,v])=>`<i class="${k===lead?"on":""}" style="height:${Math.max(3,Math.min(16,v/max*16))}px" title="${esc(eng[k][0])}"></i>`).join("");
  $("engineStrip").innerHTML = `<span class="mini-bars" aria-hidden="true">${bars}</span><span>Engine: <b>${lead?esc(eng[lead][0]):"Undecided"}</b>${lead?` <span class="muted">${Math.round(a.gen[lead])} ${pl(eng[lead][1],a.gen[lead])}, ${Math.round(a.pay[lead])} ${pl(eng[lead][2],a.pay[lead])}</span>`:` <span class="muted">leaning ${esc(eng[ord[0][0]][0])}</span>`}</span>`;
  $("health").innerHTML = chk.map(([k,st,txt])=>`<span class="hc ${st}"><b>${k}</b> ${esc(txt)}</span>`).join("");
}
// ---- co-op: which player each relic suits best (from every player's deck in the host's run) ----
function playerRun(p){
  const R = {deck:{}, relics:[], strikes:0, defends:0, curses:0, upg:{}, upS:0, upD:0, act:run().act, potions:0, hp:p.current_hp||0, maxhp:p.max_hp||0};
  for (const c of p.deck||[]){ const k = strip(c.id); if (/^STRIKE_/.test(k)) R.strikes++; else if (/^DEFEND_/.test(k)) R.defends++; else if (CURSES.has(k)) R.curses++;
    else { const x = SAVE_CARD[k]; if (x && !x.starter) R.deck[x.id] = (R.deck[x.id]||0)+1; } }
  for (const r of p.relics||[]){ const x = SAVE_RELIC[strip(r.id)]; if (x) R.relics.push(x.id); }
  return R;
}
function asPlayer(cls, R, fn){ // score as if this were that player's run
  const pc = S.cls, pr = S.runs[cls]; S.cls = cls; S.runs[cls] = R;
  try { return fn(analyze()); } finally { S.cls = pc; S.runs[cls] = pr; }
}
function coopRelicSplit(items){
  if (!S.coop || !lastSave || lastSave.players.length<2 || !items.length) return null;
  const ps = lastSave.players.map((p,i)=>{ const cls = strip(p.character_id).toLowerCase(), me = sameId(p.net_id, S.ui.netId);
    return CLASSES[cls] ? {cls, me, label: me ? "You" : i===0 ? "Host" : `Player ${i+1}`, R: me ? run() : playerRun(p)} : null; }).filter(Boolean);
  if (!ps.some(p=>p.me)) return null;
  const cells = [];
  for (const it of items) for (const p of ps){
    const sc = p.me ? {s:it.s, R:it.R} : asPlayer(p.cls, p.R, a=>scoreRelic(it.c, a));
    const why = sc.R.filter(r=>r[0]>0 && !/^Runs that take it/.test(r[1])).sort((x,y)=>y[0]-x[0])[0]?.[1] || "";
    cells.push({it, p, s:sc.s, why: why.replace(/\byour\b/g, p.me ? "your" : "their").replace(/\bYou\b/g, p.me ? "You" : "They")});
  }
  // best player for each relic, then hand them out one each (a chest has a relic per player)
  const fit = new Map();
  for (const it of items){ const c = cells.filter(x=>x.it===it).sort((x,y)=>y.s-x.s || (y.p.me-x.p.me)), top = c[0], mine = c.find(x=>x.p.me);
    fit.set(it.c.id, top.p.me || top.s - mine.s < 4 ? {me:true, why: mine.why} : {me:false, label: top.p.label, cls: top.p.cls, why: top.why}); }
  // the split that adds up to the most for the whole party (small enough to try every way)
  const cell = (it,p) => cells.find(x=>x.it===it && x.p===p);
  let bestSum = -1e9, out = [];
  const tryAll = (i, usedP, acc, sum) => {
    if (i===items.length || usedP.size===ps.length){ if (sum>bestSum || (sum===bestSum && acc.some(x=>x.p.me) && !out.some(x=>x.p.me))){ bestSum = sum; out = acc.slice(); } return; }
    tryAll(i+1, usedP, acc, sum); // nobody takes this one (more relics than players)
    for (const p of ps) if (!usedP.has(p)){ usedP.add(p); acc.push(cell(items[i],p)); tryAll(i+1, usedP, acc, sum + cell(items[i],p).s); acc.pop(); usedP.delete(p); }
  };
  if (items.length<=5 && ps.length<=5) tryAll(0, new Set(), [], 0);
  if (items.length>1) for (const x of out) fit.set(x.it.c.id, x.p.me ? {me:true, why:x.why} : {me:false, label:x.p.label, cls:x.p.cls, why:x.why});
  out.sort((a,b)=>b.p.me-a.p.me);
  const mine = out.find(x=>x.p.me)?.it.c || null;
  const text = items.length===1 ? (fit.get(items[0].c.id).me ? `It suits your deck best of the party.` : `${fit.get(items[0].c.id).label} gets more out of it${fit.get(items[0].c.id).why?`: ${fit.get(items[0].c.id).why}`:""}.`)
    : "Split: " + out.map(x=>`${x.p.label} → ${x.it.c.name}`).join(", ") + ".";
  return {fit, mine: items.length===1 ? (fit.get(items[0].c.id).me ? items[0].c : null) : mine, text};
}
// What this build needs besides more of itself: a Poison deck has to survive while Poison works and
// spread it in group fights; Shivs need draw and payoffs; Discard needs draw to have cards to throw.
function buildNeeds(a){
  const out = [], act = run().act, k = a.lead;
  if (k==="psn"){ if (a.block + run().defends*0.5 < (act>=2?5:3)) out.push(["blk","block","Poison takes turns to kill: Block buys them"]);
    if (act>=2 && a.aoe===0) out.push(["aoe","aoe","Spreads damage in group fights (your Poison hits one enemy)"]); }
  if (k==="shiv"){ if (a.draw < 2) out.push(["drw","draw","Shiv decks need draw to find their makers"]); }
  if (k==="disc"){ if (a.draw < 3) out.push(["drw","draw","Discard decks need draw to have cards to throw"]); }
  if (k && k!=="psn" && a.gaps.block && act>=2) out.push(["blk","block","Your deck is light on Block for Act 2+"]);
  return out;
}
// Build crafting in one line: what the deck is turning into, what it needs next, and where this pick fits.
function buildPlan(a){
  const eng = ENGINES[S.cls], lead = a.lead, need = [];
  if (a.gaps.damage) need.push("damage"); if (a.gaps.aoe) need.push("an AoE card"); if (a.gaps.block) need.push("Block"); if (a.gaps.draw) need.push("draw"); if (a.gaps.scale) need.push("scaling (a Power)");
  let plan;
  if (lead){ const [lab, gl, pl_] = eng[lead], g = Math.round(a.gen[lead]), p = Math.round(a.pay[lead]), self = (SELF_DMG[lead]||1) > 1;
    const cards = [...new Set([...a.by[lead].gen, ...a.by[lead].pay])].slice(0,4);
    plan = `Build: ${lab}${a.pinned?" (set by you)":""}${cards.length?` (${cards.join(", ")})`:` (${g} ${pl(gl,g)}, ${p} ${pl(pl_,p)})`}. `
      + (p===0 && !self ? `Next: a ${lab} payoff to cash in.` : p===0 ? `Next: more ${lab}, or a payoff to multiply it.` : g < p*2 ? `Next: more ${lab} ${gl} to feed your payoffs.` : `Next: another ${lab} payoff, or quality cards.`);
    const nd = buildNeeds(a).map(x=>({block:"Block",aoe:"AoE",draw:"draw"})[x[1]]); for (const n of nd) if (!need.includes(n.toLowerCase()) && !need.some(x=>x.includes(n))) need.push(n);
  } else {
    const ord = Object.entries(a.eng).sort((x,y)=>y[1]-x[1]).filter(x=>x[1]>0);
    plan = ord.length ? `Build: not set yet. Leaning ${eng[ord[0][0]][0]}${ord[1]?` or ${eng[ord[1][0]][0]}`:""}. Take ${eng[ord[0][0]][1]} first, payoffs once you have 2+.` : "Build: not set yet. Take strong cards; an engine forms around your first good ones.";
  }
  if (need.length) plan += ` Missing: ${need.slice(0,3).join(", ")}.`;
  if (a.size>=25) plan += ` ${a.size} cards: skip anything that isn't better than what you have.`;
  return plan;
}
function pickRole(c, a){
  const eng = ENGINES[S.cls], t = c.tags, roles = [];
  for (const k in eng){ if (t.includes("+"+k)) roles.push(`a ${eng[k][1].replace(/s$/,"")} for ${eng[k][0]}`); if (t.includes("*"+k)) roles.push(`a payoff for ${eng[k][0]}`); }
  const fills = [["aoe","AoE"],["blk","Block"],["drw","draw"]].filter(([g,lab])=>t.includes(g) && a.gaps[{aoe:"aoe",blk:"block",drw:"draw"}[g]]).map(x=>x[1]);
  let s = roles.length ? `${c.name} is ${roles.slice(0,2).join(" and ")}` : `${c.name} is a standalone card`;
  if (fills.length) s += `, and fills your ${fills.join(" and ")} gap`;
  return s + ".";
}
function renderBuildLine(a, pick, skip){
  const el = $("buildLine"); if (!el) return;
  const txt = buildPlan(a) + (pick && !skip ? " " + pickRole(pick, a) : "");
  el.textContent = txt; el.hidden = !txt;
}
function renderOffers(a){
  const R = run();
  R.offerUpg ||= {};
  const items = R.offers.map(id=>BY[id]).filter(Boolean).map(c=>{
    const sc = scoreAny(c,a);
    if (R.offerUpg[c.id] && c.utext){ const u = upgradeInfo(c); const bonus = Math.round(Math.min(15, u.impact*0.6) + 3); sc.R = [...sc.R, [bonus, `Comes upgraded: ${u.why.toLowerCase()}`]]; sc.s += bonus; }
    return {c, ...sc, upg: !!R.offerUpg[c.id]};
  }).sort((x,y)=>y.s-x.s);
  $("advice").classList.toggle("nooffers", !items.length);
  $("advice").classList.toggle("runover", !!(R.ended && R.floor) && !items.length);
  $("heroEyebrow").textContent = items.length ? (items.every(i=>!i.c.relic && !i.c.potion) ? "Card reward" : "What should I take?") : R.ended && R.floor ? "End of run" : "Right now";
  if (!items.length){
    if (R.ended && R.floor){
      $("verdict").textContent = "Run over";
      $("verdictSub").textContent = `Floor ${R.floor}, Act ${R.act}. Log how it went and History keeps the record.`;
      $("offers").innerHTML = `<div class="endrun"><button class="btn primary" type="button" data-result="win">We won</button><button class="btn" type="button" data-result="loss">We lost</button><button class="mini" type="button" data-endskip>Not over</button></div>`;
      return;
    }
    renderBuildLine(a, null, false);
    const liveNow = EXE && !EXL.none && !EXL.err;
    $("verdict").textContent = liveNow ? "Nothing to pick right now" : "Add what you're offered";
    $("verdictSub").textContent = liveNow ? `Card rewards, events, shops and rest sites show up here as they happen.${P.sample?" Press Ctrl+Shift+X in the game to read any other screen.":""}`
      : (a.lead ? `You're building ${ENGINES[S.cls][a.lead][0]}. ` : "No engine yet. ") + (P.sample ? "Read a screenshot, or tap Offered in the library." : "Tap Offered on each card in the library.");
    $("offers").innerHTML = liveNow ? "" : `<div class="empty">Tap <b>Offered</b> on each card, relic or potion${P.sample?", or read a screenshot":""}.</div>`;
    return;
  }
  let best = items[0]; const cardsOnly = items.every(i=>!i.c.relic && !i.c.potion), relicsOnly = items.every(i=>i.c.relic);
  // skip when even the best card adds little; a bigger deck needs a better card to be worth it
  // (thresholds checked on your past runs: the advisor skips about as often as a careful player)
  const skip = (cardsOnly && best.s < skipBar()) || (relicsOnly && items.length===1 && best.s<42);
  const split = relicsOnly ? coopRelicSplit(items) : null;
  if (split) for (const it of items){ const x = split.fit.get(it.c.id); if (x) it.bestFor = x; }
  if (split){ const i = split.mine ? items.findIndex(it=>it.c===split.mine) : -1; if (i>0) items.unshift(items.splice(i,1)[0]); best = items[0]; }
  $("verdict").innerHTML = skip ? (relicsOnly ? `<b>Skip</b> ${esc(best.c.name)}.` : "<b>Skip</b> this reward.") : split?.mine ? `Take <b>${esc(split.mine.name)}</b>.` : split && !split.mine ? `Let a teammate take it.` : `Take <b>${esc(best.c.name)}</b>.`;
  const why = best.R.slice(1).filter(r=>r[0]>0).sort((x,y)=>y[0]-x[0])[0];
  const have = !best.c.relic && !best.c.potion ? (R.deck[best.c.id]||0) : 0;
  const worst = best.R.filter(r=>r[0]<0).sort((x,y)=>x[0]-y[0])[0];
  $("verdictSub").textContent = skip ? (relicsOnly ? `${worst ? worst[1]+". " : ""}It would hurt this run more than help.` : "Nothing here beats keeping your deck lean.")
    : split ? split.text
    : [why ? why[1] + "." : best.R[0][1] + ".", have ? `You'd have ${have+1}.` : "", items[1] ? `${items[1].c.name} is ${best.s-items[1].s<5?"close behind":"the backup"}.` : ""].filter(Boolean).join(" ");
  renderBuildLine(a, cardsOnly ? best.c : null, skip);
  $("offers").innerHTML = items.map((it,i)=>tileHTML(it,i,i===0&&!skip&&!(split&&!split.mine))).join("") + (cardsOnly ? skipTileHTML(skip) : "");
}
function renderCamp(a){
  const R = run();
  const owned = Object.keys(R.deck).map(id=>BY[id]).filter(Boolean);
  const starters = CARDS[S.cls].filter(c=>c.starter && !R.deck[c.id] && !R.upg[c.id]);
  const ups = [...owned.filter(c=>(R.upg[c.id]||0) < R.deck[c.id]), ...starters].filter(c=>c.utext).map(c=>{ const u = upgradeInfo(c), sc = scoreCard(c,a).s;
    return {c, p: u.impact + (sc-50)*0.4 + (c.type==="Power"?4:0), why:u.why}; }).sort((x,y)=>y.p-x.p).slice(0,3);
  $("upgrades").innerHTML = ups.length ? ups.map(u=>`<li>${esc(u.c.name)} <button class="mini" type="button" data-didup="${esc(u.c.id)}" aria-label="Mark ${esc(u.c.name)} upgraded">Done</button><span>${esc(u.why)}</span></li>`).join("") : '<li class="muted">Add cards to your deck first.</li>';
  const cand = removalCandidates(a);
  $("removals").innerHTML = cand.slice(0,3).map(r=>`<li>${esc(r.n)} <button class="mini" type="button" data-didrm="${esc(r.key)}" aria-label="Mark ${esc(r.n)} removed">Removed</button><span>${esc(r.why)}</span></li>`).join("") || '<li class="muted">Nothing worth removing.</li>';
  // rest or smith
  const hpPct = R.hp/R.maxhp;
  const restAdv = hpPct < (S.asc>=5?0.55:0.45) ? `Rest. You're at ${R.hp}/${R.maxhp} HP.` : hpPct < 0.7 && run().act>=2 ? `Close call at ${R.hp}/${R.maxhp} HP. Rest before a boss, otherwise upgrade.` : `Upgrade${ups[0]?` ${ups[0].c.name}`:""}. Your HP is healthy.`;
  $("restAdvice").textContent = restAdv;
  $("campPeek").textContent = [ups[0]?`Upgrade ${ups[0].c.name}`:"", cand[0]?`remove ${cand[0].n}`:""].filter(Boolean).join(", ");
}
function removalCandidates(a){
  const R = run(), cand = [];
  if (R.curses>0) cand.push({key:"curse", n:"A curse", s:-50, why:"Curses do nothing but clog your hand"});
  if (R.strikes>0) cand.push({key:"strike", n:"Strike", s:28, why:"Weakest damage card in your deck"});
  if (R.defends>0) cand.push({key:"defend", n:"Defend", s: a.teamDefense?30:(a.gaps.block?40:34), why: a.teamDefense?"Your team covers defense":"Basic Block, but you may still need it"});
  for (const id of Object.keys(R.deck)){ const c = BY[id]; if (!c) continue; const sc=scoreCard(c,a).s; if (sc<48 && (c.d==null || c.d<2)) cand.push({key:id, n:c.name, s:sc-6, why:"Scores low for your current deck"}); }
  return cand.sort((x,y)=>x.s-y.s);
}
function clearShop(R){
  if (!R.shop.items.length && !(R.shop.unknown||[]).length && !(R.shop.missed||[]).length) return false;
  R.shop.items = []; R.shop.unknown = []; R.shop.missed = []; R.shop.bought = []; R.shop.room = null; R.shop.atSave = null;
  if (S.view==="shop" && !OVERLAY) S.view = "advisor";
  return true;
}
function applyRemoval(key){
  const R = run();
  if (key==="curse") R.curses = Math.max(0, R.curses-1);
  else if (key==="strike"){ R.strikes = Math.max(0, R.strikes-1); R.upS = Math.min(R.upS||0, R.strikes); } // you'd cut an unupgraded one first
  else if (key==="defend"){ R.defends = Math.max(0, R.defends-1); R.upD = Math.min(R.upD||0, R.defends); }
  else if (R.deck[key]){ if (--R.deck[key]<=0){ delete R.deck[key]; delete R.upg[key]; } else if ((R.upg[key]||0) > R.deck[key]) R.upg[key] = R.deck[key]; }
}
function renderWish(a){
  const cands = [...visibleCards(CARDS[S.cls]).filter(c=>!c.starter), ...visibleCards(COLORLESS).filter(c=>c.coop||(c.d||0)>=6)].filter(c=>!(c.tags.includes("uniq") && run().deck[c.id]));
  const top = cands.map(c=>({c,...scoreCard(c,a)})).sort((x,y)=>y.s-x.s).slice(0,8);
  $("wishPeek").textContent = top.slice(0,3).map(t=>t.c.name).join(", ");
  $("wish").innerHTML = top.map(t=>{ const why = t.R.slice(1).filter(r=>r[0]>0).sort((x,y)=>y[0]-x[0])[0];
    return `<div><b>${esc(t.c.name)}</b><span>${esc(why?why[1]:t.R[0][1])}</span></div>`; }).join("");
}
function renderRun(a){
  const R = run();
  const entries = Object.entries(R.deck).sort((x,y)=>(BY[x[0]]?.name||x[0]).localeCompare(BY[y[0]]?.name||y[0]));
  const nUp = Object.values(R.upg||{}).reduce((p,n)=>p+n,0) + (R.upS||0) + (R.upD||0);
  $("deckCount").textContent = `· ${a.size} cards${nUp?` · ${nUp} upgraded`:""}`;
  const eb = [["#strike","Strike"],["#defend","Defend"]].filter(([k])=>R.ench?.[k]?.length).map(([k,nm])=>`${nm}: ${R.ench[k].map(e=>e.n+(e.x?" "+e.x:"")).join(", ")}`);
  $("enchBasics").textContent = eb.length ? `✦ Enchanted ${eb.join(" · ")}` : ""; $("enchBasics").hidden = !eb.length;
  $("log").innerHTML = (R.log||[]).length ? R.log.slice(0,12).map(l=>`<li><span class="muted">Act ${esc(l.act)}</span> ${esc(l.t)}</li>`).join("") : '<li class="muted">Your picks, skips and purchases will show up here.</li>';
  const basics = [["S","Strike",R.strikes,R.upS||0],["D","Defend",R.defends,R.upD||0]].filter(b=>b[2]>0).map(([k,nm,n,u])=>`<div class="deck-row basic"><span class="n">×${n}</span><span class="nm">${nm}${u?`<span class="upgm"> ${u}×+</span>`:""}</span>
    <button class="mini${u?" on":""}" data-upbasic="${k}" type="button" aria-label="${nm}s upgraded: ${u} of ${n}. Click to change" title="Upgraded ${nm}s: click to count one more (cycles back to 0)">Upg ${u}/${n}</button></div>`).join("");
  $("deck").innerHTML = basics + (entries.length ? entries.map(([id,n])=>`<div class="deck-row"><span class="n">×${n}</span><span class="nm"><button type="button" class="tiplink" data-tip="${esc(id)}">${esc(BY[id]?.name||id)}</button>${R.upg[id]?`<span class="upgm">${n>1?` ${R.upg[id]}×`:""}+</span>`:""}${R.ench?.[id]?.length?`<span class="enchm" title="Enchanted">✦ ${esc(R.ench[id].map(e=>e.n+(e.x?" "+e.x:"")).join(", "))}</span>`:""}</span>
    <button class="mini${R.upg[id]?" on":""}" data-upg="${esc(id)}" type="button" aria-label="Toggle upgraded for ${esc(BY[id]?.name||id)}" title="Upgraded?">Upg</button>
    <button class="mini" data-inc="${esc(id)}" type="button" aria-label="Add a copy of ${esc(BY[id]?.name||id)}">+</button>
    <button class="mini" data-dec="${esc(id)}" type="button" aria-label="Remove a copy of ${esc(BY[id]?.name||id)}">−</button></div>`).join("")
    : '<span class="muted">Starter deck only. Tap <b>Have</b> in the library to add cards.</span>');
  const owned = R.relics.map(id=>BY[id]).filter(Boolean);
  $("relics").innerHTML = owned.length ? owned.map(r=>`<button class="chip relchip" type="button" data-tip="${esc(r.id)}" data-tipact="rmrelic" aria-haspopup="dialog">${esc(r.name)}</button>`).join("") : '<span class="muted">Starter relic only. Open Relics in the library to add more.</span>';
  for (const k of ["act","strikes","defends","curses","hp","maxhp","gold","potions"]) if (document.activeElement!==$(k)) $(k).value = R[k];
  $("teamWrap").hidden = !S.coop;
  // party
  const live = liveMates();
  let partyHTML = "";
  if (P.db){
    partyHTML += `<label class="mode small" for="share"><input type="checkbox" id="share" ${S.share?"checked":""}> Share my run with the party</label>`;
    if (live.length){
      partyHTML += live.map(s=>{ const an = analyzeRun({deck:s.deck||{}, relics:s.relics||[], strikes:s.strikes||0, defends:s.defends||0, curses:0}, s.cls);
        const coop = COOP[s.cls].filter(n=>s.deck?.[n]);
        return `<div class="mate live"><div><b>Player ${live.indexOf(s)+2}</b> <span class="muted">${CLASSES[s.cls].label} · Act ${esc(s.act)} · ${an.size} cards${s.hp?` · ${esc(s.hp)}/${esc(s.maxhp)} HP`:""}</span></div>
          <div class="small muted">Engine: ${an.lead?ENGINES[s.cls][an.lead][0]:"undecided"}${coop.length?` · Co-op cards: ${coop.map(esc).join(", ")}`:""}</div>
          ${(s.relics||[]).length?`<div class="small">Relics: ${(s.relics||[]).filter(r=>BY[r]).map(r=>`<button type="button" class="tiplink" data-tip="${esc(r)}">${esc(BY[r].name)}</button>`).join(", ")}</div>`:""}</div>`; }).join("");
      partyHTML += `<p class="small muted">Live decks from your party are feeding the advice.</p>`;
    } else partyHTML += `<p class="small muted">${P.partyTimeout && !Object.keys(P.seats).length ? "Couldn't reach the party yet." : "No teammates sharing yet."} Share this page with your friends (with edit access) so their runs show up here. Until then, set teammates by hand:</p>`;
  }
  $("party").innerHTML = partyHTML;
  $("team").hidden = live.length>0;
  $("team").innerHTML = S.team.map((m,i)=>`<div class="mate">
    <div class="ctl"><b class="mate-l">${esc(mateLabel(m,i))}</b>
      <select data-mcls="${i}" aria-label="${esc(mateLabel(m,i))}'s character">${Object.entries(CLASSES).map(([k,v])=>`<option value="${k}"${m.cls===k?" selected":""}>${v.label}</option>`).join("")}</select><button class="mini" type="button" data-mdel="${i}" aria-label="Remove ${esc(mateLabel(m,i))}">Remove</button></div>
    <div class="chips">${COOP[m.cls].map(n=>`<button class="chip" type="button" aria-pressed="${m.cards.includes(n)}" data-mcard="${i}" data-card="${esc(n)}">${esc(n)}</button>`).join("")}</div>
  </div>`).join("");
  $("exampleBanner").hidden = !R.example;
  $("switchPlayer").hidden = !(lastSave && lastSave.players.length>1);
  $("shareRunBtn").hidden = !(lastSave && lastSave.players.length>1 && !S.live?.guest);
  renderLive();
  $("finishBox").hidden = !finishing;
}

// ================= RENDER: OTHER VIEWS =================
function renderTiers(){
  $("tierTitle").textContent = `${CLASSES[S.cls].label} tier list`;
  const tq = tQuery.trim().toLowerCase();
  const list = (tierType==="colorless" ? visibleCards(COLORLESS).filter(sellable) : visibleCards(CARDS[S.cls]).filter(c=>sellable(c) && (tierType==="all"||c.type===tierType))).filter(c=>!tq || c.name.toLowerCase().includes(tq) || c.text.toLowerCase().includes(tq));
  const tiers = [["S","+5% or better",d=>d>=5],["A","+2% to +4%",d=>d>=2&&d<5],["B","0% to +1%",d=>d>=0&&d<2],["C","−1% to −3%",d=>d<0&&d>-4],["D","−4% or worse",d=>d<=-4]];
  let html = tiers.map(([t,desc,f])=>{ const cs = list.filter(c=>c.d!=null && f(c.d)).sort((a,b)=>b.d-a.d); if (!cs.length) return "";
    return `<div class="tier"><h3><span class="badge">${t}</span> ${desc} · ${cs.length} cards</h3><div class="tiergrid">${cs.map(c=>rowHTML(c,{showUpg:true})).join("")}</div></div>`; }).join("");
  const nd = list.filter(c=>c.d==null);
  if (nd.length) html += `<div class="tier"><h3><span class="badge">?</span> No data yet (starters, rare or new) · ${nd.length} cards</h3><div class="tiergrid">${nd.map(c=>rowHTML(c,{showUpg:true})).join("")}</div></div>`;
  $("tiers").innerHTML = html;
  document.querySelectorAll("#tierType button").forEach(b=>b.setAttribute("aria-pressed", b.dataset.t===tierType));
}
function renderAncients(a){
  const q = aQuery.trim().toLowerCase(), anc = RELICS.filter(r=>r.pool==="ancient");
  const list = anc.filter(r=>!q || r.name.toLowerCase().includes(q) || r.text.toLowerCase().includes(q)).sort((x,y)=>((y.d??y.est??-9)-(x.d??x.est??-9)) || x.name.localeCompare(y.name));
  $("aLib").innerHTML = list.map(r=>rowHTML(r,{ancient:true,noHave:true})).join("") || '<div class="empty">Nothing matches that search.</div>';
  const items = S.aOffers.map(id=>BY[id]).filter(Boolean).map(c=>({c,...scoreRelic(c,a)})).sort((x,y)=>y.s-x.s);
  if (!items.length){ $("aVerdict").textContent = "Tap Offered on the relics the Ancient shows you."; $("aOffers").innerHTML = '<div class="empty">Neow and the other Ancients usually offer 3 relics.</div>'; }
  else { $("aVerdict").innerHTML = `Take <b>${esc(items[0].c.name)}</b>.` + (items[1]?` ${esc(items[1].c.name)} is ${items[0].s-items[1].s<5?"close behind":"the backup"}.`:"");
    $("aOffers").innerHTML = items.map((it,i)=>tileHTML(it,i,i===0,{ancient:true})).join(""); }
  $("neowList").innerHTML = anc.filter(r=>r.d!=null).sort((x,y)=>y.d-x.d).map(r=>`<div class="deck-row"><button type="button" class="nm tiplink" data-tip="${esc(r.id)}">${esc(r.name)}</button>${deltaHTML(r.d)}</div>`).join("");
}
function renderEvents(a){
  const q = evQuery.trim().toLowerCase(), act = run().act;
  const list = EVENTS.filter(e=>(evAct==="all" || e.acts.includes(act)) && (!q || e.name.toLowerCase().includes(q) || e.choices.some(c=>(c.t+c.e).toLowerCase().includes(q))));
  $("evActLabel").textContent = innerWidth<=680 ? `Act ${act} only` : ACT_NAMES[act];
  for (const [id,k] of [["evhp","hp"],["evmax","maxhp"],["evgold","gold"],["evpot","potions"]]) if (document.activeElement!==$(id)) $(id).value = run()[k];
  document.querySelectorAll("[data-evact]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.evact===evAct));
  $("events").innerHTML = list.map(e=>{
    const scored = e.choices.map(c=>({c, ...scoreChoice(c,a)}));
    const ranked = scored.filter(s=>!s.blocked && s.c.spec.length).sort((x,y)=>y.v-x.v);
    const best = ranked[0];
    const open = openEvent===e.name;
    const bridge = e.name==="Slippery Bridge" && typeof bridgeHTML==="function";
    const grouped = e.choices.some(c=>c.grp) && typeof groupedEvent==="function";
    const body = open && grouped ? `<div class="evbody"><p class="small">${esc(e.note)}</p>${groupedEvent(e, a).html}</div>` : open && bridge ? `<div class="evbody"><p class="small">${esc(e.note)}</p>${bridgeHTML(a)}</div>` : open ? `<div class="evbody"><p class="small">${esc(e.note)}</p><ol class="choices">${scored.sort((x,y)=>(!!x.blocked)-(!!y.blocked) || (y===best)-(x===best) || y.v-x.v).map(s=>`
      <li class="${s===best?"bestc":""}${s.blocked?" blocked":""}"><b>${esc(s.c.t)}</b> <span class="muted">${esc(s.c.e)}</span>
        ${s.blocked?`<div class="small neg">${esc(s.blocked)}</div>`:s.c.spec.length?`<div class="small muted">${s.out.map(([v,w])=>outTxt(v,w)).join(" · ")}</div>`:""}
        ${s.ench && !s.blocked && typeof enchantNote==="function" ? enchantNote(s.ench) : ""}
        ${!s.blocked && typeof pickNote==="function" ? pickNote(s.c.spec, a, e.name, s.c.t) : ""}
        ${s.blocked?"":`<button class="mini" type="button" data-chose="${esc(e.name)}" data-ci="${e.choices.indexOf(s.c)}">I chose this</button>`}</li>`).join("")}</ol></div>` : "";
    return `<div class="event${open?" open":""}"><button type="button" class="evhead" data-event="${esc(e.name)}" aria-expanded="${open}">
      <span><b>${esc(e.name)}</b> <span class="muted small">Act ${e.acts.join(", ")}</span></span>
      <span class="small">${bridge?"Pick the card it shows":grouped?"Depends on the case":best?`Pick: <b>${esc(best.c.t)}</b>`:"Your call"}</span></button>${body}</div>`;
  }).join("") || '<div class="empty">No events match.</div>';
  if (typeof renderEnchants==="function") renderEnchants(a);
  const pots = POTIONS.filter(p=>p.pool==="shared"||p.pool===S.cls);
  $("potList").innerHTML = ["S","A","B","C"].map(t=>{ const ps = pots.filter(p=>p.tier===t); if (!ps.length) return "";
    return `<div class="tier"><h3><span class="badge">${t}</span> ${ps.length} potions</h3>${ps.map(p=>`<div class="row"><span class="cost pot" aria-hidden="true">P</span><span class="name">${esc(p.name)}<small>${p.pool==="shared"?esc(p.rarity):esc(CLASSES[p.pool].label+" "+p.rarity.toLowerCase())}</small></span><span></span><span class="txt">${esc(p.text)} <b>${esc(p.note)}</b></span></div>`).join("")}</div>`; }).join("");
}
let lastPlan = null;
function renderShop(a){
  const R = run();
  if (document.activeElement!==$("sGold")) $("sGold").value = R.gold;
  if (document.activeElement!==$("sRemove")) $("sRemove").value = R.shop.removal;
  const q = shopQuery.trim().toLowerCase();
  const poolAll = [...visibleCards(CARDS[S.cls]).filter(sellable), ...visibleCards(COLORLESS).filter(sellable), ...RELICS.filter(r=>r.pool==="shared"||r.pool===S.cls), ...POTIONS.filter(p=>p.pool==="shared"||p.pool===S.cls)];
  $("sLib").innerHTML = q ? poolAll.filter(x=>x.name.toLowerCase().includes(q)).slice(0,40).map(x=>rowHTML(x,{shop:true})).join("") || '<div class="empty">Nothing matches.</div>' : '<div class="empty">Search for each item in the shop, then tap Add and type its price.</div>';
  const {best, vals, maw} = planShop(a);
  const unpriced = R.shop.items.filter(it=>!it.price).map(it=>BY[it.id]?.name||it.id);
  $("sDropOn").hidden = !P.sample; $("sDropOff").hidden = !!P.sample || !P.ready;
  $("sDropOffTxt").innerHTML = EXE ? `Screenshot reading in this copy needs Claude Code on this PC or an API key. <button class="mini" type="button" data-exesetup>Set it up</button> Or search for each item below.` : "Screenshot reading needs the advisor open inside Claude (the desktop app or claude.ai), or the .exe with an API key. Search for each item below instead.";
  const unk = R.shop.unknown||[];
  // relics the save says this shop probably has
  const hint = R.relicHint, inShop = new Set([...R.shop.items.map(i=>i.id), ...unk.map(u=>u.guess).filter(Boolean)]);
  const hintList = hint ? [...hint.shop.map(id=>[id,"shop relic"]), ...["common","uncommon","rare"].flatMap(r=>hint[r].map(id=>[id,r]))].filter(([id])=>BY[id] && !R.relics.includes(id)) : [];
  $("sHint").hidden = !hintList.length || !(R.map?.inRoom && (typeof roomTypeNow==="function" ? roomTypeNow(R.map, R) : R.map.pts[R.map.visited[R.map.visited.length-1]]?.t)==="$");
  $("sHintList").innerHTML = hintList.map(([id,r])=>`<button class="chip${inShop.has(id)?" on":""}" type="button" ${inShop.has(id)?"disabled":`data-shopadd="${esc(id)}"`}><span class="tiplink" data-tip="${esc(id)}">${esc(BY[id].name)}</span> <small class="muted">${esc(r)}</small></button>`).join("");
  const RPRICE = {common:150, uncommon:250, rare:300, shop:150}, PPRICE = {Common:50, Uncommon:75, Rare:100};
  const relicGuesses = u => !hintList.length ? [] : hintList.filter(([id])=>!inShop.has(id)).map(([id,r])=>({id, r, d: u.price ? Math.abs(u.price - RPRICE[r==="shop relic"?"shop":r]) : 0})).sort((p,q)=>p.d-q.d).slice(0,3);
  const potRarity = p => !p ? "" : p<62 ? "Common" : p<88 ? "Uncommon" : "Rare";
  const kindLabel = {card:"Card", relic:"Relic", potion:"Potion"};
  $("sUnkWrap").hidden = !unk.length;
  $("sUnknown").innerHTML = unk.map((u,i)=>{ const g = u.guess && BY[u.guess];
    return `<div class="unk-row">${u.thumb?`<img class="unk-thumb" src="${esc(u.thumb)}" alt="The icon on your screen" width="48" height="48">`:""}<div class="unk-top"><b>${kindLabel[u.kind]||"Item"}</b> <span class="muted small">${u.price?`${u.price} Gold`:"price?"}${u.icon?` · icon: ${esc(u.icon)}`:""}${u.read?` · read as “${esc(u.read)}”`:""}</span>
      <button class="mini" type="button" data-sunk="${i}" aria-label="Not in the shop">✕</button></div>
      <div class="unk-pick">${g?`<button class="chip" type="button" data-sguess="${i}">Is it ${esc(g.name)}?</button>`:""}${(u.guesses||[]).filter(id=>BY[id]&&id!==u.guess).map(id=>`<button class="chip" type="button" data-sguess="${i}" data-gid="${esc(id)}">${esc(BY[id].name)}?</button>`).join("")}${u.kind==="relic" && !(u.guesses||[]).length ? relicGuesses(u).filter(c=>c.id!==u.guess).map(c=>`<button class="chip" type="button" data-sguess="${i}" data-gid="${esc(c.id)}">${esc(BY[c.id].name)}?</button>`).join("") : ""}${u.kind==="potion" && u.price ? `<span class="small muted">Price says ${potRarity(u.price)}.</span>` : ""}<input list="dl-${esc(u.kind)}" data-sident="${i}" placeholder="Which ${esc(u.kind)}? Type to search" aria-label="Which ${esc(u.kind)} costs ${u.price} Gold?" autocomplete="off"></div></div>`; }).join("");
  if ($("sLists").dataset.cls!==S.cls){
    const opt = list => list.map(x=>`<option value="${esc(x.name)}">`).join("");
    $("sLists").dataset.cls = S.cls;
    $("sLists").innerHTML = `<datalist id="dl-relic">${opt(RELICS.filter(r=>(r.pool==="shared"||r.pool===S.cls) && !["Starter","Event","Ancient"].includes(r.rarity)))}</datalist><datalist id="dl-potion">${opt(POTIONS.filter(p=>p.pool==="shared"||p.pool===S.cls))}</datalist><datalist id="dl-card">${opt([...visibleCards(CARDS[S.cls]).filter(c=>!c.starter && sellable(c)), ...visibleCards(COLORLESS).filter(sellable)])}</datalist>`;
  }
  $("sMissed").innerHTML = (R.shop.missed||[]).length ? `Couldn't match ${R.shop.missed.map(n=>`<b>${esc(n)}</b>`).join(", ")}. Search for ${R.shop.missed.length>1?"them":"it"} and tap Add if ${R.shop.missed.length>1?"they're":"it's"} in the shop.` : "";
  $("sMissed").hidden = !(R.shop.missed||[]).length;
  const inPlan = new Set(best.set.map(s=>s.id));
  $("sPend").innerHTML = typeof pendHTML==="function" ? pendHTML() : ""; $("sPend").hidden = !$("sPend").innerHTML;
  const rc = removalCandidates(a), keys = typeof deckKeys==="function" ? deckKeys() : [];
  $("sRemRow").hidden = !(R.shop.removal>0) || !keys.length;
  $("sRemRow").innerHTML = `<span class="small"><b>Card removal</b> ${R.shop.removal} Gold</span>
    <select id="sRemPick" aria-label="Card to remove">${keys.map(k=>`<option value="${esc(k.key)}"${rc[0]?.key===k.key?" selected":""}>${esc(k.name)}</option>`).join("")}</select>
    <button class="mini" type="button" data-srem>Removed it</button>${rc[0]?`<span class="small muted">Best to remove: ${esc(rc[0].n)}</span>`:""}`;
  $("sItems").innerHTML = R.shop.items.length ? R.shop.items.map((it,i)=>{ const x=BY[it.id]; const v=vals.find(z=>z.id===it.id); const pc = x ? shopProsCons(it, x, a, R) : null; return `<div class="shop-item${inPlan.has(it.id)?" inplan":""}"><div class="deck-row${it.price?"":" needprice"}"><span class="nm">${esc(x?.name||it.id)}${it.upg?"+":""} <span class="muted small">${v?Math.round(v.v)+" value":it.price?"":"needs a price"}</span></span>
      ${x && !x.relic && !x.potion && x.utext ? `<button class="mini${it.upg?" on":""}" type="button" data-supg="${i}" aria-pressed="${!!it.upg}" title="Is it upgraded?" aria-label="${esc(x.name)} is upgraded">Upg</button>` : ""}
      <label class="small">Price <input type="number" inputmode="numeric" min="0" max="999" value="${it.price?esc(it.price):""}" placeholder="?" data-sprice="${i}" aria-label="Price of ${esc(x?.name)}"></label>
      ${x?`<button class="mini" type="button" data-sbuy="${i}" title="I bought this" aria-label="I bought ${esc(x.name)}">Bought</button>`:""}
      <button class="mini" type="button" data-sdel="${i}" aria-label="Remove ${esc(x?.name)} from the shop">✕</button></div>
      ${pc ? `<div class="pc small">${inPlan.has(it.id)?'<span class="buytag">Buy</span>':""}${pc.pros.length?`<span class="pos">+ ${esc(pc.pros.join(" · "))}</span>`:""}${pc.cons.length?`<span class="neg">− ${esc(pc.cons.join(" · "))}</span>`:""}</div>` : ""}</div>`; }).join("") : '<span class="muted">No items added yet.</span>';
  // another shop coming up on your route?
  let ahead = "";
  if (R.map && R.map.act===R.act && typeof planRoutes==="function"){ try { const pl = planRoutes(R.map, a); const curT = R.map.pts[pl.cur]?.t, shops = (pl.best?.p||[]).filter(k=>R.map.pts[k]?.t==="$"), nx = R.map.inRoom && curT==="$" ? shops[0] : shops[1]; if (nx) ahead = `Your route has another shop on row ${rowOf(nx)}.`; } catch(e){} }
  const mawNote = maw ? `<p class="small warn">Maw Bank is still paying 12 Gold a floor (about ${maw.gold} more this run). Buying anything here, even a removal, switches it off${maw.skipped ? `, and nothing here is worth that. Skip this shop and save up for one big trip later.` : `. This shop is worth it anyway.`}</p>` : "";
  const needN = ""; // items it couldn't name are left out quietly (they stay in the list to pick if you want)
  const needP = unpriced.length ? `<p class="small warn">Type the price for ${unpriced.slice(0,4).map(esc).join(", ")}${unpriced.length>4?" and more":""} to include ${unpriced.length>1?"them":"it"}.</p>` : "";
  if (!R.shop.items.length && !unk.length && !(R.shop.removal>0)) $("sPlan").innerHTML = `<p class="verdict-line">Add what the shop is selling.</p><p class="muted">${P.sample?"Paste or drop a screenshot of the shop, or search":"Search"} for each item on the left.</p>`;
  else if (!best.set.length) $("sPlan").innerHTML = `<p class="verdict-line">${maw?.skipped?"Don't buy anything here.":`Save your Gold. Nothing here is worth it${R.shop.items.length?" for your deck":""}.`}</p>${mawNote}${needN}${needP}${ahead?`<p class="muted">${esc(ahead)}</p>`:""}`;
  else $("sPlan").innerHTML = `<p class="verdict-line">Buy ${best.set.map(s=>`<b>${esc(s.label)}</b>`).join(", ")} for ${best.cost} Gold.</p>${best.member?`<p class="small">Buy the Membership Card first: everything after it is half price (the total above already counts that).</p>`:""}<p class="muted">You'll have ${R.gold-best.cost} Gold left.${ahead?" "+esc(ahead):""}</p>${mawNote}${needN}${needP}<button class="btn primary" type="button" id="buyPlan">I bought these</button>`;
  lastPlan = best;
}
function renderHistory(){
  if (EXE && typeof loadMine==="function" && !MINE.runs && !MINE.loading) loadMine().then(()=>{ if (S.view==="history") renderHistory(); });
  const all = typeof mergedHistory==="function" ? mergedHistory() : historyList();
  const H = all.filter(h=>!h.abandoned), nAb = all.length - H.length, nGame = all.filter(h=>h.fromGame).length;
  $("hStore").textContent = nGame ? `From the game's own run history on this PC (${nGame} runs${nAb?`, ${nAb} abandoned and left out of the numbers`:""}), updated by itself after every run.` : P.dbHistory ? "Saved to your account, so it follows you across devices." : EXE && MINE.loading ? "Reading your runs from the game…" : "Saved in this browser only.";
  if (!H.length){ $("hStats").innerHTML = ""; $("hList").innerHTML = `<div class="empty">${EXE ? (MINE.loading ? "Reading your runs from the game…" : "No finished runs found in the game's history yet.") : "No runs logged yet. Use “Finish run” in the Advisor when a run ends."}</div>`; return; }
  const by = (key) => { const m={}; for (const h of H){ const k=h[key]||"—"; m[k] ||= {w:0,n:0}; m[k].n++; if (h.result==="win") m[k].w++; } return m; };
  const tbl = (m, label) => `<table><caption>${label}</caption><thead><tr><th scope="col">${label==="By character"?"Character":"Engine"}</th><th scope="col">Runs</th><th scope="col">Wins</th><th scope="col">Win rate</th></tr></thead><tbody>${Object.entries(m).sort((a,b)=>b[1].n-a[1].n).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${v.n}</td><td>${v.w}</td><td>${Math.round(v.w/v.n*100)}%</td></tr>`).join("")}</tbody></table>`;
  const wins = H.filter(h=>h.result==="win").length;
  const last = H.slice(0, 10).map(h=>`<i class="form ${h.result==="win"?"w":"l"}" title="${esc(new Date(h.date).toLocaleDateString())}: ${esc(h.clsLabel||"")} ${h.result==="win"?"won":"lost"}"></i>`).join("");
  $("hStats").innerHTML = `<p class="verdict-line">${wins} wins in ${H.length} runs (${Math.round(wins/H.length*100)}%). <span class="formrow" aria-label="Last ${Math.min(10,H.length)} runs, newest first">${last}</span></p><div class="hgrid">${tbl(by("clsLabel"),"By character")}${tbl(by("engine"),"By engine")}</div>`;
  // solo vs co-op, and your record against each boss (from the game's history)
  const modes = H.reduce((m,h)=>{ const k = h.coop ? "Co-op" : "Solo"; m[k] ||= {w:0,n:0}; m[k].n++; if (h.result==="win") m[k].w++; return m; }, {});
  const bossRows = MINE?.stats ? Object.entries(MINE.stats.boss).filter(([,e])=>e.n>=2).sort((a,b)=>(b[1].lost/b[1].n)-(a[1].lost/a[1].n) || b[1].n-a[1].n).slice(0,10) : [];
  $("hStats").insertAdjacentHTML("beforeend", `<div class="hgrid">${tbl(modes, "By mode").replace(">Engine<", ">Mode<")}${bossRows.length ? `<table><caption>Bosses</caption><thead><tr><th scope="col">Boss</th><th scope="col">Fights</th><th scope="col">Beaten</th><th scope="col">Lost to</th></tr></thead><tbody>${bossRows.map(([k,e])=>`<tr><td>${esc(niceEnc(k))}</td><td>${e.n}</td><td>${e.beat}</td><td class="${e.lost?"neg":""}">${e.lost}</td></tr>`).join("")}</tbody></table>` : ""}</div>`);
  $("hList").innerHTML = `<table><thead><tr><th scope="col">Date</th><th scope="col">Character</th><th scope="col">Result</th><th scope="col">Reached</th><th scope="col">Engine</th><th scope="col">Asc.</th><th scope="col">Key cards</th><th scope="col"><span class="sr">Delete</span></th></tr></thead><tbody>${all.map(h=>`<tr${h.abandoned?' class="muted"':""}><td>${esc(new Date(h.date).toLocaleDateString())}</td><td>${esc(h.clsLabel)}${h.coop?" (co-op)":""}</td><td class="${h.abandoned?"":h.result==="win"?"pos":"neg"}">${h.abandoned?"Abandoned":h.result==="win"?"Win":"Loss"}${h.killedBy&&h.result!=="win"&&!h.abandoned?`<div class="small muted">${esc(h.killedBy)}</div>`:""}</td><td>Act ${esc(h.act)}${h.floor?` · floor ${esc(h.floor)}`:""}</td><td>${esc(h.engine)}</td><td>${esc(h.asc)}</td><td class="small">${esc((h.cards||[]).slice(0,6).join(", "))}</td><td>${h.fromGame?"":`<button class="mini" type="button" data-hdel="${esc(h.date)}" aria-label="Delete this run">✕</button>`}</td></tr>`).join("")}</tbody></table>`;
}
function render(){
  if (OVERLAY){ S.view = "advisor"; S.ui.mtab = "advice"; }
  const a = analyze();
  renderShell();
  if (S.view==="advisor"){ renderLib(); renderEngine(a); renderOffers(a); renderCamp(a); renderWish(a); renderRun(a); if (typeof renderRoomNow==="function") renderRoomNow(a); }
  else if (S.view==="route"){ if (typeof renderRoute==="function") renderRoute(a); }
  else if (S.view==="tiers") renderTiers();
  else if (S.view==="ancients") renderAncients(a);
  else if (S.view==="events") renderEvents(a);
  else if (S.view==="shop") renderShop(a);
  else if (S.view==="party") renderParty();
  else renderHistory();
  popIfChanged();
  save();
}
// a short rise-in when the answer at the top changes, so a new screen is noticed at a glance
let lastAnswer = "";
function popIfChanged(){
  if (S.view!=="advisor") return;
  const room = $("roomNow"), key = (room && !room.hidden ? (room.querySelector(".room-h b, .hero-verdict")?.textContent||"") : "") + "|" + ($("verdict")?.textContent||"");
  if (key === lastAnswer) return;
  const first = !lastAnswer; lastAnswer = key; if (first) return;
  for (const el of [room && !room.hidden ? room : null, document.querySelector("#advice .hero"), document.querySelector("#offers .tile.best")]){
    if (!el) continue; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
  }
}

function applyChoice(ev, ch){
  const R = run(), todo = [];
  for (const tok of ch.spec){
    const [k,raw] = tok.split(":"); const n = parseFloat(raw);
    const m = k.match(/^(rm|up|ur|tf)(\d)$/);
    if (m){ todo.push({rm:`remove ${m[2]} card${m[2]>1?"s":""}`, up:`upgrade ${m[2]} card${m[2]>1?"s":""}`, ur:`mark the ${m[2]} upgraded card${m[2]>1?"s":""}`, tf:`update your deck with the transformed card${m[2]>1?"s":""}`}[m[1]]); continue; }
    if (k==="rmS") R.strikes = Math.max(0, R.strikes-n);
    if (k==="rmD") R.defends = Math.max(0, R.defends-n);
    if (k==="heal") R.hp = Math.min(R.maxhp, R.hp+n);
    if (k==="healpct") R.hp = Math.min(R.maxhp, R.hp+Math.round(R.maxhp*n/100));
    if (k==="healfull") R.hp = R.maxhp;
    if (k==="mhp"){ R.maxhp += n; R.hp += n; }
    if (k==="mhpl"){ R.maxhp = Math.max(1, R.maxhp-n); R.hp = Math.min(R.hp, R.maxhp); }
    if (k==="gold") R.gold += n;
    if (k==="cost") R.gold = Math.max(0, R.gold-n);
    if (k==="costall") R.gold = 0;
    if (k==="hp") R.hp = Math.max(1, R.hp-n);
    if (k==="potion") R.potions = Math.max(0, Math.min(5, R.potions+n));
    if (k==="curse") R.curses += n;
    if (k==="ench" && typeof enchantValue==="function"){ const en = enchantValue(raw, analyze()); R.ench ||= {};
      for (const t of en.top){ (R.ench[t.id] ||= []).push({n:en.name, x:en.x}); logPick(`Enchanted ${t.name} with ${enchLabel(en)}`); } }
    if (k==="relic"||k==="relicpick") todo.push("add the relic");
    if (k==="card"||k==="cardpick"||k==="colorless"||k==="rare") todo.push("add the card");
  }
  logPick(`${ev.name}: ${ch.t}`);
  const uniq = [...new Set(todo)];
  toast(`Updated HP, Gold and curses${uniq.length?`. Now ${uniq.join(", ")} in the Advisor`:""}.`, true);
}
function bossBeaten(){
  const R = run(); if (R.act>=3){ toast("That was the final act. Use Finish run to log it."); return; }
  snap(); R.act += 1; logPick(`Beat the Act ${R.act-1} boss`); S.aOffers = []; toast(`On to Act ${R.act}. Check Neow & Ancients for the next relic choice.`, true); render();
}

// ================= SAVE FILE IMPORT =================
const keyOf = n => String(n).toUpperCase().replace(/[^A-Z0-9]+/g,"_").replace(/^_+|_+$/g,"");
const SAVE_CARD = {}, SAVE_RELIC = {}, SAVE_POTION = {};
// save ids drop apostrophes (Dolly's Mirror -> DOLLYS_MIRROR), so index both spellings
const saveKeys = n => { const a = keyOf(n), b = keyOf(String(n).replace(/['’]/g,"")); return [...new Set([a, b, a.replace(/^THE_/,""), b.replace(/^THE_/,"")])]; };
for (const c of [...Object.values(CARDS).flat(), ...COLORLESS]) for (const k of saveKeys(c.name)) SAVE_CARD[k] ||= c;
for (const r of RELICS) for (const k of saveKeys(r.name)) SAVE_RELIC[k] = r;
for (const p of POTIONS) for (const k of saveKeys(p.name)) SAVE_POTION[k] = p;
// Relics and potions the advisor has no ratings for yet (new or rare ones): their exact names and
// text come from the game's own files on this PC, so they're recognized and shown, marked "No data yet".
const gameText = d => { let t = String(d||"").replace(/\[\/?[a-z]+[^\]]*\]/gi,""), prev;
  // game placeholders, innermost first: {Var} -> X, {Var:plural:one|many} -> many, {InCombat: (...)|} -> the out-of-combat text
  do { prev = t; t = t.replace(/\{([^{}]*)\}/g, (m,c) => !c.includes(":") ? "X" : c.includes("|") ? c.slice(c.lastIndexOf("|")+1) : "X"); } while (t !== prev);
  return t.replace(/\s+/g," ").trim(); };
const GAME_TEXT = {cards:{}};
const evTextKeyApp = n => String(n||"").toUpperCase().replace(/^EVENT\./,"").replace(/[^A-Z0-9]/g,"").replace(/^THE/,"");
async function loadGameText(tries=0){
  if (!EXE) return;
  let g; try { const r = await fetch("/api/gametext", {headers:{"X-Advisor-Token": EXE.token}}); if (!r.ok) throw 0; g = await r.json(); }
  catch(e){ if (tries < 6) setTimeout(()=>loadGameText(tries+1), 15000); return; }
  const skip = t => /\?\?\?$|^(Deprecated|Mock) /.test(t);
  let added = 0;
  for (const [id,v] of Object.entries(g.relics||{})){
    if (!v.t || skip(v.t) || SAVE_RELIC[id] || saveKeys(v.t).some(k=>SAVE_RELIC[k])) continue;
    const r = {id:"R:"+v.t, name:v.t, pool:"unknown", rarity:"Unknown", text:gameText(v.d), d:null, est:null, tags:[], relic:true, fromGame:true};
    RELICS.push(r); BY[r.id] = r; SAVE_RELIC[id] = r; for (const k of saveKeys(v.t)) SAVE_RELIC[k] ||= r; added++;
  }
  for (const [id,v] of Object.entries(g.potions||{})){
    if (!v.t || skip(v.t) || SAVE_POTION[id] || saveKeys(v.t).some(k=>SAVE_POTION[k])) continue;
    const p = {id:"P:"+v.t, name:v.t, pool:"unknown", rarity:"Unknown", text:gameText(v.d), tier:"", note:"No data yet", potion:true, tags:[], fromGame:true};
    POTIONS.push(p); BY[p.id] = p; SAVE_POTION[id] = p; for (const k of saveKeys(v.t)) SAVE_POTION[k] ||= p; added++;
  }
  // card text for cards the advisor doesn't rate (curses, statuses, event cards)
  for (const [id,v] of Object.entries(g.cards||{})) if (v.t && !skip(v.t)) GAME_TEXT.cards[id] = {name:v.t, text:gameText(v.d)};
  // events: title and first-page options, keyed like the event ids in saves ("THIS_OR_THAT" / "This or That?")
  GAME_TEXT.events = {};
  for (const [id,v] of Object.entries(g.events||{})){
    if (!v.t || /^(Deprecated|Mock) |^Locked$|^Proceed$/.test(v.t)) continue;
    const opts = Object.keys(v).filter(k=>k.endsWith(".title")).map(k=>({t: gameText(v[k]), d: gameText(v[k.replace(/\.title$/,".description")]||"")})).filter(o=>o.t && o.t!=="Locked");
    const e = {name: v.t.replace(/\s+snoitcelfeR$/,""), opts};
    GAME_TEXT.events[evTextKeyApp(id)] = e; GAME_TEXT.events[evTextKeyApp(v.t)] = e;
  }
  GAME_TEXT.loaded = true; GAME_TEXT.added = added;
  // after a game update: say once what's new that the advisor has no ratings for yet
  const all = [...Object.keys(g.relics||{}).map(k=>"R."+k), ...Object.keys(g.potions||{}).map(k=>"P."+k), ...Object.keys(g.cards||{}).map(k=>"C."+k)];
  let known = null; try { known = JSON.parse(localStorage.getItem("sraGameKnown")); } catch(e){}
  if (Array.isArray(known)){
    const was = new Set(known), fresh = all.filter(k=>!was.has(k)).map(k=>{
      const [t, id] = [k[0], k.slice(2)], v = (t==="R"?g.relics:t==="P"?g.potions:g.cards)[id];
      const rated = t==="R" ? !SAVE_RELIC[id]?.fromGame && SAVE_RELIC[id] : t==="P" ? !SAVE_POTION[id]?.fromGame && SAVE_POTION[id] : SAVE_CARD[id];
      return !rated && v?.t && !skip(v.t) ? v.t : null; }).filter(Boolean);
    if (fresh.length) GAME_TEXT.fresh = fresh;
  }
  try { localStorage.setItem("sraGameKnown", JSON.stringify(all)); } catch(e){}
  if (GAME_TEXT.fresh && typeof toast==="function") toast(`Game update: ${GAME_TEXT.fresh.length} new card${GAME_TEXT.fresh.length>1?"s, relics or potions":", relic or potion"} with no ratings yet (${GAME_TEXT.fresh.slice(0,4).join(", ")}${GAME_TEXT.fresh.length>4?"…":""}). They're shown with the game's text and judged by your deck.`);
  if (typeof OCR!=="undefined") OCR._idx = null;
  if (added && typeof render==="function") render();
}
const CURSES = new Set(["CURSE_OF_THE_BELL","INJURY","GUILTY","DECAY","DOUBT","CLUMSY","NORMALITY","POOR_SLEEP","DEBT","GREED","BAD_LUCK","SPORE_MIND","METAMORPHOSIS","FOLLY","ENTHRALLED","ASCENDERS_BANE","REGRET","SHAME","PAIN","PARASITE","WRITHE","DOUBT"]);
const strip = id => String(id||"").replace(/^[A-Z]+\./,"");
let lastSave = null;
function pickMe(players){
  const sid = LIVE.steamId;
  return (sid && (findPlayer(players, sid) || players.find(p=>String(p.id)===sid)))
    || players.find(p=>p.net_id!=null && sameId(p.net_id, S.ui.netId))
    || (players.length===1 ? players[0] : players.find(p=>strip(p.character_id||p.character).toLowerCase()===S.cls))
    || players[0];
}
// Steam ids (17 digits) are too big for JavaScript numbers and would come out rounded, so the
// player wouldn't match; keep any number that long as text.
const sameId = (a, b) => a!=null && b!=null && String(a)===String(b);
// This PC's player in a run: the exact Steam id, or (from an older host that rounded the ids) the only near match.
function findPlayer(players, id){
  if (id==null || !players) return null;
  const exact = players.find(p=>sameId(p.net_id, id)); if (exact) return exact;
  const near = players.filter(p=>String(p.net_id).length>=15 && Number(p.net_id)===Number(id));
  return near.length===1 ? near[0] : null;
}
function parseSave(text){ return JSON.parse(String(text).replace(/([:\[,]\s*)(-?\d{16,})(?=\s*[,}\]])/g, '$1"$2"')); }
function importSave(text, fileName, opts={}){
  let d; try { d = parseSave(text); } catch(e){ if (!opts.live) toast("That file isn't a Slay the Spire 2 save"); return false; }
  if (!Array.isArray(d.players) || !d.players.length){ if (!opts.live) toast("No run found in that file. Pick current_run.save (solo) or current_run_mp.save (co-op)"); return false; }
  lastSave = d;
  const me = pickMe(d.players);
  S.ui.netId = me.net_id;
  applySavePlayer(d, me, opts);
  return true;
}
function applySavePlayer(d, me, opts={}){
  const live = !!opts.live;
  const cls = strip(me.character_id).toLowerCase();
  if (!CLASSES[cls]){ if (!live) toast(`That character (${cls}) isn't in the advisor yet`); return; }
  if (!live) snap();
  const prev = S.runs[cls] || blankRun(cls);
  const seed = d.seed || d.rng?.seed || String(d.start_time||"");
  const sameRun = !!prev.seed && prev.seed===seed;
  S.cls = cls;
  const R = S.runs[cls] = Object.assign(blankRun(cls), {log: sameRun||!live ? (prev.log||[]) : [], shop: prev.shop||blankRun(cls).shop, seed, mates: sameRun ? (prev.mates||{}) : {}, gLoc: sameRun ? prev.gLoc : null, floor: prev.floor, roomDone: sameRun ? prev.roomDone : null, restDone: sameRun ? prev.restDone : null});
  if (!sameRun && live) R.shop = blankRun(cls).shop;
  R.strikes = 0; R.defends = 0; R.upS = 0; R.upD = 0; R.curses = 0; R.deck = {}; R.upg = {}; R.relics = []; R.offers = []; R.offerUpg = {};
  const unknown = [];
  for (const c of me.deck||[]){
    const k = strip(c.id), up = (c.current_upgrade_level||0) > 0;
    if (/^STRIKE_/.test(k)){ R.strikes++; if (up) R.upS++; continue; }
    if (/^DEFEND_/.test(k)){ R.defends++; if (up) R.upD++; continue; }
    if (CURSES.has(k)){ R.curses++; continue; }
    const x = SAVE_CARD[k];
    if (!x){ unknown.push(k); continue; }
    if (x.starter){ if (up) R.upg[x.id] = 1; continue; }
    R.deck[x.id] = (R.deck[x.id]||0)+1;
    if (up) R.upg[x.id] = (R.upg[x.id]||0)+1;
  }
  R.ench = typeof enchFromDeck==="function" ? enchFromDeck(me.deck) : {};
  R.relicProps = {};
  for (const r of me.relics||[]){ const x = SAVE_RELIC[strip(r.id)]; if (x && r.props) R.relicProps[x.id] = r.props; if (x && !R.relics.includes(x.id)) R.relics.push(x.id); }
  R.potions = (me.potions||[]).length; R.potionSlots = me.max_potion_slot_count || null;
  const mawProp = R.relicProps["R:Maw Bank"]?.bools?.find(b=>b.name==="HasItemBeenBought");
  R.mawActive = mawProp ? !mawProp.value : true;
  R.potionIds = (me.potions||[]).map(p=>SAVE_POTION[strip(p.id)]?.id).filter(Boolean);
  const bag = me.relic_grab_bag?.relic_id_lists;
  R.relicHint = bag ? Object.fromEntries(["shop","common","uncommon","rare"].map(r=>[r, (bag[r]||[]).slice(r==="shop"?-1:-2).reverse().map(id=>SAVE_RELIC[strip(id)]?.id).filter(Boolean)])) : null;
  R.hp = me.current_hp ?? R.hp; R.maxhp = me.max_hp ?? R.maxhp; R.gold = me.gold ?? R.gold;
  R.act = Math.min(3, (d.current_act_index||0)+1);
  R.example = false;
  if (typeof d.ascension==="number") S.asc = Math.min(10, d.ascension);
  const others = d.players.filter(p=>p!==me);
  S.coop = others.length>0;
  if (others.length){
    S.team = others.map(p=>{ const pc = strip(p.character_id).toLowerCase(), ids = new Set((p.deck||[]).map(c=>strip(c.id))), i = d.players.indexOf(p);
      return {cls: CLASSES[pc]?pc:"ironclad", cards: (COOP[pc]||[]).filter(n=>ids.has(keyOf(n))), id:String(p.net_id??""), host:i===0, slot:i+1}; });
  }
  // a card reward that hasn't been picked yet
  const hist = d.map_point_history||[], lastAct = hist[hist.length-1]||[], lastPt = lastAct[lastAct.length-1];
  const stats = lastPt?.player_stats?.find(ps=>sameId(ps.player_id, me.net_id)) || lastPt?.player_stats?.[0];
  const choices = stats?.card_choices||[];
  let fromSave = false;
  if (!live && choices.length && !choices.some(c=>c.was_picked)){ // live play reads card rewards off the screen instead
    for (const ch of choices){ const x = SAVE_CARD[strip(ch.card?.id)]; if (!x) continue; R.offers.push(x.id); if ((ch.card.current_upgrade_level||0)>0 && x.utext) R.offerUpg[x.id] = true; }
    fromSave = R.offers.length>0;
  }
  // live: keep offers you added yourself (shop, screenshots) unless the save now has its own
  if (live && !fromSave && sameRun && !prev.offersFromSave){ R.offers = prev.offers||[]; R.offerUpg = prev.offerUpg||{}; }
  R.offersFromSave = fromSave;
  if (typeof roomFromSave==="function"){ try { roomFromSave(d, me, R, prev, sameRun); } catch(e){ R.map = null; } }
  ancientTaken(R);
  const rmUsed = me.extra_fields?.card_shop_removals_used, here = (d.visited_map_coords||[]).length;
  // a shop read in the room you're in now stays, even when the save for walking in arrives after the read
  const readHere = typeof EXL!=="undefined" && EXL.room==="Merchant" && (R.shop.readAt||0) >= (EXL.roomAt||Infinity);
  if (R.shop.atSave!=null && here > R.shop.atSave && !readHere) clearShop(R); // you've moved on from that shop
  if (sameRun && prev.shop?.removalAt===here){ R.shop.removal = prev.shop.removal; R.shop.removalAt = here; }
  else if (typeof rmUsed==="number") R.shop.removal = ascRemoval(rmUsed);
  const inShop = R.map && R.map.inRoom && (typeof roomTypeNow==="function" ? roomTypeNow(R.map, R) : R.map.pts[R.map.visited[R.map.visited.length-1]]?.t)==="$";
  if (inShop && !readHere && !(sameRun && prev.map?.visited?.length===R.map.visited.length)) R.shop.items = [], R.shop.missed = [], R.shop.unknown = [];
  if (readHere) R.shop.atSave = here;
  const floor = hist.reduce((n,a)=>n+a.length,0);
  R.floor = floor;
  if (live){
    // log what changed since the last read
    if (sameRun){
      const before = {...prev.deck}, gained = [];
      for (const [id,n] of Object.entries(R.deck)){ const k = n-(before[id]||0); for (let i=0;i<k;i++) gained.push(BY[id]?.name||id); }
      const newRel = R.relics.filter(r=>!(prev.relics||[]).includes(r)).map(r=>BY[r]?.name);
      const upgs = Object.entries(R.upg).filter(([id,n])=>n>(prev.upg?.[id]||0)).map(([id])=>BY[id]?.name||id);
      const cut = (prev.strikes-R.strikes>0?[`${prev.strikes-R.strikes} Strike`]:[]).concat(prev.defends-R.defends>0?[`${prev.defends-R.defends} Defend`]:[]);
      if (gained.length) logPick(`Added ${gained.join(", ")}`);
      if (newRel.length) logPick(`Got ${newRel.join(", ")}`);
      if (upgs.length) logPick(`Upgraded ${upgs.join(", ")}`);
      if (cut.length) logPick(`Removed ${cut.join(", ")}`);
      if (R.act>prev.act) logPick(`Reached Act ${R.act}`);
      const bits = [...gained, ...newRel];
      if (bits.length){ toast(`Live sync: added ${bits.join(", ")}`); noteGot(bits); }
      else if (fromSave && !prev.offersFromSave) toast("Live sync: new card reward loaded");
    } else {
      logPick(`Live sync started (floor ${floor})`);
      toast(`Live sync: following your ${CLASSES[cls].label} run`);
    }
    render();
    return;
  }
  logPick(`Synced from save (floor ${floor})`);
  S.view = inShop ? "shop" : "advisor"; S.ui.mtab = "advice";
  render();
  const picker = d.players.length>1 ? ` This is a ${d.players.length}-player save; if the wrong character loaded, use “Switch player” in My run.` : "";
  toast(`Synced ${CLASSES[cls].label}: ${Object.values(R.deck).reduce((a,b)=>a+b,0)+R.strikes+R.defends+R.curses+2} cards, ${R.relics.length} relics, ${R.hp}/${R.maxhp} HP, ${R.gold} Gold.${fromSave?" Loaded your latest card reward too (skip it if you already did).":""}${R.evNow?` You're at ${R.evNow.ancient?"":"an event: "}${R.evNow.name}.`:""}${R.map?" Route updated.":""}${unknown.length?` ${unknown.length} card(s) not recognized.`:""}${picker}`, true);
}
function switchSavePlayer(){
  if (!lastSave) return;
  const ps = lastSave.players, i = ps.findIndex(p=>sameId(p.net_id, S.ui.netId)), next = ps[(i+1)%ps.length];
  S.ui.netId = next.net_id; LIVE.steamId = null; applySavePlayer(lastSave, next);
}

// ================= LIVE SYNC (installed desktop app) =================
const LIVE_ENABLED = false; // live sync is parked until Taylor says go
const LIVE = {desktop:null, fs:null, on:false, path:null, histDir:null, mtime:0, steamId:null, seenRuns:null, timer:null, histTimer:null, lastRead:0, status:"", install:"unavailable", perm:"unavailable", err:""};
const SAVE_ROOTS = { win32:["~/AppData/Roaming/SlayTheSpire2/steam"], darwin:["~/Library/Application Support/SlayTheSpire2/steam"], linux:["~/.local/share/SlayTheSpire2/steam","~/.local/share/godot/app_userdata/SlayTheSpire2/steam"] };
(async ()=>{
  try {
    if (!LIVE_ENABLED || !window.claude?.use) return;
    const desktop = await claude.use("desktop");
    LIVE.desktop = desktop;
    if (desktop?.fs){
      LIVE.fs = desktop.fs;
      desktop.app?.dock?.setIcon(drawAppIcon()).catch(()=>{});
      LIVE.perm = await desktop.permissions.state("full-access").catch(()=>"unavailable");
      if (LIVE.perm==="granted" && S.ui.live!==false) startLive();
    } else if (desktop?.install){
      LIVE.install = await desktop.install.state().catch(()=>"unavailable");
    }
    renderLive();
  } catch(e){}
})();
function drawAppIcon(){
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  const grd = g.createLinearGradient(0,0,0,256); grd.addColorStop(0,"#1f2a26"); grd.addColorStop(1,"#0f1512");
  g.fillStyle = grd; g.beginPath(); g.roundRect(8,8,240,240,52); g.fill();
  // the spire
  g.fillStyle = "#d8b25a"; g.beginPath(); g.moveTo(128,34); g.lineTo(176,206); g.lineTo(80,206); g.closePath(); g.fill();
  g.fillStyle = "#1f2a26"; for (const y of [96,136,172]) g.fillRect(102,y,52,8);
  // a card leaning on it
  g.save(); g.translate(170,150); g.rotate(0.28); g.fillStyle = "#72c193"; g.beginPath(); g.roundRect(-30,-42,60,84,10); g.fill();
  g.fillStyle = "#0f1512"; g.beginPath(); g.arc(-14,-26,8,0,7); g.fill(); g.restore();
  return c.toDataURL("image/png");
}
async function resolveSavePath(){
  const fs = LIVE.fs; let plat = "win32";
  try { plat = await LIVE.desktop.os.platform(); } catch(e){}
  let best = null;
  for (const root of SAVE_ROOTS[plat]||SAVE_ROOTS.win32){
    let ids = [];
    try { ids = (await fs.readdir(root)).filter(e=>e.isDirectory && /^\d+$/.test(e.name)).map(e=>e.name); } catch(e){ continue; }
    for (const id of ids){
      let prof = 1;
      try { prof = JSON.parse(await fs.readFile(`${root}/${id}/profile.save`,"utf8")).last_profile_id || 1; } catch(e){}
      const dir = `${root}/${id}/profile${prof}/saves`;
      let m = 0; try { m = (await fs.stat(`${dir}/current_run.save`)).mtimeMs; } catch(e){ try { m = (await fs.stat(dir)).mtimeMs; } catch(e2){ continue; } }
      if (!best || m>best.m) best = {m, id, path:`${dir}/current_run.save`, hist:`${dir}/history`};
    }
  }
  return best;
}
async function startLive(){
  if (!LIVE.fs) return;
  LIVE.err = "";
  const found = await resolveSavePath().catch(e=>{ LIVE.err = e.message; return null; });
  if (!found){ LIVE.on = false; LIVE.status = LIVE.err.startsWith("EPERM") ? "Live sync needs file access. Turn it on below." : "Couldn't find Slay the Spire 2's save folder on this computer."; renderLive(); return; }
  LIVE.on = true; S.ui.live = true; LIVE.path = found.path; LIVE.histDir = found.hist; LIVE.steamId = found.id; LIVE.mtime = 0;
  // remember finished runs that already exist, so only new ones get logged
  try { LIVE.seenRuns = new Set((await LIVE.fs.readdir(found.hist)).filter(e=>e.name.endsWith(".run")).map(e=>e.name)); } catch(e){ LIVE.seenRuns = new Set(); }
  clearInterval(LIVE.timer); clearInterval(LIVE.histTimer);
  LIVE.timer = setInterval(pollSave, 2000); LIVE.histTimer = setInterval(pollHistory, 6000);
  pollSave(); renderLive();
}
function stopLive(){ LIVE.on = false; S.ui.live = false; clearInterval(LIVE.timer); clearInterval(LIVE.histTimer); LIVE.status = "Live sync paused."; renderLive(); save(); }
let polling = false;
async function pollSave(){
  if (!LIVE.on || polling) return; polling = true;
  try {
    let st;
    try { st = await LIVE.fs.stat(LIVE.path); }
    catch(e){
      if (e.message.startsWith("ENOENT")){ LIVE.status = "No run in progress. Start one and the advisor follows it."; LIVE.mtime = 0; }
      else LIVE.status = `Can't read the save: ${e.message}`;
      renderLive(); return;
    }
    if (st.mtimeMs !== LIVE.mtime){
      const text = await LIVE.fs.readFile(LIVE.path, "utf8");
      if (importSave(text, "current_run.save", {live:true})){ LIVE.mtime = st.mtimeMs; LIVE.lastRead = Date.now(); }
    }
    LIVE.status = ""; renderLive();
  } catch(e){ LIVE.status = `Live sync hit a problem: ${e.message}`; renderLive(); }
  finally { polling = false; }
}
async function pollHistory(){
  if (!LIVE.on || !LIVE.histDir) return;
  try {
    const names = (await LIVE.fs.readdir(LIVE.histDir)).filter(e=>e.name.endsWith(".run")).map(e=>e.name);
    for (const n of names){
      if (LIVE.seenRuns.has(n)) continue;
      LIVE.seenRuns.add(n);
      const rec = runToRecord(parseSave(await LIVE.fs.readFile(`${LIVE.histDir}/${n}`,"utf8")));
      if (!rec) continue;
      if (!historyList().some(h=>h.date===rec.date)) await addHistory(rec);
      if (S.runs[rec.cls]?.seed===rec.seed) S.runs[rec.cls] = blankRun(rec.cls);
      toast(`Run logged: ${rec.result==="win"?"Win":"Loss"} with ${rec.clsLabel}, reached Act ${rec.act}.`);
      render();
    }
  } catch(e){}
}
function runToRecord(r){
  if (!r || !Array.isArray(r.players)) return null;
  const me = pickMe(r.players); const cls = strip(me.character).toLowerCase(); if (!CLASSES[cls]) return null;
  const R = {deck:{}, relics:[], strikes:0, defends:0, curses:0};
  for (const c of me.deck||[]){ const k = strip(c.id); if (/^STRIKE_/.test(k)) R.strikes++; else if (/^DEFEND_/.test(k)) R.defends++; else if (CURSES.has(k)) R.curses++; else { const x = SAVE_CARD[k]; if (x && !x.starter) R.deck[x.id] = (R.deck[x.id]||0)+1; } }
  for (const rl of me.relics||[]){ const x = SAVE_RELIC[strip(rl.id)]; if (x) R.relics.push(x.id); }
  const an = analyzeRun(R, cls);
  return {date:(r.start_time||0)*1000, seed:r.seed || r.rng?.seed || String(r.start_time||""), cls, clsLabel:CLASSES[cls].label, result: r.win?"win":"loss", act:(r.map_point_history||[]).length||1,
    asc:r.ascension||0, coop:r.players.length>1, engine: an.lead?ENGINES[cls][an.lead][0]:"Undecided",
    cards:Object.keys(R.deck).map(id=>BY[id]?.name).filter(Boolean), relics:R.relics.map(id=>BY[id]?.name).filter(Boolean), size:an.size, abandoned:!!r.was_abandoned};
}
async function importPastRuns(){
  if (!LIVE.histDir) return;
  const btn = $("importRuns"); btn.disabled = true;
  try {
    const names = (await LIVE.fs.readdir(LIVE.histDir)).filter(e=>e.name.endsWith(".run")).map(e=>e.name);
    const have = new Set(historyList().map(h=>h.date)); let added = 0, i = 0;
    for (const n of names){
      i++; btn.textContent = `Importing ${i}/${names.length}…`;
      try { const rec = runToRecord(parseSave(await LIVE.fs.readFile(`${LIVE.histDir}/${n}`,"utf8"))); if (rec && !rec.abandoned && !have.has(rec.date)){ await addHistory(rec); have.add(rec.date); added++; } } catch(e){}
    }
    toast(`Imported ${added} past run${added===1?"":"s"}.`); render();
  } finally { btn.disabled = false; btn.textContent = "Import past runs from the game"; }
}
async function enableLive(){
  try {
    const res = await LIVE.desktop.permissions.request(["full-access"]);
    LIVE.perm = res["full-access"];
    if (LIVE.perm==="granted") startLive(); else { LIVE.status = LIVE.perm==="denied" ? "File access was turned down. Use Permissions to turn it back on." : "File access isn't available for this app."; renderLive(); }
  } catch(e){ LIVE.status = `Couldn't ask for file access: ${e.message}`; renderLive(); }
}
let liveTick = null;
function renderLive(){
  const box = $("liveBox"); if (!box) return;
  if (EXE){ renderExeLive(); return; }
  if (!LIVE_ENABLED || !window.claude?.use){ box.hidden = true; $("importRuns").hidden = true; return; }
  const ago = LIVE.lastRead ? Math.max(0, Math.round((Date.now()-LIVE.lastRead)/1000)) : null;
  let html = "";
  if (LIVE.fs){
    if (LIVE.on) html = `<span class="livedot on" aria-hidden="true"></span><span><b>Live sync on</b> <span class="muted">${LIVE.status ? esc(LIVE.status) : ago==null ? "waiting for the game…" : `updated ${ago<5?"just now":ago<60?ago+"s ago":Math.round(ago/60)+"m ago"}${run().floor?` · floor ${run().floor}`:""}`}</span></span><button class="mini" type="button" id="livePause">Pause</button>`;
    else if (LIVE.perm==="denied") html = `<span class="livedot" aria-hidden="true"></span><span>${esc(LIVE.status||"File access is off, so live sync can't read the game.")}</span><button class="mini" type="button" id="livePerms">Permissions</button>`;
    else html = `<span class="livedot" aria-hidden="true"></span><span>${esc(LIVE.status||"Follow your run automatically while you play.")} <span class="muted small">The app only reads Slay the Spire 2's save folder.</span></span><button class="btn primary" type="button" id="liveOn">Turn on live sync</button>`;
  } else if (LIVE.install==="available"){
    html = `<span class="livedot" aria-hidden="true"></span><span>Install the advisor as a desktop app and it follows your run live, no file picking.</span><button class="btn primary" type="button" id="liveInstall">Install as app</button>`;
  } else if (LIVE.install==="installed"){
    html = `<span class="livedot" aria-hidden="true"></span><span class="muted">Live sync runs in the installed Spire Run Advisor app. Open it from your Start menu.</span>`;
  } else {
    html = `<span class="livedot" aria-hidden="true"></span><span class="muted">Live sync works in the desktop app: open this page in the Claude desktop app and choose Install as app.</span>`;
  }
  box.innerHTML = html;
  $("importRuns").hidden = !(LIVE.on && LIVE.histDir);
  clearTimeout(liveTick); if (LIVE.on) liveTick = setTimeout(renderLive, 5000);
}

// ================= SCREENSHOT READING =================
function editDist(a, b){
  if (Math.abs(a.length-b.length) > 3) return 99;
  // optimal string alignment: a swapped pair of letters counts as one typo
  const d = Array.from({length:a.length+1}, (_,i)=>{ const r = new Array(b.length+1).fill(0); r[0] = i; return r; });
  for (let j=0; j<=b.length; j++) d[0][j] = j;
  for (let i=1; i<=a.length; i++) for (let j=1; j<=b.length; j++){
    d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    if (i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1]) d[i][j] = Math.min(d[i][j], d[i-2][j-2]+1);
  }
  return d[a.length][b.length];
}
const otherCards = () => Object.keys(CARDS).filter(c=>c!==S.cls).flatMap(c=>CARDS[c]);
function poolFor(kind){
  const cards = [...CARDS[S.cls], ...COLORLESS], relics = RELICS, pots = POTIONS;
  return kind==="relic" ? relics : kind==="potion" ? pots : kind==="card" ? cards : [...cards, ...relics, ...pots];
}
function matchName(n, kind){
  if (!n) return null; const k = String(n).toLowerCase().replace(/\+$/,"").trim(), ka = k.replace(/[^a-z]/g,"");
  if (!ka) return null;
  // a card is only ever matched to a card (Fear is not Pear); other characters' cards come up with Prismatic Gem and the like
  for (const pool of kind==="card" ? [poolFor("card"), otherCards()] : kind ? [poolFor(kind)] : [poolFor()]){
    const hit = pool.find(x=>x.name.toLowerCase()===k) || pool.find(x=>x.name.toLowerCase().replace(/[^a-z]/g,"")===ka);
    if (hit) return hit;
    let best = null, bd = 99;
    for (const x of pool){ const d = editDist(ka, x.name.toLowerCase().replace(/[^a-z]/g,"")); if (d < bd){ bd = d; best = x; } }
    if (best && bd <= Math.max(1, Math.floor(ka.length*0.18))) return best;
  }
  return null;
}
const SHOT = {busy:false, ctl:null, t0:0, timer:null, msg:"", err:false};
function shotStatus(msg, err){
  if (msg && typeof GL!=="undefined" && GL.applying) return; // the game link updates quietly
  SHOT.msg = msg||""; SHOT.err = !!err;
  if (OVERLAY && typeof renderOverlayBar==="function") setTimeout(renderOverlayBar, 0); // the overlay shows reading progress in its bar
  for (const el of [$("shotStatus"), ...document.querySelectorAll("[data-shotstat]")]){
    el.hidden = !SHOT.msg; el.textContent = SHOT.msg; el.classList.toggle("neg", SHOT.err);
  }
  document.querySelectorAll("[data-shot]").forEach(btn=>{ btn.disabled = SHOT.busy; });
  document.querySelectorAll("[data-shotcancel]").forEach(btn=>{ btn.hidden = !SHOT.busy; });
  document.body.classList.toggle("reading", SHOT.busy);
}
async function readShot(blob){
  if (SHOT.busy){ toast("Still reading the last screenshot"); return; }
  if (!P.sample && EXE){ shotStatus("Screenshot reading is off. Set it up (top right): Claude Code on this PC, or an API key.", true); $("exePanel").hidden = false; renderExe(); return; }
  if (!P.sample){ shotStatus("Screenshot reading only works when the advisor is open inside Claude, or in the .exe with an API key. Add the items by hand below for now.", true); return; }
  if (!P.imgOK){ shotStatus("This Claude view can't send images. Open the advisor in the Claude desktop app or on claude.ai and try again.", true); return; }
  if (!blob || (blob.type && !blob.type.startsWith("image/"))){ shotStatus("That file isn't an image. Pick a PNG or JPG screenshot.", true); return; }
  SHOT.busy = true; SHOT.t0 = Date.now(); SHOT.ctl = new AbortController();
  const tick = () => shotStatus(`Reading your screenshot… ${Math.round((Date.now()-SHOT.t0)/1000)}s`);
  tick(); clearInterval(SHOT.timer); SHOT.timer = setInterval(tick, 1000);
  const anyColor = run().relics.some(id=>/other colou?rs|other characters|another character/i.test(BY[id]?.text||""));
  const names = [...visibleCards(CARDS[S.cls]), ...visibleCards(COLORLESS), ...(anyColor ? otherCards() : [])].map(c=>c.name).join(", ");
  const relics = RELICS.filter(r=>r.pool==="shared"||r.pool===S.cls||r.pool==="ancient").map(r=>r.name).join(", ");
  const pots = POTIONS.map(p=>p.name).join(", ");
  const evs = EVENTS.map(e=>e.name).join(", ");
  const wantCombat = !!S.ui.combatTips;
  const ca = wantCombat ? analyze() : null, R0 = run();
  const combatAsk = wantCombat ? `
If the screen is a fight ("combat") and it's the player's turn, also fill "combat" with a plan for THIS turn: read the hand (card names, costs, upgraded), the energy left, every enemy's HP, Block and intent (with damage), the player's HP and Block, and any potions in the top bar. Give "plan": the cards to play in order (and potions only if they're worth it now), each as a short instruction with its target, ending with "End turn"; "why": one or two sentences; "danger": the damage the player takes after this plan if it's still a lot, else null. Play to win the fight with the least HP lost; take a free kill or a big Block when it matters. Rules: Block only matters against damage coming this turn. If no enemy intends to attack (buffing, debuffing, adding cards, sleeping), don't spend energy on Block: deal damage, play Powers or set up instead, and Weak is worth little. Work out the incoming damage first and Block only that much. Discard a card only when the discard itself does something (a Sly card, a discard payoff such as Tactician or Reflex, or a card that's useless this turn); never throw away a playable attack you could use. Spend all your energy if anything useful can be played. The player's deck: ${R0.strikes} Strikes, ${R0.defends} Defends, ${Object.entries(R0.deck).map(([id,n])=>(BY[id]?.name||id)+(n>1?" x"+n:"")).join(", ")||"no other cards"}; relics: ${R0.relics.map(id=>BY[id]?.name).filter(Boolean).join(", ")||"starter"}; build: ${ca.lead?ENGINES[S.cls][ca.lead][0]:"undecided"}.${S.coop?" It's a co-op fight: teammates fight the same enemies, so focus the enemy that threatens the party most.":""}` : "";
  const prompt = `You are reading a screenshot from Slay the Spire 2 for a ${CLASSES[S.cls].label} player.
Identify which screen it is and every card, relic or potion being offered. Prefer exact names from these lists; if an item isn't in them, give its name exactly as shown:
CARDS: ${names}
RELICS: ${relics}
POTIONS: ${pots}
KNOWN EVENTS (the event name may also be one that isn't listed): ${evs}
Rules: a "+" after a name (or a green name) means the card is upgraded: give the name without the "+" and set "upgraded": true.
For a shop (the Merchant): list EVERY item for sale, usually 7 cards (5 class cards and 2 Colorless), 3 relics and 3 potions, each with the Gold price printed under it (a sale price if one is shown), plus the Card Removal price. Leave out sold-out slots.
For every relic and potion, also give "box": its icon's position as [left, top, right, bottom] on Image 1 (the whole screen), each from 0 to 1000 (0,0 = top-left corner, 1000,1000 = bottom-right), drawn tight around the icon only (not the price).
Cards show their name on the card. Relics and potions are shown only as icons: set "sure": true only when the name is printed on screen (for example in a tooltip). If you only recognize the icon, give your best guess with "sure": false. If you can't tell at all, use "" as the name. Always describe a relic or potion icon in a few words in "icon" (colors, shape).
Include the player's Gold and HP (current/max) if visible in the top bar. For an event (a story screen with dialogue options), give its title and every option's title and effect text, and mark options that are greyed out as locked; items can be empty.
Screens: "card_reward" = pick 1 of a few new cards after a fight. "rewards" = the list of rewards after a fight (Gold, potions, relics): list the relics and potions as items. "relic_choice" = pick one of several relics (boss relic, Ancient-like choice not from an Ancient). "treasure" = a treasure room chest: if it is open, list every relic in or above it as items; if it is still closed, items stay empty. "ancient" = an Ancient (Neow and others) offering relics or blessings. "card_select" = a grid of the player's own cards with an instruction such as "Choose a card to Remove / Upgrade / Transform / Enchant / Copy": fill "select" with the instruction, its purpose, the enchantment's name if it names one, and every card shown (name and whether it's upgraded); items stay empty. "rest" = a rest site with options such as Rest and Smith. "map" = the map. "combat" = a fight in progress.${combatAsk}
Reply with JSON only: {"combat":{"plan":[string],"why":string,"danger":string|null}|null,"screen":"card_reward"|"shop"|"rewards"|"relic_choice"|"treasure"|"ancient"|"event"|"card_select"|"rest"|"map"|"combat"|"other","items":[{"name":string,"kind":"card"|"relic"|"potion","upgraded":boolean,"price":number|null,"sure":boolean,"icon":string,"box":[number,number,number,number]|null}],"gold":number|null,"hp":[number,number]|null,"removal_price":number|null,"event":{"name":string,"options":[{"title":string,"text":string,"locked":boolean}]}|null,"select":{"title":string,"purpose":"remove"|"upgrade"|"transform"|"enchant"|"copy"|"other","enchant":string|null,"cards":[{"name":string,"upgraded":boolean}]}|null}`;
  let imgs = [blob], res = null, lastErr = null;
  try { imgs = P.sample?.ocr ? [blob] : await shotImages(blob, P.imgMax||1); } // Windows reads the full-size picture best
  catch(e){ if (P.imgTypes && blob.type && !P.imgTypes.includes(blob.type)) lastErr = {code:"image_type"}; }
  const tileNote = imgs.length>1 ? `\nImage 1 is the whole screen. Images 2-${imgs.length} are zoomed-in ${imgs.length===5?"quarters (top-left, top-right, bottom-left, bottom-right)":"halves (left, right)"} of the same screen with a little overlap: read names and prices from the zoomed images, and list each item only once.` : "";
  const fullPrompt = prompt + tileNote;
  if (!lastErr){
    try { res = await P.sample.json(fullPrompt, {images:imgs, modelTier:"default", signal:SHOT.ctl.signal}); }
    catch(e){
      lastErr = e;
      if (["invalid_json","upstream_error","empty_completion"].includes(e?.code)){
        try { const r = await P.sample(fullPrompt, {images:imgs, modelTier:"default", signal:SHOT.ctl.signal, cache:false}); res = parseLooseJSON(r?.text); lastErr = res ? null : {code:"parse"}; }
        catch(e2){ lastErr = e2; }
      }
    }
  }
  if (res && EXE){ try { shotStatus("Checking the relic and potion icons…"); await refineIcons(res, blob);
    if (res.ocr){ // text reading can't tell a relic from a potion: try the potions for the icons that didn't match a relic
      const left = res.items.filter(it=>it.kind==="relic" && !it.sure && !it.name); left.forEach(it=>it.kind="potion");
      if (left.length){ await refineIcons({...res, items:left}, blob); left.forEach(it=>{ if (!it.sure){ it.kind = "relic"; } }); } }
  } catch(e){ console.error(e); } }
  SHOT.busy = false; clearInterval(SHOT.timer);
  // an automatic card-reward read that came before the cards were on screen: look again
  if (res && EXE && EXL.readWhy==="reward" && !rwSettled() && !(res.screen==="card_reward" && res.items?.length)){
    EXL.rwTries = (EXL.rwTries||0) + 1;
    if (EXL.rwTries <= 2){ shotStatus("Waiting for the cards…"); setTimeout(()=>{ EXL.retryWhy = "reward"; exeCapture(); }, 1500); return; }
  }
  if (EXL.readWhy==="reward" && res?.screen==="card_reward") EXL.rwTries = 0;
  // at Neow the options appear after its opening line: if this read came too early, look again
  if (res && EXE && EXL.neow && res.screen!=="ancient" && !S.aOffers.length && (EXL.neowTries||0) < 2){
    EXL.neowTries = (EXL.neowTries||0) + 1; shotStatus("Waiting for Neow's offers…"); setTimeout(()=>{ if (EXL.neow && !S.aOffers.length) exeCapture(); }, 4000); return; }
  // a new act's Ancient: its offers come after its opening line, so look again if they weren't up yet
  if (res && EXE && EXL.readWhy==="ancient" && res.screen!=="ancient"){
    EXL.ancTries = (EXL.ancTries||0) + 1;
    if (EXL.ancTries <= 3){ shotStatus("Waiting for the Ancient's offers…"); setTimeout(()=>{ if (EXL.room==="Event"){ EXL.retryWhy = "ancient"; exeCapture(); } }, 3500); return; }
    EXL.ancTries = 0;
  }
  if (res?.screen==="ancient") EXL.ancTries = 0;
  // walking into a shop: if the wares weren't on screen yet (the Merchant still talking), look again
  if (res && EXE && EXL.shopAuto && EXL.room==="Merchant"){
    if (res.screen==="shop" && res.items?.length) EXL.shopAuto = false;
    else if ((EXL.shopTries||0) < 3){ EXL.shopTries = (EXL.shopTries||0) + 1; shotStatus("Waiting for the Merchant's wares…"); setTimeout(()=>{ if (EXL.shopAuto && EXL.room==="Merchant") exeCapture(); }, 4000); return; }
    else EXL.shopAuto = false;
  }
  // an automatic read on entering an event that didn't find the event (still talking, say): stay quiet
  if (res && EXL.readWhy==="event" && res.screen!=="event"){ shotStatus(""); return; }
  if (res && EXE) EXL.lastRead = {at: Date.now(), screen: res.screen, items: res.items, gold: res.gold, hp: res.hp, removal: res.removal_price, event: res.event, why: EXL.readWhy||"", engine: P.exe?.engine||"", cls: S.cls, ocr: res.ocr ? OCR.last : null};
  // a card reward read that finished after you'd already taken a card (or moved on): don't put the offers back
  if (res && ["card_reward","rewards"].includes(res.screen) && (Math.max(EXL.cardTookAt||0, EXL.voteAt||0) > SHOT.t0 - 1500 || (EXL.readWhy==="reward" && rwSettled()))){ shotStatus(""); render(); return; }
  if (res){ shotStatus(""); applyShot(res); return; }
  const c = lastErr?.code;
  shotStatus(c==="cancelled" ? "Stopped." : c==="rate_limited" ? (EXE && lastErr?.message ? lastErr.message : "Too many requests right now. Try again in a minute.")
    : c==="not_granted" ? (EXE ? (lastErr?.message || "Anthropic rejected your API key.") : "Claude wasn't allowed to read images here. Allow it when the advisor asks, then try again.")
    : c==="image_type" || c==="image_rejected" ? "Claude couldn't open that image. Take a PNG or JPG screenshot (Win+Shift+S, then paste here) and try again."
    : c==="images_unavailable" ? "This Claude view can't send images. Open the advisor in the Claude desktop app or on claude.ai."
    : c==="no_credit" ? "Your Anthropic account is out of credit. Add some under Billing at console.anthropic.com."
    : c==="no_key" ? "Screenshot reading is off. Set it up (top right): Claude Code on this PC, or an API key."
    : c==="parse" || c==="invalid_json" ? "Read the screenshot but couldn't make sense of it. Try again, or add the items by hand."
    : `Couldn't read that screenshot${lastErr?.message?` (${String(lastErr.message).slice(0,80)})`:""}. Try again, or add the items by hand.`, c!=="cancelled");
}
function parseLooseJSON(t){ if (!t) return null; const m = String(t).match(/\{[\s\S]*\}/); if (!m) return null; try { return JSON.parse(m[0]); } catch(e){ return null; } }
// Big screenshots (e.g. 2560px) can fail; scale to 1568px max and re-encode as JPEG
async function decodeImage(blob){
  try { return await createImageBitmap(blob); } catch(e){}
  const url = URL.createObjectURL(blob);
  try { const im = new Image(); im.src = url; await im.decode(); return im; } finally { setTimeout(()=>URL.revokeObjectURL(url), 1000); }
}
// The whole screen plus zoomed-in quarters, so small card names and prices stay readable
async function shotImages(blob, max){
  const full = await shrinkImage(blob);
  if (max < 3) return [full];
  let bmp; try { bmp = await decodeImage(blob); } catch(e){ return [full]; }
  const W = bmp.width, H = bmp.height;
  if (Math.max(W,H) < 1700) return [full];
  const tiles = [], ov = 0.08, rows = max >= 5 ? 2 : 1, cols = 2;
  for (let r=0; r<rows; r++) for (let c=0; c<cols; c++){
    const tw = W/cols*(1+ov), th = H/rows*(rows>1?1+ov:1);
    const x = Math.max(0, Math.min(W-tw, c*W/cols - (c?W/cols*ov:0))), y = Math.max(0, Math.min(H-th, r*H/rows - (r?H/rows*ov:0)));
    const k = Math.min(1, 1568/Math.max(tw,th));
    const cv = document.createElement("canvas"); cv.width = Math.round(tw*k); cv.height = Math.round(th*k);
    cv.getContext("2d").drawImage(bmp, x, y, tw, th, 0, 0, cv.width, cv.height);
    tiles.push(await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error("encode")), "image/jpeg", 0.9)));
  }
  return [full, ...tiles];
}
async function shrinkImage(blob){
  const bmp = await decodeImage(blob);
  const max = 1568, k = Math.min(1, max/Math.max(bmp.width, bmp.height));
  if (k===1 && blob.size < 1.5e6 && /^image\/(png|jpeg|webp)$/.test(blob.type)) return blob;
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width*k); c.height = Math.round(bmp.height*k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error("encode")), "image/jpeg", 0.88));
}
function applyShot(res){
  const status = $("shotStatus"), R = run();
  const kindOf = k => ["card","relic","potion"].includes(k) ? k : null;
  const raw = (res?.items||[]).map(it=>{ const kind = kindOf(it.kind); let x = matchName(it.name, kind);
    if (!x && (kind==="card" || !kind) && it.icon) x = cardFromText(String(it.icon)) || null; // "3-cost Skill: Apply 9 Poison to ALL enemies" -> Outbreak
    return {name:String(it.name||"").trim().replace(/\+$/,""), kind: kind || (x?.relic?"relic":x?.potion?"potion":x?"card":null), x, sure: it.sure!==false || kind==="card" || !kind, icon:String(it.icon||"").slice(0,90), price:it.price, upg: !!it.upgraded || /\+\s*$/.test(it.name||""), thumb: it.iconThumb, desc: it.iconDesc, guesses: it.iconGuesses}; });
  const found = raw.filter(i=>i.x && i.sure), missed = raw.filter(i=>!i.x && i.name).map(i=>i.name);
  if (typeof res?.gold==="number") R.gold = Math.max(0, Math.round(res.gold));
  if (Array.isArray(res?.hp) && res.hp[1]>0 && res.hp[0]>=0 && res.hp[0]<=res.hp[1] && res.hp[1]<999){ R.hp = Math.round(res.hp[0]); R.maxhp = Math.round(res.hp[1]); }
  if (res?.screen==="event" && (res.event?.name || res.event?.options?.length)){
    const nm = String(res.event.name||"Unknown event").slice(0,60);
    const known = typeof eventFor==="function" ? eventFor(nm) : null;
    R.evNow = {name: known?.name || nm, opts:(res.event.options||[]).slice(0,6).map(o=>({t:String(o.title||"").slice(0,60), e:String(o.text||"").slice(0,220), locked:!!o.locked})).filter(o=>o.t), src:"shot"};
    S.view = "advisor"; S.ui.mtab = "advice";
    render(); shotStatus(known ? `Found ${known.name}. Picks are ranked above.` : `Found ${nm}. It isn't in my event notes${P.sample?", so ask Claude above":""}.`); return;
  }
  if (res?.screen==="card_select" && res.select?.cards?.length){
    const sel = res.select, cards = [];
    for (const c of sel.cards.slice(0, 60)){
      const nm = String(c.name||"").trim().replace(/\+$/,""), lk = nm.toLowerCase();
      const key = /^strike/.test(lk) ? "strike" : /^defend/.test(lk) ? "defend" : CURSES.has(keyOf(nm)) ? "curse" : matchName(nm, "card")?.id;
      if (key && !cards.some(x=>x.key===key)) cards.push({key, name: key==="strike"?"Strike":key==="defend"?"Defend":key==="curse"?nm:(BY[key]?.name||nm), upg: !!c.upgraded || /\+\s*$/.test(c.name||"")});
    }
    const purpose = ["remove","upgrade","transform","enchant","copy"].includes(sel.purpose) ? sel.purpose : "other";
    R.pickNow = {purpose, title:String(sel.title||"").slice(0,80), enchant: sel.enchant ? String(sel.enchant).slice(0,40) : null, cards, at: R.map?.visited?.length ?? null};
    S.view = "advisor"; S.ui.mtab = "advice"; render();
    shotStatus(cards.length ? `Found ${cards.length} card${cards.length===1?"":"s"} to choose from. The pick is above.` : "Couldn't match those cards to your deck.", !cards.length); return;
  }
  if (res?.screen==="rest"){ S.view = "advisor"; S.ui.mtab = "advice"; render(); shotStatus(""); return; } // the rest-site box shows the advice
  if (res?.screen==="combat" && Array.isArray(res.combat?.plan) && res.combat.plan.length){
    R.combatNow = {plan: res.combat.plan.slice(0,10).map(x=>String(x).slice(0,120)), why: String(res.combat.why||"").slice(0,300), danger: res.combat.danger ? String(res.combat.danger).slice(0,120) : "", at: Date.now(), enc: EXL.enc||""};
    shotStatus(""); render(); return;
  }
  if (res?.screen==="combat" && res.combatNote){ run().combatNow = null; shotStatus(res.combatNote, false); render(); return; }
  if (res?.screen==="map" || res?.screen==="combat"){ shotStatus(res.screen==="map" ? "That's the map: the Route tab plans it from your save." : "That's a fight. Read the screen again on the reward, shop, event or card pick that comes next.", false); return; }
  if (res?.screen==="shop" || (!["card_reward","rewards","relic_choice","treasure"].includes(res?.screen) && raw.some(i=>typeof i.price==="number" && i.price>0))){
    snap();
    const roomKey = `${R.act}:${R.map?.visited?.length ?? "?"}`;
    const merge = R.shop.items.length && R.shop.room===roomKey && Date.now()-(R.shop.readAt||0) < 30*60*1000;
    const fresh = found.filter(f=>!f.x.starter).map(f=>({id:f.x.id, price: Math.max(0, Math.round(f.price||0)), upg:(f.upg && !f.x.relic && !f.x.potion)||undefined}));
    if (merge){ for (const f of fresh){ const have = R.shop.items.find(i=>i.id===f.id); if (have){ if (f.price) have.price = f.price; } else if (R.shop.items.length<SHOP_MAX && !(R.shop.bought||[]).includes(f.id)) R.shop.items.push(f); } }
    else { R.shop.items = fresh.slice(0,SHOP_MAX); R.shop.bought = []; }
    R.shop.room = roomKey; R.shop.readAt = Date.now(); R.shop.fake = !!res.fake; R.shop.atSave = lastSave ? (lastSave.visited_map_coords||[]).length : null;
    // relics and potions it couldn't name for sure: you pick them from a list
    // on a second read of the same shop, an icon you already named (same kind of item, same price) isn't asked again
    const named = merge ? R.shop.items.filter(s=>BY[s.id]?.relic || BY[s.id]?.potion) : [];
    const known = i => named.some(s=>Math.abs((s.price||0)-(i.price||0))<=1 && (i.kind==="potion" ? BY[s.id]?.potion : i.kind==="relic" ? BY[s.id]?.relic : false));
    R.shop.unknown = raw.filter(i=>!(i.x && i.sure) && i.kind && (i.price||i.name||i.icon) && !(i.x && R.shop.items.some(s=>s.id===i.x.id)) && !known(i)).slice(0, SHOP_MAX-R.shop.items.length)
      .map(i=>({kind:i.kind, price: Math.max(0, Math.round(i.price||0)), icon:i.icon, guess: i.x?.id || null, read: i.x ? "" : i.name, upg: i.upg||undefined, thumb: i.thumb, desc: i.desc, guesses: (i.guesses||[]).filter(id=>id!==i.x?.id && !R.shop.items.some(s=>s.id===id)).slice(0,3)}))
      .map(u=>shopHintGuesses(u, R));
    const nUnk = R.shop.unknown.length;
    if (typeof res.removal_price==="number"){ R.shop.removal = Math.max(0, Math.round(res.removal_price)); R.shop.removalAt = R.map?.visited?.length ?? null; }
    R.shop.missed = [];
    unexample(); S.view = "shop";
    const noPrice = R.shop.items.filter(i=>!i.price).length;
    render();
    const any = found.length + nUnk;
    shotStatus(any ? `${merge?"Added to the list you had. ":""}Found ${found.length} item${found.length===1?"":"s"}${typeof res.removal_price==="number"?" and the removal price":""}${typeof res.gold==="number"?`, and your ${R.gold} Gold`:""}. ${noPrice?`Type the ${noPrice===1?"price":noPrice+" prices"} it missed. `:""}Check the prices.` : "Didn't find any items in that screenshot. Make sure the whole shop is in view, or add them by hand.", !any);
    toast(any ? `Read the shop: ${any} items` : "No shop items found", any>0);
    return;
  } else if (res?.screen==="treasure" && !found.some(f=>f.x.relic)){
    shotStatus("The chest is still closed. Open it, then press Read screen (Ctrl+Shift+X).", false); return;
  } else if (res?.screen==="ancient"){
    // option titles are the relic names, so also match those (the icons alone can miss one)
    const ids = found.filter(f=>f.x.relic).map(f=>f.x.id);
    for (const o of res.event?.options||[]){ const x = RELICS.find(r=>r.name.toLowerCase()===String(o.title||"").trim().toLowerCase()); if (x && !ids.includes(x.id)) ids.push(x.id); }
    for (const i of raw){ const x = i.name && RELICS.find(r=>r.name.toLowerCase()===String(i.name).trim().toLowerCase()); if (x && !ids.includes(x.id)) ids.push(x.id); }
    S.aOffers = ids.slice(0,4);
    const nm = res.event?.name && !/^(neow|ancient)$/i.test(res.event.name) ? res.event.name : (R.floor ? "Ancient" : "Neow");
    R.evNow = {ancient:true, name: R.evNow?.ancient ? R.evNow.name : nm, shot:true};
    if (!OVERLAY) S.view = "advisor";
    render();
    const ranked = S.aOffers.map(id=>BY[id]).filter(Boolean).map(c=>({c,...scoreRelic(c,analyze())})).sort((x,y)=>y.s-x.s);
    shotStatus(ranked.length ? `Take ${ranked[0].c.name}${ranked[1]?` (over ${ranked.slice(1).map(x=>x.c.name).join(", ")})`:""}.` : "Couldn't name the relics. Pick them by hand.", !ranked.length); return;
  } else {
    R.offers = found.filter(f=>!(f.x.relic && R.relics.includes(f.x.id))).map(f=>f.x.id).slice(0,6); R.offerUpg = {}; // (never advise a relic you already have) for (const f of found.slice(0,6)) if (f.upg && f.x.utext) R.offerUpg[f.x.id] = true; unexample(); S.view = "advisor";
    // a chest: notice when the relic lands in your top bar (the game only saves it at the next room)
    { const rel = R.offers.filter(id=>BY[id]?.relic); if (rel.length && EXE && EXL.room==="Treasure" && typeof watchRelicBar==="function") watchRelicBar("Treasure", rel); }
    render(); shotStatus(found.length ? `Found ${found.map(f=>f.x.name).join(", ")}.` : "Didn't find any offers on that screen.", !found.length); return;
  }
  render();
}

// ================= EVENTS =================
function unexample(){ run().example = false; }
document.addEventListener("click", e=>{
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset, R = run();
  if (d.cls){ S.cls = d.cls; query=""; $("search").value=""; render(); return; }
  if (d.view==="ref"){ S.view = S.ui.refView || "tiers"; render(); return; }
  if (d.why!=null){ S.ui.why = !S.ui.why; render(); return; }
  if (b.id==="moreBtn" || b.id==="rbCls"){ const m = $("moreMenu"), open = m.hidden; m.hidden = !open; $("moreBtn").setAttribute("aria-expanded", open); return; }
  if (b.id==="libBtn"){ if (innerWidth<=680){ S.ui.mtab = "lib"; render(); } else { document.documentElement.classList.add("libopen"); setTimeout(()=>$("search").focus(), 0); } return; }
  if (b.id==="libClose"){ document.documentElement.classList.remove("libopen"); if (innerWidth<=680){ S.ui.mtab = "advice"; render(); } return; }
  if (d.view){ S.view = d.view; render(); if (innerWidth<=680) window.scrollTo({top:0}); b.scrollIntoView({inline:"center",block:"nearest"}); return; }
  if (d.pool){ pool = d.pool; S.ui.pool = pool; query=""; $("search").value=""; document.querySelectorAll("[data-pool]").forEach(x=>x.setAttribute("aria-pressed", x===b)); renderLib(); return; }
  if (d.t){ tierType = d.t; renderTiers(); return; }
  if (d.evact){ evAct = d.evact; render(); return; }
  if (d.event){ openEvent = openEvent===d.event ? null : d.event; render(); return; }
  if (d.evgrp){ evGrpOpen = evGrpOpen===d.evgrp ? null : d.evgrp; render(); return; }
  if (d.have){ unexample(); const x = BY[d.have];
    if (x.relic){ const adding = !R.relics.includes(x.id); R.relics = adding ? [...R.relics, x.id] : R.relics.filter(r=>r!==x.id); if (adding && typeof startPend==="function") startPend(x.name); }
    else R.deck[x.id] = (R.deck[x.id]||0)+1;
    render(); return; }
  if (d.offer){ unexample(); const id = d.offer;
    if (R.offers.includes(id)){ R.offers = R.offers.filter(o=>o!==id); if (R.offerUpg) delete R.offerUpg[id]; }
    else { if (R.offers.length>=6){ toast("Up to 6 offers at once"); return; } R.offers.push(id); }
    render(); return; }
  if (d.aoffer){ const id = d.aoffer;
    if (S.aOffers.includes(id)) S.aOffers = S.aOffers.filter(o=>o!==id);
    else { if (S.aOffers.length>=4){ toast("Up to 4 Ancient offers"); return; } S.aOffers.push(id); }
    render(); return; }
  if (d.mtab){ S.ui.mtab = d.mtab; render(); window.scrollTo({top:0}); return; }
  if (d.sort){ S.ui.sort = d.sort; render(); return; }
  if (d.upbasic){ const f = d.upbasic==="S" ? ["upS","strikes"] : ["upD","defends"]; R[f[0]] = ((R[f[0]]||0)+1) % ((R[f[1]]||0)+1); render(); return; }
  if (d.upg){ const n = R.deck[d.upg]||0; R.upg[d.upg] = ((R.upg[d.upg]||0)+1) % (n+1); if (!R.upg[d.upg]) delete R.upg[d.upg]; render(); return; }
  if (d.didup){ snap(); const c = BY[d.didup]; R.upg[d.didup] = (R.upg[d.didup]||0)+1; toast(`Marked ${c?.name} upgraded`, true); render(); return; }
  if (d.didrm){ snap(); const name = ({curse:"a curse",strike:"a Strike",defend:"a Defend"})[d.didrm] || BY[d.didrm]?.name; applyRemoval(d.didrm); toast(`Removed ${name}`, true); render(); return; }
  if (d.hdel){ deleteHistory(+d.hdel); return; }
  if (b.id==="buyPlan" && lastPlan){ snap(); for (const it of lastPlan.set){ if (it.id==="REMOVE"){ const top = removalCandidates(analyze())[0]; if (top){ applyRemoval(top.key); logPick(`Removed ${top.n} at the shop`); } R.shop.removal = 0; continue; }
      const x = BY[it.id]; if (!x) continue; if (x.relic){ if (!R.relics.includes(x.id)) R.relics.push(x.id); if (typeof startPend==="function") startPend(x.name); } else if (x.potion) R.potions = Math.min(5, R.potions+1); else { R.deck[x.id] = (R.deck[x.id]||0)+1; if (it.upg) R.upg[x.id] = Math.min(R.deck[x.id], (R.upg[x.id]||0)+1); }
      const i = R.shop.items.findIndex(z=>z.id===it.id); if (i>=0) R.shop.items.splice(i,1); }
    R.gold -= lastPlan.cost; if (hasRelic("Maw Bank") && lastPlan.cost>0) R.mawActive = false; logPick(`Bought ${lastPlan.set.map(z=>z.label).join(", ")}`); toast("Purchases added to your run", true); render(); return; }
  if (b.id==="toastUndo"){ undo(); return; }
  if (d.took){ snap(); unexample(); const x = BY[d.took];
    if (x.relic){ if (!R.relics.includes(x.id)) R.relics.push(x.id); } else if (x.potion){ R.potions = Math.min(5, R.potions+1); } else R.deck[x.id] = (R.deck[x.id]||0)+1;
    const wasUpg = d.src!=="a" && R.offerUpg?.[x.id] && !x.relic && !x.potion;
    if (wasUpg) R.upg[x.id] = Math.min(R.deck[x.id], (R.upg[x.id]||0)+1);
    if (d.src==="a"){ S.aOffers = []; if (R.evNow?.ancient) R.evNow = null; } else { R.offers = []; R.offerUpg = {}; }
    logPick(`Took ${x.name}${wasUpg?"+":""}`);
    if (x.relic && typeof startPend==="function") startPend(x.name);
    const er = x.relic && typeof ENCH_RELICS!=="undefined" && ENCH_RELICS[x.name] ? enchantValue(`${ENCH_RELICS[x.name][0].replace(/ /g,"_")}/${ENCH_RELICS[x.name][1]}/${ENCH_RELICS[x.name][2]}/${ENCH_RELICS[x.name][3]}`, analyze()) : null;
    toast(er?.list.length ? `Added ${x.name}. Enchant ${er.list.slice(0,er.n).map(t=>t.name).join(", ")}` : `Added ${x.name}`, true); render(); return; }
  if (d.offupg){ R.offerUpg ||= {}; if (R.offerUpg[d.offupg]) delete R.offerUpg[d.offupg]; else R.offerUpg[d.offupg] = true; render(); return; }
  if (d.chose){ const ev = EVENTS.find(e=>e.name===d.chose), ch = ev?.choices[+d.ci]; if (ch){ snap(); applyChoice(ev, ch); openEvent = null; evGrpOpen = null; if (R.evNow){ R.evNow = null; if (R.map && typeof curNode==="function") R.roomDone = curNode(R.map); } render(); } return; }
  if (b.id==="bossBtn"){ bossBeaten(); return; }
  if (d.loadsave!=null){ $("saveFile").click(); return; }
  if (b.id==="switchPlayer"){ switchSavePlayer(); return; }
  if (b.id==="liveOn"){ enableLive(); return; }
  if (b.id==="livePause"){ stopLive(); return; }
  if (b.id==="livePerms"){ LIVE.desktop?.permissions.manage().then(async()=>{ LIVE.perm = await LIVE.desktop.permissions.state("full-access"); if (LIVE.perm==="granted") startLive(); else renderLive(); }).catch(()=>{}); return; }
  if (b.id==="liveInstall"){ LIVE.desktop?.install.request().then(r=>{ LIVE.install = r==="installed"?"installed":LIVE.install; renderLive(); }).catch(()=>{}); return; }
  if (b.id==="importRuns"){ importPastRuns(); return; }
  if (b.id==="saveHelp"){ $("saveHelpBox").hidden = !$("saveHelpBox").hidden; return; }
  if (b.id==="skipTile"){ $("clearOffers").click(); return; }
  if (d.inc){ R.deck[d.inc]++; render(); return; }
  if (d.dec){ applyRemoval(d.dec); render(); return; }
  if (d.rmrelic){ snap(); const nm = BY[d.rmrelic]?.name; R.relics = R.relics.filter(r=>r!==d.rmrelic); hideTip(); render(); toast(`Removed ${nm}`, true); return; }
  if (d.mcard!=null){ const m = S.team[+d.mcard]; m.cards = m.cards.includes(d.card) ? m.cards.filter(c=>c!==d.card) : [...m.cards, d.card]; render(); return; }
  if (d.shopadd){ if (R.shop.items.length>=SHOP_MAX){ toast(`Up to ${SHOP_MAX} shop items`); return; } R.shop.items.push({id:d.shopadd, price:0}); shopQuery=""; $("sSearch").value=""; render(); setTimeout(()=>{ const ins=document.querySelectorAll("[data-sprice]"); ins[ins.length-1]?.focus(); }, 0); return; }
  if (d.sdel!=null){ R.shop.items.splice(+d.sdel,1); render(); return; }
  if (d.supg!=null){ const it = R.shop.items[+d.supg]; if (it){ it.upg = !it.upg || undefined; render(); } return; }
  if (d.sguess!=null){ const u = R.shop.unknown?.[+d.sguess], id = d.gid || u?.guess; if (u && id && typeof learnIcon==="function") learnIcon(id, u.desc); if (u && id){ R.shop.items.push({id, price:u.price, upg:(u.kind==="card"&&u.upg)||undefined}); R.shop.unknown.splice(+d.sguess,1); render(); } return; }
  if (d.sbuy!=null){ snap(); shopBuy(+d.sbuy); return; }
  if (d.srem!=null){ const k = $("sRemPick")?.value; if (!k) return; snap();
    const nm = typeof deckKeys==="function" ? (deckKeys().find(x=>x.key===k)?.name || k) : k;
    applyRemoval(k); R.gold = Math.max(0, R.gold - R.shop.removal); if (hasRelic("Maw Bank")) R.mawActive = false; logPick(`Removed ${nm} at the shop (${R.shop.removal} Gold)`); R.shop.removal = 0;
    toast(`Removed ${nm}`, true); render(); return; }
  if (d.sunk!=null){ R.shop.unknown?.splice(+d.sunk,1); render(); return; }
  if (d.shot!=null){ if (!P.sample || !P.imgOK){ readShot(null); return; } if (EXE && OVERLAY){ exeCapture(); return; } $("shotFile").click(); return; }
  if (b.id==="exeSetupBtn" || d.exesetup!=null){ $("exePanel").hidden = b.id==="exeSetupBtn" ? !$("exePanel").hidden : false; renderExe(); return; }
  if (b.id==="exeSave"){ const k = $("exeKey").value.trim(); if (!k){ $("exeMsg").textContent = "Paste your key first."; return; }
    b.disabled = true; $("exeMsg").textContent = "Checking the key with Anthropic…";
    exeApi("/api/key", {apiKey:k}).then(()=>{ $("exeKey").value = ""; $("exeMsg").textContent = "Saved. Screenshot reading is on."; return exeRefresh(); })
      .catch(e=>{ $("exeMsg").textContent = e.message || "Couldn't save that key."; }).finally(()=>{ b.disabled = false; }); return; }
  if (d.madd!=null){ S.team.push({cls:"ironclad", cards:[]}); render(); return; }
  if (d.mdel!=null){ S.team.splice(+d.mdel,1); render(); return; }
  if (b.id==="relayNew"){ relaySet("new"); return; }
  if (b.id==="relayJoin"){ const v = ($("relayCode")?.value||"").trim(); if (v) relaySet(v); else $("relayCode")?.focus(); return; }
  if (b.id==="relayLeave"){ relaySet(""); return; }
  if (b.id==="relayCopy"){ navigator.clipboard.writeText(EXL.relay?.code||"").then(()=>toast("Code copied"), ()=>toast("Couldn't copy")); return; }
  if (b.id==="shareRunBtn"){ $("moreMenu").hidden = true; shareRun(); return; }
  if (b.id==="statusBtn"){ $("moreMenu").hidden = true; $("statusPanel").hidden = false; $("statusMsg").textContent = ""; renderStatus(); $("statusPanel").scrollIntoView({block:"nearest"}); return; }
  if (b.id==="statusClose"){ $("statusPanel").hidden = true; $("capPreview").hidden = true; return; }
  if (b.id==="statusRefresh"){ renderStatus(); return; }
  if (b.id==="forgetIcons"){ forgetIcons(); renderStatus(); toast("Forgot the icons you taught it"); return; }
  if (b.id==="capTest"){ b.disabled = true; $("statusMsg").textContent = "Capturing the screen…";
    exeApi("/api/capturetest", {}).then(j=>{ if (j.preview){ $("capPreview").src = j.preview; $("capPreview").hidden = false; }
      $("statusMsg").textContent = j.ok ? `Captured ${j.w}×${j.h}. This is what Claude would read.` : j.blank ? `Captured ${j.w}×${j.h}, but it's black. Set the game to Borderless or Windowed.` : (j.message || "Couldn't capture the screen."); })
      .catch(e=>{ $("statusMsg").textContent = e.message; }).finally(()=>{ b.disabled = false; }); return; }
  if (b.id==="statusCC"){ b.disabled = true; $("statusMsg").textContent = "Asking Claude Code to read a test image (10-30 seconds)…";
    exeApi("/api/cctest", {}).then(j=>{ $("statusMsg").textContent = j.ok ? `Claude Code works: it ${j.message} in ${Math.round(j.seconds)}s.` : j.message; }).catch(e=>{ $("statusMsg").textContent = e.message; }).finally(()=>{ b.disabled = false; }); return; }
  if (b.id==="exeCCTest"){ b.disabled = true; $("exeMsg").textContent = "Asking Claude Code to read a test image (10-30 seconds)…";
    exeApi("/api/cctest", {}).then(j=>{ $("exeMsg").textContent = j.ok ? `Claude Code works: it ${j.message} in ${Math.round(j.seconds)}s.` : j.message; return exeRefresh(); })
      .catch(e=>{ $("exeMsg").textContent = e.message; }).finally(()=>{ b.disabled = false; }); return; }
  if (b.id==="exeUseOcr"){ exeApi("/api/engine", {engine:"ocr"}).then(()=>exeRefresh()).catch(e=>{ $("exeMsg").textContent = e.message; }); return; }
  if (b.id==="exeUseCC" || b.id==="exeUseKey"){ exeApi("/api/engine", {engine: b.id==="exeUseCC" ? "claude-code" : "api"}).then(()=>exeRefresh()).catch(e=>{ $("exeMsg").textContent = e.message; }); return; }
  if (b.id==="exeRemove"){ exeApi("/api/key", {apiKey:""}).then(()=>{ $("exeMsg").textContent = "Key removed from this PC."; return exeRefresh(); }).catch(e=>{ $("exeMsg").textContent = e.message; }); return; }
  if (b.id==="exeClose"){ $("exePanel").hidden = true; return; }
  if (d.exeoverlay!=null || b.id==="exeOverlayBtn"){ exeApi("/api/overlay", {}).then(j=>toast(j.message||"Overlay opened")).catch(e=>toast(e.message)); return; }
  if (d.exeopen!=null){ exeApi("/api/open", {}).catch(e=>toast(e.message)); return; }
  if (d.capture!=null){ exeCapture(); return; }
  if (d.ovlset!=null){ EXL.setOpen = !EXL.setOpen; renderOverlayBar(); return; }
  if (d.ovlzoom){ S.ui.ovlZoom = Math.max(0.8, Math.min(1.4, Math.round(((S.ui.ovlZoom||1) + 0.1*+d.ovlzoom)*10)/10)); save(); renderOverlayBar(); return; }
  if (d.shotcancel!=null){ SHOT.ctl?.abort(); return; }
  if (d.savecap!=null){ exeApi("/api/savecapture", {result: EXL.lastRead||null, overlay: OVERLAY, version: APP_VERSION}).then(j=>toast("Saved to " + j.path)).catch(err=>toast(err.message)); return; }
  if (d.result){ finishRun(d.result); return; }
  if (d.endskip!=null){ R.ended = false; render(); return; }
});
document.addEventListener("change", e=>{
  const t = e.target, R = run();
  if (t.id==="themeSel"){ S.ui.theme = t.value; document.documentElement.dataset.theme = t.value; save(); return; }
  if (t.dataset?.engine!=null){ const v = t.value; if (v==="ocr") run().combatNow = null;
    S.ui.hybrid = v==="hybrid"; save();
    const eng = v==="hybrid" ? (P.exe?.ccPath ? "claude-code" : "api") : v;
    exeApi("/api/engine", {engine:eng}).then(()=>exeRefresh()).then(()=>{ render(); if (OVERLAY) renderOverlayBar();
      toast(v==="ocr" ? "Screens are now read with Windows' text recognition" : v==="hybrid" ? "Hybrid: Windows reads first, Claude only when needed" : "Screens are now read with Claude"); }).catch(err=>toast(err.message)); return; }
  if (t.dataset?.ovlcompact!=null){ S.ui.ovlCompact = t.checked; save(); applyOvlLook(); return; }
  if (t.dataset?.ovlwhy!=null){ S.ui.why = t.checked; render(); return; }
  if (t.dataset?.quitgame!=null){ exeApi("/api/ovl", {quitWithGame: t.checked}).then(j=>{ if (P.exe) P.exe.quitWithGame = j.quitWithGame; toast(j.quitWithGame ? "The advisor closes when the game closes" : "The advisor stays open after the game closes"); }).catch(err=>toast(err.message)); return; }
  if (t.dataset?.autoread!=null){ exeApi("/api/ovl", {autoRead: t.checked}).then(j=>{ if (P.exe) P.exe.autoRead = j.autoRead; }).catch(err=>toast(err.message)); return; }
  if (t.dataset?.ovlfights!=null){ exeApi("/api/ovl", {keepInFights: !t.checked}).then(j=>{ if (P.exe) P.exe.ovlKeepFights = j.keepInFights; }).catch(err=>toast(err.message)); return; }
  if (t.dataset?.ovlalpha!=null){ const a = +t.value; exeApi("/api/ovl", {alpha:a}).then(j=>{ if (P.exe) P.exe.ovlAlpha = j.alpha; }).catch(err=>toast(err.message)); return; }
  if (t.id==="coop"){ S.coop = t.checked; render(); }
  else if (t.id==="asc"){ S.asc = Math.max(0, Math.min(10, +t.value||0)); render(); }
  else if (t.id==="share"){ S.share = t.checked; render(); }
  else if (t.id==="act"){ R.act = +t.value; render(); }
  else if (["strikes","defends","curses","potions"].includes(t.id)){ R[t.id] = Math.max(0, Math.min(10, +t.value||0)); render(); }
  else if (["hp","maxhp","gold"].includes(t.id)){ R[t.id] = Math.max(t.id==="maxhp"?1:0, Math.min(9999, +t.value||0)); if (R.hp>R.maxhp) R.hp=R.maxhp; render(); }
  else if (["evhp","evmax","evgold","evpot"].includes(t.id)){ const k = {evhp:"hp",evmax:"maxhp",evgold:"gold",evpot:"potions"}[t.id]; R[k] = Math.max(k==="maxhp"?1:0, Math.min(9999, +t.value||0)); if (R.hp>R.maxhp) R.hp=R.maxhp; render(); }
  else if (t.id==="sGold"){ R.gold = Math.max(0, +t.value||0); render(); }
  else if (t.id==="sRemove"){ R.shop.removal = Math.max(0, +t.value||0); render(); }
  else if (t.dataset.sident!=null){ const u = R.shop.unknown?.[+t.dataset.sident]; const x = u && matchName(t.value, u.kind);
    if (!u) return; if (!x){ toast(`No ${u.kind} called “${t.value}”. Pick one from the list.`); return; }
    if (typeof learnIcon==="function") learnIcon(x.id, u.desc);
    R.shop.items.push({id:x.id, price:u.price, upg:(u.kind==="card"&&u.upg)||undefined}); R.shop.unknown.splice(+t.dataset.sident,1); render(); }
  else if (t.dataset.sprice!=null){ R.shop.items[+t.dataset.sprice].price = Math.max(0, +t.value||0); render(); }
  else if (t.dataset.mcls!=null){ const m=S.team[+t.dataset.mcls]; m.cls=t.value; m.cards=[]; render(); }

  else if (t.id==="shotFile" && t.files?.[0]){ readShot(t.files[0]); t.value=""; }
  else if (t.id==="saveFile" && t.files?.[0]){ const f = t.files[0]; f.text().then(txt=>importSave(txt, f.name)); t.value=""; }
});
for (const id of ["foldEngine","foldCamp","foldWish"]){ const el = $(id); if (S.ui[id]!=null) el.open = S.ui[id]; el.addEventListener("toggle", ()=>{ S.ui[id] = el.open; save(); }); }
// picking a name from the suggestion list commits it right away
document.addEventListener("input", e=>{ const t = e.target; if (t.dataset?.sident==null) return; const u = run().shop.unknown?.[+t.dataset.sident]; if (!u) return;
  if (poolFor(u.kind).some(x=>x.name.toLowerCase()===t.value.trim().toLowerCase())) t.dispatchEvent(new Event("change", {bubbles:true})); });
document.addEventListener("focusin", e=>{ if (e.target.matches?.('input[type=number]')) setTimeout(()=>e.target.select?.(), 0); });
document.addEventListener("dragover", e=>{ if ([...(e.dataTransfer?.items||[])].some(i=>i.kind==="file")){ e.preventDefault(); document.body.classList.add("dropping"); } });
document.addEventListener("dragleave", e=>{ if (!e.relatedTarget) document.body.classList.remove("dropping"); });
document.addEventListener("drop", e=>{
  document.body.classList.remove("dropping");
  const f = e.dataTransfer?.files?.[0]; if (!f) return; e.preventDefault();
  if (f.type.startsWith("image/")) readShot(f); else f.text().then(txt=>/^\s*SRA-RUN:/.test(txt) ? loadSharedRun(txt) : importSave(txt, f.name));
});
document.addEventListener("paste", e=>{
  const txt = e.clipboardData?.getData("text") || "";
  if (/^\s*SRA-RUN:/.test(txt)){ e.preventDefault(); loadSharedRun(txt); return; }
  const item = [...(e.clipboardData?.items||[])].find(i=>i.type.startsWith("image/"));
  if (item && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName||"")){ e.preventDefault(); readShot(item.getAsFile()); }
});
$("search").addEventListener("input", e=>{ query = e.target.value; renderLib(); });
$("search").addEventListener("keydown", e=>{
  if (e.key!=="Enter") return; e.preventDefault();
  const btn = document.querySelector(`#lib [data-${e.shiftKey?"have":"offer"}]`); if (!btn) return;
  btn.click(); query=""; $("search").value=""; renderLib(); $("search").focus();
});
$("tSearch").addEventListener("input", e=>{ tQuery = e.target.value; renderTiers(); });
document.addEventListener("keydown", e=>{
  if (e.key==="/" && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||"")){
    const id = {advisor:"search",ancients:"aSearch",events:"evSearch",shop:"sSearch",tiers:"tSearch"}[S.view]; if (id){ e.preventDefault(); if (id==="search" && innerWidth>680) document.documentElement.classList.add("libopen"); $(id).focus(); } }
});
// Quick keys (not while typing): 1-4 take that offer, S skip, W show/hide reasons, ? lists them
document.addEventListener("keydown", e=>{
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName||"")) return;
  const k = e.key.toLowerCase();
  if (k==="w"){ S.ui.why = !S.ui.why; render(); toast(S.ui.why ? "Showing reasons" : "Reasons hidden"); return; }
  if (k==="?"){ toast("Keys: 1–4 take that pick · S skip · W reasons · / search" + (OVERLAY ? "" : " · Esc closes")); return; }
  if (S.view!=="advisor") return;
  if (/^[1-4]$/.test(k)){ const btn = document.querySelectorAll("#offers [data-took]")[+k-1]; if (btn){ e.preventDefault(); btn.click(); } return; }
  if (k==="s"){ const btn = $("skipTile"); if (btn){ e.preventDefault(); btn.click(); } return; }
});
$("aSearch").addEventListener("input", e=>{ aQuery = e.target.value; renderAncients(analyze()); });
$("evSearch").addEventListener("input", e=>{ evQuery = e.target.value; renderEvents(analyze()); });
$("sSearch").addEventListener("input", e=>{ shopQuery = e.target.value; renderShop(analyze()); });
$("clearOffers").addEventListener("click", ()=>{ snap(); const R = run(); if (R.offers.length) logPick(`Skipped ${R.offers.map(o=>BY[o]?.name).filter(Boolean).join(", ")}`); R.offers = []; R.offerUpg = {}; render(); toast("Offers cleared", true); });
$("aClear").addEventListener("click", ()=>{ S.aOffers = []; render(); });
$("sClear").addEventListener("click", ()=>{ run().shop.items = []; run().shop.missed = []; run().shop.unknown = []; shotStatus(""); render(); });
$("clearExample").addEventListener("click", ()=>{ snap(); S.runs[S.cls] = blankRun(S.cls); render(); toast("Example cleared", true); });
$("finishBtn").addEventListener("click", ()=>{ finishing = !finishing; render(); });
async function finishRun(result){
  const a = analyze(), R = run();
  const cards = Object.keys(R.deck).map(id=>BY[id]?.name).filter(Boolean);
  const rec = {date:Date.now(), cls:S.cls, clsLabel:CLASSES[S.cls].label, result, act:R.act, asc:S.asc, coop:!!S.coop,
    engine: a.lead?ENGINES[S.cls][a.lead][0]:"Undecided", cards, relics:R.relics.map(r=>BY[r]?.name).filter(Boolean), size:a.size};
  await addHistory(rec);
  S.runs[S.cls] = blankRun(S.cls); finishing = false; S.view = "history"; toast(result==="win"?"Win logged. Nice!":"Run logged."); render();
}
let confirmNew = false;
$("newRunBtn").addEventListener("click", e=>{
  if (!confirmNew){ confirmNew = true; e.target.textContent = `Tap again to clear ${CLASSES[S.cls].label}`; setTimeout(()=>{ confirmNew=false; e.target.textContent="New run"; }, 3000); return; }
  snap(); S.runs[S.cls] = blankRun(S.cls); S.aOffers = []; confirmNew = false; e.target.textContent = "New run"; render(); toast("New run started", true);
});
function runSummaryLines(){
  const a = analyze(), R = run();
  return [`${CLASSES[S.cls].label} run, Act ${R.act}, Ascension ${S.asc}, ${R.hp}/${R.maxhp} HP, ${R.gold} Gold, ${a.size} cards (${R.strikes} Strikes, ${R.defends} Defends, ${R.curses} curses).`,
    `Engine: ${a.lead?ENGINES[S.cls][a.lead][0]:"undecided"}.`,
    `Deck additions: ${Object.entries(R.deck).map(([k,n])=>(BY[k]?.name||k)+(n>1?` x${n}`:"")+(R.upg[k]?` (${R.upg[k]} upgraded)`:"")).join(", ")||"none"}.`,
    `Relics: ${R.relics.map(r=>BY[r]?.name).join(", ")||"starter only"}.`,
    S.coop ? `Teammates: ${teamFromSources().map((m,i)=>`${mateLabel(m,i)} (${CLASSES[m.cls].label}${m.cards.length?": "+m.cards.join(", "):""})`).join("; ")}.` : "Solo run.",
    `Offered now: ${R.offers.map(o=>BY[o]?.name).join(", ")||"nothing"}.`,
    ...((R.log||[]).length ? [`Recent picks: ${R.log.slice(0,8).map(l=>l.t).join("; ")}.`] : [])];
}
$("copyBtn").addEventListener("click", async ()=>{
  const lines = [...runSummaryLines(), ...(typeof routeCopyLines==="function" ? routeCopyLines() : [])];
  try { await navigator.clipboard.writeText(lines.join("\n")); toast("Copied. Paste it into your chat with Claude"); }
  catch(err){ toast("Copy was blocked by the browser"); }
});
$("refreshBtn").addEventListener("click", async ()=>{
  try { await navigator.clipboard.writeText("Please refresh the Spire Run Advisor with the latest Slay the Spire 2 main-branch patch data."); toast("Copied. Paste it to Claude after a new patch"); }
  catch(e){ toast("Ask Claude: refresh the Spire Run Advisor data"); }
});
async function deleteHistory(date){
  if (P.db && P.me && P.dbHistory){ try { await P.db.collection("data/users/"+P.me).doc("run-"+date).delete(); } catch(e){ toast("Couldn't delete that run"); return; } P.dbHistory = P.dbHistory.filter(h=>h.date!==date); }
  S.history = S.history.filter(h=>h.date!==date); render();
}
// ================= TOOLTIPS =================
const tipEl = $("tip"); let tipFor = null, tipPinned = false;
function tipHTML(id, act){
  const x = BY[id]; if (!x) return "";
  const a = analyze();
  let meta, extra = "";
  if (x.relic) meta = x.pool==="shared"||x.pool==="ancient"||x.pool==="unknown" ? `${x.rarity} relic` : `${CLASSES[x.pool]?.label} ${x.rarity.toLowerCase()} relic`;
  else if (x.potion) meta = `${x.pool==="shared"||!CLASSES[x.pool]?"":CLASSES[x.pool].label+" "}potion · ${x.tier} tier`;
  else meta = `${x.cost} · ${x.type}${x.colorless?" · Colorless":""}`;
  const wr = x.potion ? "" : x.d!=null ? `<span class="${x.d>0?"pos":x.d<0?"neg":"zero"}">Runs that take it win ${x.d>0?"+":""}${x.d}%${x.low?" (small sample)":""}</span>` : x.est!=null ? `<span class="zero">No data. My estimate: ${x.est>0?"+":""}${x.est}%</span>` : `<span class="zero">No win-rate data yet</span>`;
  if (!x.relic && !x.potion && x.utext && (x.utext!==x.text || x.ucost!==x.cost)) extra = `<div class="tip-upg">Upgraded${x.ucost&&x.ucost!==x.cost?` (cost ${esc(x.ucost)})`:""}: ${diffHTML(x.text,x.utext)}</div>`;
  if (x.potion) extra = `<div class="tip-upg">${esc(x.note)}</div>`;
  if (x.relic && typeof relicEnchantNote==="function") extra += relicEnchantNote(x.name);
  if (!x.relic && !x.potion && run().ench?.[id]?.length) extra += `<div class="tip-upg">✦ Enchanted: ${run().ench[id].map(e=>esc(e.n+(e.x?" "+e.x:""))).join(", ")}</div>`;
  const sc = scoreAny(x,a), fit = `<span class="fit ${verdict(sc.s)[0]}">${Math.round(sc.s)}</span> fit for your deck`;
  const btn = act==="rmrelic" ? `<button type="button" class="mini tip-act" data-rmrelic="${esc(id)}">Remove relic</button>` : "";
  return `<b>${esc(x.name)}</b><div class="tip-meta">${esc(meta)}</div><p>${esc(x.text)}</p>${extra}<div class="tip-foot">${wr}<span>${fit}</span></div>${btn}`;
}
function showTip(el, pin){
  const id = el.dataset.tip; if (!id || !BY[id]) return;
  tipFor = el; tipPinned = !!pin;
  tipEl.innerHTML = tipHTML(id, pin ? el.dataset.tipact : null);
  tipEl.hidden = false;
  const r = el.getBoundingClientRect(), tw = tipEl.offsetWidth, th = tipEl.offsetHeight, m = 8;
  let left = Math.min(Math.max(m, r.left + r.width/2 - tw/2), innerWidth - tw - m);
  let top = r.bottom + 8; if (top + th > innerHeight - m) top = Math.max(m, r.top - th - 8);
  tipEl.style.left = left + "px"; tipEl.style.top = top + "px";
  el.setAttribute("aria-describedby","tip");
}
function hideTip(){ if (tipFor) tipFor.removeAttribute("aria-describedby"); tipEl.hidden = true; tipFor = null; tipPinned = false; }
const fine = matchMedia("(hover: hover) and (pointer: fine)");
document.addEventListener("mouseover", e=>{ if (!fine.matches || tipPinned) return; const el = e.target.closest("[data-tip]"); if (el && el!==tipFor) showTip(el,false); });
document.addEventListener("mouseout", e=>{ if (!fine.matches || tipPinned) return; const el = e.target.closest("[data-tip]"); if (el && !el.contains(e.relatedTarget) && !tipEl.contains(e.relatedTarget)) hideTip(); });
document.addEventListener("focusin", e=>{ const el = e.target.closest?.("[data-tip]"); if (el && el.tagName==="BUTTON" && !tipPinned) showTip(el,false); });
document.addEventListener("focusout", e=>{ if (!tipPinned && e.target.closest?.("[data-tip]")) hideTip(); });
document.addEventListener("click", e=>{
  if (tipEl.contains(e.target) && !e.target.closest("[data-rmrelic]")) return;
  const el = e.target.closest("[data-tip]");
  if (el && (el.tagName==="BUTTON" || el.classList.contains("tipname"))){ e.stopPropagation(); if (tipPinned && tipFor===el) hideTip(); else showTip(el,true); return; }
  if (!tipEl.contains(e.target)) hideTip();
}, true);
document.addEventListener("keydown", e=>{ if (e.key==="Escape") hideTip(); });
// the More menu and the hand-entry drawer close on Escape or a click elsewhere
document.addEventListener("pointerdown", e=>{
  const m = $("moreMenu"); if (m && !m.hidden && !e.target.closest(".more") && !e.target.closest("#rbCls")){ m.hidden = true; $("moreBtn").setAttribute("aria-expanded", false); }
  if (document.documentElement.classList.contains("libopen") && !e.target.closest('[data-m="lib"]') && !e.target.closest("#libBtn") && innerWidth>680) document.documentElement.classList.remove("libopen");
});
document.addEventListener("keydown", e=>{
  if (e.key!=="Escape") return;
  const m = $("moreMenu"); if (m && !m.hidden){ m.hidden = true; $("moreBtn").setAttribute("aria-expanded", false); $("moreBtn").focus(); }
  document.documentElement.classList.remove("libopen");
});
addEventListener("scroll", ()=>{ if (!tipPinned) hideTip(); else if (tipFor) showTip(tipFor,true); }, {passive:true});

let tt;
function toast(m, canUndo){ const t=$("toast"); t.innerHTML = `<span>${esc(m)}</span>${canUndo&&undoSnap?'<button type="button" id="toastUndo">Undo</button>':""}`; t.classList.add("show"); t.classList.toggle("interactive", !!(canUndo&&undoSnap)); clearTimeout(tt); tt=setTimeout(hideToast, canUndo?5000:2400); }
function hideToast(){ $("toast").classList.remove("show","interactive"); }
render();
loadGameText();
