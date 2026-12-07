window.__L = __LIST__;
window.__slug = n => n.toLowerCase().replace(/['’]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
window.__parse = h => {
  const out = {reward:{}, shop:{}};
  const re = /In Act (\d)<\/span><span[^>]*>offered ([\d,.]+K?) times<\/span>([\s\S]*?)(?=In Act \d<\/span>|Smith Stats|Shop Stats|$)/g; let m;
  // card reward section comes before the shop one
  const cut = h.search(/Shop Stats/i), sm = h.search(/Smith Stats/i);
  while ((m = re.exec(h))){
    const body = m[3], kind = m.index < cut ? "reward" : (m.index < (sm>cut?sm:1e12) ? "shop" : null); if (!kind) continue;
    const pk = /<span>(Picked|Bought)<\/span><strong>(\d+)<!-- -->%/.exec(body); if (!pk) continue;
    const aw = /Act Winrate<\/span><div[^>]*><strong>([+-]?\d+)%/.exec(body), rw = /Run Winrate<\/span><div[^>]*><strong>([+-]?\d+)%/.exec(body);
    out[kind][m[1]] = {n: +m[2].replace(/,/g,"").replace(/K$/,"000"), pick: +pk[2], act: aw ? +aw[1] : null, run: rw ? +rw[1] : null};
  }
  return out;
};
window.__R = window.__R || {}; window.__miss = window.__miss || [];
// Run in the browser on sts2.untapped.gg with __LIST__ replaced by [["silent","Noxious Fumes"],...] (bt/ has the card list),
// then: await __run(35000) until every card is read; JSON of __R goes into web/data-online.js.
window.__run = async (ms)=>{ const t0=Date.now(); const todo = __L.filter(([c,n])=>!(c+"|"+n in __R)); let i=0;
 const one=async([c,n])=>{ try { const r = await fetch(`/en/cards/${c}/${__slug(n)}`); if (!r.ok){ __miss.push(c+"|"+n+"|"+r.status); __R[c+"|"+n]=null; return; } __R[c+"|"+n]=__parse(await r.text()); } catch(e){ __miss.push(c+"|"+n+"|err"); } };
 const w=async()=>{ while (i<todo.length && Date.now()-t0<ms){ await one(todo[i++]); } }; await Promise.all([w(),w(),w(),w()]); return [Object.keys(__R).length, __L.length]; };
