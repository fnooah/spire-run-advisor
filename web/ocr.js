// ================= FREE SCREEN READING (Windows' built-in text recognition) =================
// The exe asks Windows to find the text on the screen; this turns that text into the same
// answer the Claude reader gives: which screen it is and what's on offer. Relics and potions
// that show only as icons go through the icon matcher afterwards.
const OCR = {};
OCR.norm = s => String(s||"").toLowerCase().replace(/[^a-z]/g,"");
OCR.index = () => {
  if (OCR._idx && OCR._idx.cls===S.cls && OCR._idx.ev===!!GAME_TEXT.loaded) return OCR._idx;
  const cards = new Map(), relics = new Map(), anyCard = new Map();
  for (const c of [...CARDS[S.cls], ...COLORLESS]) cards.set(OCR.norm(c.name), c);
  for (const c of otherCards()) if (!cards.has(OCR.norm(c.name))) anyCard.set(OCR.norm(c.name), c);
  for (const r of RELICS) relics.set(OCR.norm(r.name), r);
  const events = new Map(EVENTS.map(e=>[OCR.norm(e.name), e]));
  // events my notes don't cover, from the game's own text (title and first-page options)
  for (const e of Object.values(GAME_TEXT.events||{})) if (e?.name && !events.has(OCR.norm(e.name))) events.set(OCR.norm(e.name), {name:e.name, choices:(e.opts||[]).map(o=>({t:o.t, e:o.d}))});
  return OCR._idx = {cls:S.cls, ev:!!GAME_TEXT.loaded, cards, anyCard, relics, events};
};
// Letters Windows mixes up in the game's title font cost half a typo: l/i/1/t, o/0/c/e, rn/m, cl/d, vv/w...
OCR.LOOK = [["l","i"],["i","j"],["l","t"],["o","c"],["o","e"],["c","e"],["a","o"],["n","h"],["u","v"],["b","h"],["f","t"],["g","q"],["y","v"],["s","a"]];
OCR._look = new Set(OCR.LOOK.flatMap(([a,b])=>[a+b,b+a]));
OCR.MULTI = [["rn","m"],["cl","d"],["vv","w"],["ri","n"],["li","h"],["iu","m"],["ii","u"]];
OCR.dist = (a, b) => {
  if (Math.abs(a.length-b.length) > 3) return 99;
  const d = Array.from({length:a.length+1}, (_,i)=>{ const r = new Array(b.length+1).fill(0); r[0] = i; return r; });
  for (let j=0; j<=b.length; j++) d[0][j] = j;
  for (let i=1; i<=a.length; i++) for (let j=1; j<=b.length; j++){
    const x = a[i-1], y = b[j-1];
    d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(x===y ? 0 : OCR._look.has(x+y) ? 0.5 : 1));
    if (i>1 && j>1 && x===b[j-2] && a[i-2]===y) d[i][j] = Math.min(d[i][j], d[i-2][j-2]+1);
    for (const [m, n] of OCR.MULTI){ // two letters read as one, or one as two
      if (i>=m.length && j>=n.length && a.slice(i-m.length,i)===m && b.slice(j-n.length,j)===n) d[i][j] = Math.min(d[i][j], d[i-m.length][j-n.length]+0.5);
      if (i>=n.length && j>=m.length && a.slice(i-n.length,i)===n && b.slice(j-m.length,j)===m) d[i][j] = Math.min(d[i][j], d[i-n.length][j-m.length]+0.5);
    }
  }
  return d[a.length][b.length];
};
// How far off a read may be: none for very short names, a look-alike letter for 4-5 letters,
// a typo (or two look-alikes) for 6-9, two for long names. The best match must also clearly
// beat the next one, so a near-miss between two real names stays unread rather than guessed.
OCR.allow = n => n<4 ? 0 : n<6 ? 0.5 : n<10 ? 1 : 2;
OCR.find = (map, text) => {
  const k = OCR.norm(text); if (k.length<3) return null;
  if (map.has(k)) return map.get(k);
  const lim = OCR.allow(k.length); if (!lim) return null;
  const memo = (OCR._memo ||= new WeakMap()).get(map) || new Map(); OCR._memo.set(map, memo);
  if (memo.has(k)) return memo.get(k);
  let best = null, bd = 99, second = 99;
  for (const [n, x] of map){ if (Math.abs(n.length-k.length)>2) continue; const d = OCR.dist(k, n);
    if (d<bd){ second = bd; bd = d; best = x; } else if (d<second) second = d; }
  const hit = bd <= lim && second-bd >= 0.5 ? best : null;
  if (memo.size > 5000) memo.clear(); memo.set(k, hit); return hit;
};
// a number as Windows reads it in the game's font: "1O5" "l20" "©75" "75." all count
OCR.num = t => { if (!/\d/.test(t||"")) return null; const s = String(t||"").replace(/[OoQD]/g,"0").replace(/[lI|!]/g,"1").replace(/[Ss](?=\d)|(?<=\d)[Ss]/g,"5").replace(/^[^\d]{1,2}(?=\d)/,"").replace(/[.,:;']$/,"");
  if (!/^\d{1,5}$/.test(s)) return null;
  // the Gold coin in front of a price is sometimes read as "0" or "01": "0202" is 202, "01169" is 169
  if (s.length>=4 && /^0/.test(s)) return +s.replace(/^01?/, "") || null;
  return s.length<=4 ? +s : null; };
// every run of 1-4 neighbouring words on a line, so "Cloak and Dagger" is found inside a longer line
OCR.spans = line => { const w = line.words?.length ? line.words : [{text:line.text, box:line.box}], out = [];
  for (let i=0;i<w.length;i++) for (let j=i;j<Math.min(w.length,i+4);j++){ const ws = w.slice(i,j+1), x0 = Math.min(...ws.map(v=>v.box[0])), y0 = Math.min(...ws.map(v=>v.box[1])), x1 = Math.max(...ws.map(v=>v.box[0]+v.box[2])), y1 = Math.max(...ws.map(v=>v.box[1]+v.box[3]));
    out.push({text: ws.map(v=>v.text).join(" "), box:[x0,y0,x1-x0,y1-y0], plus: /\+$/.test(ws[ws.length-1].text), i, j}); }
  return out; };
OCR.interpret = o => {
  const I = OCR.index(), W = o.width||1, H = o.height||1, lines = o.lines||[];
  const all = lines.map(l=>l.text).join("\n"), low = all.toLowerCase();
  const toBox = b => [Math.round(b[0]/W*1000), Math.round(b[1]/H*1000), Math.round((b[0]+b[2])/W*1000), Math.round((b[1]+b[3])/H*1000)];
  const res = {screen:"other", items:[], gold:null, hp:null, removal_price:null, event:null, select:null, ocr:true};
  // top bar: "52/80" HP, then Gold to its right
  const top = lines.filter(l=>l.box[1] < H*0.09);
  for (const l of top) for (const w of l.words||[]){ const m = /^(\d{1,3})\/(\d{1,3})$/.exec(w.text.replace(/\s/g,"").replace(/[Oo]/g,"0").replace(/[lI|]/g,"1")); if (m && +m[2]>=+m[1] && +m[2]>0){ res.hp = [+m[1], +m[2]];
    const g = top.flatMap(x=>x.words||[]).filter(v=>OCR.num(v.text)!=null && v.box[0] > w.box[0]+w.box[2] && v.box[0] < w.box[0]+w.box[2]+W*0.14 && Math.abs(v.box[1]-w.box[1]) < H*0.04).sort((a,b)=>a.box[0]-b.box[0])[0];
    if (g) res.gold = OCR.num(g.text); break; } }
  // names of cards and relics anywhere on screen (not in the top bar)
  const body = lines.filter(l=>l.box[1] >= H*0.09);
  const hits = (map, extra) => { const seen = new Set(), out = [];
    // longest names first, and words already part of a name aren't read again ("Storm" inside "Storm of Steel")
    for (const l of body){ const taken = new Set(); for (const s of OCR.spans(l).sort((a,b)=>b.text.length-a.text.length)){
      let clash = false; for (let q=s.i; q<=s.j; q++) if (taken.has(q)) clash = true; if (clash) continue;
      const x = OCR.find(map, s.text) || (extra && OCR.find(extra, s.text)); if (x) for (let q=s.i; q<=s.j; q++) taken.add(q);
      if (x && !seen.has(x.id)){ seen.add(x.id);
      // an upgraded title ends in "+", which Windows may read as "t", "4" or "*" stuck to the name
      const k = OCR.norm(s.text), nk = OCR.norm(x.name), plus = s.plus || /[+*±]\s*$/.test(s.text) || (k.length===nk.length+1 && k.startsWith(nk.slice(0,-1)) && /[t4]$/i.test(s.text.trim()) && !/t$/i.test(x.name));
      out.push({x, box:s.box, plus}); } } }
    return titlesOnly(out); };
  // A card's name also turns up in other cards' descriptions ("Add a Shiv..."). Titles are in a
  // bigger font, so with 3+ names found, the ones much shorter than the tallest are dropped.
  const titlesOnly = out => { if (out.length<3) return out; const hs = out.map(h=>h.box[3]).sort((a,b)=>b-a), ref = hs[Math.min(1, hs.length-1)];
    return out.filter(h=>h.box[3] >= ref*0.72); };
  // Cards on offer stand in one row: keep the row with the most names, left to right.
  const oneRow = out => { if (out.length<2) return out; let best = [];
    for (const h of out){ const row = out.filter(o=>Math.abs((o.box[1]+o.box[3]/2)-(h.box[1]+h.box[3]/2)) < H*0.05); if (row.length>best.length) best = row; }
    return best.sort((a,b)=>a.box[0]-b.box[0]); };
  // prices stand alone under the goods ("24", "©145"): numbers inside card text ("Deal 15 damage") don't count
  const nums = body.filter(l=>OCR.num(l.text.replace(/\s+/g,""))!=null).flatMap(l=>l.words?.length ? l.words : [{text:l.text, box:l.box}])
    .map(w=>({...w, n:OCR.num(w.text)})).filter(w=>w.n!=null && w.n>=10 && w.n<1000)
    // the same price read twice (the zoomed pass overlaps itself): keep one
    .filter((w,i,all)=>!all.slice(0,i).some(v=>v.n===w.n && Math.abs(v.box[0]+v.box[2]/2-w.box[0]-w.box[2]/2) < W*0.03 && Math.abs(v.box[1]-w.box[1]) < H*0.035));
  if (/end turn/.test(low)) { res.screen = "combat"; return res; }
  if (/\blegend\b/.test(low) && /\bunknown\b/.test(low) && /\belite\b/.test(low)) { res.screen = "map"; return res; }
  if (/what shall i do|\bsmith\b/.test(low) && /\brest\b/.test(low)) { res.screen = "rest"; return res; }
  const sel = /choose (?:a|an|\d+|any number of) cards? to (remove|upgrade|transform|enchant|copy|duplicate)/.exec(low);
  if (sel){ const purpose = {duplicate:"copy"}[sel[1]] || sel[1];
    res.screen = "card_select"; res.select = {title: lines.find(l=>/choose/i.test(l.text))?.text || "", purpose, enchant:null, cards: hits(I.cards, I.anyCard).map(h=>({name:h.x.name, upgraded:h.plus}))};
    return res; }
  const cards = hits(I.cards, I.anyCard);
  if (/choose\W{0,3}(a\W{0,2})?card/.test(low) || (cards.length>=2 && cards.length<=4 && /\bskip\b/.test(low) && nums.length<3)){
    res.screen = "card_reward"; res.items = oneRow(cards).slice(0,5).map(h=>({name:h.x.name, kind:"card", upgraded:h.plus, sure:true})); return res; }
  // the Fake Merchant's stall (an event): only fake relics, shown as icons with prices
  if (!cards.length && nums.length>=3 && /fake merchant/i.test(String(run().evNow?.name||"")+" "+all)){
    res.screen = "shop"; res.fake = true;
    for (const n of nums){ const s = n.box[3]*3.2, x = n.box[0]+n.box[2]/2; res.items.push({name:"", kind:"relic", price:n.n, sure:false, icon:"", box: toBox([x-s/2, n.box[1]-s*1.15, s, s])}); }
    return res; }
  // a shop: prices under the goods, and the card removal service
  if (/removal|merchant/.test(low) || (nums.length>=5 && cards.length>=2)){
    res.screen = "shop"; const used = new Set();
    // every card title paired with every price that sits below it in its column; the closest
    // pairs are settled first, so one card can't take the price that belongs to its neighbour
    const pairs = [];
    cards.forEach((h, ci)=>{ const b = h.box, cx = b[0]+b[2]/2;
      for (const n of nums){ const nx = n.box[0]+n.box[2]/2, dy = n.box[1]-(b[1]+b[3]);
        if (dy < -b[3] || dy > H*0.3 || Math.abs(nx-cx) > Math.max(b[2]*0.8, W*0.06)) continue; pairs.push({ci, n, d: dy + Math.abs(nx-cx)*2}); } });
    pairs.sort((a,b)=>a.d-b.d); const priceOf = new Map();
    for (const p of pairs) if (!priceOf.has(p.ci) && !used.has(p.n)){ priceOf.set(p.ci, p.n); used.add(p.n); }
    cards.forEach((h, ci)=>{ const p = priceOf.get(ci); res.items.push({name:h.x.name, kind:"card", upgraded:h.plus, price: p ? p.n : null, sure:true}); });
    const rm = lines.find(l=>/removal/i.test(l.text)); if (rm){ const n = nums.filter(v=>!used.has(v)).sort((a,b)=>Math.hypot(a.box[0]-rm.box[0],a.box[1]-rm.box[1])-Math.hypot(b.box[0]-rm.box[0],b.box[1]-rm.box[1]))[0]; if (n){ used.add(n); res.removal_price = n.n; } }
    const cx = b => b[0]+b[2]/2;
    // A price with card text above it is a card whose title didn't read: name it from its text
    // (type, cost and description). Relics and potions have only an icon above their price.
    for (const n of nums.filter(v=>!used.has(v))){
      const col = body.filter(l=>Math.abs(cx(l.box)-cx(n.box)) < W*0.06 && l.box[1] < n.box[1] && l.box[1] > n.box[1]-H*0.3 && !/^\d+$/.test(l.text.trim()) && OCR.num(l.text.replace(/\s+/g,""))==null && !/[@©®]\s*\d/.test(l.text));
      if (!col.some(l=>l.box[1]+l.box[3] > n.box[1]-H*0.12)) continue; // card text ends just above its price
      const words = col.map(l=>l.text).join(" ").split(/\s+/).filter(w=>/[a-z]{2,}/i.test(w));
      if (words.length < 3) continue;
      const cost = col.find(l=>/^[0-9X]$/.test(l.text.trim()) || /^[0-9X]\s/.test(l.text.trim()))?.text.trim()[0];
      const text = `${/^\d$/.test(cost||"") ? cost+"-cost " : ""}${col.map(l=>l.text).join(" ")}`;
      const c = typeof cardFromText==="function" ? cardFromText(text) : null;
      if (c && res.items.some(i=>i.name===c.name)) continue;
      if (!c) continue; // card text it can't place is left out rather than shown as a puzzle
      used.add(n); res.items.push({name: c.name, kind:"card", price:n.n, sure: true, icon: text.slice(0,90)});
    }
    // what's left sits under relics (upper row) and potions (lower row)
    let rest = nums.filter(v=>!used.has(v));
    // no "Card Removal" text on screen: the removal coin is the price far right of the others
    if (res.removal_price==null && rest.length>=2){ const byX = [...rest].sort((p,q)=>cx(q.box)-cx(p.box));
      if (cx(byX[0].box) - cx(byX[1].box) > W*0.06 && byX[0].box[1] > H*0.5){ res.removal_price = byX[0].n; used.add(byX[0]); rest = rest.filter(v=>v!==byX[0]); } }
    let rowsY = []; for (const n of [...rest].sort((p,q)=>p.box[1]-q.box[1])){ const r = rowsY.find(y=>Math.abs(y-n.box[1]) < H*0.03); if (r==null) rowsY.push(n.box[1]); }
    // relics and potions come in rows of three: a lone number off those rows is something else read as a number
    const rowOf = n => rowsY.find(y=>Math.abs(y-n.box[1]) < H*0.03), size = y => rest.filter(n=>rowOf(n)===y).length;
    if (rowsY.filter(y=>size(y)>=2).length>=1){ rest = rest.filter(n=>size(rowOf(n))>=2); rowsY = rowsY.filter(y=>size(y)>=2); }
    for (const n of rest){ const s = n.box[3]*3.2, x = cx(n.box), lowest = rowsY.length>=2 && Math.abs(n.box[1]-rowsY[rowsY.length-1]) < H*0.03;
      res.items.push({name:"", kind: lowest ? "potion" : "relic", price:n.n, sure:false, icon:"", box: toBox([x-s/2, n.box[1]-s*1.05, s, s])}); }
    return res; }
  // an Ancient: its options are relic names
  const rel = hits(I.relics);
  if (rel.filter(h=>h.x.pool==="ancient").length >= 2){ res.screen = "ancient"; res.items = rel.map(h=>({name:h.x.name, kind:"relic", sure:true})); return res; }
  // an event: its title, and the choices from my event notes that show up on screen
  for (const l of body){ const e = OCR.find(I.events, l.text); if (e){
    const opts = e.choices.filter(c=>body.some(b=>OCR.norm(b.text).includes(OCR.norm(c.t.replace(/^\{[^}]*\}/,""))))).map(c=>({title:c.t.replace(/^\{[^}]*\}/,""), text:c.e, locked:false}));
    // options from the game's own text that are on screen (ones that change each visit, like the colours)
    const g = typeof gameEvent==="function" ? gameEvent(e.name) : null;
    for (const o of g?.opts||[]) if (o.t && body.some(b=>OCR.norm(b.text)===OCR.norm(o.t)) && !opts.some(x=>OCR.norm(x.title)===OCR.norm(o.t))) opts.push({title:o.t, text:o.d, locked:false});
    res.screen = "event"; res.event = {name:e.name, options:opts}; return res; } }
  if (rel.length){ res.screen = "relic_choice"; res.items = rel.map(h=>({name:h.x.name, kind:"relic", sure:true})); }
  return res;
};
// How complete a reading is, to decide whether to read again enlarged and which reading to keep.
OCR.thin = r => r.screen==="other"
  || (r.screen==="card_reward" && r.items.length<3) || (r.screen==="card_select" && !r.select?.cards?.length)
  || (r.screen==="shop" && (r.items.filter(i=>i.kind==="card").length<5 || r.items.some(i=>i.price==null) || r.removal_price==null))
  || (r.screen==="event" && !r.event?.options?.length) || (r.screen==="ancient" && r.items.length<3);
OCR.score = r => (r.screen!=="other" ? 10 : 0) + (r.hp ? 2 : 0) + (r.gold!=null ? 1 : 0) + (r.items||[]).filter(i=>i.name).length*2
  + (r.items||[]).filter(i=>i.price!=null).length + (r.removal_price!=null ? 1 : 0) + (r.select?.cards?.length||0)*2 + (r.event?.options?.length||0);
// Lines from a second reading that the first one doesn't already have (by position).
OCR.merge = (base, more) => { const ov = (a, b) => { const ix = Math.min(a[0]+a[2], b[0]+b[2]) - Math.max(a[0], b[0]), iy = Math.min(a[1]+a[3], b[1]+b[3]) - Math.max(a[1], b[1]);
    return ix<=0 || iy<=0 ? 0 : ix*iy / Math.max(1, Math.min(a[2]*a[3], b[2]*b[3])); };
  // a number the first reading garbled ("@iii") gives way to the same spot read as a number
  const garbled = l => OCR.num(l.text.replace(/\s+/g,""))==null && /^[@©®0O]?\s*[0-9iIl|!oOsS]{2,4}$/.test(l.text.trim());
  const add = (more?.lines||[]), lines = base.lines.filter(k=>!(garbled(k) && add.some(l=>ov(k.box, l.box) > 0.5 && OCR.num(l.text.replace(/\s+/g,""))!=null)));
  return {...base, lines: [...lines, ...add.filter(l=>!lines.some(k=>ov(k.box, l.box) > 0.5))]}; };
// From Windows' readings to an answer: the plain reading, plus (in shops) the red-channel one that
// can see red prices, plus (when still thin) the zoomed one. Used live and by the test bench.
OCR.combine = (plain, red, zoom) => {
  const base = red ? OCR.merge(plain, red) : plain; let res = OCR.interpret(base);
  if (zoom){ const rz = OCR.interpret(OCR.merge(base, zoom)); if (OCR.score(rz) > OCR.score(res)){ res = rz; res.zoomed = true; } }
  return res; };
OCR.isShop = (o, res) => res.screen==="shop" || /merchant|removal/i.test((o.lines||[]).map(l=>l.text).join(" "));
// Looks like the Claude reader to the rest of the advisor.
function ocrSample(){
  const call = async () => { throw {code:"unsupported", message:"Windows text reading can't answer questions"}; };
  call.json = async (prompt, opts={}) => {
    const img = [].concat(opts.images||[])[0]; if (!img) throw {code:"image_type"};
    const b64 = await blobToB64(img), soft = async q => { try { return await exeApi("/api/ocr", {image: b64, ...q}, opts.signal); } catch(e){ if (e?.name==="AbortError") throw e; return null; } };
    const plain = await exeApi("/api/ocr", {image: b64}, opts.signal);
    OCR.last = {plain, red: null, zoom: null}; // kept with "Save this read", to test the reader against your real screens
    let res = OCR.interpret(plain);
    // shops: red prices (ones you can't afford) only show up in the red channel
    if (OCR.isShop(plain, res)){ OCR.last.red = await soft({channel: "red"}); res = OCR.combine(plain, OCR.last.red, null); }
    // still thin (screen not known, names or prices missing): read it again enlarged
    if (OCR.thin(res)){ OCR.last.zoom = await soft({zoom: true, channel: OCR.last.red ? "red" : ""}); res = OCR.combine(plain, OCR.last.red, OCR.last.zoom); }
    return res;
  };
  call.limits = async () => ({maxPromptBytes: 1e6, images: {maxCount: 1, maxInputBytes: 2e7, mediaTypes: ["image/jpeg","image/png"]}});
  call.ocr = true;
  return call;
}
