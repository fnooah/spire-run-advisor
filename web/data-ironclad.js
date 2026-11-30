window.SA_DATA = window.SA_DATA || {};
SA_DATA.ironclad = `
Offering|0|Skill|Lose 6 HP. Gain 2 Energy. Draw 3 cards. Exhaust.|6|nrg drw exh +hp +exh|0|Lose 6 HP. Gain 2 Energy. Draw 5 cards. Exhaust.
Unmovable|2|Power|The first time you gain Block from a card each turn, double the amount gained.|5|*wall blk uniq|1|The first time you gain Block from a card each turn, double the amount gained.
Crimson Mantle|1|Power|At the start of your turn, lose 1 HP and gain 7 Block.|5|blk +hp +wall|1|At the start of your turn, lose 1 HP and gain 10 Block.
Dominate|1|Skill|Apply 1 Vulnerable. Gain 1 Strength for each Vulnerable on the enemy. Exhaust.|2|+str *vuln vuln exh|1|Apply 2 Vulnerable. Gain 1 Strength for each Vulnerable on the enemy. Exhaust.
Pyre|2|Power|Gain 1 Energy at the start of each turn.|3|nrg uniq0|2|Gain 2 Energy at the start of each turn.
Thrash|1|Attack|Deal 4 damage twice. Exhaust a random Attack in your Hand and add its damage to this card.|0|multi *str +exh|1|Deal 6 damage twice. Exhaust a random Attack in your Hand and add its damage to this card.
Impervious|2|Skill|Gain 30 Block. Exhaust.|3|blk +wall exh|2|Gain 40 Block. Exhaust.
Conflagration|1|Attack|Deal 2 damage to ALL enemies 4 times.|4|aoe multi *str|1|Deal 2 damage to ALL enemies 5 times.
Stoke|1|Skill|Exhaust your Hand. Add 1 random card into your Hand for each card Exhausted.|6|+exh|1|Exhaust your Hand. Add 1 random Upgraded card into your Hand for each card Exhausted.
Brand|0|Skill|Lose 1 HP. Exhaust 1 card. Gain 1 Strength.|0|+str +exh +hp|0|Lose 1 HP. Exhaust 1 card. Gain 2 Strength.
Battle Trance|0|Skill|Draw 3 cards. You cannot draw additional cards this turn.|5|drw|0|Draw 4 cards. You cannot draw additional cards this turn.
Feed|1|Attack|Deal 10 damage. If Fatal, raise your Max HP by 3. Exhaust.|2|exh heal|1|Deal 12 damage. If Fatal, raise your Max HP by 4. Exhaust.
Aggression|1|Power|At the start of your turn, put a random Attack from your Discard Pile into your Hand and Upgrade it.|4||1|Innate. At the start of your turn, put a random Attack from your Discard Pile into your Hand and Upgrade it.
Fiend Fire|2|Attack|Exhaust your Hand. Deal 7 damage for each card Exhausted. Exhaust.|3|+exh multi *str exh|2|Exhaust your Hand. Deal 10 damage for each card Exhausted. Exhaust.
Midnight|12|Attack|Deal 60 damage. Costs 1 less Energy for each card Exhausted this combat by ANYONE.|12|coop *exh|12|Deal 72 damage. Costs 1 less Energy for each card Exhausted this combat by ANYONE.
Uppercut|2|Attack|Deal 13 damage. Apply 1 Weak. Apply 1 Vulnerable.|2|weak vuln +vuln|2|Deal 13 damage. Apply 2 Weak. Apply 2 Vulnerable.
Colossus|1|Skill|Gain 4 Block. You receive 50% less damage from Vulnerable enemies this turn.|1|blk *vuln|1|Gain 7 Block. You receive 50% less damage from Vulnerable enemies this turn.
Taunt|1|Skill|Gain 6 Block. Apply 1 Vulnerable.|1|blk +vuln vuln|1|Gain 7 Block. Apply 2 Vulnerable.
Flame Barrier|2|Skill|Gain 12 Block. Whenever you are attacked this turn, deal 4 damage back.|0|blk +wall|2|Gain 16 Block. Whenever you are attacked this turn, deal 6 damage back.
Demon Form|3|Power|At the start of your turn, gain 3 Strength.|3|+str|3|At the start of your turn, gain 4 Strength.
Pommel Strike|1|Attack|Deal 9 damage. Draw 1 card.|0|drw|1|Deal 10 damage. Draw 2 cards.
Not Yet|2|Skill|Heal 10 HP. Exhaust.|0|heal exh|2|Heal 13 HP. Exhaust.
Cascade|X|Skill|Play the top X cards of your Draw Pile.|2|x|X|Play the top X+1 cards of your Draw Pile.
Fight Me!|2|Attack|Deal 5 damage twice. Gain 3 Strength. The enemy gains 1 Strength.|2|+str multi|2|Deal 6 damage twice. Gain 4 Strength. The enemy gains 1 Strength.
Mangle|3|Attack|Deal 20 damage. Enemy loses 10 Strength this turn.|1|front|3|Deal 26 damage. Enemy loses 15 Strength this turn.
Primal Force|0|Skill|Transform all Attacks in your Hand into Giant Rock.|2||0|Transform all Attacks in your Hand into Giant Rock+.
Unrelenting|2|Attack|Deal 14 damage. The next Attack you play costs 0 Energy.|3|front|2|Deal 20 damage. The next Attack you play costs 0 Energy.
Juggernaut|2|Power|Whenever you gain Block, deal 6 damage to a random enemy.|1|*wall|2|Whenever you gain Block, deal 8 damage to a random enemy.
Pact's End|0|Attack|If you have 3 or more cards in your Exhaust Pile, deal 18 damage to ALL enemies.|1|*exh aoe|0|If you have 3 or more cards in your Exhaust Pile, deal 24 damage to ALL enemies.
Cruelty|1|Power|Vulnerable enemies take an additional 25% damage.|-2|*vuln uniq0|1|Vulnerable enemies take an additional 50% damage.
Shrug It Off|1|Skill|Gain 8 Block. Draw 1 card.|1|blk drw|1|Gain 11 Block. Draw 1 card.
Bully|0|Attack|Deal 4 damage. Deals 2 additional damage for each Vulnerable on the enemy.|2|*vuln|0|Deal 4 damage. Deals 3 additional damage for each Vulnerable on the enemy.
Bloodletting|0|Skill|Lose 3 HP. Gain 2 Energy.|-1|nrg +hp|0|Lose 3 HP. Gain 3 Energy.
Rage|0|Skill|Whenever you play an Attack this turn, gain 3 Block.|-1|blk|0|Whenever you play an Attack this turn, gain 5 Block.
Tear Asunder|2|Attack|Deal 5 damage. Hits an additional time for each time you lost HP this combat.|0|*hp multi *str|2|Deal 7 damage. Hits an additional time for each time you lost HP this combat.
Dismantle|1|Attack|Deal 8 damage. If the enemy is Vulnerable, hits twice.|1|*vuln multi|1|Deal 10 damage. If the enemy is Vulnerable, hits twice.
One-Two Punch|1|Skill|This turn, your next Attack is played an extra time.|-3||1|This turn, your next 2 Attacks are played an extra time.
Bludgeon|3|Attack|Deal 32 damage.|0|front|3|Deal 42 damage.
Hellraiser|2|Power|Whenever you draw a card containing "Strike", it is played against a random enemy.|-1|uniq|1|Whenever you draw a card containing "Strike", it is played against a random enemy.
Stone Armor|1|Power|Gain 4 Plating.|2|blk|1|Gain 6 Plating.
Barricade|3|Power|Block is not removed at the start of your turn.|1|*wall uniq|2|Block is not removed at the start of your turn.
Stomp|3|Attack|Deal 12 damage to ALL enemies. Costs 1 less Energy for each Attack played this turn.|-1|aoe|3|Deal 15 damage to ALL enemies. Costs 1 less Energy for each Attack played this turn.
Tremble|1|Skill|Apply 3 Vulnerable. Exhaust.|-1|+vuln vuln exh|1|Apply 4 Vulnerable. Exhaust.
Dark Embrace|2|Power|Whenever a card is Exhausted, draw 1 card.|-1|*exh drw|1|Whenever a card is Exhausted, draw 1 card.
Evil Eye|1|Skill|Gain 8 Block. Gain another 8 Block if you have Exhausted a card this turn.|0|blk *exh|1|Gain 11 Block. Gain another 11 Block if you have Exhausted a card this turn.
Inflame|1|Power|Gain 2 Strength.|-1|+str|1|Gain 3 Strength.
Forgotten Ritual|1|Skill|Gain 3 Energy. Exhaust.|3|nrg exh|1|Gain 4 Energy. Exhaust.
Inferno|1|Power|At the start of your turn, lose 1 HP. Whenever you lose HP on your turn, deal 6 damage to ALL enemies.|-2|+hp *hp aoe|1|At the start of your turn, lose 1 HP. Whenever you lose HP on your turn, deal 9 damage to ALL enemies.
Blaze|2|Skill|Give another player 5 Strength.|11|coop|2|Give another player 7 Strength.
Burning Pact|1|Skill|Exhaust 1 card. Draw 2 cards.|-1|+exh drw|1|Exhaust 1 card. Draw 3 cards.
Whirlwind|X|Attack|Deal 5 damage to ALL enemies X times.|-1|x aoe multi *str|X|Deal 8 damage to ALL enemies X times.
Ashen Strike|1|Attack|Deal 6 damage. Deals 3 additional damage for each card in your Exhaust Pile.|0|*exh|1|Deal 6 damage. Deals 4 additional damage for each card in your Exhaust Pile.
Anger|0|Attack|Deal 6 damage. Add a copy of this card into your Discard Pile.|1||0|Deal 8 damage. Add a copy of this card into your Discard Pile.
Perfected Strike|2|Attack|Deal 6 damage. Deals 2 additional damage for ALL your cards containing "Strike".|-1||2|Deal 6 damage. Deals 3 additional damage for ALL your cards containing "Strike".
Stampede|2|Power|At the end of your turn, 1 random Attack in your Hand is played against a random enemy.|-3||1|At the end of your turn, 1 random Attack in your Hand is played against a random enemy.
Feel No Pain|1|Power|Whenever a card is Exhausted, gain 3 Block.|1|*exh blk|1|Whenever a card is Exhausted, gain 4 Block.
Infernal Blade|1|Skill|Add a random Attack into your Hand. It's free to play this turn. Exhaust.|-2|exh|0|Add a random Attack into your Hand. It's free to play this turn. Exhaust.
Second Wind|1|Skill|Exhaust all non-Attack cards in your Hand. Gain 5 Block for each card Exhausted.|1|+exh blk|1|Exhaust all non-Attack cards in your Hand. Gain 7 Block for each card Exhausted.
Outrage|0|Attack|Deal 9 damage. Add a copy of this card into EVERYONE'S Discard Pile.|2|coop|0|Deal 13 damage. Add a copy of this card into EVERYONE'S Discard Pile.
Vicious|1|Power|Whenever you apply Vulnerable, draw 1 card.|-2|*vuln drw|1|Whenever you apply Vulnerable, draw 2 cards.
Headbutt|1|Attack|Deal 9 damage. Put a card from your Discard Pile on top of your Draw Pile.|0||1|Deal 12 damage. Put a card from your Discard Pile on top of your Draw Pile.
True Grit|1|Skill|Gain 7 Block. Exhaust 1 card at random.|-2|blk +exh|1|Gain 9 Block. Exhaust 1 card.
Breakthrough|1|Attack|Lose 1 HP. Deal 9 damage to ALL enemies.|-3|aoe +hp|1|Lose 1 HP. Deal 13 damage to ALL enemies.
Pillage|1|Attack|Deal 6 damage. Draw cards until you draw a non-Attack card.|-2|drw|1|Deal 9 damage. Draw cards until you draw a non-Attack card.
Blood Wall|2|Skill|Lose 2 HP. Gain 16 Block.|-3|blk +hp|2|Lose 2 HP. Gain 20 Block.
Rupture|1|Power|Whenever you lose HP on your turn, gain 1 Strength.|-4|*hp +str|1|Whenever you lose HP on your turn, gain 2 Strength.
Howl from Beyond|3|Attack|Deal 18 damage to ALL enemies. At end of turn, if this is in your Exhaust Pile, play it.|-1|aoe *exh|3|Deal 24 damage to ALL enemies. At end of turn, if this is in your Exhaust Pile, play it.
Molten Fist|1|Attack|Deal 10 damage. Double the enemy's Vulnerable. Exhaust.|-1|*vuln exh|1|Deal 14 damage. Double the enemy's Vulnerable. Exhaust.
Armaments|1|Skill|Gain 5 Block. Upgrade a card in your Hand.|-2|blk|1|Gain 5 Block. Upgrade ALL cards in your Hand.
Hemokinesis|1|Attack|Lose 2 HP. Deal 15 damage.|-3|+hp|1|Lose 2 HP. Deal 20 damage.
Demonic Shield|0|Skill|Lose 1 HP. Give another player Block equal to your Block. Exhaust.|-1|coop +hp exh|0|Lose 1 HP. Give another player Block equal to your Block.
Rampage|1|Attack|Deal 10 damage. Increase this card's damage by 5 this combat.|-4||1|Deal 10 damage. Increase this card's damage by 10 this combat.
Twin Strike|1|Attack|Deal 5 damage twice.|-1|multi *str|1|Deal 7 damage twice.
Expect a Fight|3|Skill|Gain 15 Block. Gains 5 additional Block for each Strength you have.|-2|blk *str|3|Gain 16 Block. Gains 8 additional Block for each Strength you have.
Spite|0|Attack|Deal 5 damage. If you lost HP this turn, hits 2 times.|-2|*hp multi|0|Deal 5 damage. If you lost HP this turn, hits 3 times.
Iron Wave|1|Attack|Gain 5 Block. Deal 5 damage.|-3|blk|1|Gain 7 Block. Deal 7 damage.
Sword Boomerang|1|Attack|Deal 3 damage to a random enemy 3 times.|-1|multi *str|1|Deal 3 damage to a random enemy 4 times.
Setup Strike|1|Attack|Deal 7 damage. Gain 3 Strength this turn.|-3||1|Deal 9 damage. Gain 4 Strength this turn.
Thunderclap|1|Attack|Deal 4 damage and apply 1 Vulnerable to ALL enemies.|-3|aoe +vuln vuln|1|Deal 7 damage and apply 1 Vulnerable to ALL enemies.
Drum of Battle|1|Skill|Draw 2 cards. When this card is Exhausted, gain 2 Energy.|-3|drw *exh|1|Draw 2 cards. When this card is Exhausted, gain 3 Energy.
Tank|1|Power|Take 50% more damage from enemies. Allies take 50% less damage from enemies.|~4|coop uniq|0|Take 50% more damage from enemies. Allies take 50% less damage from enemies.
Body Slam|1|Attack|Deal damage equal to your Block.|-1|*wall|0|Deal damage equal to your Block.
Cinder|2|Attack|Deal 18 damage. Exhaust 1 card at random.|-3|+exh front|2|Deal 24 damage. Exhaust 1 card at random.
Juggling|1|Power|Add a copy of the third Attack you play each turn into your Hand.|-5|uniq|1|Innate. Add a copy of the third Attack you play each turn into your Hand.
Havoc|1|Skill|Play the top card of your Draw Pile and Exhaust it.|-2|+exh|0|Play the top card of your Draw Pile and Exhaust it.
Break|1|Attack|Deal 20 damage. Apply 5 Vulnerable.||+vuln vuln front|1|Deal 30 damage. Apply 7 Vulnerable.
Clash|0|Attack|Only playable if every card in your Hand is an Attack. Deal 14 damage.|||0|Only playable if every card in your Hand is an Attack. Deal 18 damage.
Corruption|3|Power|Skills cost 0 Energy. Whenever you play a Skill, Exhaust it.||+exh uniq|2|Skills cost 0 Energy. Whenever you play a Skill, Exhaust it.
Dual Wield|1|Skill|Choose an Attack or Power card. Add a copy of it into your Hand.|||1|Choose an Attack or Power card. Add 2 copies of it into your Hand.
Entrench|2|Skill|Double your Block.||*wall blk|1|Double your Block.
Bash|2|Attack|Deal 8 damage. Apply 2 Vulnerable.||starter +vuln vuln|2|Deal 10 damage. Apply 3 Vulnerable.
`;
