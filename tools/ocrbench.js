// Replays saved reads (Save this read -> captures/*.json with result.ocr) through the page's reader
// (OCR.combine: plain + red channel + zoomed readings, exactly as live) and checks them against
// captures/expected.json: {"<name>": {screen, items:["Name:price", "?relic:154"...], removal, gold, exact:true}}.
// usage: node ocrbench.js <captures dir>   (exe running on 127.0.0.1:47823)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{ const dir=process.argv[2]; const exp=fs.existsSync(path.join(dir,'expected.json'))?JSON.parse(fs.readFileSync(path.join(dir,'expected.json'))):{};
const b=await chromium.launch();const p=await b.newPage(); await p.goto('http://127.0.0.1:47823/'); await p.waitForTimeout(3000);
let pass=0, fail=0;
for (const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json') && f!=='expected.json').sort()){
  const j=JSON.parse(fs.readFileSync(path.join(dir,f))); const r=j.result; if (!r?.ocr?.plain){ console.log("----", f, "(no OCR data saved)"); continue; }
  const out=await p.evaluate(r=>{ if (r.cls) S.cls=r.cls; OCR._idx=null; const x=OCR.combine(r.ocr.plain, r.ocr.red, r.ocr.zoom);
    return {screen:x.screen, gold:x.gold, removal:x.removal_price, items:x.items.map(i=>`${i.name||"?"+i.kind}:${i.price??""}`)}; }, r);
  const e=exp[f.replace(/\.json$/,'')];
  let ok=null, why=[];
  if (e){ if (e.screen!==out.screen) why.push(`screen ${out.screen}≠${e.screen}`);
    if (e.removal!=null && e.removal!==out.removal) why.push(`removal ${out.removal}≠${e.removal}`);
    if (e.gold!=null && e.gold!==out.gold) why.push(`gold ${out.gold}≠${e.gold}`);
    for (const x of e.items||[]) if (!out.items.includes(x)) why.push(`missing ${x}`);
    if (e.exact) for (const x of out.items) if (!(e.items||[]).includes(x)) why.push(`extra ${x}`);
    ok = !why.length; if (ok) pass++; else fail++; }
  console.log(`${ok===true?"PASS":ok===false?"FAIL":"----"} ${f}: ${out.screen} gold=${out.gold} removal=${out.removal} | ${out.items.join(", ")}`);
  if (why.length) console.log("     ", why.join("; "));
}
console.log(`${pass} pass, ${fail} fail`); await b.close(); })();
