// ================= ENCHANTMENTS =================
// Which card in your deck should get an enchantment. Effects from Untapped.gg; the values are my estimates.
const ENCHANTS = SA_DATA.enchants.trim().split("\n").map(l=>{ const [name,text,on,from] = l.split("|"); return {name, text, on, from}; });
const ekey = n => keyOf(String(n).replace(/'/g,""));
const ENCH_BY = {}; for (const e of ENCHANTS) ENCH_BY[ekey(e.name)] = e;
const enchName = raw => String(raw||"").replace(/_/g," ").replace(/^Souls Power$/,"Soul's Power").replace(/^Tezcataras Ember$/,"Tezcatara's Ember");
// relics that let you choose cards to enchant when you pick them up
const ENCH_RELICS = {"Kifuda":["Adroit",3,"any",3], "Gnarled Hammer":["Sharp",3,"attack",3], "Royal Stamp":["Royally Approved",0,"attackskill",1],
  "Punch Dagger":["Momentum",5,"attack",1], "Electric Shrymp":["Imbued",0,"skill",1], "Pael's Growth":["Clone",0,"any",1], "Tri-Boomerang":["Instinct",0,"attack",3]};
const BASICS = {
  strike:{id:"#strike", name:"Strike", cost:"1", type:"Attack", text:"Deal 6 damage.", utext:"Deal 9 damage.", tags:["starter"], basic:"strike"},
  defend:{id:"#defend", name:"Defend", cost:"1", type:"Skill", text:"Gain 5 Block.", utext:"Gain 8 Block.", tags:["starter","blk"], basic:"defend"},
};
function cardFeat(c, upg){
  const t = (upg && c.utext) ? c.utext : c.text, cost = String((upg && c.ucost) ? c.ucost : c.cost);
  const costN = /^\d+$/.test(cost) ? +cost : cost==="X" ? 2 : parseInt(cost)||1;
  const dm = t.match(/Deal (\d+) damage( to ALL enemies)?( twice| (\d+) times| X times)?/i);
  const dmg = dm ? +dm[1] : 0;
  const hits = !dm ? 0 : /twice/i.test(dm[3]||"") ? 2 : dm[4] ? +dm[4] : /X times/i.test(dm[3]||"") ? 2.5 : 1;
  const blocks = (t.match(/gain (\d+) Block/gi)||[]).length, block = +((t.match(/gain (\d+) Block/i)||[])[1]||0);
  return {cost:costN, x:cost==="X", dmg, hits, aoe: !!(dm && dm[2]), blocks, block,
    exhausts: (c.tags||[]).includes("exh") || /\bExhaust\.(\s|$)/.test(t), draws: +((t.match(/Draw (\d+)/i)||[])[1]||0),
    energy: (c.tags||[]).includes("nrg"), innate: /Innate/.test(t), retain: /Retain/.test(t), weak: /Weak/.test(t),
    type: c.type, power: c.type==="Power", unplayable: /Unplayable/.test(t)};
}
// how often a card gets played in a fight, roughly
const freqOf = f => f.power ? 0.5 : f.cost===0 ? 1.3 : f.cost===1 ? 1 : f.cost===2 ? 0.8 : 0.6;
function deckEntries(a){
  const R = run(), out = [], ench = R.ench||{};
  const left = (id, n) => n - (ench[id]||[]).length;
  for (const [id,n] of Object.entries(R.deck||{})){ const c = BY[id]; if (c && !c.starter && left(id,n)>0) out.push({c, n:left(id,n), upg:(R.upg[id]||0)>0}); }
  for (const c of CARDS[S.cls].filter(c=>c.starter)) if (left(c.id,1)>0) out.push({c, n:1, upg:!!R.upg[c.id]});
  if (R.strikes - (ench["#strike"]||[]).length > 0) out.push({c:BASICS.strike, n:R.strikes-(ench["#strike"]||[]).length, upg:false});
  if (R.defends - (ench["#defend"]||[]).length > 0) out.push({c:BASICS.defend, n:R.defends-(ench["#defend"]||[]).length, upg:false});
  return out;
}
const ENCH_ON = {
  any: () => true, attack: f => f.type==="Attack", skill: f => f.type==="Skill", power: f => f.power,
  attackskill: f => f.type==="Attack" || f.type==="Skill", exhaust: f => f.exhausts,
  basic: (f,c) => !!c.basic, strike: (f,c) => c.basic==="strike", defend: (f,c) => c.basic==="defend",
};
// value in the same points scoreChoice uses (an upgrade you choose is about 9)
function enchantOn(name, x, c, f, fit, a){
  const fq = freqOf(f), like = (fit-50)*0.06, dmgAll = f.dmg*f.hits*(f.aoe?1.5:1);
  switch (ekey(name)){
    case "SHARP": return f.dmg ? [x*f.hits*(f.aoe?1.5:1)*fq*0.9 + like, `+${x} damage${f.hits>1?` on each of ${f.hits===2.5?"X":f.hits} hits`:""}${f.aoe?" to everyone":""}`] : null;
    case "NIMBLE": return f.blocks ? [x*f.blocks*fq*0.9*(a.gaps?.block?1.3:1) + like, `+${x} Block${f.blocks>1?` on each of its ${f.blocks} Block gains`:""}`] : null;
    case "SWIFT": return [x*2.2*(f.cost<=1?1.1:0.9) + (f.power||f.innate?1:0) + like, `draws ${x} the first time you play it${f.power?" (Powers get played early)":""}`];
    case "CORRUPTED": return f.dmg ? [0.5*dmgAll*fq*0.6 - 2*fq*1.1 + like, `+${Math.round(dmgAll*0.5)} damage a play for 2 HP`] : null;
    case "VIGOROUS": return f.dmg ? [x*0.45*(f.aoe?1.5:1)*(f.cost<=1?1.1:0.9) + (f.innate?1.5:0) + like, `+${x} damage the first time each combat`] : null;
    case "MOMENTUM": return f.dmg ? [x*fq*0.9*Math.min(f.hits,2) + like, `grows by ${x} damage each time you play it`] : null;
    case "INSTINCT": return f.dmg ? [dmgAll*fq*0.5 + like, `doubles its ${f.dmg} damage`] : null;
    case "INKY": return f.unplayable ? null : [(f.weak?0.8:2.5)*fq + like, f.weak?"already applies Weak":"adds 1 Weak each play"];
    case "SOWN": return f.unplayable ? null : [5 + (f.power||f.innate?1.5:0) + (f.cost<=1?1:0) + like, f.power?"a free Power: you always play it early":f.cost===0?"plays for free and refunds 1 Energy":`refunds 1 of its ${f.cost} Energy`];
    case "SPIRAL": { const def = c.basic==="defend"; return [(def?5:6)*0.75*(def && a.gaps?.block?1.4:1) + (def && a.teamDefense?-1:0), def?"plays twice: 10 Block":"plays twice: 12 damage"]; }
    case "STEADY": case "ROYALLY_APPROVED": { if (f.unplayable) return null;
      const v = (f.cost>=2?3:1.2) + (f.x?2:0) + (f.aoe?1:0) + (f.power?1:0) + (fit-50)*0.08 + (ekey(name)==="ROYALLY_APPROVED" ? (f.power?0:1.5) : 0);
      return [v, ekey(name)==="ROYALLY_APPROVED" ? "always in your opening hand, and it waits for the right turn" : f.cost>=2 ? "hold it until you have the Energy" : "hold it for the right turn"]; }
    case "SLITHER": return f.x || f.unplayable ? null : [(f.cost-1.5)*3, f.cost>=2 ? `averages 1.5 Energy instead of ${f.cost}` : "often costs more than it does now"];
    case "SLUMBERING_ESSENCE": return [(f.cost-1)*2 + like, `gets cheaper while you hold it`];
    case "PERFECT_FIT": return [2.5 + (fit-50)*0.1 + (f.power?1:0) + (a.size<20?1:0), "comes back on top after each reshuffle"];
    case "SOULS_POWER": return f.exhausts ? [4 + (f.energy?6:0) + f.draws*1.5 + (fit-50)*0.08, `stops Exhausting${f.energy||f.draws?", so you get it every reshuffle":""}`] : null;
    case "IMBUED": return [Math.min(f.cost,3)*2 + (f.blocks?1.5:0) + like + (f.unplayable?-99:0), `plays itself at the start of every fight${f.cost?` (saves ${f.cost} Energy)`:""}`];
    case "CLONE": return [2 + Math.max(0, fit-50)*0.15, "lets you copy it at Rest Sites"];
    case "GLAM": return [2 + dmgAll*0.25 + f.block*0.25 + (f.power?5:0) + f.draws + like, f.power?"plays twice once a fight: double the Power":"plays twice once a fight"];
    case "ADROIT": return f.unplayable ? null : [x*fq*0.8 + like, `+${x} Block each play`];
  }
  return [2 + like, ""];
}
function enchantTargets(name, x, on, a){
  const test = ENCH_ON[on] || ENCH_ON.any, out = [];
  for (const e of deckEntries(a)){
    const f = cardFeat(e.c, e.upg); if (!test(f, e.c)) continue;
    const fit = e.c.basic ? 32 : Math.max(20, scoreCard(e.c, a).s);
    const r = enchantOn(name, x, e.c, f, fit, a); if (!r || !isFinite(r[0]) || r[0] < -50) continue;
    out.push({id:e.c.id, name:e.c.name + (e.upg?"+":""), v:Math.round(r[0]*10)/10, why:r[1]});
  }
  return out.sort((p,q)=>q.v-p.v);
}
// spec token "ench:Sharp/2/attack[/count]" -> points + the best targets
function enchantValue(raw, a){
  const [nm, xs, on, ns] = String(raw||"").split("/"); const name = enchName(nm), x = +xs||0, n = +ns||1;
  const list = enchantTargets(name, x, on||"any", a);
  const top = list.slice(0, n), v = top.reduce((s,t)=>s+Math.max(t.v, -3), 0);
  return {name, x, n, on:on||"any", list, top, v};
}
const enchLabel = e => `${e.name}${e.x?" "+e.x:""}`;
function enchantNote(en){
  if (!en) return "";
  if (!en.list.length) return `<div class="small neg">No card in your deck can take ${esc(enchLabel(en))}.</div>`;
  const b = en.top, rest = en.list.slice(en.n, en.n+2).filter(t=>t.v>0.3);
  if (!(b[0].v > 0.3)) return `<div class="small ench muted">✦ Nothing in your deck gains much from ${esc(enchLabel(en))}. The least bad is ${esc(b[0].name)}${b[0].why?` (${esc(b[0].why)})`:""}.</div>`;
  return `<div class="small ench">✦ Put ${esc(enchLabel(en))} on <b>${b.map(t=>esc(t.name)).join("</b> and <b>")}</b>${b.length===1&&b[0].why?`: ${esc(b[0].why)}`:""}.${rest.length?` <span class="muted">Next best: ${rest.map(t=>esc(t.name)).join(", ")}.</span>`:""}</div>`;
}
function relicEnchantNote(relicName){
  if (typeof RELIC_PICKS!=="undefined" && (RELIC_PICKS[relicName] || DUPE_RELICS[relicName])) return relicPickNote(relicName);
  const m = ENCH_RELICS[relicName]; if (!m) return "";
  const en = enchantValue(`${m[0].replace(/ /g,"_")}/${m[1]}/${m[2]}/${m[3]}`, analyze());
  const good = en.list.filter(t=>t.v>0.3);
  return good.length ? `<div class="tip-upg">✦ Best cards for ${esc(enchLabel(en))}: ${good.slice(0, Math.max(3,m[3])).map(t=>esc(t.name)).join(", ")}.</div>` : "";
}
// Enchantments reference (Events & potions view)
function renderEnchants(a){
  const box = $("enchList"); if (!box) return;
  box.innerHTML = ENCHANTS.map(e=>{
    const auto = ["goopy","strike"].includes(e.on) || e.name==="Glam", fromCards = e.from==="Cards";
    const t = auto || fromCards ? [] : enchantTargets(e.name, /X/.test(e.text) ? 2 : 0, e.on, a).filter(x=>x.v>0.3).slice(0,2);
    return `<div class="row ench-row"><span class="name">${esc(e.name)}<small>${esc(e.from)}</small></span><span class="txt">${esc(e.text)}${t.length?` <b>Best in your deck: ${t.map(x=>esc(x.name)).join(", ")}.</b>`:auto?` <span class="muted">Applied automatically.</span>`:fromCards?` <span class="muted">Comes on cards that make it.</span>`:` <span class="muted">Nothing in your deck gains much from it yet.</span>`}</span></div>`;
  }).join("");
}
// enchantments read from the save: {cardId: [{n, x}]}, Strikes/Defends under #strike/#defend
function enchFromDeck(deck){
  const out = {};
  for (const c of deck||[]){
    const en = c.enchantment; if (!en?.id) continue;
    const k = strip(c.id); const id = /^STRIKE_/.test(k) ? "#strike" : /^DEFEND_/.test(k) ? "#defend" : SAVE_CARD[k]?.id;
    if (!id) continue;
    const e = ENCH_BY[strip(en.id)]; (out[id] ||= []).push({n: e?.name || niceEnch(en.id), x: en.amount||0});
  }
  return out;
}
const niceEnch = id => strip(id).toLowerCase().split("_").map(w=>w[0].toUpperCase()+w.slice(1)).join(" ");

// ================= COPYING A CARD (Dolly's Mirror) =================
const DUPE_RELICS = {"Dolly's Mirror": "copy"};
function dupTargets(a){
  const R = run(), toxic = hasRelic("Toxic Egg"), out = [];
  const consider = (c, upg, n) => {
    const sc = scoreCard(c, a); let s = sc.s; const why = [];
    const best = sc.R.filter(r=>r[0]>0).sort((p,q)=>q[0]-p[0])[0];
    if (best) why.push(best[1]);
    // a second copy of a payoff helps less when you're short on sources; a second source helps more
    for (const k in ENGINES[S.cls]){
      const isGen = (c.tags||[]).includes("+"+k), isPay = (c.tags||[]).includes("*"+k) && !isGen;
      if (isPay && a.pay[k] >= a.gen[k]/2){ s -= 6; why.push(`you'd have more ${ENGINES[S.cls][k][0]} payoffs than sources`); }
      if (isGen && a.pay[k] >= 2){ s += 4; const m = /Add (\d+)/.exec((upg && c.utext) ? c.utext : c.text); if (m && +m[1] > 2) s += Math.min(6, (+m[1]-2)*2.5); }
    }
    if (c.utext){
      const imp = Math.min(12, upgradeInfo(c).impact*0.4);
      if (upg){ s += imp; why.push("the copy keeps the upgrade"); }
      else if (toxic && c.type==="Skill"){ s += imp; why.push("Toxic Egg upgrades the copy"); }
    }
    out.push({id:c.id, name:c.name+(upg?"+":""), s:Math.round(s), why: why.slice(0,2).join("; ") || "solid card"});
  };
  for (const [id,n] of Object.entries(R.deck||{})){ const c = BY[id]; if (c && !c.starter) consider(c, (R.upg[id]||0)>0, n); }
  for (const c of CARDS[S.cls].filter(c=>c.starter)) consider(c, !!R.upg[c.id], 1);
  return out.sort((p,q)=>q.s-p.s);
}
function dupNote(){
  const t = dupTargets(analyze()).slice(0,3);
  return t.length ? `<div class="tip-upg">✦ Best card to copy: ${t.map(x=>esc(x.name)).join(", ")}.</div>` : "";
}
// relics that make you pick cards when you get them
const RELIC_PICKS = {
  "Precise Scissors":{act:"remove", n:1}, "Empty Cage":{act:"remove", n:2}, "Precarious Shears":{act:"remove", n:2}, "Preserved Fog":{act:"remove", n:3}, "Biiig Hug":{act:"remove", n:4},
  "Pael's Tooth":{act:"tooth", n:5}, "New Leaf":{act:"transform", n:1}, "Astrolabe":{act:"transform", n:3}, "Archaic Tooth":{act:"starter", n:1}, "Claws":{act:"claws", n:6},
  "Pomander":{act:"upgrade", n:1}, "Yummy Cookie":{act:"upgrade", n:4},
  "Lead Paperweight":{act:"choose"}, "Scroll Boxes":{act:"choose"}, "Hefty Tablet":{act:"choose"}, "Massive Scroll":{act:"choose"}, "Orrery":{act:"choose"}, "Kaleidoscope":{act:"choose"}, "Glass Eye":{act:"choose"}, "Lost Coffer":{act:"choose"},
};
const hasPick = name => !!(DUPE_RELICS[name] || ENCH_RELICS[name] || RELIC_PICKS[name]);
// the N weakest cards, counting copies ("2 Strikes")
function weakestCards(a, n, maxKeep){
  const R = run(), copies = k => k==="strike" ? R.strikes : k==="defend" ? R.defends : k==="curse" ? R.curses : (R.deck[k]||1), picks = [];
  for (const c of removalCandidates(a)){ if (maxKeep!=null && c.s > maxKeep) break; const k = Math.min(copies(c.key), n-picks.length); for (let i=0; i<k; i++) picks.push(c); if (picks.length>=n) break; }
  return picks;
}
const groupNames = list => { const m = new Map(); for (const x of list) m.set(x, (m.get(x)||0)+1); return [...m].map(([nm,k])=>k>1 ? `${k} ${nm==="A curse"?"curses":nm+"s"}` : nm); };
function pickPlan(name, a){
  if (DUPE_RELICS[name]){ const t = dupTargets(a); return t[0] ? {title:`Copy ${t[0].name}`, why:t[0].why, next:t.slice(1,3).map(x=>x.name), chips:t.slice(0,3).map(x=>({dupe:x.id, label:`I copied ${x.name}`}))} : null; }
  if (ENCH_RELICS[name]){ const m = ENCH_RELICS[name], en = enchantValue(`${m[0].replace(/ /g,"_")}/${m[1]}/${m[2]}/${m[3]}`, a); const g = en.list.filter(t=>t.v>0.3).slice(0, m[3]);
    return g.length ? {title:`${enchLabel(en)} on ${listJoin(g.map(t=>t.name))}`, why:g[0].why, next:en.list.slice(m[3], m[3]+2).map(t=>t.name), apply:{ench:en, top:g}} : {title:`Nothing gains much from ${enchLabel(en)}`, why:"Pick whatever you play most."}; }
  const p = RELIC_PICKS[name]; if (!p) return null;
  if (p.act==="remove"){ const w = weakestCards(a, p.n); if (!w.length) return {title:"Remove your least useful cards", why:"Nothing in your deck stands out as weak."}; return {title:`Remove ${listJoin(groupNames(w.map(x=>x.n)))}`, why:w[0]?.why||"", apply:{remove:w.map(x=>x.key)}}; }
  if (p.act==="transform"){ const w = weakestCards(a, p.n); if (!w.length) return {title:"Transform your least useful cards", why:"Nothing in your deck stands out as weak."}; return {title:`Transform ${listJoin(groupNames(w.map(x=>x.n)))}`, why:"Transforming your weakest cards gives the biggest jump"+(name==="Astrolabe"?", and Astrolabe upgrades the new cards":"")+"."}; }
  if (p.act==="claws"){ const w = weakestCards(a, p.n, 45); return {title: w.length ? `Turn ${listJoin(groupNames(w.map(x=>x.n)))} into Maul` : "Skip it or pick very few", why:"Only change cards you'd happily lose: Strikes, extra Defends and curses."}; }
  if (p.act==="starter"){ const st = CARDS[S.cls].filter(c=>c.starter).map(c=>c.name); return {title:`Pick ${listJoin(st.length?st:["a starter"])}`.replace(/ and /," or "), why:"Pick a starter you'll keep all run. Strikes and Defends usually get removed later."}; }
  if (p.act==="upgrade"){ const u = upgradeTargets(a).slice(0, p.n); if (!u.length) return {title:"Nothing left to upgrade", why:"Every card that can be upgraded already is."}; return {title:`Upgrade ${listJoin(u.map(x=>x.c.name))}`, why:u[0]?.why||"", apply:{upgrade:u.map(x=>x.c.id)}}; }
  if (p.act==="tooth"){ const u = upgradeTargets(a).slice(0, p.n); if (!u.length) return {title:"Pick cards you can spare for a few fights", why:"They come back after each fight."}; return {title:`Pick ${listJoin(u.map(x=>x.c.name))}`, why:"They come back upgraded, one after each fight, so pick cards you want upgraded rather than bad ones.", apply:{upgrade:u.map(x=>x.c.id)}}; }
  if (p.act==="choose") return {title:"Rank the cards it offers", why:"Read a screenshot of the choices, or tap Offered on each card in the library, and the Advisor ranks them.", shot:true};
  return null;
}
function relicPickNote(name){
  const pl = hasPick(name) ? pickPlan(name, analyze()) : null;
  return pl ? `<div class="tip-upg">✦ ${esc(pl.title)}.</div>` : "";
}
// a box in the Advisor and Shop tabs right after you get one of those relics
function pendHTML(){
  const R = run(), p = R.pend; if (!p) return "";
  const pl = pickPlan(p.relic, analyze()); if (!pl) return "";
  const chips = (pl.chips||[]).map(c=>`<button class="chip" type="button" data-dupe="${esc(c.dupe)}">${esc(c.label)}</button>`).join("");
  const acts = pl.apply ? `<button class="btn primary" type="button" data-pickapply>I did this</button>` : pl.shot && P.sample ? `<button class="btn primary" type="button" data-shot>${SHOT_LBL()}</button>` : "";
  return `<div class="room-h"><span class="eyebrow">${esc(p.relic)}</span><b>${esc(pl.title)}</b><button class="mini" type="button" data-penddone>Done</button></div>
    ${pl.why?`<p class="small" style="margin:6px 0">${esc(pl.why[0].toUpperCase()+pl.why.slice(1))}${/[.!?]$/.test(pl.why)?"":"."}${pl.next?.length?` <span class="muted">Next best: ${pl.next.map(esc).join(", ")}.</span>`:""}</p>`:""}
    ${chips?`<div class="chips">${chips}</div>`:""}${acts?`<div class="offer-tools" style="margin-top:6px">${acts}</div>`:""}`;
}
function startPend(relicName){ if (hasPick(relicName)) run().pend = {relic: relicName}; }
document.addEventListener("click", e=>{
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset, R = run();
  if (d.penddone!=null){ R.pend = null; render(); return; }
  if (d.pickapply!=null){ const pl = R.pend && pickPlan(R.pend.relic, analyze()); const ap = pl?.apply; if (!ap) return; snap();
    if (ap.remove) for (const k of ap.remove) applyRemoval(k);
    if (ap.upgrade) for (const id of ap.upgrade){ const n = R.deck[id] || 1; R.upg[id] = Math.min(n, (R.upg[id]||0)+1); }
    if (ap.ench){ R.ench ||= {}; for (const t of ap.top) (R.ench[t.id] ||= []).push({n:ap.ench.name, x:ap.ench.x}); }
    logPick(`${R.pend.relic}: ${pl.title}`); toast(`${R.pend.relic}: done`, true); R.pend = null; render(); return; }
  if (d.dupe){ snap(); const c = BY[d.dupe]; if (!c) return;
    R.deck[c.id] = (R.deck[c.id]||0) + 1;
    const upg = (R.upg[c.id]||0)>0 || (hasRelic("Toxic Egg") && c.type==="Skill");
    if (upg && c.utext) R.upg[c.id] = Math.min(R.deck[c.id], (R.upg[c.id]||0)+1);
    logPick(`${R.pend?.relic||"Copied"}: copied ${c.name}${upg?"+":""}`); R.pend = null; toast(`Added a copy of ${c.name}`, true); render(); return; }
});

// ================= CHOOSING WHICH CARD (removals, upgrades, transforms, Slippery Bridge) =================
function upgradeTargets(a){
  const R = run();
  const owned = Object.keys(R.deck).map(id=>BY[id]).filter(Boolean);
  const starters = CARDS[S.cls].filter(c=>c.starter && !R.deck[c.id] && !R.upg[c.id]);
  return [...owned.filter(c=>(R.upg[c.id]||0) < R.deck[c.id]), ...starters].filter(c=>c.utext).map(c=>{ const u = upgradeInfo(c), sc = scoreCard(c,a).s;
    return {c, p: u.impact + (sc-50)*0.4 + (c.type==="Power"?4:0), why:u.why}; }).sort((x,y)=>y.p-x.p);
}
// what removing each card is worth, in scoreChoice points (bad cards positive, good cards negative)
function keepScore(key, a){
  const R = run();
  if (key==="curse") return -50;
  if (key==="strike") return 28;
  if (key==="defend") return a.teamDefense ? 30 : (a.gaps.block ? 40 : 34);
  const c = BY[key]; if (!c) return 50;
  let s = scoreCard(c, a).s; if ((R.upg[key]||0)>0 && c.utext) s += Math.min(10, upgradeInfo(c).impact*0.4);
  return s;
}
const removeGain = k => (50 - k) * 0.4;
function deckKeys(){
  const R = run(), out = [];
  if (R.curses>0) out.push({key:"curse", name:"A curse", n:R.curses});
  if (R.strikes>0) out.push({key:"strike", name:"Strike", n:R.strikes});
  if (R.defends>0) out.push({key:"defend", name:"Defend", n:R.defends});
  for (const c of CARDS[S.cls].filter(c=>c.starter)) if (!R.deck[c.id]) out.push({key:c.id, name:c.name+(R.upg[c.id]?"+":""), n:1, starter:true});
  for (const [id,n] of Object.entries(R.deck)){ const c = BY[id]; if (c) out.push({key:id, name:c.name+((R.upg[id]||0)>0?"+":""), n}); }
  return out;
}
function bridgePlan(a){
  const R = run(), B = R.bridge || {holds:0, card:""};
  const keys = deckKeys().map(k=>({...k, g: removeGain(keepScore(k.key, a))}));
  const total = keys.reduce((s,k)=>s+k.n, 0) || 1;
  const hpRisk = 1 + S.asc*0.05;
  // H[j]: what holding on is worth with j holds already used (backward over a few more rerolls)
  const H = [], J = B.holds + 7;
  H[J] = -Infinity;
  for (let j=J-1; j>=B.holds; j--){
    const spent = Array.from({length:j-B.holds}, (_,i)=>3+B.holds+i).reduce((s,x)=>s+x, 0);
    const hp = Math.max(1, R.hp - spent), cost = 3 + j;
    if (cost >= hp){ H[j] = -Infinity; continue; }
    const pen = cost/hp*45*hpRisk*(hp/R.maxhp<0.5?1.6:1);
    H[j] = -pen + keys.reduce((s,k)=>s + k.n/total*Math.max(k.g, H[j+1]), 0);
  }
  const shown = keys.find(k=>k.key===B.card) || null;
  const hold = H[B.holds];
  const ok = keys.filter(k=>k.g >= H[B.holds+1]).sort((x,y)=>y.g-x.g);
  return {B, keys, shown, hold, cost: 3+B.holds, letGo: shown ? shown.g >= hold : null, ok, okShare: ok.reduce((s,k)=>s+k.n,0)/total};
}
function bridgeHTML(a){
  const pl = bridgePlan(a), R = run(), {B, shown} = pl;
  const opts = pl.keys.map(k=>`<option value="${esc(k.key)}"${k.key===B.card?" selected":""}>${esc(k.name)}${k.n>1?` (×${k.n})`:""}</option>`).join("");
  let verdict = `<p class="small muted" style="margin:6px 0 0">Pick the card the game says it will take. I'll tell you whether to let it go or pay HP for a different one.</p>`;
  if (shown){
    const okNames = pl.ok.slice(0,4).map(k=>k.name).join(", ");
    verdict = pl.letGo
      ? `<p class="hero-verdict">Let <b>${esc(shown.name)}</b> go.</p><p class="small muted" style="margin:0">${shown.g>0?"Losing it makes your deck better.":`It's worth less than ${pl.cost} HP and another roll.`}</p>`
      : `<p class="hero-verdict"><b>Hold On</b> (lose ${pl.cost} HP).</p><p class="small muted" style="margin:0">${esc(shown.name)} is worth more than ${pl.cost} HP. About ${Math.round(pl.okShare*100)}% of your deck is fine to lose${okNames?` (${esc(okNames)})`:""}.</p>`;
  }
  return `<div class="bridge">
    <label class="small"><b>Card on the bridge</b> <select data-bridgecard aria-label="Card the bridge will take"><option value="">Pick the card it shows…</option>${opts}</select></label>
    <span class="small muted">${B.holds?`Held on ${B.holds} time${B.holds>1?"s":""}. `:""}Hold On costs ${pl.cost} HP now (you have ${R.hp}).</span>
    ${verdict}
    ${shown?`<div class="offer-tools" style="margin-top:8px"><button class="btn${pl.letGo?" primary":""}" type="button" data-bridgego>I let ${esc(shown.name)} go</button><button class="btn${pl.letGo?"":" primary"}" type="button" data-bridgehold>I held on (−${pl.cost} HP)</button></div>`:""}
  </div>`;
}
// your weakest relic / potion, the best color, doll and so on, for events that take or give one
function weakestRelic(){
  const R = run(), a = analyze(), owned = R.relics.map(id=>BY[id]).filter(r=>r && r.rarity!=="Starter");
  const spent = r => /^Upon pickup/.test(r.text) && !/potion slot|each|whenever|start of/i.test(r.text);
  return owned.map(r=>({r, spent: spent(r), v: spent(r) ? -100 : scoreRelic(r,a).s})).sort((x,y)=>x.v-y.v)[0] || null;
}
function weakestPotion(){ const order = {C:0, B:1, A:2, S:3}; return (run().potionIds||[]).map(id=>BY[id]).filter(Boolean).sort((x,y)=>(order[x.tier]??1)-(order[y.tier]??1))[0] || null; }
// Every other class's cards, ranked by how well their best ones fit your deck (only the given classes, if any).
function colorRank(a, only){
  const COL = {ironclad:"Red", silent:"Green", defect:"Blue", regent:"Orange", necrobinder:"Pink"};
  return Object.keys(CLASSES).filter(k=>k!==S.cls && CARDS[k] && (!only || only.includes(k))).map(k=>{ const top = CARDS[k].filter(c=>!c.starter && (S.coop||!c.coop)).map(c=>({c, s:scoreCard(c,a).s})).sort((x,y)=>y.s-x.s).slice(0,4);
    return {k, color:COL[k], v: top.reduce((s,x)=>s+x.s,0)/Math.max(1,top.length), top: top.slice(0,3).map(x=>x.c.name)}; }).sort((x,y)=>y.v-x.v);
}
function bestColor(a){
  const COL = {ironclad:"Red", silent:"Green", defect:"Blue", regent:"Orange", necrobinder:"Pink"};
  return Object.keys(CLASSES).filter(k=>k!==S.cls && CARDS[k]).map(k=>{ const top = CARDS[k].filter(c=>!c.starter && (S.coop||!c.coop)).map(c=>({c, s:scoreCard(c,a).s})).sort((x,y)=>y.s-x.s).slice(0,4);
    return {k, color:COL[k], v: top.reduce((s,x)=>s+x.s,0)/Math.max(1,top.length), top: top.slice(0,3).map(x=>x.c.name)}; }).sort((x,y)=>y.v-x.v)[0] || null;
}
function bestDoll(a){
  const R = run(), atk = Object.entries(R.deck).reduce((s,[id,n])=>s+(BY[id]?.type==="Attack"?n:0),0) + R.strikes + (a.lead==="shiv"?5:0);
  return [{n:"Daughter of the Wind", v: atk*0.9, why:`you play lots of Attacks${a.lead==="shiv"?", and every Shiv counts":""}`},
    {n:"Mr. Struggles", v:6, why:"steady damage to every enemy that grows each turn"},
    {n:"Bing Bong", v: a.size<=16?5:2, why:"every card you add comes with a copy, which is best in a small, tight deck"}].sort((x,y)=>y.v-x.v)[0];
}
function tinkerTip(a){
  if (a.gaps.scale) return "a Gadget (Power) with Expertise for 2 Strength and 2 Dexterity";
  if (a.gaps.block) return "a Protector (Skill), since you're light on Block";
  if (a.gaps.aoe) return "a Weapon (Attack) with Violence for extra hits";
  if (a.gaps.draw) return "something with Wisdom (draw 3), since you're short on draw";
  return "a Weapon with Violence, or a Gadget with Energized if Energy is your limit";
}
function lingerCount(){
  const R = run(); let hp = R.hp, max = R.maxhp, n = 0;
  for (let d=3; d<14; d++){ const net = d-2, cost = net/Math.max(1,hp)*45*(1+S.asc*0.05); if (cost > 2.2 || (hp-net)/(max+2) < 0.5) break; hp -= net; max += 2; n++; }
  return Math.max(1, n);
}
const EVENT_PICKS = {
  "Relic Trader": t => { const w = weakestRelic(); return w ? `Trade away ${w.r.name}${w.spent?" (its pickup effect is already used)":""}` : ""; },
  "Ranwid the Elder": t => { if (/relic/i.test(t)){ const w = weakestRelic(); return w ? `Give ${w.r.name}${w.spent?" (its pickup effect is already used)":""}` : ""; }
    if (/potion/i.test(t)){ const p = weakestPotion(); return p ? `Give ${p.name}` : ""; } return ""; },
  "The Future of Potions?": t => { const p = weakestPotion(); return p ? `Insert ${p.name}, your weakest potion` : ""; },
  "Colorful Philosophers": (t,a) => { if (!/color/i.test(t)) return ""; const b = bestColor(a); return b ? `Pick ${b.color}: ${CLASSES[b.k].label} cards like ${listJoin(b.top)} fit your deck best` : ""; },
  "Doll Room": (t,a) => /Examine/i.test(t) ? `If it's offered, take ${bestDoll(a).n}: ${bestDoll(a).why}` : "",
  "Tinker Time": (t,a) => /Accept/.test(t) ? `Build ${tinkerTip(a)}` : "",
  "Abyssal Baths": t => { if (!/Immerse/.test(t)) return ""; const n = lingerCount(); return n>1 ? `Linger ${n} times in total, then leave` : "Leave after the first dip: more costs too much HP right now"; },
};
// suggestions under event options that make you pick cards
function pickNote(spec, a, evName, title){
  const out = [];
  const ep = EVENT_PICKS[evName]?.(title||"", a); if (ep) out.push(ep);
  for (const tok of spec){
    const m = tok.match(/^(rm|up|tf)(\d)$/); if (!m) continue; const n = +m[2];
    if (m[1]==="rm" || m[1]==="tf"){
      const R = run(), copies = k => k==="strike" ? R.strikes : k==="defend" ? R.defends : k==="curse" ? R.curses : (R.deck[k]||1);
      const picks = []; for (const c of removalCandidates(a)){ const k = Math.min(copies(c.key), n-picks.length); for (let i=0; i<k; i++) picks.push(c.n); if (picks.length>=n) break; }
      const grouped = [...new Set(picks)].map(nm=>{ const k = picks.filter(x=>x===nm).length; return k>1 ? `${k} ${nm==="A curse"?"curses":nm+"s"}` : nm; });
      if (grouped.length) out.push(`${m[1]==="rm"?"Remove":"Transform"} ${grouped.join(" and ")}`); }
    if (m[1]==="up"){ const u = upgradeTargets(a).slice(0,n); if (u.length) out.push(`Upgrade ${u.map(x=>x.c.name).join(" and ")}`); }
  }
  return out.length ? `<div class="small ench">✦ ${esc(out.join(" · "))}.</div>` : "";
}
document.addEventListener("change", e=>{
  if (e.target.matches?.("[data-bridgecard]")){ const R = run(); R.bridge ||= {holds:0, card:""}; R.bridge.card = e.target.value; render(); }
});
document.addEventListener("click", e=>{
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset, R = run();
  if (d.bridgego!=null){ const k = R.bridge?.card; if (!k) return; snap();
    const nm = deckKeys().find(x=>x.key===k)?.name || k; applyRemoval(k);
    logPick(`Slippery Bridge: lost ${nm}${R.bridge.holds?` after holding on ${R.bridge.holds}×`:""}`);
    R.bridge = null; R.evNow = null; openEvent = null; if (R.map && typeof curNode==="function") R.roomDone = curNode(R.map);
    toast(`Removed ${nm}`, true); render(); return; }
  if (d.bridgehold!=null){ R.bridge ||= {holds:0, card:""}; const cost = 3 + R.bridge.holds;
    R.hp = Math.max(1, R.hp - cost); R.bridge.holds++; R.bridge.card = ""; logPick(`Slippery Bridge: held on (−${cost} HP)`); render(); return; }
});

// ================= EVENTS WITH SEVERAL VERSIONS (The Trial) =================
function choiceItemHTML(s, isBest, e, a){
  return `<li class="${isBest?"bestc":""}${s.blocked?" blocked":""}"><b>${esc(s.c.t)}</b> <span class="muted">${esc(s.c.e)}</span>
    ${s.blocked?`<div class="small neg">${esc(s.blocked)}</div>`:s.c.spec.length?`<div class="small muted">${s.out.map(([v,w])=>outTxt(v,w)).join(" · ")}</div>`:""}
    ${s.ench && !s.blocked ? enchantNote(s.ench) : ""}${!s.blocked ? pickNote(s.c.spec, a, e.name, s.c.t) : ""}
    ${s.blocked?"":`<button class="mini" type="button" data-chose="${esc(e.name)}" data-ci="${e.choices.indexOf(s.c)}">I chose this</button>`}</li>`;
}
function groupedEvent(e, a, compact){
  const groups = [...new Set(e.choices.map(c=>c.grp).filter(Boolean))];
  const parts = groups.map(g=>{
    const cs = e.choices.filter(c=>c.grp===g).map(c=>({c, ...scoreChoice(c,a)}));
    const best = cs.filter(s=>!s.blocked && s.c.spec.length).sort((x,y)=>y.v-x.v)[0];
    cs.sort((x,y)=>(!!x.blocked)-(!!y.blocked) || (y===best)-(x===best) || y.v-x.v);
    if (compact){ // one line per case; tap it for the reasons
      const open = evGrpOpen===g;
      return {g, best, html:`<div class="evcase${open?" open":""}"><button class="evcase-b" type="button" data-evgrp="${esc(g)}" aria-expanded="${open}">
        <span class="evcase-q">${esc(g)}</span><span class="evcase-a">Pick <b>${esc(best?.c.t||"either")}</b>${best?` <span class="muted">· ${esc(best.c.e)}</span>`:""}</span></button>
        ${open?`<ol class="choices">${cs.map(s=>choiceItemHTML(s, s===best, e, a)).join("")}</ol>`:""}</div>`};
    }
    return {g, best, html:`<div class="evgroup"><div class="small evg-h">If the choices are <b>${esc(g)}</b>, pick <b>${esc(best?.c.t||"either")}</b>.</div><ol class="choices">${cs.map(s=>choiceItemHTML(s, s===best, e, a)).join("")}</ol></div>`};
  });
  return {parts, html: compact ? `<div class="evcases">${parts.map(p=>p.html).join("")}</div>` : parts.map(p=>p.html).join("")};
}

// ================= "CHOOSE A CARD" SCREENS (read from a screenshot) =================
const PICK_VERB = {remove:"remove", upgrade:"upgrade", transform:"transform", enchant:"enchant", copy:"copy", other:"pick"};
function pickNowRank(p, a){
  const R = run(), shown = new Set(p.cards.map(c=>c.key)), nameOf = k => p.cards.find(c=>c.key===k)?.name || BY[k]?.name || k;
  let list = [];
  if (p.purpose==="remove" || p.purpose==="transform"){
    list = p.cards.map(c=>{ const k = keepScore(c.key, a); return {key:c.key, name:c.name, v:-k, why: c.key==="curse" ? "a curse does nothing for you" : c.key==="strike" ? "Strikes are the weakest cards in your deck" : c.key==="defend" ? (a.gaps.block ? "you still need Block, so cut it after the Strikes" : "a Defend is easy to replace") : k < 45 ? "it does little for this deck" : "it's one of your better cards, so only if nothing else is shown"}; });
  } else if (p.purpose==="upgrade"){
    const u = upgradeTargets(a);
    list = p.cards.map(c=>{ const t = u.find(x=>x.c.id===c.key); return {key:c.key, name:c.name, v: t ? t.p : -99, why: t ? t.why : "it's already upgraded or barely changes"}; });
  } else if (p.purpose==="copy"){
    const t = dupTargets(a);
    list = p.cards.map(c=>{ const x = t.find(y=>y.id===c.key); return {key:c.key, name:c.name, v: x ? x.s : (c.key==="strike"||c.key==="defend" ? 0 : -99), why: x ? x.why : "a weak card to have twice"}; });
  } else if (p.purpose==="enchant" && p.enchant && ENCH_BY[ekey(p.enchant)]){
    const en = enchantValue(`${p.enchant.replace(/ /g,"_")}/1/any/1`, a);
    list = p.cards.map(c=>{ const x = en.list.find(y=>y.id===c.key || y.name===c.name); return {key:c.key, name:c.name, v: x ? x.v : -99, why: x ? x.why : "it gains little from it"}; });
  } else {
    list = p.cards.map(c=>({key:c.key, name:c.name, v: keepScore(c.key, a), why: "your strongest card here for this deck"}));
  }
  return list.filter(x=>shown.has(x.key)).sort((x,y)=>y.v-x.v);
}
function pickNowHTML(a){
  const R = run(), p = R.pickNow; if (!p || !p.cards?.length) return "";
  const rank = pickNowRank(p, a), best = rank[0], verb = PICK_VERB[p.purpose] || "pick";
  const label = p.purpose==="enchant" && p.enchant ? `Enchant with ${p.enchant}` : (p.title || `Choose a card to ${verb}`);
  return `<div class="room-h"><span class="eyebrow">On your screen</span><b>${esc(label)}</b><button class="mini" type="button" data-pickdone>Done</button></div>
    ${best?`<p class="hero-verdict">${esc(verb[0].toUpperCase()+verb.slice(1))} <b>${esc(best.name)}</b>.</p><p class="small reason" style="margin:0 0 6px">${esc(best.why[0].toUpperCase()+best.why.slice(1))}.</p>`:""}
    ${rank.length>1?`<p class="small muted" style="margin:0">Then: ${rank.slice(1,4).map(x=>esc(x.name)).join(", ")}.</p>`:""}`;
}
document.addEventListener("click", e=>{
  const b = e.target.closest("button"); if (!b || b.dataset.pickdone==null) return;
  run().pickNow = null; render();
});
