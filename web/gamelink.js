// ================= GAME LINK (exact state from a game mod) =================
// With the STS2 MCP mod installed, the game itself says what's on screen: no reading needed.
// The exe polls the mod (read-only) and hands the state over; this turns it into the same
// answers the screen reader gives, and keeps HP, Gold, relics, potions and the map exact.
const glId = (prefix, id) => String(id||"").replace(new RegExp("^"+prefix+"\\."),"");
function glCardName(c){ const x = SAVE_CARD[glId("CARD", c.id||c.card_id)]; return x?.name || c.name || c.card_name || ""; }
function glRelicName(id, name){ return SAVE_RELIC[glId("RELIC", id)]?.name || name || ""; }
function glPotionName(id, name){ return SAVE_POTION[glId("POTION", id)]?.name || name || ""; }
const GL_TYPE = {Monster:"M", Elite:"E", Unknown:"?", RestSite:"R", Shop:"$", Merchant:"$", Treasure:"T", Boss:"B", Start:"A", Ancient:"A", Event:"?"};
function glMap(g){
  const m = g.map; if (!m?.nodes?.length) return null;
  const key = (c,r) => c+","+r, pts = {};
  for (const n of m.nodes) pts[key(n.col,n.row)] = {t: GL_TYPE[n.type] || "M", k:(n.children||[]).map(([c,r])=>key(c,r))};
  const start = m.nodes.find(n=>n.type==="Start" || n.type==="Ancient") || m.nodes.slice().sort((a,b)=>a.row-b.row)[0];
  const boss = m.boss ? key(m.boss.col, m.boss.row) : null;
  if (boss && !pts[boss]) pts[boss] = {t:"B", k:[]};
  if (start) pts[key(start.col,start.row)].t = "A";
  const visited = (m.visited||[]).map(v=>key(v.col,v.row)).filter(k=>pts[k]);
  const cols = m.nodes.map(n=>n.col);
  return {act: g.run?.act || run().act, actId:"", w: Math.max(...cols)+1, rows: m.boss?.row ?? Math.max(...m.nodes.map(n=>n.row)),
    start: start ? key(start.col,start.row) : visited[0], boss, pts, visited, inRoom:false,
    bossId: m.boss?.id || null, boss2: (m.bosses||[])[1]?.id || null, nextElite:null, nextFight:null, evQ:[], evNear:[], odds:{},
    party: (g.players||[g.player]).filter(Boolean).map(p=>({me: !!p.is_local || !g.players, cls: String(p.character||"").replace(/^The /,"").toLowerCase(), hp:p.hp??0, max:p.max_hp||1})),
    loadedAt: Date.now(), fromLink:true};
}
// one game state from the mod
function applyGameLink(g){
  if (!g || !g.state_type || g.state_type==="menu" || g.state_type==="unknown") return false;
  const R = run(), p = g.player||{}; let changed = false;
  // the basics are exact now
  if (p.hp!=null && (R.hp!==p.hp || R.maxhp!==p.max_hp)){ R.hp = p.hp; R.maxhp = p.max_hp||R.maxhp; changed = true; }
  if (p.gold!=null && R.gold!==p.gold){ R.gold = p.gold; changed = true; }
  if (Array.isArray(p.relics)){ const ids = p.relics.map(r=>SAVE_RELIC[glId("RELIC", r.id)]?.id).filter(Boolean); if (ids.join()!==R.relics.join()){ R.relics = ids; changed = true; } }
  if (Array.isArray(p.potions)){ const ids = p.potions.map(x=>SAVE_POTION[glId("POTION", x.id)]?.id).filter(Boolean); if ((R.potionIds||[]).join()!==ids.join() || R.potionSlots!==p.max_potion_slots){ R.potionIds = ids; R.potions = p.potions.length; R.potionSlots = p.max_potion_slots||R.potionSlots; changed = true; } }
  if (g.run){ if (g.run.floor!=null && R.floor!==g.run.floor){ R.floor = g.run.floor; changed = true; } if (g.run.act && R.act!==g.run.act){ R.act = Math.min(3, g.run.act); changed = true; } if (g.run.ascension!=null && S.asc!==g.run.ascension){ S.asc = Math.min(10, g.run.ascension); changed = true; } }
  // the map (every player has it in co-op, not just the host)
  if (g.state_type==="map"){ const M = glMap(g); if (M){ GL.map = M; R.map = M; changed = true; } }
  else if (GL.map && (!R.map || R.map.fromLink)){ R.map = {...GL.map, inRoom:true}; }
  // the screen: the same answer a screen read would give, but exact
  const t = g.state_type, key = t + ":" + JSON.stringify(g[t] || g.card_reward || g.shop || g.event || "").length + ":" + (g.run?.floor||"");
  let res = null;
  if (t==="card_reward") res = {screen:"card_reward", items:(g.card_reward.cards||[]).map(c=>({name:glCardName(c), kind:"card", upgraded:!!c.is_upgraded, sure:true}))};
  else if (t==="shop" && g.shop?.items){ const it = g.shop.items.filter(i=>i.is_stocked!==false);
    res = {screen:"shop", gold:p.gold, removal_price: it.find(i=>i.category==="card_removal")?.price ?? null,
      items: it.filter(i=>i.category!=="card_removal").map(i=>i.category==="card" ? {name:glCardName({id:i.card_id, name:i.card_name}), kind:"card", price:i.price??i.cost, upgraded:!!i.card_is_upgraded, sure:true}
        : i.category==="relic" ? {name:glRelicName(i.relic_id, i.relic_name), kind:"relic", price:i.price??i.cost, sure:true}
        : {name:glPotionName(i.potion_id, i.potion_name), kind:"potion", price:i.price??i.cost, sure:true})}; }
  else if (t==="fake_merchant" && g.fake_merchant?.shop?.items) res = {screen:"shop", gold:p.gold, items: g.fake_merchant.shop.items.filter(i=>i.is_stocked!==false).map(i=>({name:glRelicName(i.relic_id, i.relic_name), kind:"relic", price:i.price??i.cost, sure:true}))};
  else if (t==="treasure" && g.treasure?.relics?.length) res = {screen:"treasure", items: g.treasure.relics.map(r=>({name:glRelicName(r.id, r.name), kind:"relic", sure:true}))};
  else if (t==="relic_select") res = {screen:"relic_choice", items:(g.relic_select.relics||[]).map(r=>({name:glRelicName(r.id, r.name), kind:"relic", sure:true}))};
  else if (t==="event" && g.event && !g.event.in_dialogue){ const e = g.event, opts = (e.options||[]).filter(o=>!o.is_proceed);
    if (e.is_ancient){ res = {screen:"ancient", items: opts.map(o=>({name: o.relic_name || o.title, kind:"relic", sure:true})), event:{name:e.event_name, options: opts.map(o=>({title:o.title, text:o.relic_description||o.description||"", locked:!!o.is_locked}))}}; }
    else res = {screen:"event", event:{name:e.event_name || niceId(e.event_id), options: opts.map(o=>({title:o.title, text:(o.description||"").replace(/\{[^}]*\}/g,"X"), locked:!!o.is_locked}))}}; }
  else if (t==="card_select" && g.card_select?.cards?.length){ const cs = g.card_select, pr = String(cs.prompt||"").toLowerCase();
    const purpose = /remove/.test(pr) ? "remove" : /upgrade/.test(pr) || cs.screen_type==="upgrade" ? "upgrade" : /transform/.test(pr) || cs.screen_type==="transform" ? "transform" : /enchant/.test(pr) ? "enchant" : /copy|duplicate/.test(pr) ? "copy" : "other";
    res = {screen:"card_select", select:{title:cs.prompt, purpose, enchant:null, cards: cs.cards.map(c=>({name:glCardName(c), upgraded:!!c.is_upgraded}))}}; }
  else if (t==="rest_site") res = {screen:"rest"};
  const k2 = res ? JSON.stringify(res) + ":" + (g.run?.floor||"") : key;
  if (res && k2!==GL.key){ GL.key = k2; GL.applying = true; if (res.screen==="shop"){ R.shop.items = []; R.shop.unknown = []; } /* the game's list replaces the old one */ try { applyShot(res); } finally { GL.applying = false; } return true; }
  if (!res && GL.key){ // the screen moved on: drop what it showed
    if (R.offers.length && /"screen":"(card_reward|treasure|relic_choice)"/.test(GL.key)){ R.offers = []; R.offerUpg = {}; changed = true; }
    if (R.pickNow){ R.pickNow = null; changed = true; }
    GL.key = "";
  }
  // combat tips from the exact fight state (no screenshot needed)
  if (/^(monster|elite|boss)$/.test(t) && S.ui.combatTips && g.battle?.turn==="player" && g.battle.is_play_phase){
    const free = !P.sample || P.sample.ocr; // the free planner is instant: re-plan after every card played
    const tk = `${g.run?.floor}:${g.battle.round}` + (free ? `:${g.player?.energy}:${(g.player?.hand||[]).map(c=>c.id).join(",")}:${(g.battle.enemies||[]).map(e=>e.hp).join(",")}` : "");
    if (tk!==GL.turnKey){ GL.turnKey = tk; glCombatPlan(g); } }
  return changed;
}
// The free turn planner: with the game link's exact numbers it plans a turn on this PC, no Claude.
// Simple rules: take a kill if one's there, Block only what's coming, then the most damage per
// energy (Powers and free draw first when it's safe). Claude still plans the tricky turns when it's on.
function glLocalPlan(g){
  const p = g.player||{}, b = g.battle||{};
  const enemies = (b.enemies||[]).filter(e=>e.hp>0);
  if (!enemies.length || !(p.hand||[]).length) return null;
  const weak = n => (p.status||[]).some(x=>/weak/i.test(x.name)) ? Math.floor(n*0.75) : n;
  const atkOf = e => { let n = 0; for (const i of e.intents||[]){ if (!/attack/i.test(i.type||"")) continue;
    const l = String(i.label||""), m = l.match(/(\d+)\s*[x×]\s*(\d+)/); n += m ? (+m[1])*(+m[2]) : (+(l.match(/\d+/)||[0])[0]); } return n; };
  const incoming0 = enemies.reduce((t,e)=>t+atkOf(e), 0);
  const num = (d, re) => { let t = 0; for (const m of d.matchAll(re)) t += (+m[1]) * (m[2] ? +m[2] : 1); return t; };
  const cards = (p.hand||[]).filter(c=>c.can_play!==false).map(c=>{
    const d = String(c.description||""), cost = /^x$/i.test(String(c.cost)) ? (p.energy||0) : (parseInt(c.cost)||0);
    return {c, cost, dmg: num(d, /deal (\d+) damage(?:\s*(\d+) times)?/gi) || num(d, /(\d+) damage/gi),
      blk: num(d, /gain (\d+) block/gi), draw: num(d, /draw (\d+)/gi), nrg: num(d, /gain (\d+) energy/gi) || (/\[energy\]|energy/i.test(d) && /gain/i.test(d) ? 1 : 0),
      all: /all enemies/i.test(d), power: /power/i.test(c.type||""), weakApply: /apply (\d+) weak/i.test(d), target: /enemy/i.test(c.target_type||"")};
  });
  let energy = p.energy||0, gained = 0;
  const plan = [], used = new Set(), foes = enemies.map(e=>({e, hp: e.hp + (e.block||0), atk: atkOf(e)}));
  const incomingNow = () => foes.filter(f=>f.hp>0).reduce((t,f)=>t+f.atk, 0); // dead enemies don't hit
  let weakened = 0;
  const needNow = () => Math.max(0, weak(incomingNow()) - weakened - (p.block||0) - gained);
  let incoming = incoming0, need = needNow();
  const target = () => foes.filter(f=>f.hp>0).sort((x,y)=>x.hp-y.hp)[0];
  const play = (x, on) => { used.add(x); energy -= x.cost; plan.push(`Play ${x.c.name}${x.target && on ? ` on ${on.e.name}` : ""}`);
    if (x.dmg){ if (x.all) foes.forEach(f=>f.hp -= x.dmg); else if (on) on.hp -= x.dmg; }
    if (x.blk) gained += x.blk; if (x.weakApply && on && on.atk) weakened += Math.floor(on.atk*0.25);
    energy += x.nrg; need = needNow(); incoming = incomingNow(); };
  const left = () => cards.filter(x=>!used.has(x) && x.cost<=energy);
  // 1. free energy and draw first
  for (const x of left().filter(x=>x.cost===0 && (x.nrg || x.draw) && !x.dmg)) play(x);
  // 2. a kill this turn (one attack that finishes an enemy)
  for (const f of foes.slice().sort((a,b)=>a.hp-b.hp)){ const k = left().filter(x=>x.dmg && x.dmg>=f.hp).sort((a,b)=>a.cost-b.cost)[0]; if (k){ play(k, f); if (k.all) break; } }
  // 3. Powers early when nothing big is coming
  if (need <= 6) for (const x of left().filter(x=>x.power).sort((a,b)=>a.cost-b.cost)) if (x.cost<=energy) play(x);
  // 4. Block only what's coming (Weak on the attacker counts too)
  const hitter = () => foes.filter(f=>f.hp>0 && f.atk).sort((a,b)=>b.atk-a.atk)[0] || target();
  while (need > 0){ const x = left().filter(x=>x.blk || (x.weakApply && incoming>=8)).sort((a,b)=>(b.blk||incoming*0.25)/(b.cost||0.5)-(a.blk||incoming*0.25)/(a.cost||0.5))[0]; if (!x) break; play(x, x.weakApply ? hitter() : target()); }
  // 5. the rest into damage, best damage per energy first
  for (;;){ const x = left().filter(x=>x.dmg).sort((a,b)=>b.dmg/(b.cost||0.5)-a.dmg/(a.cost||0.5))[0]; if (!x) break; const t = target(); if (!t) break; play(x, t); }
  // 6. anything else useful left (draw, Powers)
  for (const x of left().filter(x=>x.draw || x.power || x.blk)) if (x.cost<=energy) play(x);
  plan.push("End turn");
  const after = Math.max(0, need);
  return {plan, why: incoming ? `${incoming} damage coming${incoming0>incoming ? ` (after the kill)` : ""}${after ? `; you'll still take about ${after}` : ", all of it Blocked"}.` : "Nothing is attacking you this turn: all-in on damage and setup.", danger: after>=10 ? `About ${after} damage gets through` : "", at: Date.now(), enc: EXL.enc||"", local: true};
}
async function glCombatPlan(g){
  if (!P.sample || P.sample.ocr){ const lp = glLocalPlan(g); if (lp){ run().combatNow = lp; render(); } return; }
  const p = g.player||{}, b = g.battle||{};
  const st = s => (s||[]).map(x=>`${x.name} ${x.amount}`).join(", ") || "none";
  const lines = [`Slay the Spire 2 fight, round ${b.round}. Plan the player's turn.`,
    `Player: ${p.character}, ${p.hp}/${p.max_hp} HP, ${p.block||0} Block, ${p.energy}/${p.max_energy} energy${p.stars!=null?`, ${p.stars} stars`:""}. Status: ${st(p.status)}.`,
    p.orbs?.length ? `Orbs: ${p.orbs.map(o=>o.name).join(", ")} (${p.orb_empty_slots} empty slots).` : "",
    `Hand: ${(p.hand||[]).map(c=>`[${c.index}] ${c.name}${c.is_upgraded?"+":""} (cost ${c.cost}${c.star_cost?`, ${c.star_cost} stars`:""}): ${c.description}${c.can_play?"":" — can't play now"}`).join(" | ")}.`,
    `Potions: ${(p.potions||[]).map(x=>`${x.name}: ${x.description}`).join(" | ") || "none"}.`,
    `Draw pile ${p.draw_pile_count}, discard ${p.discard_pile_count}.`,
    `Enemies: ${(b.enemies||[]).map(e=>`${e.name} ${e.hp}/${e.max_hp} HP, ${e.block||0} Block, status: ${st(e.status)}, intent: ${(e.intents||[]).map(i=>`${i.title||i.type} ${i.label||""}`).join(" + ")}`).join(" | ")}.`,
    g.players?.length>1 ? `Co-op: teammates ${g.players.filter(x=>!x.is_local).map(x=>`${x.character} ${x.hp}/${x.max_hp} HP`).join(", ")}; they fight the same enemies.` : "",
    `Reply with JSON only: {"plan":[short steps in order, each naming the card and its target, ending with "End turn"],"why":one or two sentences,"danger":the damage still taken after this plan if it's a lot, else null}. Play to win the fight with the least HP lost.`].filter(Boolean).join("\n");
  try { const r = await P.sample.json(lines, {});
    if (Array.isArray(r?.plan) && r.plan.length){ run().combatNow = {plan:r.plan.slice(0,10).map(x=>String(x).slice(0,120)), why:String(r.why||"").slice(0,300), danger:r.danger?String(r.danger).slice(0,120):"", at:Date.now(), enc:EXL.enc||""}; render(); } }
  catch(e){ console.error(e); }
}
