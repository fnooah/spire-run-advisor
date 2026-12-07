// exports, for every past card reward, each option's scoring broken into reason groups
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{ const D=JSON.parse(fs.readFileSync('/home/claude/bt/decisions.json'));
const b=await chromium.launch();const p=await b.newPage(); await p.goto('http://127.0.0.1:47823/'); await p.waitForTimeout(3000);
const rows=await p.evaluate(D=>{
  window.mineAdjust=()=>{}; for (const k in CARD_W) CARD_W[k] = ['power','attack','skill','cost0','cost2p','act1power','act3power'].includes(k) ? 0 : 1; // raw reasons
  const CATS=[["wr",/^Runs that take it|^No win-rate|^Online, Act/],["copy",/[Cc]opy|already have|second copy|Starter card/],["feeds",/^Feeds your/],["more",/^More /],["cash",/^Cashes in/],["nofeed",/^Nothing in your deck feeds/],["off",/^Off your/],
    ["need",/takes turns to kill|Spreads damage|need draw|light on Block for Act|low on HP/],["gapblk",/light on Block$/],["gapaoe",/no AoE yet/],["gapdmg",/need damage/],["gapscale",/doesn't scale/],["gapdraw",/little card draw/],["front",/upfront damage|Falls off late/],["aoe2",/multi-enemy/],["dilute",/dilutes/],["team",/One for All|Blaze|Concoct|Underworld|Imitation|Midnight|Teammates|teammate|Hammer Time|Ignition|Cacophony|Flanking|Outrage|covering defense/]];
  const cat=w=>{ for (const [k,re] of CATS) if (re.test(w)) return k; return "other"; };
  const card=id=>SAVE_CARD[String(id).replace(/^CARD\./,"")]; const out=[];
  D.forEach((d,di)=>{ if (!CLASSES[d.char]) return; S.cls=d.char; S.coop=d.coop; S.asc=d.asc; S.ui.build={}; const R=run();
    R.deck={}; R.strikes=Math.max(0,CLASSES[d.char].strikes-d.rmStrike); R.defends=Math.max(0,CLASSES[d.char].defends-d.rmDefend); R.curses=0;
    for (const id of d.deck){ const k=String(id).replace(/^CARD\./,""); if (/^(STRIKE|DEFEND)_/.test(k)) continue; if (CURSES.has(k)){R.curses++;continue;} const x=card(id); if (x&&!x.starter) R.deck[x.id]=(R.deck[x.id]||0)+1; }
    R.relics=d.relics.map(id=>SAVE_RELIC[String(id).replace(/^RELIC\./,"")]?.id).filter(Boolean); R.act=d.act; R.hp=d.hp; R.maxhp=d.maxhp;
    const a=analyze(), opts=d.offered.map(card); if (opts.some(x=>!x)) return;
    const pi=d.picked?d.offered.indexOf(d.picked):-1;
    out.push({di, run:d.run, win:d.win, act:d.act, cls:d.char, picked:pi, opts:opts.map(c=>{ const r=scoreCard(c,a), f={}; for (const [v,w] of r.R){ const k=cat(w); f[k]=(f[k]||0)+v; }
      return {name:c.name, s:r.s, f, rar:c.rarity, type:c.type, cost:String(c.cost), d:c.d??0}; })});
  });
  return out; }, D);
fs.writeFileSync('/home/claude/bt/feats.json', JSON.stringify(rows)); console.log(rows.length);
await b.close(); })();
