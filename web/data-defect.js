window.SA_DATA = window.SA_DATA || {};
SA_DATA.defect = `
Echo Form|3|Power|Ethereal. The first card you play each turn is played an extra time.|6|uniq0|3|The first card you play each turn is played an extra time.
Defragment|1|Power|Gain 1 Focus.|4|*orb|1|Gain 2 Focus.
Modded|0|Skill|Gain 1 Orb Slot. Draw 1 card. Increase this card's cost by 1.|1|*orb drw|0|Gain 1 Orb Slot. Draw 2 cards. Increase this card's cost by 1.
Ice Lance|3|Attack|Deal 19 damage. Channel 3 Frost.|6|+orb blk front|3|Deal 24 damage. Channel 3 Frost.
Machine Learning|1|Power|At the start of your turn, draw 1 additional card.|3|drw|1|Innate. At the start of your turn, draw 1 additional card.
Glacier|2|Skill|Gain 6 Block. Channel 2 Frost.|5|+orb blk|2|Gain 9 Block. Channel 2 Frost.
Spinner|1|Power|At the start of your turn, Channel 1 Glass.|1|+orb|1|Channel 1 Glass. At the start of your turn, Channel 1 Glass.
Genetic Algorithm|1|Skill|Gain 1 Block. Permanently increase this card's Block by 3. Exhaust.|2|blk exh|1|Gain 1 Block. Permanently increase this card's Block by 4. Exhaust.
Supercritical|0|Skill|Gain 4 Energy. Exhaust.|0|nrg exh|0|Gain 6 Energy. Exhaust.
Buffer|2|Power|Prevent the next time you would lose HP.|6|blk|2|Prevent the next 2 times you would lose HP.
Shatter|1|Attack|Deal 7 damage to ALL enemies. Evoke all of your Orbs twice. Exhaust.|0|*orb aoe exh|1|Deal 11 damage to ALL enemies. Evoke all of your Orbs twice. Exhaust.
All for One|2|Attack|Deal 10 damage. Put ALL 0-cost cards from your Discard Pile into your Hand.|6|*zero|2|Deal 14 damage. Put ALL 0-cost cards from your Discard Pile into your Hand.
Hibernate|2|Skill|This turn, your Frost grants ALL allies Block. Channel 2 Frost.|15|coop +orb blk|2|This turn, your Frost grants ALL allies Block. Channel 3 Frost.
Chill|0|Skill|Channel 1 Frost for each enemy. Exhaust.|3|+orb blk exh|0|Channel 1 Frost for each enemy.
Energy Surge|1|Skill|ALL players gain 2 Energy. Exhaust.|4|coop nrg exh|1|ALL players gain 3 Energy. Exhaust.
Shadow Shield|2|Skill|Gain 11 Block. Channel 1 Dark.|2|+orb blk|2|Gain 15 Block. Channel 1 Dark.
Trash to Treasure|1|Power|Whenever you create a Status, Channel 1 random Orb.|1|*stat +orb|0|Whenever you create a Status, Channel 1 random Orb.
Glasswork|1|Skill|Gain 5 Block. Channel 1 Glass.|1|+orb blk|1|Gain 8 Block. Channel 1 Glass.
Coolant|1|Power|At the start of your turn, gain 2 Block for each unique Orb you have.|3|*orb blk|1|At the start of your turn, gain 3 Block for each unique Orb you have.
Flak Cannon|2|Attack|Exhaust ALL your Status cards. Deal 8 damage to a random enemy for each.|4|*stat multi|2|Exhaust ALL your Status cards. Deal 11 damage to a random enemy for each.
Boot Sequence|0|Skill|Innate. Gain 10 Block. Exhaust.|3|blk exh|0|Innate. Gain 13 Block. Exhaust.
Refract|3|Attack|Deal 10 damage twice. Channel 2 Glass.|1|+orb multi|3|Deal 13 damage twice. Channel 2 Glass.
White Noise|1|Skill|Add a random Power into your Hand. It's free to play this turn. Exhaust.|-2|+pwr exh|0|Add a random Power into your Hand. It's free to play this turn. Exhaust.
Imitation Learning|1|Skill|Choose another player. The next 2 times they play a Power, you play a copy. Exhaust.|~9|coop exh|1|Choose another player. The next 3 times they play a Power, you play a copy. Exhaust.
One for All|1|Power|EVERYONE'S 0-cost Attacks deal 3 additional damage.|~6|coop *zero|1|EVERYONE'S 0-cost Attacks deal 4 additional damage.
FTL|0|Attack|Deal 5 damage. If you have played fewer than 3 cards this turn, draw 1 card.|3|+zero drw|0|Deal 6 damage. If you have played fewer than 4 cards this turn, draw 1 card.
Adaptive Strike|2|Attack|Deal 18 damage. Add a 0-cost copy of this card into your Discard Pile.|1|+zero front|2|Deal 23 damage. Add a 0-cost copy of this card into your Discard Pile.
Creative AI|3|Power|At the start of your turn, add a random Power into your Hand.|-3|+pwr|2|At the start of your turn, add a random Power into your Hand.
Null|2|Attack|Deal 10 damage. Apply 1 Weak. Channel 1 Dark.|2|+orb weak|2|Deal 13 damage. Apply 2 Weak. Channel 1 Dark.
Helix Drill|0|Attack|Deal 3 damage for each Energy spent on other cards this turn.|3|+zero|0|Deal 5 damage for each Energy spent on other cards this turn.
Overclock|0|Skill|Draw 2 cards. Add a Burn into your Discard Pile.|2|drw +stat|0|Draw 3 cards. Add a Burn into your Discard Pile.
Reboot|0|Skill|Shuffle ALL your cards into your Draw Pile. Draw 4 cards. Exhaust.|1|drw exh|0|Shuffle ALL your cards into your Draw Pile. Draw 6 cards. Exhaust.
Go for the Eyes|0|Attack|Deal 3 damage. If the enemy intends to attack, apply 1 Weak.|2|+zero weak|0|Deal 4 damage. If the enemy intends to attack, apply 2 Weak.
Hologram|1|Skill|Gain 3 Block. Put a card from your Discard Pile into your Hand. Exhaust.|0|blk exh|1|Gain 5 Block. Put a card from your Discard Pile into your Hand.
Bulk Up|2|Power|Lose 1 Orb Slot. Gain 2 Strength. Gain 2 Dexterity.|3|blk|2|Lose 1 Orb Slot. Gain 3 Strength. Gain 3 Dexterity.
Charge Battery|1|Skill|Gain 7 Block. Next turn, gain 1 Energy.|0|blk nrg|1|Gain 10 Block. Next turn, gain 1 Energy.
Ignition|1|Skill|Another player Channels Plasma. Exhaust.|4|coop exh|1|Another player Channels Plasma.
Cold Snap|1|Attack|Deal 6 damage. Channel 1 Frost.|1|+orb blk|1|Deal 9 damage. Channel 1 Frost.
Claw|0|Attack|Deal 3 damage. Increase the damage of ALL Claw cards by 2 this combat.|-1|+zero|0|Deal 4 damage. Increase the damage of ALL Claw cards by 3 this combat.
Boost Away|0|Skill|Gain 6 Block. Add a Dazed into your Discard Pile.|1|blk +stat|0|Gain 9 Block. Add a Dazed into your Discard Pile.
Rocket Punch|2|Attack|Deal 13 damage. Draw 1 card. Whenever you create a Status, reduce this card's cost by 1 Energy until played.|4|*stat drw|2|Deal 14 damage. Draw 2 cards. Whenever you create a Status, reduce this card's cost by 1 Energy until played.
Lightning Rod|1|Skill|Gain 4 Block. At the start of the next 2 turns, Channel 1 Lightning.|-1|+orb blk|1|Gain 7 Block. At the start of the next 2 turns, Channel 1 Lightning.
Ball Lightning|1|Attack|Deal 7 damage. Channel 1 Lightning.|-1|+orb|1|Deal 10 damage. Channel 1 Lightning.
Voltaic|3|Skill|Channel Lightning equal to the Lightning already Channeled this combat. Exhaust.|-3|+orb exh|3|Channel Lightning equal to the Lightning already Channeled this combat.
Coolheaded|1|Skill|Channel 1 Frost. Draw 1 card.|1|+orb drw blk|1|Channel 1 Frost. Draw 2 cards.
Thunder|1|Power|Whenever you Evoke Lightning, deal 8 damage to each enemy hit.|0|*orb|1|Whenever you Evoke Lightning, deal 11 damage to each enemy hit.
Rainbow|2|Skill|Channel 1 Lightning, 1 Frost and 1 Dark. Exhaust.|-2|+orb exh|2|Channel 1 Lightning, 1 Frost and 1 Dark.
Hyperbeam|2|Attack|Deal 24 damage to ALL enemies. Lose 3 Focus this turn.|-2|aoe front|2|Deal 30 damage to ALL enemies. Lose 3 Focus this turn.
Darkness|1|Skill|Channel 1 Dark. Trigger the passive ability of all Dark Orbs.|-1|+orb|1|Channel 1 Dark. Trigger the passive ability of all Dark Orbs twice.
Feral|2|Power|The first time you play a 0-cost Attack each turn, return it to your Hand.|-1|*zero uniq|1|The first time you play a 0-cost Attack each turn, return it to your Hand.
Capacitor|1|Power|Gain 2 Orb Slots.|-3|*orb|1|Gain 3 Orb Slots.
Fight Through|1|Skill|Gain 13 Block. Add 2 Wounds into your Discard Pile.|2|blk +stat|1|Gain 17 Block. Add 2 Wounds into your Discard Pile.
TURBO|0|Skill|Gain 2 Energy. Add a Void into your Discard Pile.|-1|nrg +stat|0|Gain 3 Energy. Add a Void into your Discard Pile.
Compact|1|Skill|Gain 6 Block. Transform all Status cards in your Hand into Fuel.|-1|blk *stat|1|Gain 7 Block. Transform all Status cards in your Hand into Fuel+.
Signal Boost|1|Skill|The next Power you play is played an additional time. Exhaust.|-2|*pwr exh|0|The next Power you play is played an additional time. Exhaust.
Tesla Coil|0|Attack|Deal 3 damage. Trigger all Lightning against the enemy.|-2|+zero *orb|0|Deal 4 damage. Trigger all Lightning against the enemy twice.
Beam Cell|0|Attack|Deal 3 damage. Apply 1 Vulnerable.|0|+zero vuln|0|Deal 4 damage. Apply 2 Vulnerable.
Hailstorm|1|Power|At the end of your turn, if you have Frost, deal 6 damage to ALL enemies.|0|*orb aoe|1|At the end of your turn, if you have Frost, deal 8 damage to ALL enemies.
Subroutine|1|Power|Whenever you play a Power, gain 1 Energy.|-3|*pwr nrg|0|Whenever you play a Power, gain 1 Energy.
Sunder|3|Attack|Deal 26 damage. If this kills an enemy, gain 3 Energy.|-1|front|3|Deal 34 damage. If this kills an enemy, gain 3 Energy.
Skim|1|Skill|Draw 3 cards.|0|drw|1|Draw 4 cards.
Smokestack|1|Power|Whenever you create a Status, deal 5 damage to ALL enemies.|-2|*stat aoe|1|Whenever you create a Status, deal 7 damage to ALL enemies.
Gunk Up|1|Attack|Deal 4 damage 3 times. Add a Slimed into your Discard Pile.|-1|multi +stat|1|Deal 5 damage 3 times. Add a Slimed into your Discard Pile.
Consuming Shadow|2|Power|Channel 2 Dark. At the end of your turn, Evoke your leftmost Orb.|-6|+orb|2|Channel 3 Dark. At the end of your turn, Evoke your leftmost Orb.
Loop|1|Power|At the start of your turn, trigger the passive of your rightmost Orb.|-4|*orb|1|At the start of your turn, trigger the passive of your rightmost Orb 2 times.
Barrage|1|Attack|Deal 5 damage for each Channeled Orb.|-1|*orb|1|Deal 7 damage for each Channeled Orb.
Multi-Cast|X|Skill|Evoke your rightmost Orb X times.|-3|*orb x|X|Evoke your rightmost Orb X+1 times.
Storm|1|Power|Whenever you play a Power, Channel 1 Lightning.|-1|*pwr +orb|1|Whenever you play a Power, Channel 2 Lightning.
Compile Driver|1|Attack|Deal 7 damage. Draw 1 card for each unique Orb you have.|1|*orb drw|1|Deal 10 damage. Draw 1 card for each unique Orb you have.
Iteration|1|Power|The first time you draw a Status each turn, draw 2 cards.|0|*stat drw|1|The first time you draw a Status each turn, draw 3 cards.
Tempest|X|Skill|Channel X Lightning.|-3|+orb x|X|Channel X+1 Lightning.
Focused Strike|1|Attack|Deal 9 damage. Gain 1 Focus this turn.|-4||1|Deal 11 damage. Gain 2 Focus this turn.
Leap|1|Skill|Gain 9 Block.|-3|blk|1|Gain 12 Block.
Meteor Strike|5|Attack|Deal 24 damage. Channel 3 Plasma.|-5|+orb|5|Deal 30 damage. Channel 3 Plasma.
Momentum Strike|1|Attack|Deal 11 damage. Reduce this card's cost to 0 Energy.|-3|+zero|1|Deal 15 damage. Reduce this card's cost to 0 Energy.
Scrape|1|Attack|Deal 7 damage. Draw 4 cards. Discard all cards drawn this way that do not cost 0 Energy.|-2|*zero drw|1|Deal 10 damage. Draw 5 cards. Discard all cards drawn this way that do not cost 0 Energy.
Synchronize|1|Skill|Gain 1 Focus this turn for each unique Orb you have.|-4|*orb|1|Gain 2 Focus this turn for each unique Orb you have.
Fusion|1|Skill|Channel 1 Plasma. Exhaust.|-4|+orb nrg exh|1|Channel 1 Plasma.
Scavenge|1|Skill|Exhaust a card. Next turn, gain 2 Energy.|-5|nrg|1|Exhaust a card. Next turn, gain 3 Energy.
Hotfix|0|Skill|Gain 2 Focus this turn. Exhaust.|-5|exh|0|Gain 2 Focus this turn.
Uproar|2|Attack|Deal 6 damage twice. Play a random Attack from your Draw Pile.|-2|multi|2|Deal 8 damage twice. Play a random Attack from your Draw Pile.
Sweeping Beam|1|Attack|Deal 6 damage to ALL enemies. Draw 1 card.|-4|aoe drw|1|Deal 9 damage to ALL enemies. Draw 1 card.
Double Energy|1|Skill|Double your Energy. Exhaust.|-4|nrg exh|0|Double your Energy. Exhaust.
Chaos|1|Skill|Channel 1 random Orb.|-6|+orb|1|Channel 2 random Orbs.
Synthesis|2|Attack|Deal 14 damage. The next Power you play costs 0 Energy.|-4|*pwr|2|Deal 20 damage. The next Power you play costs 0 Energy.
Biased Cognition|1|Power|Gain 5 Focus. At the start of your turn, lose 1 Focus.||*orb uniq|1|Gain 6 Focus. At the start of your turn, lose 1 Focus.
Hello World|1|Power|At the start of your turn, add a random Common card into your Hand.|||1|Innate. At the start of your turn, add a random Common card into your Hand.
Quadcast|1|Skill|Evoke your rightmost Orb 4 times.||*orb|0|Evoke your rightmost Orb 4 times.
Rebound|1|Attack|Deal 9 damage. Put the next card you play this turn on top of your Draw Pile.|||1|Deal 12 damage. Put the next card you play this turn on top of your Draw Pile.
Rip and Tear|1|Attack|Deal 7 damage to a random enemy twice.||multi|1|Deal 9 damage to a random enemy twice.
Stack|1|Skill|Gain Block equal to the number of cards in your Discard Pile.||blk|1|Gain Block equal to the number of cards in your Discard Pile +3.
Zap|1|Skill|Channel 1 Lightning.||starter +orb|0|Channel 1 Lightning.
Dualcast|1|Skill|Evoke your rightmost Orb twice.||starter *orb|0|Evoke your rightmost Orb twice.
`;
