import json,glob,sys
ME='76561198064607138'
out=[]
for f in sorted(glob.glob('/tmp/hroot/*/profile1/saves/history/*.run')):
    d=json.load(open(f))
    if d.get('was_abandoned'): continue
    players=d['players']; coop=len(players)>1
    me=[p for p in players if str(p['id'])==ME] or players[:1]
    me=me[0]; pid=str(me['id']); char=me['character'].split('.')[-1].lower()
    deck=[]; relics=[]; rm={'STRIKE':0,'DEFEND':0}
    # starting relic: final relics added on floor 0/1 (no history entry)
    gained=set()
    for act_i,act in enumerate(d['map_point_history']):
        for pt in act:
            st=[s for s in pt.get('player_stats',[]) if str(s.get('player_id'))==pid or (not coop)]
            if not st: continue
            st=st[0]
            if st.get('card_choices'):
                offered=[c['card']['id'] for c in st['card_choices']]
                picked=[c['card']['id'] for c in st['card_choices'] if c.get('was_picked')]
                out.append({'run':f.split('/')[-1],'win':d['win'],'char':char,'coop':coop,'asc':d.get('ascension',0),'act':act_i+1,
                    'hp':st.get('current_hp'),'maxhp':st.get('max_hp'),'deck':list(deck),'rmStrike':rm['STRIKE'],'rmDefend':rm['DEFEND'],'relics':list(relics),
                    'offered':offered,'picked':picked[0] if picked else None,'type':pt.get('map_point_type')})
            for c in st.get('cards_gained',[]): deck.append(c['id'])
            for c in st.get('cards_removed',[]):
                k=c['id'].split('.')[-1].split('_')[0]
                if k in rm: rm[k]+=1
                elif c['id'] in deck: deck.remove(c['id'])
            for t in st.get('cards_transformed',[]):
                o=t['original_card']['id']; k=o.split('.')[-1].split('_')[0]
                if k in rm: rm[k]+=1
                elif o in deck: deck.remove(o)
                deck.append(t['final_card']['id'])
            for r in st.get('relic_choices',[]):
                if r.get('was_picked'): relics.append(r['choice'])
            for r in st.get('bought_relics',[]): relics.append(r)
            for r in st.get('relics_removed',[]):
                if r in relics: relics.remove(r)
json.dump(out,open('/home/claude/bt/decisions.json','w'))
print(len(out), sum(1 for x in out if x['win']), sum(1 for x in out if x['picked'] is None))
