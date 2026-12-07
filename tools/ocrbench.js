// Replays saved reads (Save this read -> captures/*.json with result.ocr) through the page's OCR.interpret
// and compares with expected answers in captures/expected.json ({"<name>": {screen, items:["Name:price"], removal, gold}}).
// usage: node ocrbench.js <captures dir>   (exe must be running on 127.0.0.1:47823)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{ const dir=process.argv[2]; const exp=fs.existsSync(path.join(dir,'expected.json'))?JSON.parse(fs.readFileSync(path.join(dir,'expected.json'))):{};
const b=await chromium.launch();const p=await b.newPage(); await p.goto('http://127.0.0.1:47823/'); await p.waitForTimeout(3000);
let pass=0, fail=0;
for (const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json') && f!=='expected.json').sort()){
  const j=JSON.parse(fs.readFileSync(path.join(dir,f))); const r=j.result; if (!r?.ocr?.plain){ console.log(f, "(no OCR data saved)"); continue; }
  const out=await p.evaluate(r=>{ if (r.cls) S.cls=r.cls; OCR._idx=null; let x=OCR.interpret(r.ocr.plain); if (r.ocr.zoom){ const z=OCR.interpret(r.ocr.zoom); if (OCR.score(z)>OCR.score(x)) x=z; }
    return {screen:x.screen, gold:x.gold, removal:x.removal_price, items:x.items.map(i=>`${i.name||"?"+i.kind}:${i.price??""}`)}; }, r);
  const e=exp[f.replace(/\.json$/,'')];
  const ok = e ? (e.screen===out.screen && (e.removal==null||e.removal===out.removal) && (e.gold==null||e.gold===out.gold) && (e.items||[]).every(x=>out.items.includes(x))) : null;
  if (ok===true) pass++; else if (ok===false) fail++;
  console.log(`${ok===true?"PASS":ok===false?"FAIL":"----"} ${f}: ${out.screen} gold=${out.gold} removal=${out.removal} ${out.items.join(", ")}`);
  if (ok===false) console.log("   expected:", JSON.stringify(e));
}
console.log(`${pass} pass, ${fail} fail`); await b.close(); })();
