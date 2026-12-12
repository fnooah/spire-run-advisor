// ================= ROUTE PLANNER + ROOM HELP =================
// The save file holds the whole map for the act you're in. This scores every path to the boss
// from where you stand (HP, Gold, deck strength, Ascension) and draws it. Numbers are estimates.
const TYPE_ABBR = {monster:"M", elite:"E", unknown:"?", rest_site:"R", shop:"$", treasure:"T", boss:"B", ancient:"A"};
const TYPE_NAME = {M:"Fight", E:"Elite", "?":"Event", R:"Rest site", $:"Shop", T:"Chest", B:"Boss", A:"Ancient"};
const TYPE_CLS = {M:"m", E:"e", "?":"q", R:"r", $:"s", T:"t", B:"b", A:"a"};
const niceId = id => strip(id).replace(/_(WEAK|NORMAL|ELITE|BOSS)$/,"").toLowerCase().split("_").filter(Boolean).map(w=>w[0].toUpperCase()+w.slice(1)).join(" ");
const evKey = s => String(s||"").toUpperCase().replace(/^EVENT\./,"").replace(/[^A-Z0-9]+/g,"").replace(/^THE/,"");
const EVENT_BY_KEY = {}; for (const e of EVENTS) EVENT_BY_KEY[evKey(e.name)] = e;
const eventFor = id => EVENT_BY_KEY[evKey(id)] || null;
const rowOf = k => +String(k).split(",")[1];
const colOf = k => +String(k).split(",")[0];
const listJoin = a => a.length<2 ? a.join("") : a.slice(0,-1).join(", ")+" and "+a[a.length-1];

// ---------- reading the save ----------
function mapFromSave(d, me){
  const ai = d.current_act_index||0, act = d.acts?.[ai], m = act?.saved_map;
  if (!m?.points || !m.start || !m.boss) return null;
  const key = c => c.col+","+c.row, pts = {};
  for (const p of m.points) pts[key(p.coord)] = {t:TYPE_ABBR[p.type]||"M", k:(p.children||[]).map(key)};
  const start = key(m.start.coord), boss = key(m.boss.coord);
  pts[start] = {t:"A", k:(m.start.children||[]).map(key)};
  pts[boss] = {t:"B", k:[]};
  const rooms = act.rooms||{}, seen = new Set(d.events_seen||[]);
  const ev = rooms.event_ids||[], v = rooms.events_visited||0;
  const ok = e => e && !seen.has(e);
  const visited = (d.visited_map_coords||[]).map(key).filter(k=>pts[k]);
  const histAct = (d.map_point_history||[])[ai]||[];
  return {act:ai+1, actId:act.id, w:m.width||7, rows:m.boss.coord.row, start, boss, pts, visited,
    inRoom: visited.length > histAct.length,
    bossId: rooms.boss_id||null, boss2: rooms.second_boss_id||null,
    nextElite: (rooms.elite_encounter_ids||[])[rooms.elite_encounters_visited||0]||null,
    nextFight: (rooms.normal_encounter_ids||[])[rooms.normal_encounters_visited||0]||null,
    evQ: ev.slice(Math.max(1,v)).filter(ok).slice(0,6),
    evNear: [...new Set([ev[v], v-1>=1?ev[v-1]:null, ev[v+1]].filter(ok))],
    odds: d.odds||{},
    party: d.players.map(p=>({me:p===me, cls:strip(p.character_id).toLowerCase(), hp:p.current_hp??0, max:p.max_hp||1})),
    loadedAt: Date.now()};
}
// Called from applySavePlayer: map, current room, pending event or Ancient.
function roomFromSave(d, me, R, prev, sameRun){
  R.map = mapFromSave(d, me);
  const M = R.map, cur = M ? curNode(M) : null;
  const sameRoom = sameRun && prev.map && M && prev.map.act===M.act && prev.map.visited?.length===M.visited.length;
  R.roomDone = sameRoom ? prev.roomDone||null : null;
  R.roomAs = sameRoom ? prev.roomAs||null : null;
  R.evNow = null;
  const pr = d.pre_finished_room, hist = d.map_point_history||[], lastAct = hist[hist.length-1]||[], lastPt = lastAct[lastAct.length-1];
  const st = lastPt?.player_stats?.find(ps=>(typeof sameId==='function' ? sameId(ps.player_id, me.net_id) : String(ps.player_id)===String(me.net_id))) || lastPt?.player_stats?.[0];
  if (pr?.room_type==="event" && pr.event_id){
    const inHist = lastPt?.rooms?.some(r=>r.model_id===pr.event_id);
    const done = inHist && st && ((st.event_choices||[]).length || (st.ancient_choice||[]).some(c=>c.was_chosen));
    if (!done){
      const ancient = (d.acts||[]).some(a=>a.rooms?.ancient_id===pr.event_id);
      R.evNow = {id:pr.event_id, name:niceId(pr.event_id), ancient, src:"save"};
      if (ancient){ const offers = (st?.ancient_choice||[]).map(c=>SAVE_RELIC[c.TextKey]?.id).filter(Boolean); if (offers.length) S.aOffers = offers.slice(0,4); }
    }
  }
  // keep an event you read from a screenshot or picked by hand while you're still in that room
  // (but not an Ancient you've already chosen from: the save records the pick)
  const ancientDone = (st?.ancient_choice||[]).some(c=>c.was_chosen);
  if (!R.evNow && sameRoom && prev.evNow && prev.evNow.src!=="save" && !(prev.evNow.ancient && ancientDone)) R.evNow = prev.evNow;
  return cur;
}
const curNode = M => M.visited.length ? M.visited[M.visited.length-1] : M.start;
function roomTypeNow(M, R){ if (!M) return null; const cur = curNode(M); return (R?.roomAs && R.roomAs.key===cur && R.roomAs.act===M.act) ? R.roomAs.t : M.pts[cur]?.t; }

// ---------- scoring ----------
const DMG = {M:[.07,.11,.13], E:[.22,.30,.34], B:[.40,.50,.58]};
const STYLES = {safe:{label:"Safe", E:.7, W:240}, bal:{label:"Balanced", E:1, W:160}, greedy:{label:"Greedy", E:1.35, W:110}};
function deckPower(a, R){
  const nonStarter = Object.entries(R.deck||{}).reduce((n,[id,k])=>n+(BY[id]?.starter?0:k),0);
  const upg = Object.values(R.upg||{}).reduce((x,y)=>x+y,0);
  const p = 0.3 + Math.min(0.2, 0.02*nonStarter) + (a.lead?0.1:0) + Math.min(0.12, 0.02*(R.relics||[]).length) + Math.min(0.1, 0.02*upg)
    - 0.015*Math.max(0, R.strikes+R.defends-6) - 0.04*(R.curses||0) - 0.08*((R.act||1)-1) - 0.01*S.asc;
  return Math.max(0.1, Math.min(0.9, p));
}
const feelLabel = p => p>=0.62 ? "Strong" : p>=0.42 ? "OK" : "Weak";
function eventValue(id, a){
  const ev = eventFor(id); if (!ev) return 6;
  const bestOf = cs => cs.map(c=>scoreChoice(c,a)).filter(s=>!s.blocked).sort((x,y)=>y.v-x.v)[0];
  const grps = [...new Set(ev.choices.map(c=>c.grp).filter(Boolean))];
  if (grps.length){ const vs = grps.map(g=>bestOf(ev.choices.filter(c=>c.grp===g))?.v ?? 0); return Math.max(-2, Math.min(16, 3 + vs.reduce((x,y)=>x+y,0)/vs.length*0.3)); }
  const best = bestOf(ev.choices);
  return best ? Math.max(-2, Math.min(16, 3 + best.v*0.3)) : 6;
}
function routeCtx(M, a, styleKey){
  const R = run(), feel = S.ui.rFeel||"auto";
  const auto = deckPower(a, R);
  const p = feel==="weak"?0.3 : feel==="ok"?0.5 : feel==="strong"?0.75 : auto;
  const party = M.party?.length ? M.party : [{me:true}];
  const fr = party.map(x=>x.me ? R.hp/Math.max(1,R.maxhp) : x.hp/Math.max(1,x.max));
  const h0 = Math.max(0.01, Math.min(1, Math.min(...fr)));
  const weakest = party[fr.indexOf(Math.min(...fr))];
  return {act:M.act, p, auto, f:(1.35-0.7*p)*(1+0.03*S.asc), h0, weakest, gold0:R.gold, starters:R.strikes+R.defends,
    sty:STYLES[styleKey||S.ui.rStyle||"bal"], evVals: S.ui.rPeek ? M.evQ.map(id=>eventValue(id,a)) : null, odds:M.odds||{}};
}
function routesFrom(M, from){
  const out = [];
  const walk = (k, acc) => { if (out.length>5000) return; const n = M.pts[k]; if (!n) return;
    if (n.t==="B" || !n.k.length){ out.push(acc); return; } for (const c of n.k) walk(c, [...acc, c]); };
  for (const c of (M.pts[from]?.k||[])) walk(c, [c]);
  return out;
}
const startingWith = (M, k) => M.pts[k]?.t==="B" ? [[k]] : routesFrom(M, k).map(p=>[k, ...p]);
const pDeath = (D, h) => 1/(1+Math.exp(-(D-h)/(0.22*D+0.025)));
function simRoute(M, path, C, over={}){
  let h = over.h ?? C.h0, gold = over.gold ?? C.gold0, v = 0, surv = 1, evI = over.evI||0;
  let pm = C.odds.unknown_map_point_monster_odds_value ?? 0.1;
  const ps = C.odds.unknown_map_point_shop_odds_value ?? 0.03, pt = C.odds.unknown_map_point_treasure_odds_value ?? 0.02;
  const ai = Math.max(0, Math.min(2, C.act-1)), steps = [];
  const shopV = g => g<40 ? 0 : g<75 ? 1.5 : 4 + 0.05*Math.min(g,400) + (C.starters>=5 ? 3 : 0); // little Gold: nothing to buy
  const fight = D => { surv *= 1-pDeath(D,h); h = Math.max(0.03, h-D); };
  for (let i=0; i<path.length; i++){
    const k = path[i], t = M.pts[k]?.t, hb = h, gb = gold; let note = "";
    if (t==="M"){ fight(DMG.M[ai]*C.f); v += 4.5-ai*0.5; gold += 15+ai*2; }
    else if (t==="E"){ fight(DMG.E[ai]*C.f); v += 18*C.sty.E; gold += 30+ai*3; }
    else if (t==="T") v += 14;
    else if (t==="$"){ v += shopV(gold); if (gold>=50) note = "spend"; gold = gold*0.15; }
    else if (t==="R"){
      const soon = path.slice(i+1, i+3).some(x=>"EB".includes(M.pts[x]?.t));
      if (h<0.55 || (soon && h<0.75)){ h = Math.min(1, h+0.3); note = "heal"; } else { v += 5; note = "smith"; }
    }
    else if (t==="?"){
      const pe = Math.max(0, 1-pm-ps-pt), D = DMG.M[ai]*C.f;
      surv *= 1 - pm*pDeath(D,h);
      v += pm*(4.5-ai*0.5) + ps*shopV(gold) + pt*14 + pe*(C.evVals ? (C.evVals[evI] ?? 6) : 6);
      h = Math.max(0.03, h - pm*D - pe*0.02);
      gold += pm*(15+ai*2) + pe*8 - ps*gold*0.85;
      evI++; pm = pm*0.1 + (1-pm)*Math.min(1, pm+0.1);
    }
    else if (t==="B") fight(DMG.B[ai]*C.f);
    steps.push({k, t, hb, ha:h, gb, ga:gold, note});
  }
  v += 0.02*gold;
  const risk = 1-surv, boss = steps.find(s=>s.t==="B");
  return {score: v - risk*C.sty.W, v, risk, steps, hBoss: boss ? boss.hb : h, evI};
}
const sig = p => p.join(">");
// ---- Winged Boots: "You may ignore paths when choosing the next room to travel to 3 times" ----
// Each charge lets you fly to any room on the next row. Charges last the whole run, so a jump
// has to be clearly better than the normal paths to be worth spending.
const BOOTS_COST = 6;
function bootsLeft(){
  const R = run(); if (!R.relics?.includes("R:Winged Boots")) return 0;
  const used = (R.relicProps?.["R:Winged Boots"]?.ints||[]).find(i=>i.name==="TimesUsed")?.value || 0;
  return Math.max(0, 3 - used);
}
const isJump = (M, from, to) => !(M.pts[from]?.k||[]).includes(to);
const jumpsIn = (M, cur, p) => p.reduce((n,k,i)=>n + (isJump(M, i ? p[i-1] : cur, k) ? 1 : 0), 0);
function rowNodes(M){ if (M._rows) return M._rows; const rows = {}; for (const k of Object.keys(M.pts)) (rows[rowOf(k)] ||= []).push(k); return M._rows = rows; }
// Best routes when some steps may be jumps: walk row by row, keeping the most promising few hundred.
function bootsRoutes(M, cur, left, C){
  const rows = rowNodes(M), W = 300, done = [];
  let beam = [{p:[], last:cur, jl:left}];
  for (let guard=0; beam.length && guard<30; guard++){
    const next = [];
    for (const st of beam){
      const n = M.pts[st.last]; if (!n) continue;
      if (n.t==="B" || !n.k.length){ if (st.p.length) done.push(st.p); continue; } // (standing on the boss: no route left)
      const kids = new Set(n.k);
      if (st.jl>0) for (const k of rows[rowOf(st.last)+1]||[]) if (!kids.has(k)) next.push({p:[...st.p,k], last:k, jl:st.jl-1});
      for (const k of kids) next.push({p:[...st.p,k], last:k, jl:st.jl});
    }
    for (const st of next) st.sc = simRoute(M, st.p, C).score - (left-st.jl)*BOOTS_COST;
    next.sort((x,y)=>y.sc-x.sc);
    beam = next.slice(0, W);
  }
  return done;
}
function planRoutes(M, a){
  const cur = curNode(M);
  const C = routeCtx(M, a), boots = bootsLeft();
  let paths = routesFrom(M, cur), via = S.ui.rVia;
  if (boots){ const seen = new Set(paths.map(sig)); for (const p of bootsRoutes(M, cur, boots, C)) if (p.length && !seen.has(sig(p))){ seen.add(sig(p)); paths.push(p); } }
  if (via && !paths.some(p=>p.includes(via))) via = S.ui.rVia = null;
  const reach = new Set(paths.flat());
  if (via) paths = paths.filter(p=>p.includes(via));
  if (!paths.length) return {cur, list:[], reach:new Set()};
  const rank = ctx => paths.map(p=>{ const r = simRoute(M,p,ctx), j = boots ? jumpsIn(M, cur, p) : 0; return {p, ...r, jumps:j, jumpRows: j ? p.filter((k,i)=>isJump(M, i?p[i-1]:cur, k)).map(rowOf) : [], score: r.score - j*BOOTS_COST}; }).sort((x,y)=>y.score-x.score);
  const main = rank(C), best = main[0];
  const list = [{label:"Best for you", r:best}];
  const seen = new Set([sig(best.p)]);
  const addAlt = (label, r) => { if (r && !seen.has(sig(r.p))){ seen.add(sig(r.p)); list.push({label, r: main.find(x=>sig(x.p)===sig(r.p))}); } };
  const safe = rank(routeCtx(M, a, "safe"))[0], greedy = rank(routeCtx(M, a, "greedy"))[0];
  const nE = r => r.steps.filter(s=>s.t==="E").length, nS = r => r.steps.filter(s=>s.t==="$").length;
  if (S.ui.rStyle!=="safe") addAlt(nE(safe)<nE(best) ? "Fewer elites" : "Safer", safe);
  if (S.ui.rStyle!=="greedy") addAlt(nE(greedy)>nE(best) ? "More elites" : "Greedier", greedy);
  const maxE = Math.max(...main.map(nE)); if (maxE>nE(best)) addAlt("Most elites", main.find(r=>nE(r)===maxE));
  if (C.gold0>=150){ const maxS = Math.max(...main.map(nS)); if (maxS>nS(best)) addAlt("More shops", main.find(r=>nS(r)===maxS)); }
  if (boots && !list.some(it=>it.r.jumps)){ const bj = main.find(r=>r.jumps); if (bj && bj.score > best.score - 12) addAlt("With Winged Boots", bj); }
  return {cur, C, list:list.slice(0,4), best, reach, via, boots};
}
const danger = r => r.steps.reduce((d,s)=>d + ({E:3, M:1, "?":0.3, R:-1.5}[s.t]||0), 0);
function forksAhead(M, plan){
  const {cur, C, best} = plan, path = [cur, ...best.p], out = [];
  for (let i=0; i<path.length-1 && out.length<6; i++){
    const node = M.pts[path[i]]; if (!node || node.k.length<2 || !node.k.includes(path[i+1])) continue;
    const chosen = path[i+1], st = i===0 ? {h:C.h0, gold:C.gold0, evI:0} : {h:best.steps[i-1].ha, gold:best.steps[i-1].ga, evI:best.steps.slice(0,i).filter(s=>s.t==="?").length};
    const subs = node.k.map(k=>({k, ps:startingWith(M,k)}));
    const choiceAt = h => { let b = null; for (const s of subs) for (const p of s.ps){ const r = simRoute(M,p,C,{h, gold:st.gold, evI:st.evI}); if (!b || r.score>b.r.score) b = {k:s.k, r}; } return b; };
    const levels = []; for (let h=0.1; h<=1.0001; h+=0.05) levels.push({h:Math.round(h*100)/100, ...choiceAt(h)});
    const here = levels.reduce((b,l)=>Math.abs(l.h-st.h)<Math.abs(b.h-st.h)?l:b, levels[0]), idx = levels.indexOf(here);
    let lo = null, hi = null;
    if (here.k===chosen){
      const mine = danger(here.r);
      for (let j=idx; j>=0; j--) if (levels[j].k!==chosen){ if (danger(levels[j].r)<mine) lo = {h:levels[j+1].h, k:levels[j].k, r:levels[j].r}; break; }
      for (let j=idx; j<levels.length; j++) if (levels[j].k!==chosen){ if (danger(levels[j].r)>mine) hi = {h:levels[j].h, k:levels[j].k, r:levels[j].r}; break; }
    }
    out.push({from:path[i], chosen, lo, hi, next: i===0});
  }
  return out.filter(f=>f.next || f.lo || f.hi).slice(0,5);
}
const ordinal = n => n+(["th","st","nd","rd"][(n%100-20)%10]||["th","st","nd","rd"][n%100]||"th");
function posShort(M, from, to){
  const kids = [...(M.pts[from]?.k||[])].sort((x,y)=>colOf(x)-colOf(y)), n = kids.length, i = kids.indexOf(to);
  if (n<=1) return "only";
  if (i===0) return "leftmost";
  if (i===n-1) return "rightmost";
  if (n===3) return "middle";
  return `${ordinal(i+1)} from the left`;
}
function aheadShort(r){
  const c = t => r.steps.filter(s=>s.t===t).length, bits = [];
  const e = c("E"), sh = c("$"), rs = c("R");
  bits.push(e ? `${e} elite${e>1?"s":""}` : "no elites");
  if (sh) bits.push(`${sh} shop${sh>1?"s":""}`);
  bits.push(`${rs} rest site${rs===1?"":"s"}`);
  return bits.join(", ") + " from there";
}
function routeSummary(r){
  const by = t => r.steps.filter(s=>s.t===t), bits = [];
  const shops = by("$");
  if (shops.length) bits.push(shops.map(s=>`shop on row ${rowOf(s.k)}${s.gb>=50?` with about ${Math.round(s.gb/5)*5} Gold`:""}`).join(", "));
  const el = by("E"); bits.push(el.length ? `${el.length===1?"an elite":"elites"} on row${el.length>1?"s":""} ${listJoin(el.map(s=>rowOf(s.k)))}` : "no elites");
  const rs = by("R"); if (rs.length) bits.push(`rest site${rs.length>1?"s":""} on ${listJoin(rs.map(s=>rowOf(s.k)))}`);
  const s = bits.join(", "); return s[0].toUpperCase()+s.slice(1)+"."+(r.jumps ? ` Uses Winged Boots ${r.jumps===1?"once":r.jumps+" times"}${r.jumpRows?.length?` (row${r.jumpRows.length>1?"s":""} ${listJoin(r.jumpRows)})`:""}.` : "");
}
function directionTo(M, from, to){
  if (isJump(M, from, to)){ const row = [...(rowNodes(M)[rowOf(to)]||[])].sort((x,y)=>colOf(x)-colOf(y)), j = row.indexOf(to), m = row.length;
    return `using Winged Boots to fly to the ${j===0?"leftmost":j===m-1?"rightmost":`${ordinal(j+1)} from the left`} one`; }
  const kids = [...(M.pts[from]?.k||[])].sort((x,y)=>colOf(x)-colOf(y)), n = kids.length, i = kids.indexOf(to);
  if (n<=1) return "the only path";
  if (i===0) return "the leftmost path";
  if (i===n-1) return "the rightmost path";
  if (n===3) return "the middle path";
  return `the ${ordinal(i+1)} path from the left`;
}
const riskWord = r => r<0.06 ? ["Low","pos"] : r<0.18 ? ["Medium","warn"] : ["High","neg"];
function hpText(h, C){
  const R = run();
  if (S.coop) return `${Math.round(h*100)}%`;
  return `${Math.round(h*R.maxhp)} HP`;
}

// ---------- drawing ----------
function mapSVG(M, plan, selR){
  const CW = 46, RH = 38, PX = 26, PY = 26, OFF = 26, rows = M.rows;
  const W = OFF + PX*2 + CW*(M.w-1), H = PY*2 + RH*rows;
  const xy = k => [OFF + PX + colOf(k)*CW, PY + (rows-rowOf(k))*RH];
  const line = (a,b,cls) => { const [x1,y1]=xy(a), [x2,y2]=xy(b); return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; };
  const poly = (ks, cls) => `<polyline class="${cls}" points="${ks.map(k=>xy(k).join(",")).join(" ")}"/>`;
  const vis = new Set(M.visited), out = [];
  for (let r=1; r<rows; r++) out.push(`<text class="lbl" x="${OFF-2}" y="${PY+(rows-r)*RH+4}">${r}</text>`);
  for (const [k,n] of Object.entries(M.pts)) for (const c of n.k) out.push(line(k, c, "e"));
  for (let i=1; i<M.visited.length; i++) out.push(line(M.visited[i-1], M.visited[i], "e vis"));
  const cur = plan?.cur || curNode(M);
  if (plan) for (const it of plan.list) if (it.r!==selR) out.push(poly([cur, ...it.r.p], "r alt"));
  if (selR) out.push(poly([cur, ...selR.p], "r sel"));
  if (selR?.jumps) [cur, ...selR.p].forEach((k,i,a)=>{ if (i && isJump(M, a[i-1], k)) out.push(line(a[i-1], k, "r jump")); });
  const on = new Set(selR ? selR.p : []);
  for (const [k,n] of Object.entries(M.pts)){
    const [x,y] = xy(k), big = n.t==="B" || n.t==="A";
    const cls = ["n", "t-"+TYPE_CLS[n.t]];
    if (k===cur) cls.push("cur");
    else if (vis.has(k)) cls.push("done");
    else if (plan && !plan.reach.has(k)) cls.push("dim");
    if (on.has(k)) cls.push("on");
    if (S.ui.rVia===k) cls.push("via");
    const label = `${TYPE_NAME[n.t]}, row ${rowOf(k)}${k===cur?", you are here":""}${on.has(k)?", on the highlighted route":""}`;
    const txt = n.t==="B" ? "B" : n.t==="A" ? (k===cur?"YOU":"A") : n.t;
    out.push(`<g class="${cls.join(" ")}" data-rnode="${k}" tabindex="${plan&&plan.reach.has(k)?0:-1}" role="button" aria-label="${esc(label)}"><circle cx="${x}" cy="${y}" r="${big?17:12}"/><text x="${x}" y="${y+4}"${txt.length>1?' class="sm"':""}>${esc(txt)}</text>${k===cur&&n.t!=="A"?`<circle class="ring" cx="${x}" cy="${y}" r="17"/>`:""}</g>`);
  }
  return `<svg class="rmap" viewBox="0 0 ${W} ${H}" role="group" aria-label="Act ${M.act} map. Tap a room to plan a route through it.">${out.join("")}</svg>`;
}
const legendHTML = () => ["M","E","?","R","$","T"].map(t=>`<span class="rc"><i class="f-${TYPE_CLS[t]}">${t}</i>${TYPE_NAME[t]}</span>`).join("") + `<span class="rc"><b class="sw sel"></b>Plan</span><span class="rc"><b class="sw alt"></b>Other routes</span>` + (bootsLeft() ? `<span class="rc"><b class="sw sel jump"></b>Winged Boots (${bootsLeft()} left)</span>` : "");
const countsHTML = r => ["E","$","R","?","M"].map(t=>{ const n = r.steps.filter(s=>s.t===t).length; return n ? `<span class="rc"><i class="f-${TYPE_CLS[t]}" aria-hidden="true">${t}</i>${n}<span class="sr"> ${TYPE_NAME[t]}${n>1?"s":""}</span></span>` : ""; }).join("");

// ---------- Route view ----------
let lastRoutePlan = null;
function renderRoute(a){
  const R = run(), M = R.map;
  document.querySelectorAll("[data-rstyle]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.rstyle===(S.ui.rStyle||"bal")));
  document.querySelectorAll("[data-rfeel]").forEach(b=>b.setAttribute("aria-pressed", b.dataset.rfeel===(S.ui.rFeel||"auto")));
  $("rPeek").checked = !!S.ui.rPeek;
  const empty = (verdict, sub) => { $("rVerdict").textContent = verdict; $("rVerdictM").textContent = ""; $("rSub").textContent = sub; $("mapWrap").innerHTML = `<div class="empty">${esc(sub)}</div>`;
    for (const id of ["rCards","rForks","rPeekBox","rVia"]) $(id).innerHTML = ""; $("mapTitle").textContent = "Map"; $("mapMeta").textContent = ""; $("rFresh").textContent = ""; lastRoutePlan = null; };
  if (!M && (S.live?.guest || EXL?.guest)){ const r = EXL?.relay; empty("Only the host's game has the map", r ? (r.state==="error" ? `The co-op link has a problem: ${r.err}` : "You're linked. The map shows up as soon as the host's advisor sends the run (it sends after each room). The host needs the same version, with the link turned on.") : "In co-op only the host's PC saves the run, map included. Link your advisors (More → Co-op link) and the host's advisor sends it to you after every room."); $("rFeelAuto").textContent = "Auto"; return; }
  if (!M){ empty("Load your save to plan a route", "Your save file holds the whole map for the act you're in. Load current_run.save and the advisor ranks every path to the boss for your HP, Gold and deck."); $("rFeelAuto").textContent = "Auto"; return; }
  $("mapTitle").textContent = `Act ${M.act}: ${niceId(M.actId)}`;
  $("mapMeta").textContent = M.bossId ? `Boss: ${niceId(M.bossId)}${M.boss2?` and ${niceId(M.boss2)}`:""}${typeof bossLine==="function" && bossLine(M.bossId) ? ` · ${bossLine(M.bossId)}` : ""}` : "";
  $("mapLegend").innerHTML = legendHTML();
  const mins = Math.round((Date.now()-(M.loadedAt||Date.now()))/60000);
  $("rFresh").textContent = `Map read from your save ${mins<1?"just now":mins<60?mins+" min ago":"earlier"}. Load it again after each room and the plan updates.`;
  if (M.act!==R.act){ empty(`This map is from Act ${M.act}`, `You're on Act ${R.act} now. Load your save again to get this act's map.`); return; }
  const plan = lastRoutePlan = planRoutes(M, a);
  const C = plan.C;
  $("rFeelAuto").textContent = C ? `Auto (${feelLabel(C.auto)})` : "Auto";
  if (!plan.list.length){ $("mapWrap").innerHTML = mapSVG(M, null, null); $("rVerdict").textContent = "Beat the boss"; $("rVerdictM").textContent = "Next: the boss."; $("rSub").textContent = "The next act's map shows up in your save once you get there."; for (const id of ["rCards","rForks","rPeekBox","rVia"]) $(id).innerHTML = ""; return; }
  const sel = plan.list.find(it=>sig(it.r.p)===S.ui.rSel) || plan.list[0];
  const r = sel.r, next = r.p[0], nt = M.pts[next].t;
  const inRoom = M.inRoom && curNode(M)!==M.start;
  $("rVerdict").innerHTML = `${inRoom?"After this room: ":"Next: "}<b>${esc(TYPE_NAME[nt])}</b>, ${esc(directionTo(M, plan.cur, next))}.`;
  $("rVerdictM").innerHTML = $("rVerdict").innerHTML;
  const who = S.coop && C.weakest && !C.weakest.me ? ` Planning around the lowest HP in your party (${CLASSES[C.weakest.cls]?.label||"a teammate"}).` : "";
  $("rSub").textContent = routeSummary(r) + who;
  $("mapWrap").innerHTML = mapSVG(M, plan, r);
  $("rVia").innerHTML = plan.via ? `<div class="banner small"><span>Planning through the ${esc(TYPE_NAME[M.pts[plan.via].t].toLowerCase())} on row ${rowOf(plan.via)}.</span><button class="mini" type="button" id="rViaClear">Clear</button></div>` : `<p class="small muted" style="margin:0 0 8px">Tap a room on the map to plan a route through it.</p>`;
  $("rCards").innerHTML = plan.list.map(it=>{ const [rw, rc] = riskWord(it.r.risk);
    return `<button type="button" class="rcard" data-rsel="${esc(sig(it.r.p))}" aria-pressed="${it===sel}">
      <span class="rc-top"><b>${esc(it.label)}</b><span class="rcounts">${countsHTML(it.r)}</span></span>
      <span class="small muted">${esc(routeSummary(it.r))}</span>
      <span class="small">About ${esc(hpText(it.r.hBoss, C))} going into the boss · Risk <span class="${rc}">${rw}</span></span></button>`; }).join("");
  const forks = forksAhead(M, {...plan, best:r});
  $("rForks").innerHTML = forks.length ? forks.map(f=>{
    const kids = [...M.pts[f.from].k].sort((x,y)=>colOf(x)-colOf(y));
    const types = kids.map(k=>M.pts[k].t), dup = new Set(types).size < types.length;
    const label = k => TYPE_NAME[M.pts[k].t].toLowerCase() + (dup ? ` (${posShort(M, f.from, k)})` : "");
    const others = kids.filter(k=>k!==f.chosen);
    const ifs = [];
    if (f.lo) ifs.push(`${S.coop?"If anyone drops":"Under"} ${S.coop?"below ":""}${esc(hpText(f.lo.h, C))}, take the ${esc(label(f.lo.k))} instead: ${esc(aheadShort(f.lo.r))}.`);
    if (f.hi) ifs.push(`At ${esc(hpText(f.hi.h, C))} or more${S.coop?" for everyone":""}, the ${esc(label(f.hi.k))} pays off: ${esc(aheadShort(f.hi.r))}.`);
    const lab = label(f.chosen);
    return `<li><b>Row ${rowOf(f.chosen)}:</b> ${esc(lab[0].toUpperCase()+lab.slice(1))} <span class="muted small">(plan)</span>${others.length?` <span class="muted">or ${esc(others.map(label).join(", "))}</span>`:""}
      <div class="small muted">${ifs.length ? ifs.join(" ") : f.next ? "Best at any HP." : ""}</div></li>`;
  }).join("") : '<li class="muted">No forks left before the boss.</li>';
  // what's coming
  const a2 = a;
  if (S.ui.rPeek){
    const ev = M.evQ[0], e = ev && eventFor(ev);
    const best = e ? e.choices.map(c=>({c, ...scoreChoice(c,a2)})).filter(s=>!s.blocked && s.c.spec.length).sort((x,y)=>y.v-x.v)[0] : null;
    $("rPeekBox").innerHTML = `<ul class="peek">
      ${M.nextFight?`<li><span class="rc"><i class="f-m">M</i></span>Next fight: <b>${esc(niceId(M.nextFight))}</b></li>`:""}
      ${M.nextElite?`<li><span class="rc"><i class="f-e">E</i></span>Next elite: <b>${esc(niceId(M.nextElite))}</b></li>`:""}
      ${ev?`<li><span class="rc"><i class="f-q">?</i></span>Next event, probably: <b>${esc(e?.name||niceId(ev))}</b>${e?.choices.some(c=>c.grp)?` <span class="muted">(pick depends on the case)</span>`:best?` <span class="muted">(pick ${esc(best.c.t)})</span>`:""}${M.evQ[1]?`<div class="small muted">Then ${esc(M.evQ.slice(1,3).map(x=>eventFor(x)?.name||niceId(x)).join(", "))}.</div>`:""}</li>`:""}
    </ul><p class="small muted" style="margin:4px 0 0">Read from your save. A ? room can still turn into a fight or shop. Event values now count toward route scores.</p>`;
  } else $("rPeekBox").innerHTML = `<p class="small muted" style="margin:0">Your save also knows which fight, elite and event come next. Turn on Peek ahead to see them and plan around the next event.</p>`;
  $("rNote").textContent = `How this works: fight damage scales with the act, your Ascension and how strong your deck looks${S.ui.rFeel==="auto"||!S.ui.rFeel?` (Auto reads it as ${feelLabel(C.auto)})`:""}. Elites are worth a relic but cost HP, shops are worth more the more Gold you carry, and rest sites heal when you need it. These are my estimates, not win-rate data.`;
}

// ---------- event options from the game's own text (read from its files on this PC) ----------
const evTextKey = n => String(n||"").toUpperCase().replace(/^EVENT\./,"").replace(/[^A-Z0-9]/g,"").replace(/^THE/,"");
function gameEvent(idOrName){
  const E = typeof GAME_TEXT!=="undefined" ? GAME_TEXT.events : null; if (!E) return null;
  const k = evTextKey(idOrName); return E[k] || null;
}
// options the game lists that my notes don't cover (offers that change each time, newer options)
function gameEventExtras(idOrName, known, all){
  const g = gameEvent(idOrName); if (!g) return "";
  const kn = known.map(evTextKey);
  const extra = g.opts.filter(o=>all || !kn.some(k=>k && (k.includes(evTextKey(o.t)) || evTextKey(o.t).includes(k))));
  if (!extra.length) return "";
  return `${all ? "" : `<p class="small keep-note" style="margin:8px 0 2px">Other options the game can show here (no notes on them yet):</p>`}<ul class="choices gameopts">${extra.map(o=>`<li><b>${esc(o.t)}</b> <span class="muted">${esc(o.d)}</span></li>`).join("")}</ul>`;
}

// ---------- room help in the Advisor ----------
function shopBoxHTML(a){
  const R = run();
  let plan = "";
  if (R.shop.items.length || (R.shop.unknown||[]).length){ const {best, maw} = planShop(a);
    plan = best.set.length ? `<p class="hero-verdict">Buy <b>${best.set.map(x=>esc(x.label)).join("</b>, <b>")}</b>.</p><p class="small muted" style="margin:2px 0 0">${best.cost} of your ${R.gold} Gold.</p>`
      : `<p class="hero-verdict"><b>Buy nothing.</b></p><p class="small muted" style="margin:2px 0 0">${maw?.skipped?"Keep Maw Bank paying out.":"Nothing here helps your deck enough."}</p>`;
  }
  return `<div class="room-h"><span class="eyebrow">Shop</span>${plan?"":`<b>${R.gold} Gold to spend</b>`}<button class="mini" type="button" data-evdone>Done</button></div>${plan}
    <div class="offer-tools" style="margin-top:6px">${P.sample?`<button class="btn${plan?"":" primary"}" type="button" data-shot>${SHOT_LBL()} of the shop</button>`:""}<button class="btn" type="button" data-view="shop">Open the shop planner</button></div>`;
}
function restBoxHTML(a, M){
  const R = run();
      const plan = M ? planRoutes(M, a) : null;
      const nextBig = plan?.best?.p.slice(0,2).map(k=>M.pts[k]?.t).find(t=>"EB".includes(t));
      const ups = typeof upgradeTargets==="function" ? upgradeTargets(a)[0]?.c.name : null;
      const hpPct = R.hp/R.maxhp;
      const rest = hpPct<0.55 || (nextBig && hpPct<0.75);
      // relics that add rest-site options
      const has = n => hasRelic(n), extra = [];
      const tent = has("Miniature Tent");
      if (has("Shovel")) extra.push(rest && !tent ? "You could Dig (Shovel) for a relic instead, but you need the heal." : "<b>Dig</b> (Shovel) beats upgrading: a random relic is worth more than one upgrade.");
      if (has("Girya")) extra.push(rest && !tent ? "Lift (Girya) can wait until your HP is healthy." : "<b>Lift</b> (Girya) for +1 Strength is strong if you haven't used all 3 lifts, especially early.");
      if (has("Meat Cleaver")) extra.push("You can also Cook here (Meat Cleaver).");
      if (has("Pumpkin Candle")) extra.push("Relight your Pumpkin Candle here if it has gone out.");
      const clones = Object.entries(R.ench||{}).filter(([id,l])=>l.some(e=>e.n==="Clone")).map(([id])=>id==="#strike"?"Strike":id==="#defend"?"Defend":BY[id]?.name).filter(Boolean);
      if (clones.length) extra.push(`You can duplicate ${listJoin(clones)} here (Clone).`);
      if (tent) extra.unshift("<b>Miniature Tent</b>: you can do every option here, so take them all.");
      const pick = tent ? "Do everything" : rest ? "Rest" : has("Shovel") ? "Dig" : "Smith";
      const smithTxt = pick==="Dig" ? "Dig." : ups ? `Upgrade <b>${esc(ups)}</b>.` : "Nothing is left to upgrade, so rest anyway.";
      const big = pick==="Smith" && ups ? `Smith: upgrade <b>${esc(ups)}</b>.` : pick==="Rest" ? `<b>Rest.</b> Heal up.` : pick==="Dig" ? `<b>Dig</b> for a relic.` : `<b>${pick}.</b>`;
      return `<div class="room-h"><span class="eyebrow">Rest site</span><button class="mini" type="button" data-evdone>Done</button></div>
        <p class="hero-verdict">${big}</p>
        ${extra.length?`<p class="small reason" style="margin:6px 0 0">${extra.join(" ")}</p>`:""}
        <p class="small reason" style="margin:6px 0 0">${rest?`You're at ${R.hp}/${R.maxhp} HP${nextBig?` and ${nextBig==="B"?"the boss":"an elite"} is right after this on your route`:""}. Heal.`:hpPct<0.7?`Close call at ${R.hp}/${R.maxhp} HP, but nothing big is right after this on your route. ${smithTxt}`:`${R.hp}/${R.maxhp} HP is healthy${nextBig?`, even with ${nextBig==="B"?"the boss":"an elite"} coming up`:""}. ${smithTxt}`}</p>`;
}
function renderRoomNow(a){
  const box = $("roomNow"), nudge = $("routeNudge"), R = run(), M = R.map;
  if (R.ended && R.floor){ box.hidden = true; box.innerHTML = ""; nudge.hidden = true; $("advice").classList.remove("hasroom"); return; } // run over: the log-it card takes the spot
  if (R.pickNow && M && R.pickNow.at!=null && R.pickNow.at !== M.visited.length) R.pickNow = null; // moved on
  let html = S.ui.combatTips && typeof EXL!=="undefined" && EXL.enc && typeof combatHTML==="function" ? combatHTML() : "";
  if (!html) html = typeof pickNowHTML==="function" ? pickNowHTML(a) : "";
  if (!html) html = typeof pendHTML==="function" ? pendHTML() : "";
  const ev = R.evNow, cur = M ? curNode(M) : null, ct = M && cur ? roomTypeNow(M, R) : null;
  if (html){ /* finish the relic pick first */ }
  else if (ev && ev.ancient){
    const items = S.aOffers.map(id=>BY[id]).filter(Boolean).map(c=>({c,...scoreRelic(c,a)})).sort((x,y)=>y.s-x.s), best = items[0];
    const top = it => (it.R.some(r=>r[1]&&r[0]) ? it.R.filter(r=>r[1]&&r[0]) : it.R.filter(r=>r[1])).sort((x,y)=>Math.abs(y[0])-Math.abs(x[0])).slice(0,2).map(r=>r[1]).join(" · ");
    html = `<div class="room-h"><span class="eyebrow">Ancient${S.asc?` · A${S.asc}`:""}</span><b>${esc(ev.name)}</b><button class="mini" type="button" data-evdone>Done</button></div>
      ${best ? `<p class="hero-verdict">Take <b>${esc(best.c.name)}</b>.</p>
      <ol class="choices anclist">${items.map(it=>`<li class="${it===best?"bestc":""}"><b>${esc(it.c.name)}</b> <span class="muted anc-t">${esc(it.c.text)}</span>
        <div class="small anc-why">${esc(top(it))}</div>
        <button class="mini" type="button" data-took="${esc(it.c.id)}" data-src="a">I took this</button></li>`).join("")}</ol>`
      : ev.unknown?.length ? `<p class="small muted" style="margin:6px 0">No win-rate data for these yet:</p>`
      : `<p class="small" style="margin:6px 0 8px">Press Read screen while its relics are showing and I'll rank them here.</p>
      <button class="btn" type="button" data-view="ancients">Pick them by hand</button>`}`;
    if (ev.unknown?.length) html += `<ol class="choices anclist">${ev.unknown.map(u=>`<li><b>${esc(u.t)}</b> <span class="muted anc-t">${esc(u.e)}</span><div class="small anc-why">No data yet: judge it by your deck.</div></li>`).join("")}</ol>`;
  } else if (ev){
    const e = eventFor(ev.id||ev.name);
    let body = "";
    if (e && e.choices.some(c=>c.grp) && typeof groupedEvent==="function"){
      const ge = groupedEvent(e, a, true);
      body = `<p class="hero-verdict">Match your two choices:</p><p class="small muted" style="margin:0 0 6px">${esc(e.note)}</p>${ge.html}`;
    } else if (e && e.name==="Slippery Bridge" && typeof bridgeHTML==="function"){
      body = `<p class="small muted" style="margin:6px 0">${esc(e.note)}</p>${bridgeHTML(a)}`;
    } else if (e && e.name==="Colorful Philosophers" && typeof colorRank==="function"){
      // the colours on offer change each visit: rank the ones on screen (all five if it wasn't read)
      const COLK = {Red:"ironclad", Green:"silent", Blue:"defect", Orange:"regent", Pink:"necrobinder"};
      const shown = (ev.opts||[]).map(o=>o.t).filter(t=>COLK[t]), eq = (ev.opts||[]).some(o=>/equality/i.test(o.t));
      const ranks = colorRank(a, shown.length ? shown.map(t=>COLK[t]) : null);
      const best = ranks[0];
      body = `<p class="hero-verdict">${best?`Pick <b>${esc(best.color)}</b>.`:"Your call."}</p><p class="small muted" style="margin:0 0 6px">${shown.length?"":"Read the screen to rank only the colours on offer. "}${esc(e.note)}</p>
        <ol class="choices">${ranks.map((r,i)=>`<li class="${i===0?"bestc":""}"><b>${esc(r.color)}</b> <span class="muted">3 ${esc(CLASSES[r.k].label)} cards</span><div class="small muted">Best for your deck: ${esc(listJoin(r.top))}</div></li>`).join("")}
        ${eq?`<li><b>Equality</b> <span class="muted">Obtain Prismatic Shard.</span></li>`:""}</ol>`;
    } else if (e){
      // only the options actually on screen, when the screen was read (some events show a few of many)
      const onScreen = (ev.opts||[]).map(o=>evTextKey(o.t)).filter(Boolean);
      const choices = onScreen.length && e.choices.some(c=>onScreen.includes(evTextKey(c.t))) ? e.choices.filter(c=>onScreen.includes(evTextKey(c.t))) : e.choices;
      const scored = choices.map(c=>({c, ...scoreChoice(c,a)}));
      const best = scored.filter(s=>!s.blocked && s.c.spec.length).sort((x,y)=>y.v-x.v)[0];
      body = `<p class="hero-verdict">${best?`Pick <b>${esc(best.c.t)}</b>.`:"Your call."}</p><p class="small muted" style="margin:0 0 6px">${esc(e.note)}</p>
        <ol class="choices">${scored.sort((x,y)=>(!!x.blocked)-(!!y.blocked) || (y===best)-(x===best) || y.v-x.v).map(s=>`<li class="${s===best?"bestc":""}${s.blocked?" blocked":""}"><b>${esc(s.c.t)}</b> <span class="muted">${esc(s.c.e)}</span>
          ${s.blocked?`<div class="small neg">${esc(s.blocked)}</div>`:s.c.spec.length?`<div class="small muted">${s.out.map(([v,w])=>outTxt(v,w)).join(" · ")}</div>`:""}
          ${s.ench && !s.blocked && typeof enchantNote==="function" ? enchantNote(s.ench) : ""}
          ${!s.blocked && typeof pickNote==="function" ? pickNote(s.c.spec, a, e.name, s.c.t) : ""}
          ${s.blocked?"":`<button class="mini" type="button" data-chose="${esc(e.name)}" data-ci="${e.choices.indexOf(s.c)}">I chose this</button>`}</li>`).join("")}</ol>${gameEventExtras(e.name, e.choices.map(c=>c.t))}`;
    } else if (ev.opts?.length){
      body = `<p class="small muted" style="margin:6px 0">This one isn't in my event notes, so here's what the screenshot shows.</p><ol class="choices">${ev.opts.map(o=>`<li${o.locked?' class="blocked"':""}><b>${esc(o.t)}</b> <span class="muted">${esc(o.e)}</span></li>`).join("")}</ol>`;
    } else if (gameEvent(ev.id || ev.name)){
      body = `<p class="small keep-note" style="margin:6px 0">This one isn't in my event notes yet. Its options, from the game's own text:</p>${gameEventExtras(ev.id || ev.name, [], true)}`;
    } else {
      body = `<p class="small muted" style="margin:6px 0">This one isn't in my event notes yet. ${P.sample?"Read a screenshot of it and I'll ask Claude.":"Send a screenshot of it to Claude in chat for a pick."}</p>`;
    }
    const ask = ev.ask;
    const askHTML = ask?.busy ? `<p class="small" role="status">Asking Claude…</p>`
      : ask?.err ? `<p class="small neg" role="status">${esc(ask.err)}</p>`
      : ask?.best ? `<div class="askres" role="status"><b>Claude: pick ${esc(ask.opts?.[ask.best-1]?.t || "option "+ask.best)}.</b> ${esc(ask.why)}</div>` : "";
    const canAsk = P.sample && (e || ev.opts?.length) && e?.name!=="Slippery Bridge";
    html = `<div class="room-h"><span class="eyebrow">Event</span><b>${esc(e?.name||ev.name)}</b><button class="mini" type="button" data-evdone>Done</button></div>${body}${EXE && S.live ? `<p class="small keep-note ev-got">No need to enter what you get: it's added on its own when you pick your next room.</p>` : ""}
      ${canAsk||askHTML?`<div class="offer-tools" style="margin-top:6px">${canAsk&&!ask?.busy?`<button class="btn" type="button" data-evask>${ask?.best?"Ask again":"Ask Claude for a second opinion"}</button>`:""}</div>${askHTML}`:""}`;
  } else if (M && M.inRoom && cur!==M.start && R.roomDone!==cur && M.act===R.act && !(ct==="R" && R.restDone===R.floor)){
    if (ct==="R"){
      html = restBoxHTML(a, M);
    } else if (ct==="$"){
      html = shopBoxHTML(a);
    } else if (ct==="?" && !R.offers.length){ // a card reward after a ? fight takes the spot
      const cands = M.evNear.map(id=>({id, name: eventFor(id)?.name || niceId(id)}));
      html = `<div class="room-h"><span class="eyebrow">? room</span><b>What's in it?</b><button class="mini" type="button" data-evdone>Hide</button></div>
        <div class="small muted" style="margin-top:6px">An event (likely ones first):</div>
        <div class="chips" style="margin-top:4px">${cands.map(c=>`<button class="chip" type="button" data-evpick="${esc(c.id)}">${esc(c.name)}</button>`).join("")}${P.sample?`<button class="chip" type="button" data-shot>${SHOT_LBL()}</button>`:""}<button class="chip" type="button" data-view="events">Find it in the list</button></div>
        <div class="small muted" style="margin-top:8px">Or it turned into:</div>
        <div class="chips" style="margin-top:4px"><button class="chip" type="button" data-roomas="$">The Merchant (shop)</button><button class="chip" type="button" data-roomas="M">A fight</button><button class="chip" type="button" data-roomas="T">A chest</button></div>`;
    }
  }
  const liveRoom = typeof EXE!=="undefined" && EXE && EXL.logOK ? (EXL.room||"") : null; // the exe knows the room from the game log
  if (!html && !ev && liveRoom!=null){
    if (liveRoom==="Merchant" && (R.shop.items.length || (R.shop.unknown||[]).length)) html = shopBoxHTML(a);
    else if (liveRoom==="RestSite" && !EXL.enc && R.restDone!==R.floor) html = restBoxHTML(a, M);
  } else if (!html && !ev && R.shop.items.length && Date.now()-(R.shop.readAt||0) < 20*60*1000) html = shopBoxHTML(a);
  box.hidden = !html; box.innerHTML = html;
  $("advice").classList.toggle("hasroom", !!html);
  // route nudge
  let n = "";
  if (M && M.act===R.act && !html){
    const plan = planRoutes(M, a);
    if (plan.list.length){ const nx = plan.best.p[0], nt = M.pts[nx].t;
      const extra = [typeof potionHint==="function" ? potionHint(nt) : "", nt==="B" && typeof bossLine==="function" ? bossLine(M.bossId) : ""].filter(Boolean);
      n = `<span><b>Map:</b> next, the ${esc(TYPE_NAME[nt].toLowerCase())} on ${esc(directionTo(M, plan.cur, nx))}.${extra.length ? `<span class="small keep-note" style="display:block;margin-top:2px">${esc(extra.join(" "))}</span>` : ""}</span><button class="mini" type="button" data-view="route">Open route</button>`; }
  }
  nudge.hidden = !n; nudge.innerHTML = n;
  $("advice").classList.toggle("empty", !html && !n && $("advice").classList.contains("nooffers") && !$("advice").classList.contains("runover"));

}
async function askEvent(){
  const R = run(), ev = R.evNow; if (!ev || !P.sample) return;
  const e = eventFor(ev.id||ev.name);
  const opts = ev.opts?.length ? ev.opts : (e?.choices||[]).map(c=>({t:c.t, e:c.e}));
  if (!opts.length){ toast("Read a screenshot of the event first so Claude can see its options"); return; }
  ev.ask = {busy:true}; renderRoomNow(analyze());
  const prompt = `You are advising a Slay the Spire 2 player (main branch ${PATCH}) on an event choice.
${runSummaryLines().join("\n")}
Event: ${e?.name||ev.name}
Options:
${opts.map((o,i)=>`${i+1}. ${o.t}: ${o.e}${o.locked?" (locked)":""}`).join("\n")}
Pick the best option for this deck, HP and Gold. Reply with JSON only: {"best": number (1-based option), "why": string (one or two plain sentences)}`;
  let res = null;
  try { res = await P.sample.json(prompt, {modelTier:"default"}); }
  catch(e1){ if (e1?.code!=="rate_limited" && e1?.code!=="not_granted"){ try { const r = await P.sample(prompt, {modelTier:"default"}); res = parseLooseJSON(r?.text); } catch(e2){} } }
  const n = Math.round(+res?.best);
  ev.ask = n>=1 && n<=opts.length ? {best:n, why:String(res.why||"").slice(0,400), opts} : {err:"Couldn't get an answer just now. Try again in a minute."};
  render();
}
function routeCopyLines(){
  const R = run(), M = R.map, out = [];
  if (R.evNow) out.push(`At an event now: ${eventFor(R.evNow.id||R.evNow.name)?.name || R.evNow.name}${R.evNow.opts?.length?` (options: ${R.evNow.opts.map(o=>o.t+": "+o.e).join("; ")})`:""}.`);
  if (M && M.act===R.act){
    const plan = planRoutes(M, analyze());
    if (plan.list.length){
      const p = plan.best, cur = plan.cur;
      out.push(`Map (Act ${M.act}, rows 1-${M.rows-1}, I'm at row ${rowOf(cur)}): route ahead ${p.p.map(k=>`${rowOf(k)}:${TYPE_NAME[M.pts[k].t]}`).join(" > ")}.`);
      out.push(`Options right now: ${[...M.pts[cur].k].sort((x,y)=>colOf(x)-colOf(y)).map(k=>TYPE_NAME[M.pts[k].t]).join(" / ")} (left to right).`);
    }
    if (M.bossId) out.push(`Act boss: ${niceId(M.bossId)}.`);
  }
  return out;
}
// map clicks and keys
document.addEventListener("click", e=>{
  const g = e.target.closest?.("[data-rnode]");
  if (g){ const k = g.dataset.rnode; if (!lastRoutePlan?.reach?.has(k)){ toast("You can't reach that room from here"); return; }
    S.ui.rVia = S.ui.rVia===k ? null : k; S.ui.rSel = null; render(); return; }
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset, R = run();
  if (d.rstyle){ S.ui.rStyle = d.rstyle; S.ui.rSel = null; render(); return; }
  if (d.rfeel){ S.ui.rFeel = d.rfeel; S.ui.rSel = null; render(); return; }
  if (d.rsel){ S.ui.rSel = d.rsel; render(); return; }
  if (b.id==="rViaClear"){ S.ui.rVia = null; render(); return; }
  if (d.evdone!=null){ const M = R.map; R.evNow = null; if (M) R.roomDone = curNode(M); R.restDone = R.floor; if (typeof EXL!=="undefined" && EXL.room==="Merchant") clearShop(R); render(); return; }
  if (d.evpick){ R.evNow = {id:d.evpick, name:niceId(d.evpick), src:"pick"}; render(); return; }
  if (d.roomas){ const M = R.map; if (!M) return; R.roomAs = {key:curNode(M), act:M.act, t:d.roomas};
    if (d.roomas==="$"){ R.shop.items = []; R.shop.unknown = []; R.shop.missed = []; R.shop.room = null; S.view = "shop"; toast("Shop tab ready for this Merchant"); }
    else R.roomDone = curNode(M);
    render(); return; }
  if (d.evask!=null){ askEvent(); return; }
});
document.addEventListener("keydown", e=>{
  const g = e.target.closest?.("[data-rnode]");
  if (g && (e.key==="Enter" || e.key===" ")){ e.preventDefault(); g.dispatchEvent(new MouseEvent("click", {bubbles:true})); }
});
$("rPeek").addEventListener("change", e=>{ S.ui.rPeek = e.target.checked; render(); });
render();
