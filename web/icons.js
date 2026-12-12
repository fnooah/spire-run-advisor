// ================= ICON RECOGNITION (relics and potions) =================
// Shops show relics and potions as icons only. Claude marks where each icon is;
// this compares that spot with the game's own icon art (downloaded once by the
// .exe) and with icons you've named before, which it learns from.
const ICON_N = 32;
const ICON_SLUG_FIX = {"The Chosen Cheese":"chosen_cheese"};
const iconSlug = name => ICON_SLUG_FIX[name] || String(name).replace(/['’]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
const ICONS = {refs:new Map(), loading:new Map(), learned:null, alike:new Map(), test:null};
const LEARN_KEY = "sraIconsLearned";
const iconCanvas = (w,h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

function iconLearned(){
  if (!ICONS.learned){ try { ICONS.learned = JSON.parse(localStorage.getItem(LEARN_KEY)) || {}; } catch(e){ ICONS.learned = {}; } }
  return ICONS.learned;
}
function iconLearnedCount(){ return Object.values(iconLearned()).reduce((n,l)=>n+l.length, 0); }
// Remember what an icon looked like on your screen, so next time it's recognized from your own games.
// Kept by the app (not this window's browser storage), so the overlay and the advisor page share them.
function learnIcon(id, desc){
  if (!id || !desc) return;
  const L = iconLearned(); const list = (L[id] ||= []);
  if (list.includes(desc)) return;
  list.unshift(desc); if (list.length > 4) list.length = 4;
  try { localStorage.setItem(LEARN_KEY, JSON.stringify(L)); } catch(e){}
  if (EXE) exeApi("/api/icons/learned", {id, desc}).catch(()=>{});
}
function forgetIcons(){ ICONS.learned = {}; try { localStorage.removeItem(LEARN_KEY); } catch(e){} if (EXE) exeApi("/api/icons/learned", {forget:true}).catch(()=>{}); }
// Fetch the icons named in any window (and hand over ones this window learned before they were shared).
async function iconLoadLearned(){
  if (!EXE) return;
  try { const local = iconLearned(), mine = Object.keys(local).length && !ICONS.synced ? local : null;
    const r = await fetch("/api/icons/learned", mine ? {method:"POST", headers:{"X-Advisor-Token": EXE.token, "Content-Type":"application/json"}, body: JSON.stringify({all: mine})} : {headers:{"X-Advisor-Token": EXE.token}});
    if (r.ok){ ICONS.learned = await r.json() || {}; ICONS.synced = true; try { localStorage.setItem(LEARN_KEY, JSON.stringify(ICONS.learned)); } catch(e){} } } catch(e){}
}

const b64FromBytes = u8 => { let s = ""; for (let i=0;i<u8.length;i++) s += String.fromCharCode(u8[i]); return btoa(s); };
const bytesFromB64 = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i=0;i<s.length;i++) u[i] = s.charCodeAt(i); return u; };

// The game's art for an item, as a 32x32 picture plus a mask of where the icon is.
function iconRef(x){
  if (!EXE) return Promise.resolve(null);
  const kind = x.relic ? "relic" : x.potion ? "potion" : null; if (!kind) return Promise.resolve(null);
  // Yummy Cookie looks different for each character
  const cookie = x.name==="Yummy Cookie" ? "yummy_cookie_"+({necrobinder:"necro"}[S.cls]||S.cls) : null;
  const key = cookie ? x.id+"|"+S.cls : x.id; if (ICONS.refs.has(key)) return Promise.resolve(ICONS.refs.get(key));
  if (ICONS.loading.has(key)) return ICONS.loading.get(key);
  const p = (async ()=>{
    try {
      const r = await fetch(`/api/icon?kind=${kind}&slug=${encodeURIComponent(cookie || iconSlug(x.name.replace(/\?+$/,"")))}`, {headers:{"X-Advisor-Token": EXE.token}});
      if (!r.ok) throw 0;
      const bmp = await createImageBitmap(await r.blob());
      const S = 128, c = iconCanvas(S,S), g = c.getContext("2d", {willReadFrequently:true}); g.drawImage(bmp, 0, 0, S, S);
      const d = g.getImageData(0,0,S,S).data; let x0=S,y0=S,x1=0,y1=0;
      for (let y=0;y<S;y++) for (let xx=0;xx<S;xx++) if (d[(y*S+xx)*4+3] > 60){ if (xx<x0) x0=xx; if (xx>x1) x1=xx; if (y<y0) y0=y; if (y>y1) y1=y; }
      if (x1 <= x0) throw 0;
      const s = Math.max(x1-x0, y1-y0)+1, cx = (x0+x1)/2, cy = (y0+y1)/2, N = ICON_N;
      const o = iconCanvas(N,N), og = o.getContext("2d", {willReadFrequently:true}); og.drawImage(c, cx-s/2, cy-s/2, s, s, 0, 0, N, N);
      const od = og.getImageData(0,0,N,N).data, rgb = new Uint8Array(N*N*3), m = new Uint8Array(N*N); let cnt = 0;
      for (let i=0;i<N*N;i++){ rgb[i*3]=od[i*4]; rgb[i*3+1]=od[i*4+1]; rgb[i*3+2]=od[i*4+2]; if (od[i*4+3] > 128){ m[i] = 1; cnt++; } }
      const ref = cnt > 20 ? {rgb, m, cnt} : null;
      ICONS.refs.set(key, ref); return ref;
    } catch(e){ ICONS.refs.set(key, null); return null; }
    finally { ICONS.loading.delete(key); }
  })();
  ICONS.loading.set(key, p); return p;
}
async function iconRefs(list){
  const out = new Map(); let i = 0;
  const worker = async () => { while (i < list.length){ const x = list[i++]; const r = await iconRef(x); if (r) out.set(x.id, r); } };
  await Promise.all(Array.from({length:8}, worker));
  return out;
}
// What could be in this spot, by screen: shops sell normal relics (the Fake Merchant only fakes),
// chests and relic picks never hold Ancient, event or shop-only relics, Ancients only offer Ancient relics,
// and the Fake Merchant's fakes ("Anchor???") show up nowhere else.
const isFake = r => r.rarity==="Event" && /^Fake /.test(r.name);
function iconPool(kind, ctx={}){
  if (ctx.pool) return ctx.pool;
  const scr = typeof ctx==="string" ? ctx : ctx.screen || "", mine = x => x.pool==="shared" || x.pool===S.cls;
  if (kind==="potion") return POTIONS.filter(mine);
  if (ctx.fake) return RELICS.filter(isFake);
  if (scr==="ancient") return RELICS.filter(r=>r.pool==="ancient");
  if (scr==="shop"){
    // the save knows the next relics of each rarity: a shop's relics come from those
    const h = run().relicHint, own = new Set(run().relics);
    const hinted = h ? [...new Set([...(h.shop||[]), ...["common","uncommon","rare"].flatMap(r=>h[r]||[])])].map(id=>BY[id]).filter(x=>x && !own.has(x.id)) : [];
    if (hinted.length >= 3) return hinted;
    return RELICS.filter(r=>mine(r) && !["Starter","Event","Ancient"].includes(r.rarity));
  }
  if (scr==="treasure" || scr==="relic_choice") return RELICS.filter(r=>mine(r) && !["Starter","Event","Ancient","Shop"].includes(r.rarity));
  return RELICS.filter(r=>(mine(r) || r.pool==="ancient") && !isFake(r)); // events and anything else
}
// which screens an icon can show up on together (look-alikes on different screens never compete)
const iconGroup = r => r.potion ? "potion" : isFake(r) ? "fake" : r.pool==="ancient" ? "ancient" : "normal";

// Every placement of a 32x32 window over the spot, at a few sizes.
function iconWindows(bmp, box){
  const W = bmp.width, H = bmp.height;
  let [x0,y0,x1,y1] = box.map(Number); if (![x0,y0,x1,y1].every(isFinite)) return [];
  x0 = x0/1000*W; x1 = x1/1000*W; y0 = y0/1000*H; y1 = y1/1000*H;
  const side = Math.max(x1-x0, y1-y0) * 1.5, cx = (x0+x1)/2, cy = (y0+y1)/2;
  if (side < 8) return [];
  const C = 72, crop = iconCanvas(C,C), cg = crop.getContext("2d"); cg.drawImage(bmp, cx-side/2, cy-side/2, side, side, 0, 0, C, C);
  const N = ICON_N, c = iconCanvas(N,N), g = c.getContext("2d", {willReadFrequently:true}), out = [];
  for (const s of [34,40,46,52,58,64,70]) for (let y=0; y+s<=C; y+=3) for (let x=0; x+s<=C; x+=3){
    g.clearRect(0,0,N,N); g.drawImage(crop, x, y, s, s, 0, 0, N, N);
    const d = g.getImageData(0,0,N,N).data, rgb = new Uint8Array(N*N*3);
    for (let i=0;i<N*N;i++){ rgb[i*3]=d[i*4]; rgb[i*3+1]=d[i*4+1]; rgb[i*3+2]=d[i*4+2]; }
    out.push(rgb);
  }
  const thumb = iconCanvas(48,48); thumb.getContext("2d").drawImage(crop, 12, 12, 48, 48, 0, 0, 48, 48);
  return {wins: out, thumb: thumb.toDataURL("image/jpeg", 0.8)};
}
const iconDist = (a, ref) => { let s = 0; const m = ref.m, b = ref.rgb; for (let i=0;i<m.length;i++){ if (!m[i]) continue; const j=i*3; s += Math.abs(a[j]-b[j]) + Math.abs(a[j+1]-b[j+1]) + Math.abs(a[j+2]-b[j+2]); } return s/(ref.cnt*3); };
const iconDistFull = (a, b) => { let s = 0; for (let i=0;i<a.length;i++) s += Math.abs(a[i]-b[i]); return s/a.length; };

// Ranks what this spot most likely shows. Returns {rank:[{id,d}], sure, best window, thumbnail}.
async function matchIcon(bmp, box, kind, ctx){
  const w = iconWindows(bmp, box); if (!w.wins?.length) return null;
  const pool = iconPool(kind, ctx), refs = await iconRefs(pool), scores = new Map(), bestWin = new Map();
  for (const [id, ref] of refs){ let best = 1e9, bw = null; for (const win of w.wins){ const d = iconDist(win, ref); if (d < best){ best = d; bw = win; } } scores.set(id, best); bestWin.set(id, bw); }
  // icons you named before count too (they look exactly like your screen)
  const L = iconLearned();
  for (const x of pool){ for (const desc of L[x.id]||[]){ const v = bytesFromB64(desc); let best = 1e9, bw = null; for (const win of w.wins){ const d = iconDistFull(win, v)*0.85; if (d < best){ best = d; bw = win; } } if (!scores.has(x.id) || best < scores.get(x.id)){ scores.set(x.id, best); bestWin.set(x.id, bw); } } }
  const rank = [...scores].map(([id,d])=>({id, d})).sort((p,q)=>p.d-q.d);
  if (!rank.length) return {rank, sure:false, thumb:w.thumb, desc:null};
  // icons the self-test found look alike need a clearer win before it's "sure"
  const alike = rank[1] && ICONS.alike.get(rank[0].id)?.has(rank[1].id);
  // a short list of candidates (a shop's likely relics) can accept a slightly looser match
  const small = pool.length <= 12, limit = small ? 23 : 19;
  const sure = rank[0].d < limit && (!rank[1] || rank[1].d - rank[0].d > (alike ? 9 : small ? 4 : 5));
  const top = bestWin.get(rank[0].id);
  return {rank, sure, thumb: w.thumb, desc: top ? b64FromBytes(top) : null, winsAll: w.wins};
}
// The window that best fits a given answer, for learning after you correct it.
function iconDescFor(m, id){
  const ref = ICONS.refs.get(id); if (!m?.winsAll || !ref) return m?.desc || null;
  let best = 1e9, bw = null; for (const win of m.winsAll){ const d = iconDist(win, ref); if (d < best){ best = d; bw = win; } }
  return bw ? b64FromBytes(bw) : m.desc;
}

// Runs after Claude reads a screenshot: checks every relic and potion it boxed against the icon art.
async function refineIcons(res, blob){
  if (!EXE || !res?.items?.length) return 0;
  await iconLoadLearned(); // icons you named in the other window count too
  const items = res.items.filter(it=>(it.kind==="relic"||it.kind==="potion") && Array.isArray(it.box) && it.box.length===4);
  if (!items.length) return 0;
  let bmp; try { bmp = await createImageBitmap(blob); } catch(e){ return 0; }
  // the Fake Merchant's wares are named with "???" on screen
  const ctx = {screen: res.screen, fake: !!res.fake || res.items.some(it=>/\?\?\?\s*$/.test(it.name||""))}; let fixed = 0;
  for (const it of items){
    const m = await matchIcon(bmp, it.box, it.kind, ctx); if (!m) continue;
    it.iconThumb = m.thumb; it.iconDesc = m.desc;
    const claude = matchName(it.name, it.kind), top = m.rank[0], topX = top && BY[top.id];
    const claudeRank = claude ? m.rank.findIndex(r=>r.id===claude.id) : -1;
    if (m.sure && topX){ if (!claude || claude.id!==top.id) fixed++; it.name = topX.name; it.sure = true; it.iconMatch = Math.round(top.d); }
    else if (claudeRank >= 0 && claudeRank < 3 && m.rank[claudeRank].d - top.d < 4){ it.sure = true; } // the picture agrees with Claude's guess
    else { it.iconGuesses = m.rank.slice(0,4).map(r=>r.id); it.sure = false; }
  }
  return fixed;
}
// Warm up: fetch the shop icons for your character in the background, so the first shop read is quick.
function iconPrefetch(){ if (!EXE) return; const run = async () => { await iconLoadLearned(); await iconRefs([...iconPool("relic", "shop"), ...iconPool("potion", "shop")]); iconSelfTest(); }; setTimeout(()=>(window.requestIdleCallback || setTimeout)(run), 8000); }
// Self-test: compares every icon with every other one of its kind and notes pairs close enough
// to be mixed up, so the matcher asks for a clearer win between those (and Status can say how it went).
async function iconSelfTest(){
  for (const kind of ["relic","potion"]){
    const list = (kind==="relic" ? RELICS : POTIONS).filter(x=>x.pool!=="unknown" && !x.fromGame);
    const refs = [...(await iconRefs(list))];
    let pairs = 0;
    for (let i=0;i<refs.length;i++){
      for (let j=i+1;j<refs.length;j++){
        const [a, ra] = refs[i], [b, rb] = refs[j];
        if (iconGroup(BY[a]) !== iconGroup(BY[b])) continue; // never on the same screen
        const d = (iconDist(rb.rgb, ra) + iconDist(ra.rgb, rb)) / 2;
        if (d < 24){ pairs++; for (const [x,y] of [[a,b],[b,a]]){ if (!ICONS.alike.has(x)) ICONS.alike.set(x, new Set()); ICONS.alike.get(x).add(y); } }
      }
      if (i % 40 === 39) await new Promise(r=>setTimeout(r)); // stay responsive
    }
    (ICONS.test ||= {})[kind] = {icons: refs.length, alike: pairs};
  }
}
if (EXE) iconPrefetch();

// ---- the relic bar: notice a relic the moment it lands in the top bar ----
// Chest and event relics aren't in the game log (only in the save, once you pick the next room).
// While you're in a chest or event room, the advisor peeks at the next empty relic slot every few
// seconds and compares it with the game's own icons: no Claude, no text reading.
const RBAR = {t:null, key:null};
function relicSlotBox(W, H, slot){
  const s = H*0.055, cx = H*(0.081 + 0.063*slot), cy = H*0.112;
  return [ (cx-s/2)/W*1000, (cy-s/2)/H*1000, (cx+s/2)/W*1000, (cy+s/2)/H*1000 ];
}
// A small grey thumbnail of one relic slot, to tell "something new is here" from "still empty".
function slotThumb(bmp, slot){
  const [x0,y0,x1,y1] = relicSlotBox(bmp.width, bmp.height, slot), N = 20, c = iconCanvas(N,N), g = c.getContext("2d", {willReadFrequently:true});
  g.drawImage(bmp, x0/1000*bmp.width, y0/1000*bmp.height, (x1-x0)/1000*bmp.width, (y1-y0)/1000*bmp.height, 0, 0, N, N);
  const d = g.getImageData(0,0,N,N).data, out = new Float32Array(N*N);
  for (let i=0;i<N*N;i++) out[i] = (d[i*4]+d[i*4+1]+d[i*4+2])/3;
  return out;
}
const thumbDiff = (a, b) => { let s = 0; for (let i=0;i<a.length;i++) s += Math.abs(a[i]-b[i]); return s/a.length; };
async function peekBmp(){ try { const r = await fetch("/api/peek", {headers:{"X-Advisor-Token": EXE.token}}); if (!r.ok) return null; return await createImageBitmap(await r.blob()); } catch(e){ return null; } }
// Is there a new relic in the next slot? Only once the slot changed from how it looked when you came in.
async function relicBarCheck(pool, base){
  const bmp = await peekBmp(); if (!bmp) return null;
  const R = run(), slot = R.relics.length, th = slotThumb(bmp, slot);
  if (!base.th || base.slot!==slot){ base.th = th; base.slot = slot; return null; } // the empty slot, for comparing
  if (thumbDiff(th, base.th) < 22) return null; // nothing new there yet
  const m = await matchIcon(bmp, relicSlotBox(bmp.width, bmp.height, slot), "relic", {pool});
  const top = m?.rank[0], next = m?.rank[1];
  if (!top || top.d > 34 || (next && next.d - top.d < 6)) return null; // not sure enough: the save will tell at the next room
  const x = BY[top.id]; return x && !R.relics.includes(x.id) ? x : null;
}
// room: "Treasure"; offered: the relic ids read on the chest screen (only those are compared).
function watchRelicBar(room, offered){
  if (typeof checksHere==="function" && !checksHere()) return;
  const key = `${run().act}:${run().floor}:${room}`;
  if (RBAR.key===key) return; RBAR.key = key; clearTimeout(RBAR.t);
  const started = Date.now(), base = {};
  if (!offered?.length) return;
  const pool = () => offered.map(id=>BY[id]).filter(Boolean);
  const tick = async () => {
    if (RBAR.key!==key || EXL.room!==room || Date.now()-started > 180000) return;
    const x = await relicBarCheck(pool(), base);
    if (RBAR.key!==key) return;
    if (x){ const R = run(); R.relics.push(x.id);
      R.offers = R.offers.filter(id=>!BY[id]?.relic); if (R.map && typeof curNode==="function") R.roomDone = curNode(R.map);
      if (typeof logPick==="function") logPick(`Got ${x.name}`);
      if (SHOT.msg && !SHOT.busy) shotStatus("");
      noteGot([x.name]); save(); render(); RBAR.key = key+":done"; return; }
    RBAR.t = setTimeout(tick, 2500);
  };
  RBAR.t = setTimeout(tick, 300);
}
