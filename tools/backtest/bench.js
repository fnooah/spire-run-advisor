// Backtest: replays every card reward from your past runs through the advisor's card scoring.
// usage: node bench.js [label]   (exe on 127.0.0.1:47823)
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{ const D=JSON.parse(fs.readFileSync('/home/claude/bt/decisions.json'));
const b=await chromium.launch();const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:47823/'); await p.waitForTimeout(3000);
const res=await p.evaluate(D=>{
  if (typeof mineAdjust==="function") window.mineAdjust = (x,add)=>{}; // your own win rates come from these same runs: leave them out
  const keep = {cls:S.cls, coop:S.coop, asc:S.asc}; const rows=[];
  const card = id => { const k=String(id).replace(/^CARD\./,""); return SAVE_CARD[k]; };
  for (const d of D){
    if (!CLASSES[d.char]) continue;
    S.cls=d.char; S.coop=d.coop; S.asc=d.asc; S.ui.build={}; const R=run();
    R.deck={}; R.strikes=Math.max(0,CLASSES[d.char].strikes-d.rmStrike); R.defends=Math.max(0,CLASSES[d.char].defends-d.rmDefend); R.curses=0;
    for (const id of d.deck){ const k=String(id).replace(/^CARD\./,""); if (/^(STRIKE|DEFEND)_/.test(k)) continue; if (CURSES.has(k)){ R.curses++; continue; } const x=card(id); if (x && !x.starter) R.deck[x.id]=(R.deck[x.id]||0)+1; }
    R.relics = d.relics.map(id=>SAVE_RELIC[String(id).replace(/^RELIC\./,"")]?.id).filter(Boolean);
    R.act=d.act; R.hp=d.hp; R.maxhp=d.maxhp;
    const a=analyze(); const opts=d.offered.map(card);
    if (opts.some(x=>!x)) continue;
    const sc=opts.map(c=>{ try { return scoreCard(c,a).s; } catch(e){ return -999; } });
    const best=sc.indexOf(Math.max(...sc)); const pi=d.picked ? d.offered.indexOf(d.picked) : -1;
    rows.push({size:a.size, best:Math.max(...sc), win:d.win, act:d.act, cls:d.char, skip:pi<0, agree: pi>=0 && best===pi, rank: pi>=0 ? sc.filter(v=>v>sc[pi]).length : null, n:sc.length, top: Math.max(...sc), lead:a.lead});
  }
  Object.assign(S, keep); return rows; }, D);
const pct=(xs,f)=>xs.length?Math.round(100*xs.filter(f).length/xs.length):0;
const picked=res.filter(r=>!r.skip), W=picked.filter(r=>r.win), L=picked.filter(r=>!r.win);
const line=(lab,xs)=>`${lab.padEnd(14)} n=${String(xs.length).padStart(4)}  same pick: wins ${pct(xs.filter(r=>r.win),r=>r.agree)}%  losses ${pct(xs.filter(r=>!r.win),r=>r.agree)}%`;
console.log(process.argv[2]||"", `decisions=${res.length} (skipped by you: ${res.filter(r=>r.skip).length})`);
console.log(line("all", picked));
for (const a of [1,2,3]) console.log(line("act "+a, picked.filter(r=>r.act===a)));
for (const c of ["silent","ironclad","defect","regent","necrobinder"]) console.log(line(c, picked.filter(r=>r.cls===c)));
console.log("lift (wins - losses):", pct(W,r=>r.agree)-pct(L,r=>r.agree), " chance level:", Math.round(100*picked.reduce((s,r)=>s+1/r.n,0)/picked.length)+"%");
// skip: the advisor says skip when its best option scores under T
for (const [lab,f] of [['50',r=>50],['50/+2 at 22+',r=>r.size>=22?52:50],['50/+3 at 20+',r=>r.size>=20?53:50],['49/+4 at 22+',r=>r.size>=22?53:49],['48 + size/4',r=>45+r.size/4]]){ const T=null; const ag=xs=>pct(xs, r=>(r.best<f(r))===r.skip); const sk=xs=>pct(xs,r=>r.best<f(r));
  console.log(`skip rule ${lab}: matches your take/skip  wins ${ag(res.filter(r=>r.win))}%  losses ${ag(res.filter(r=>!r.win))}%   advisor skips ${sk(res)}% (you skipped ${pct(res,r=>r.skip)}%)`); }
if (errs.length) console.log("ERR", errs.slice(0,3)); await b.close(); })();
