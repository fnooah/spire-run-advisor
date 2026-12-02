// ================= FREE SCREEN READING (Windows' built-in text recognition) =================
// The exe asks Windows to find the text on the screen; this turns that text into the same
// answer the Claude reader gives: which screen it is and what's on offer. Relics and potions
// that show only as icons go through the icon matcher afterwards.
const OCR = {};
OCR.norm = s => String(s||"").toLowerCase().replace(/[^a-z]/g,"");
OCR.index = () => {
  if (OCR._idx && OCR._idx.cls===S.cls) return OCR._idx;
  const cards = new Map(), relics = new Map(), anyCard = new Map();
  for (const c of [...CARDS[S.cls], ...COLORLESS]) cards.set(OCR.norm(c.name), c);
  for (const c of otherCards()) if (!cards.has(OCR.norm(c.name))) anyCard.set(OCR.norm(c.name), c);
  for (const r of RELICS) relics.set(OCR.norm(r.name), r);
  const events = new Map(EVENTS.map(e=>[OCR.norm(e.name), e]));
  return OCR._idx = {cls:S.cls, cards, anyCard, relics, events};
};
// a name read off the screen: exact, or within a letter or two for longer names
OCR.find = (map, text) => {
  const k = OCR.norm(text); if (k.length<3) return null;
  if (map.has(k)) return map.get(k);
  if (k.length<6) return null;
  let best = null, bd = 99;
  for (const [n, x] of map){ if (Math.abs(n.length-k.length)>2) continue; const d = editDist(k, n); if (d<bd){ bd = d; best = x; } }
  return bd <= (k.length>=10 ? 2 : 1) ? best : null;
};
// every run of 1-4 neighbouring words on a line, so "Cloak and Dagger" is found inside a longer line
OCR.spans = line => { const w = line.words?.length ? line.words : [{text:line.text, box:line.box}], out = [];
  for (let i=0;i<w.length;i++) for (let j=i;j<Math.min(w.length,i+4);j++){ const ws = w.slice(i,j+1), x0 = Math.min(...ws.map(v=>v.box[0])), y0 = Math.min(...ws.map(v=>v.box[1])), x1 = Math.max(...ws.map(v=>v.box[0]+v.box[2])), y1 = Math.max(...ws.map(v=>v.box[1]+v.box[3]));
    out.push({text: ws.map(v=>v.text).join(" "), box:[x0,y0,x1-x0,y1-y0], plus: /\+$/.test(ws[ws.length-1].text)}); }
  return out; };
OCR.interpret = o => {
  const I = OCR.index(), W = o.width||1, H = o.height||1, lines = o.lines||[];
  const all = lines.map(l=>l.text).join("\n"), low = all.toLowerCase();
  const toBox = b => [Math.round(b[0]/W*1000), Math.round(b[1]/H*1000), Math.round((b[0]+b[2])/W*1000), Math.round((b[1]+b[3])/H*1000)];
  const res = {screen:"other", items:[], gold:null, hp:null, removal_price:null, event:null, select:null, ocr:true};
  // top bar: "52/80" HP, then Gold to its right
  const top = lines.filter(l=>l.box[1] < H*0.09);
  for (const l of top) for (const w of l.words||[]){ const m = /^(\d{1,3})\/(\d{1,3})$/.exec(w.text.replace(/\s/g,"")); if (m && +m[2]>=+m[1] && +m[2]>0){ res.hp = [+m[1], +m[2]];
    const g = top.flatMap(x=>x.words||[]).filter(v=>/^\d{1,4}$/.test(v.text) && v.box[0] > w.box[0]+w.box[2] && Math.abs(v.box[1]-w.box[1]) < H*0.04).sort((a,b)=>a.box[0]-b.box[0])[0];
    if (g) res.gold = +g.text; break; } }
  // names of cards and relics anywhere on screen (not in the top bar)
  const body = lines.filter(l=>l.box[1] >= H*0.09);
  const hits = (map, extra) => { const seen = new Set(), out = [];
    for (const l of body) for (const s of OCR.spans(l).sort((a,b)=>b.text.length-a.text.length)){ const x = OCR.find(map, s.text) || (extra && OCR.find(extra, s.text)); if (x && !seen.has(x.id)){ seen.add(x.id); out.push({x, box:s.box, plus:s.plus}); } }
    return out; };
  const nums = body.flatMap(l=>l.words||[]).filter(w=>/^\d{2,3}$/.test(w.text));
  if (/end turn/.test(low)) { res.screen = "combat"; return res; }
  if (/\blegend\b/.test(low) && /\bunknown\b/.test(low) && /\belite\b/.test(low)) { res.screen = "map"; return res; }
  if (/what shall i do|\bsmith\b/.test(low) && /\brest\b/.test(low)) { res.screen = "rest"; return res; }
  const sel = /choose (?:a|an|\d+|any number of) cards? to (remove|upgrade|transform|enchant|copy|duplicate)/.exec(low);
  if (sel){ const purpose = {duplicate:"copy"}[sel[1]] || sel[1];
    res.screen = "card_select"; res.select = {title: lines.find(l=>/choose/i.test(l.text))?.text || "", purpose, enchant:null, cards: hits(I.cards, I.anyCard).map(h=>({name:h.x.name, upgraded:h.plus}))};
    return res; }
  const cards = hits(I.cards, I.anyCard);
  if (/choose\W{0,3}(a\W{0,2})?card/.test(low) || (cards.length>=2 && cards.length<=4 && /\bskip\b/.test(low) && nums.length<3)){
    res.screen = "card_reward"; res.items = cards.slice(0,5).map(h=>({name:h.x.name, kind:"card", upgraded:h.plus, sure:true})); return res; }
  // a shop: prices under the goods, and the card removal service
  if (/removal|merchant/.test(low) || (nums.length>=5 && cards.length>=2)){
    res.screen = "shop"; const used = new Set();
    const priceUnder = b => { let best = null, bd = 1e9; for (const n of nums){ if (used.has(n)) continue; const cx = b[0]+b[2]/2, nx = n.box[0]+n.box[2]/2, dy = n.box[1]-(b[1]+b[3]);
      if (dy < -b[3] || dy > H*0.45 || Math.abs(nx-cx) > Math.max(b[2], W*0.06)) continue; const d = dy + Math.abs(nx-cx)*2; if (d<bd){ bd = d; best = n; } } if (best) used.add(best); return best; };
    for (const h of cards){ const p = priceUnder(h.box); res.items.push({name:h.x.name, kind:"card", upgraded:h.plus, price: p ? +p.text : null, sure:true}); }
    const rm = lines.find(l=>/removal/i.test(l.text)); if (rm){ const n = nums.filter(v=>!used.has(v)).sort((a,b)=>Math.hypot(a.box[0]-rm.box[0],a.box[1]-rm.box[1])-Math.hypot(b.box[0]-rm.box[0],b.box[1]-rm.box[1]))[0]; if (n){ used.add(n); res.removal_price = +n.text; } }
    // prices left over sit under relics and potions: hand their icons to the icon matcher
    for (const n of nums.filter(v=>!used.has(v))){ const s = n.box[3]*3.2, cx = n.box[0]+n.box[2]/2;
      res.items.push({name:"", kind:"relic", price:+n.text, sure:false, icon:"", box: toBox([cx-s/2, n.box[1]-s*1.05, s, s])}); }
    return res; }
  // an Ancient: its options are relic names
  const rel = hits(I.relics);
  if (rel.filter(h=>h.x.pool==="ancient").length >= 2){ res.screen = "ancient"; res.items = rel.map(h=>({name:h.x.name, kind:"relic", sure:true})); return res; }
  // an event: its title, and the choices from my event notes that show up on screen
  for (const l of body){ const e = OCR.find(I.events, l.text); if (e){
    const opts = e.choices.filter(c=>body.some(b=>OCR.norm(b.text).includes(OCR.norm(c.t.replace(/^\{[^}]*\}/,""))))).map(c=>({title:c.t.replace(/^\{[^}]*\}/,""), text:c.e, locked:false}));
    res.screen = "event"; res.event = {name:e.name, options:opts}; return res; } }
  if (rel.length){ res.screen = "relic_choice"; res.items = rel.map(h=>({name:h.x.name, kind:"relic", sure:true})); }
  return res;
};
// Looks like the Claude reader to the rest of the advisor.
function ocrSample(){
  const call = async () => { throw {code:"unsupported", message:"Windows text reading can't answer questions"}; };
  call.json = async (prompt, opts={}) => {
    const img = [].concat(opts.images||[])[0]; if (!img) throw {code:"image_type"};
    const o = await exeApi("/api/ocr", {image: await blobToB64(img)}, opts.signal);
    const res = OCR.interpret(o);
    if (S.ui.combatTips && res.screen==="combat") res.combatNote = "Combat tips need Claude Code or an API key.";
    return res;
  };
  call.limits = async () => ({maxPromptBytes: 1e6, images: {maxCount: 1, maxInputBytes: 2e7, mediaTypes: ["image/jpeg","image/png"]}});
  call.ocr = true;
  return call;
}
