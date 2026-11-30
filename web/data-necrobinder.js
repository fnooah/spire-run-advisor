window.SA_DATA = window.SA_DATA || {};
SA_DATA.necrobinder = `
Demesne|3|Power|Ethereal. At the start of your turn, gain 1 Energy and draw 1 additional card.|6|nrg drw +eth|2|Ethereal. At the start of your turn, gain 1 Energy and draw 1 additional card.
Neurosurge|0|Power|Gain 3 Energy. Draw 2 cards. At the start of your turn, apply 3 Doom to yourself.|7|nrg drw|0|Gain 4 Energy. Draw 2 cards. At the start of your turn, apply 3 Doom to yourself.
Call of the Void|1|Power|At the start of your turn, add 1 random card into your Hand. It gains Ethereal.|4|+eth|1|Innate. At the start of your turn, add 1 random card into your Hand. It gains Ethereal.
Reanimate|3|Skill|Summon 20. Exhaust.|6|+osty exh blk|3|Summon 25. Exhaust.
End of Days|3|Skill|Apply 29 Doom to ALL enemies. Kill enemies with at least as much Doom as HP.|1|+doom *doom aoe|3|Apply 37 Doom to ALL enemies. Kill enemies with at least as much Doom as HP.
Eradicate|X|Attack|Retain. Deal 11 damage X times.|9|x multi|X|Retain. Deal 14 damage X times.
Delay|2|Skill|Gain 11 Block. Next turn, gain 1 Energy.|1|blk nrg|2|Gain 13 Block. Next turn, gain 2 Energy.
Hang|1|Attack|Deal 10 damage. Double the damage ALL Hang cards deal to this enemy.|2||1|Deal 13 damage. Double the damage ALL Hang cards deal to this enemy.
Deathbringer|2|Skill|Apply 21 Doom and 1 Weak to ALL enemies.|3|+doom aoe weak|2|Apply 26 Doom and 1 Weak to ALL enemies.
The Scythe|2|Attack|Deal 13 damage. Permanently increase this card's damage by 5. Exhaust.|5|exh|2|Deal 13 damage. Permanently increase this card's damage by 7. Exhaust.
Defy|1|Skill|Ethereal. Gain 6 Block. Apply 1 Weak.|3|+eth blk weak|1|Ethereal. Gain 9 Block. Apply 1 Weak.
Enfeebling Touch|1|Skill|Ethereal. Enemy loses 8 Strength this turn.|1|+eth|1|Ethereal. Enemy loses 11 Strength this turn.
Undeath|0|Skill|Gain 7 Block. Add a copy of this card into your Discard Pile.|2|blk|0|Gain 9 Block. Add a copy of this card into your Discard Pile.
Sentry Mode|2|Power|At the start of your turn, add 1 Sweeping Gaze into your Hand.|4||1|At the start of your turn, add 1 Sweeping Gaze into your Hand.
Lethality|1|Power|Ethereal. The first Attack each turn deals 50% additional damage.|2|+eth|1|Ethereal. The first Attack each turn deals 75% additional damage.
Glimpse Beyond|1|Skill|ALL players add 3 Souls into their Draw Pile. Exhaust.|4|coop +soul exh|1|ALL players add 4 Souls into their Draw Pile. Exhaust.
Oblivion|0|Skill|Whenever you play a card this turn, apply 3 Doom to the enemy.|2|+doom|0|Whenever you play a card this turn, apply 4 Doom to the enemy.
Squeeze|3|Attack|Osty deals 25 damage. Deals 5 additional damage for ALL your other Osty Attacks.|6|*osty front|3|Osty deals 30 damage. Deals 6 additional damage for ALL your other Osty Attacks.
Cacophony|2|Power|Every 33 cards drawn by ALL players, deal 66 damage to a random enemy.|~7|coop|2|Every 33 cards drawn by ALL players, deal 99 damage to a random enemy.
Necro Mastery|2|Power|Summon 5. Whenever Osty loses HP, ALL enemies lose that much HP as well.|1|+osty *osty aoe|2|Summon 8. Whenever Osty loses HP, ALL enemies lose that much HP as well.
Putrefy|1|Skill|Apply 2 Weak. Apply 2 Vulnerable. Exhaust.|3|weak vuln exh|1|Apply 3 Weak. Apply 3 Vulnerable. Exhaust.
Sleight of Flesh|2|Power|Whenever you apply a debuff to an enemy, they take 9 damage.|3||2|Whenever you apply a debuff to an enemy, they take 13 damage.
Friendship|1|Power|Lose 2 Strength. Gain 1 Energy at the start of each turn.|1|nrg|1|Lose 1 Strength. Gain 1 Energy at the start of each turn.
Reaper Form|3|Power|Whenever Attacks deal damage, apply that much Doom.|1|+doom uniq|3|Retain. Whenever Attacks deal damage, apply that much Doom.
Fetch|0|Attack|Osty deals 3 damage. If this is the first time it's been played this turn, draw 1 card.|2|*osty drw|0|Osty deals 6 damage. If this is the first time it's been played this turn, draw 1 card.
Transfigure|1|Skill|Add Replay to a card in your Hand. It costs an extra 1 Energy. Exhaust.|-1|exh|1|Add Replay to a card in your Hand. It costs an extra 1 Energy.
Borrowed Time|1|Skill|Gain 4 Energy. Cards cost an additional 1 Energy this turn.|2|nrg|1|Gain 6 Energy. Cards cost an additional 1 Energy this turn.
Bone Shards|1|Attack|If Osty is alive, he deals 9 damage to ALL enemies and you gain 9 Block. Osty dies.|3|*osty aoe blk|1|If Osty is alive, he deals 12 damage to ALL enemies and you gain 12 Block. Osty dies.
Shared Fate|0|Skill|Lose 2 Strength. Enemy loses 2 Strength. Exhaust.|1|exh|0|Lose 2 Strength. Enemy loses 3 Strength. Exhaust.
Banshee's Cry|9|Attack|Deal 33 damage to ALL enemies. Costs 2 Energy less for each Ethereal card played this combat.|4|*eth aoe|7|Deal 33 damage to ALL enemies. Costs 2 Energy less for each Ethereal card played this combat.
Grave Warden|1|Skill|Gain 8 Block. Add a Soul into your Draw Pile.|0|blk +soul|1|Gain 11 Block. Add a Soul into your Draw Pile.
Spirit of Ash|1|Power|Whenever you play an Ethereal card, gain 4 Block.|1|*eth blk|1|Whenever you play an Ethereal card, gain 5 Block.
Seance|1|Skill|Ethereal. Transform a card in your Draw Pile into Soul.|0|+eth +soul|0|Ethereal. Transform a card in your Draw Pile into Soul.
High Five|2|Attack|Osty deals 11 damage and applies 2 Vulnerable to ALL enemies.|0|*osty aoe vuln|2|Osty deals 13 damage and applies 3 Vulnerable to ALL enemies.
Misery|0|Attack|Deal 7 damage. Apply any debuffs on the enemy to ALL other enemies.|-2||0|Retain. Deal 9 damage. Apply any debuffs on the enemy to ALL other enemies.
Countdown|1|Power|At the start of your turn, apply 6 Doom to a random enemy.|0|+doom|1|At the start of your turn, apply 9 Doom to a random enemy.
Legion of Bone|2|Skill|ALL players Summon 6.|8|coop +osty|2|ALL players Summon 8.
Death's Door|1|Skill|Gain 6 Block. If you applied Doom this turn, gain Block 2 additional times.|1|blk *doom|1|Gain 7 Block. If you applied Doom this turn, gain Block 2 additional times.
No Escape|1|Skill|Apply 10 Doom, +5 Doom for every 10 Doom already on this enemy.|-1|+doom|1|Apply 15 Doom, +5 Doom for every 10 Doom already on this enemy.
Dirge|X|Skill|Summon 3 X times. Add X Souls into your Draw Pile. Exhaust.|1|+osty +soul x exh|X|Summon 4 X times. Add X Souls+ into your Draw Pile. Exhaust.
Debilitate|1|Attack|Deal 10 damage. Vulnerable and Weak are twice as effective on the enemy for 2 turns.|1||1|Deal 12 damage. Vulnerable and Weak are twice as effective on the enemy for 3 turns.
Negative Pulse|1|Skill|Gain 5 Block. Apply 7 Doom to ALL enemies.|-1|blk +doom aoe|1|Gain 6 Block. Apply 11 Doom to ALL enemies.
Danse Macabre|1|Power|Whenever you play a card that costs 2 Energy or more, gain 4 Block.|1|blk|1|Whenever you play a card that costs 2 Energy or more, gain 6 Block.
Spur|1|Skill|Retain. Summon 3. Osty heals 5 HP.|-3|+osty|1|Retain. Summon 5. Osty heals 7 HP.
Capture Spirit|1|Skill|Enemy loses 3 HP. Add 3 Souls into your Draw Pile.|-2|+soul|1|Enemy loses 4 HP. Add 4 Souls into your Draw Pile.
Melancholy|3|Skill|Gain 13 Block. Reduce this card's cost by 1 Energy whenever ANYONE dies.|-2|blk|3|Gain 17 Block. Reduce this card's cost by 1 Energy whenever ANYONE dies.
Underworld|2|Skill|Whenever other players deal attack damage this turn, apply that much Doom. Exhaust.|7|coop +doom exh|2|Whenever other players deal attack damage this turn, apply that much Doom.
Calcify|1|Power|Osty's attacks deal 4 additional damage.|-1|*osty|1|Osty's attacks deal 6 additional damage.
Time's Up|2|Attack|Deal damage equal to the enemy's Doom.|0|*doom|2|Retain. Deal damage equal to the enemy's Doom.
Pull Aggro|2|Skill|Summon 4. Gain 7 Block.|-1|+osty blk|2|Summon 5. Gain 9 Block.
Devour Life|1|Power|Whenever you play a Soul, Summon 1.|-5|*soul +osty|1|Whenever you play a Soul, Summon 2.
Right Hand Hand|0|Attack|Osty deals 4 damage. Whenever you play a card that costs 2 Energy or more, return this to your Hand from the Discard Pile.|-1|*osty|0|Osty deals 6 damage. Whenever you play a card that costs 2 Energy or more, return this to your Hand from the Discard Pile.
Soulbound|1|Power|Choose an ally. Whenever you create a Soul, add a Soul to their Draw Pile.|0|coop *soul|1|Innate. Choose an ally. Whenever you create a Soul, add a Soul to their Draw Pile.
Soul Storm|1|Attack|Deal 9 damage. Deals 4 additional damage for each Soul in your Exhaust Pile.|-4|*soul|1|Deal 9 damage. Deals 6 additional damage for each Soul in your Exhaust Pile.
Flatten|2|Attack|Osty deals 12 damage. This card costs 0 Energy if Osty has attacked this turn.|-1|*osty|2|Osty deals 16 damage. This card costs 0 Energy if Osty has attacked this turn.
Severance|2|Attack|Deal 13 damage. Add a Soul into your Draw Pile, Hand, and Discard Pile.|-3|+soul|2|Deal 18 damage. Add a Soul into your Draw Pile, Hand, and Discard Pile.
Invoke|1|Skill|Next turn, Summon 2 and gain 2 Energy.|-1|+osty nrg|1|Next turn, Summon 3 and gain 3 Energy.
Cleanse|1|Skill|Summon 3. Exhaust 1 card from your Draw Pile.|-2|+osty|1|Summon 5. Exhaust 1 card from your Draw Pile.
Snap|1|Attack|Osty deals 7 damage. Add Retain to a card in your Hand.|-2|*osty|1|Osty deals 10 damage. Add Retain to a card in your Hand.
Poke|0|Attack|Osty deals 6 damage.|-2|*osty|0|Osty deals 9 damage.
Shroud|1|Power|Whenever you apply Doom, gain 3 Block.|1|*doom blk|1|Whenever you apply Doom, gain 4 Block.
Rattle|1|Attack|Osty deals 7 damage. Hits an additional time for each other time he attacked this turn.|-2|*osty multi|1|Osty deals 9 damage. Hits an additional time for each other time he attacked this turn.
Dredge|1|Skill|Put 3 cards from your Discard Pile into your Hand. Exhaust.|2|exh|1|Retain. Put 3 cards from your Discard Pile into your Hand. Exhaust.
Reap|3|Attack|Retain. Deal 27 damage.|0|front|3|Retain. Deal 33 damage.
Sacrifice|1|Skill|Retain. If Osty is alive, he dies and you gain Block equal to triple his Max HP.|-3|*osty blk|0|Retain. If Osty is alive, he dies and you gain Block equal to triple his Max HP.
Veilpiercer|1|Attack|Deal 10 damage. The next Ethereal card you play costs 0 Energy.|-2|*eth|1|Deal 13 damage. The next Ethereal card you play costs 0 Energy.
Sic 'Em|1|Attack|Osty deals 5 damage. Whenever Osty hits this enemy this turn, Summon 3.|-3|*osty +osty|1|Osty deals 6 damage. Whenever Osty hits this enemy this turn, Summon 4.
Pull from Below|1|Attack|Deal 5 damage for each Ethereal card played this combat.|1|*eth|1|Deal 7 damage for each Ethereal card played this combat.
Afterlife|1|Skill|Summon 6. Exhaust.|-2|+osty exh|1|Summon 9. Exhaust.
Defile|1|Attack|Ethereal. Deal 13 damage.|-2|+eth|1|Ethereal. Deal 17 damage.
Fear|1|Attack|Ethereal. Deal 7 damage. Apply 1 Vulnerable.|-3|+eth vuln|1|Ethereal. Deal 8 damage. Apply 2 Vulnerable.
Scourge|1|Skill|Apply 13 Doom. Draw 1 card.|-1|+doom drw|1|Apply 16 Doom. Draw 2 cards.
Sow|1|Attack|Retain. Deal 8 damage to ALL enemies.|-4|aoe|1|Retain. Deal 11 damage to ALL enemies.
Haunt|1|Power|Whenever you play a Soul, a random enemy loses 7 HP.|-4|*soul|1|Whenever you play a Soul, a random enemy loses 9 HP.
Drain Power|1|Attack|Deal 10 damage. Upgrade 2 random cards in your Discard Pile.|-3||1|Deal 12 damage. Upgrade 3 random cards in your Discard Pile.
Blight Strike|1|Attack|Deal 8 damage. Apply Doom equal to damage dealt.|-3|+doom|1|Deal 10 damage. Apply Doom equal to damage dealt.
Pagestorm|1|Power|Whenever you draw an Ethereal card, draw 1 card.|-1|*eth drw|0|Whenever you draw an Ethereal card, draw 1 card.
Wisp|0|Skill|Gain 1 Energy. Exhaust.|-3|nrg exh|0|Retain. Gain 1 Energy. Exhaust.
Bury|4|Attack|Deal 52 damage.|0|front|4|Deal 63 damage.
Reave|1|Attack|Deal 10 damage. Add a Soul into your Draw Pile.|-5|+soul|1|Deal 13 damage. Add a Soul+ into your Draw Pile.
Parse|1|Skill|Ethereal. Draw 3 cards.|-1|+eth drw|1|Ethereal. Draw 4 cards.
Death March|1|Attack|Deal 8 damage, +4 for each card drawn during your turn.|-3||1|Deal 9 damage, +6 for each card drawn during your turn.
Eidolon|2|Skill|Play ALL Ethereal cards in your Exhaust Pile. Exhaust.|~-8|*eth exh|1|Play ALL Ethereal cards in your Exhaust Pile. Exhaust.
Graveblast|1|Attack|Deal 4 damage. Put a card from your Discard Pile into your Hand. Exhaust.|-2|exh|1|Deal 6 damage. Put a card from your Discard Pile into your Hand.
Sculpting Strike|1|Attack|Deal 9 damage. Add Ethereal to a card in your Hand.|-4|+eth|1|Deal 12 damage. Add Ethereal to a card in your Hand.
Forbidden Grimoire|2|Power|At the end of combat, you may remove a card from your Deck. Eternal.|||1|At the end of combat, you may remove a card from your Deck. Eternal.
Protector|1|Attack|Osty deals 10 damage, plus damage equal to Osty's Max HP.||*osty|0|Osty deals 15 damage, plus damage equal to Osty's Max HP.
Bodyguard|1|Skill|Summon 5.||starter +osty|1|Summon 7.
Unleash|1|Attack|Osty deals 6 damage, plus damage equal to Osty's current HP.||starter *osty|1|Osty deals 9 damage, plus damage equal to Osty's current HP.
`;
