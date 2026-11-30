// Fields (tag "special" = event/Ancient card, not sold or offered in rewards): name|cost|type|text|runDelta(% ; ~ = small sample ; blank = no data)|tags|upgradedCost|upgradedText
window.SA_DATA = window.SA_DATA || {};
SA_DATA.silent = `
Adrenaline|0|Skill|Gain 1 Energy. Draw 2 cards. Exhaust.|6|nrg drw exh|0|Gain 2 Energy. Draw 2 cards. Exhaust.
Afterimage|1|Power|Whenever you play a card, gain 1 Block.|10|blk *shiv|1|Innate. Whenever you play a card, gain 1 Block.
Blade of Ink|1|Skill|Add 2 Inky Shivs (they apply Weak) into your Hand.|5|+shiv weak|1|Add 3 Inky Shivs into your Hand.
Abrasive|3|Power|Sly. Gain 1 Dexterity. Gain 4 Thorns.|2|*disc blk|3|Sly. Gain 1 Dexterity. Gain 6 Thorns.
Footwork|1|Power|Gain 2 Dexterity.|3|blk|1|Gain 3 Dexterity.
Tools of the Trade|1|Power|At the start of your turn, draw 1 card and discard 1 card.|4|+disc drw uniq|0|At the start of your turn, draw 1 card and discard 1 card.
Assassinate|0|Attack|Innate. Deal 10 damage. Apply 1 Vulnerable. Exhaust.|2|front exh vuln|0|Innate. Deal 13 damage. Apply 2 Vulnerable. Exhaust.
Noxious Fumes|1|Power|At the start of your turn, apply 2 Poison to ALL enemies.|2|+psn aoe|1|At the start of your turn, apply 3 Poison to ALL enemies.
Serpent Form|3|Power|Whenever you play a card, deal 4 damage to a random enemy.|5|*shiv|3|Whenever you play a card, deal 6 damage to a random enemy.
Malaise|X|Skill|Enemy loses X Strength. Apply X Weak. Exhaust.|4|x weak exh|X|Enemy loses X+1 Strength. Apply X+1 Weak. Exhaust.
Fan of Knives|2|Power|Shivs now hit ALL enemies. Add 4 Shivs into your Hand.|3|+shiv *shiv aoe uniq|2|Shivs now hit ALL enemies. Add 5 Shivs into your Hand.
Leg Sweep|2|Skill|Apply 2 Weak. Gain 11 Block.|3|weak blk|2|Apply 3 Weak. Gain 14 Block.
Hidden Daggers|0|Skill|Discard 2 cards. Add 2 Shivs into your Hand.|3|+shiv +disc|0|Discard 2 cards. Add 2 Shivs+ into your Hand.
Echoing Slash|1|Attack|Deal 10 damage to ALL enemies. Repeat for each enemy killed.|1|aoe|1|Deal 13 damage to ALL enemies. Repeat for each enemy killed.
Sneaky|2|Power|Sly. Whenever another player attacks an enemy, gain 1 Block.|1|*disc blk coop|2|Sly. Whenever another player attacks an enemy, gain 2 Block.
Burst|1|Skill|This turn, your next Skill is played an extra time.|-2||1|This turn, your next 2 Skills are played an extra time.
Escape Plan|0|Skill|Draw 1 card. If you draw a Skill, gain 3 Block.|1|drw|0|Draw 1 card. If you draw a Skill, gain 5 Block.
Envenom|2|Power|Whenever an Attack deals unblocked damage, apply 1 Poison.|-1|+psn *shiv uniq|2|Whenever an Attack deals unblocked damage, apply 2 Poison.
Knife Trap|2|Skill|Play every Shiv in your Exhaust Pile on the enemy.|6|*shiv|2|Upgrade and play every Shiv in your Exhaust Pile on the enemy.
Shadowmeld|1|Skill|Double your Block gain this turn.|-1|blk|0|Double your Block gain this turn.
The Hunt|1|Attack|Deal 10 damage. If Fatal, gain an additional card reward. Exhaust.|-1|exh|1|Deal 15 damage. If Fatal, gain an additional card reward. Exhaust.
Accuracy|1|Power|Shivs deal 4 additional damage.|4|*shiv|1|Shivs deal 6 additional damage.
Bouncing Flask|2|Skill|Apply 3 Poison to a random enemy 3 times.|0|+psn|2|Apply 3 Poison to a random enemy 4 times.
Bullet Time|3|Skill|You cannot draw additional cards this turn. ALL cards in your Hand are free this turn.|-2||2|You cannot draw additional cards this turn. ALL cards in your Hand are free this turn.
Acrobatics|1|Skill|Draw 3 cards. Discard 1 card.|-2|drw +disc|1|Draw 4 cards. Discard 1 card.
Tracking|2|Power|Weak enemies take 50% more damage from Attacks.|-1|*weak uniq|1|Weak enemies take 50% more damage from Attacks.
Concoct|0|Skill|Choose another player. Their unblocked Attack damage applies 3 Poison this turn.|9|coop +psn|0|Choose another player. Their unblocked Attack damage applies 4 Poison this turn.
Leading Strike|1|Attack|Deal 3 damage. Add 2 Shivs into your Hand.|2|+shiv|1|Deal 6 damage. Add 2 Shivs into your Hand.
Backstab|0|Attack|Innate. Deal 11 damage. Exhaust.|0|front exh|0|Innate. Deal 15 damage. Exhaust.
Dash|2|Attack|Gain 10 Block. Deal 10 damage.|0|blk front|2|Gain 13 Block. Deal 13 damage.
Well-Laid Plans|2|Power|At the end of your turn, you no longer discard your Hand.|1|uniq retain|1|At the end of your turn, you no longer discard your Hand.
Infinite Blades|1|Power|At the start of your turn, add 1 Shiv into your Hand.|4|+shiv|1|Innate. At the start of your turn, add 1 Shiv into your Hand.
Calculated Gamble|0|Skill|Discard your Hand, then draw that many cards. Exhaust.|1|+disc drw exh|0|Retain. Discard your Hand, then draw that many cards. Exhaust.
Backflip|1|Skill|Gain 5 Block. Draw 2 cards.|2|blk drw|1|Gain 8 Block. Draw 2 cards.
Blur|1|Skill|Gain 5 Block. Block is not removed at the start of your next turn.|-1|blk|1|Gain 8 Block. Block is not removed at the start of your next turn.
Snakebite|2|Skill|Retain. Apply 7 Poison.|0|+psn|2|Retain. Apply 10 Poison.
Phantom Blades|1|Power|Shivs gain Retain. The first Shiv you play each turn deals 9 additional damage.|3|*shiv uniq|1|Shivs gain Retain. The first Shiv you play each turn deals 12 additional damage.
Expose|0|Skill|Remove all Artifact and Block from the enemy. Apply 2 Vulnerable. Exhaust.|1|exh vuln|0|Remove all Artifact and Block from the enemy. Apply 3 Vulnerable. Exhaust.
Cloak and Dagger|1|Skill|Gain 6 Block. Add 1 Shiv into your Hand.|2|blk +shiv|1|Gain 6 Block. Add 2 Shivs into your Hand.
Prepared|0|Skill|Draw 1 card. Discard 1 card.|-2|+disc|0|Draw 2 cards. Discard 2 cards.
Haze|2|Skill|Apply 4 Poison and 1 Weak to ALL enemies.|0|+psn weak aoe|2|Apply 6 Poison and 2 Weak to ALL enemies.
Blade Symphony|2|Skill|Add 2 Shivs to ALL players' Hands.|11|coop +shiv|1|Add 2 Shivs to ALL players' Hands.
Flanking|2|Skill|The enemy takes double attack damage from other players this turn.|1|coop|1|The enemy takes double attack damage from other players this turn.
Accelerant|1|Power|Poison is triggered 1 additional time.|3|*psn|1|Poison is triggered 2 additional times.
Bubble Bubble|1|Skill|If the enemy has Poison, apply 9 Poison.|0|*psn|1|If the enemy has Poison, apply 12 Poison.
Blade Dance|1|Skill|Add 3 Shivs into your Hand. Exhaust.|1|+shiv exh|1|Add 4 Shivs into your Hand. Exhaust.
Piercing Wail|1|Skill|ALL enemies lose 6 Strength this turn. Exhaust.|-1|exh aoe|1|ALL enemies lose 8 Strength this turn. Exhaust.
Storm of Steel|1|Skill|Discard your Hand. Add 1 Shiv into your Hand for each card discarded.|-1|+shiv +disc|1|Discard your Hand. Add 1 Shiv+ into your Hand for each card discarded.
Sidestep|0|Skill|Next turn, gain 1 Energy.|-1|nrg|0|Next turn, gain 2 Energy.
Shadow Step|1|Skill|Discard your Hand. Next turn, Attacks deal double damage.|-4|+disc|0|Discard your Hand. Next turn, Attacks deal double damage.
Pounce|2|Attack|Deal 14 damage. The next Skill you play costs 0 Energy.|-1|front|2|Deal 20 damage. The next Skill you play costs 0 Energy.
Outbreak|3|Skill|Apply 9 Poison to ALL enemies. Poison triggers immediately.|-3|+psn aoe|3|Apply 12 Poison to ALL enemies. Poison triggers immediately.
Corrosive Wave|1|Skill|Whenever you draw a card this turn, apply 2 Poison to ALL enemies.|-2|+psn aoe|1|Whenever you draw a card this turn, apply 3 Poison to ALL enemies.
Deadly Poison|1|Skill|Apply 5 Poison.|-2|+psn|1|Apply 7 Poison.
Hand Trick|1|Skill|Gain 7 Block. Add Sly to a Skill in your Hand this turn.|-3|blk|1|Gain 10 Block. Add Sly to a Skill in your Hand this turn.
Flechettes|1|Attack|Deal 5 damage for each Skill in your Hand.|-3||1|Deal 7 damage for each Skill in your Hand.
Fade|0|Skill|Retain. Another player gains 6 Dexterity this turn.|3|coop|0|Retain. Another player gains 9 Dexterity this turn.
Master Planner|2|Power|When you play a Skill, it gains Sly.|-9|uniq|1|When you play a Skill, it gains Sly.
Up My Sleeve|2|Skill|Add 3 Shivs into your Hand. Reduce this card's cost by 1.|-2|+shiv|2|Add 4 Shivs into your Hand. Reduce this card's cost by 1.
Murder|3|Attack|Deal 1 damage. Deals 1 additional damage for each card drawn this combat.|-5||2|Deal 1 damage. Deals 1 additional damage for each card drawn this combat.
Tactician|3|Skill|Sly. Gain 1 Energy.|-6|*disc nrg|3|Sly. Gain 2 Energy.
Pinpoint|3|Attack|Deal 15 damage. Costs 1 less Energy for each Skill played this turn.|-3||3|Deal 19 damage. Costs 1 less Energy for each Skill played this turn.
Nightmare|3|Skill|Choose a card. Next turn, add 3 copies of it into your Hand. Exhaust.|-5|exh|2|Choose a card. Next turn, add 3 copies of it into your Hand. Exhaust.
Dagger Throw|1|Attack|Deal 9 damage. Draw 1 card. Discard 1 card.|-4|+disc|1|Deal 12 damage. Draw 1 card. Discard 1 card.
Strangle|1|Attack|Deal 8 damage. Whenever you play a card this turn, the enemy loses 2 HP.|-4|*shiv|1|Deal 10 damage. Whenever you play a card this turn, the enemy loses 3 HP.
Deflect|0|Skill|Gain 4 Block.|0|blk|0|Gain 7 Block.
Untouchable|2|Skill|Sly. Gain 6 Block.|-5|*disc blk|2|Sly. Gain 9 Block.
Reflex|3|Skill|Sly. Draw 2 cards.|-4|*disc drw|3|Sly. Draw 3 cards.
Finisher|1|Attack|Deal 6 damage for each Attack already played this turn.|-1|*shiv|1|Deal 8 damage for each Attack already played this turn.
Dagger Spray|1|Attack|Deal 4 damage to ALL enemies twice.|-3|aoe multi|1|Deal 6 damage to ALL enemies twice.
Precise Cut|0|Attack|Deal 13 damage. Deals 2 less damage for each other card in your Hand.|-1||0|Deal 16 damage. Deals 2 less damage for each other card in your Hand.
Ricochet|2|Attack|Sly. Deal 3 damage to a random enemy 4 times.|-5|*disc multi|2|Sly. Deal 3 damage to a random enemy 5 times.
Dodge and Roll|1|Skill|Gain 4 Block. Next turn, gain 4 Block.|0|blk|1|Gain 6 Block. Next turn, gain 6 Block.
Mirage|1|Skill|Gain Block equal to Poison on ALL enemies. Exhaust.|0|*psn blk exh|1|Gain Block equal to Poison on ALL enemies.
Poisoned Stab|1|Attack|Deal 6 damage. Apply 3 Poison.|-3|+psn|1|Deal 8 damage. Apply 4 Poison.
Flick-Flack|1|Attack|Sly. Deal 7 damage to ALL enemies.|-5|*disc aoe|1|Sly. Deal 9 damage to ALL enemies.
Predator|2|Attack|Deal 15 damage. Next turn, draw 2 cards.|-2|front|2|Deal 20 damage. Next turn, draw 2 cards.
Speedster|2|Power|Whenever you draw a card during your turn, deal 2 damage to ALL enemies.|-8|aoe|2|Innate. Whenever you draw a card during your turn, deal 2 damage to ALL enemies.
Memento Mori|1|Attack|Deal 9 damage. Deals 4 additional damage for each card discarded this turn.|-7|*disc|1|Deal 11 damage. Deals 5 additional damage for each card discarded this turn.
Sucker Punch|1|Attack|Deal 8 damage. Apply 1 Weak.|-4|weak|1|Deal 10 damage. Apply 2 Weak.
Expertise|1|Skill|Draw 2 cards. They gain Retain this turn.|-3|drw|1|Draw 3 cards. They gain Retain this turn.
Skewer|X|Attack|Deal 8 damage X times.|-4|x multi|X|Deal 11 damage X times.
Grand Finale|0|Attack|Only playable with no cards in your Draw Pile. Deal 60 damage to ALL enemies.|~-12|aoe|0|Only playable with no cards in your Draw Pile. Deal 75 damage to ALL enemies.
Anticipate|0|Skill|Gain 2 Dexterity this turn.|-7|blk|0|Gain 4 Dexterity this turn.
Slice|0|Attack|Deal 6 damage.|-5||0|Deal 9 damage.
Wraith Form|3|Power|Gain 2 Intangible. At the start of your turn, lose 1 Dexterity.||uniq|3|Gain 3 Intangible. At the start of your turn, lose 1 Dexterity.
Caltrops|1|Power|Whenever you are attacked, deal 3 damage back.||blk|1|Whenever you are attacked, deal 5 damage back.
Distraction|1|Skill|Add a random Skill into your Hand. It's free to play this turn. Exhaust.||exh|0|Add a random Skill into your Hand. It's free to play this turn. Exhaust.
Outmaneuver|1|Skill|Next turn, gain 2 Energy.||nrg|1|Next turn, gain 3 Energy.
Neutralize|0|Attack|Deal 3 damage. Apply 1 Weak.||starter weak|0|Deal 4 damage. Apply 2 Weak.
Survivor|1|Skill|Gain 8 Block. Discard 1 card.||starter blk +disc|1|Gain 11 Block. Discard 1 card.
Suppress|0|Attack|Innate. Deal 11 damage. Apply 3 Weak.||weak front special|0|Innate. Deal 17 damage. Apply 5 Weak.
`;
SA_DATA.colorless = `
Beacon of Hope|2|Power|Whenever you gain Block on your turn, other players gain half that much Block.|13|coop blk||
Jackpot|3|Attack|Deal 25 damage. Add 3 random 0-cost cards into your Hand.|10|front||
Knockdown|3|Attack|Deal 10 damage. The enemy takes double damage from other players this turn.|~16|coop||
Rally|2|Skill|ALL players gain 12 Block.|~9|coop blk||
Eternal Armor|3|Power|Gain 9 Plating.|7|blk||
Shockwave|2|Skill|Apply 3 Weak and Vulnerable to ALL enemies. Exhaust.|6|weak vuln exh aoe||
Mimic|1|Skill|Gain Block equal to the Block on another player. Exhaust.|~6|coop blk exh||
Gang Up|1|Attack|Deal 5 damage, +5 for each time another player attacked the enemy this turn.|~6|coop||
Fisticuffs|1|Attack|Deal 7 damage. Gain Block equal to damage dealt.|4|blk front||
Huddle Up|1|Skill|ALL players draw 2 cards. Exhaust.|~4|coop drw exh||
Master of Strategy|0|Skill|Draw 3 cards. Exhaust.|4|drw exh||
Panic Button|0|Skill|Gain 30 Block. You cannot gain Block from cards for 2 turns. Exhaust.|4|blk exh||
Prowess|1|Power|Gain 1 Strength. Gain 1 Dexterity.|3|blk *str||
Finesse|0|Skill|Gain 4 Block. Draw 1 card.|3|blk drw||
Splash|1|Skill|Choose 1 of 3 Attacks from another character. It's free this turn.|3|||
Dark Shackles|0|Skill|Enemy loses 9 Strength this turn. Exhaust.|2|exh||
Bolas|0|Attack|Deal 3 damage. Returns to your Hand next turn.|4|||
Flash of Steel|0|Attack|Deal 5 damage. Draw 1 card.|2|drw||
Equilibrium|2|Skill|Gain 13 Block. Retain your Hand this turn.|2|blk retain||
Panache|0|Power|Every time you play 5 cards in a single turn, deal 10 damage to ALL enemies.|2|*shiv aoe||
Coordinate|1|Skill|Give another player 5 Strength this turn.|~2|coop||
Salvo|1|Attack|Deal 12 damage. Retain your Hand this turn.|2|retain||
Alchemize|1|Skill|Procure a random potion. Exhaust.|2|exh||
Fasten|1|Power|Gain an additional 4 Block from Defend cards.|1|blk||
Discovery|1|Skill|Choose 1 of 3 random cards, free this turn. Exhaust.|1|exh||
The Ball|1|Attack|Deal 10 damage. Increase its damage by 10 this combat and give it to a random ally.|1|coop||
Dramatic Entrance|0|Attack|Innate. Deal 11 damage to ALL enemies. Exhaust.|1|front exh aoe||
Ultimate Defend|1|Skill|Gain 11 Block.|1|blk||
Calamity|3|Power|Whenever you play an Attack, add a random Attack into your Hand.|2|||
Scrawl|1|Skill|Draw cards until your Hand is full. Exhaust.|2|drw exh||
Omnislice|0|Attack|Deal 8 damage. Damage ALL other enemies equal to the damage dealt.|0|aoe||
Thrumming Hatchet|1|Attack|Deal 11 damage. Returns to your Hand next turn.|1|||
Volley|X|Attack|Deal 10 damage to a random enemy X times.|0|x multi||
Believe in You|0|Skill|Another player gains Energy.|0|coop||
Production|0|Skill|Gain Energy. Exhaust.|-1|nrg exh||
Purity|0|Skill|Retain. Exhaust up to 3 cards in your Hand. Exhaust.|-1|exh +exh||
Seeker Strike|1|Attack|Deal 9 damage. Choose 1 of 3 cards in your Draw Pile to add to your Hand.|0|||
Stratagem|1|Power|Whenever you shuffle your Draw Pile, choose a card from it to put into your Hand.|-1|||
Mayhem|2|Power|At the start of your turn, play the top card of your Draw Pile.|-2|||
Catastrophe|2|Skill|Play 2 random cards from your Draw Pile.|-2|||
Tag Team|2|Attack|Deal 11 damage. The next Attack another player plays on the enemy is played twice.|~-1|coop||
Rolling Boulder|3|Power|Each turn, deal 5 damage to ALL enemies and increase this damage by 5.|-3|aoe||
The Bomb|2|Skill|At the end of 3 turns, deal 40 damage to ALL enemies.|-3|aoe||
Jack of All Trades|0|Skill|Add 1 random Colorless card into your Hand. Exhaust.|-3|exh||
Thinking Ahead|0|Skill|Draw 2 cards. Put 1 card from your Hand on top of your Draw Pile. Exhaust.|-3|drw exh||
Entropy|1|Power|At the start of your turn, Transform 1 card in your Hand.|-3|||
Hidden Gem|1|Skill|A random card in your Draw Pile gains Replay 2.|-4|||
Gold Axe|1|Attack|Deal damage equal to the number of cards played this combat.|-4|||
Nostalgia|1|Power|The first Attack or Skill you play each turn goes on top of your Draw Pile.|-4|||
Rend|1|Attack|Deal 10 damage, +5 for each unique debuff on the enemy.|~-5|||
Beat Down|3|Skill|Play 3 random Attacks from your Discard Pile.|~-4|||
Impatience|0|Skill|If you have no Attacks in your Hand, draw 2 cards.|~-4|drw||
Restlessness|0|Skill|Retain. If your Hand is empty, draw 2 cards and gain Energy.|~-4|||
Lift|1|Skill|Give another player 11 Block.|~-4|coop||
Prep Time|1|Power|At the start of your turn, gain 4 Vigor.|-5|||
Mind Blast|1|Attack|Innate. Deal damage equal to the number of cards in your Draw Pile.|~-6|||
Intercept|1|Skill|Gain 9 Block. Redirect all attacks on another player to you this turn.||coop blk||
Prolong|0|Skill|Next turn, gain Block equal to your current Block. Exhaust.|-1|blk exh|0|Next turn, gain Block equal to your current Block.
Automation|1|Power|Every 10 cards you draw, gain 1 Energy.|-2|nrg|0|Every 10 cards you draw, gain 1 Energy.
Ultimate Strike|1|Attack|Deal 14 damage.|-2|front|1|Deal 20 damage.
Hand of Greed|2|Attack|Deal 20 damage. If Fatal, gain 20 Gold.|-3|front|2|Deal 25 damage. If Fatal, gain 25 Gold.
Secret Technique|0|Skill|Put a Skill from your Draw Pile into your Hand. Exhaust.|~-2|exh|0|Put a Skill from your Draw Pile into your Hand.
Secret Weapon|0|Skill|Put an Attack from your Draw Pile into your Hand. Exhaust.|~-2|exh|0|Put an Attack from your Draw Pile into your Hand.
The Gambit|0|Skill|Gain 50 Block. If you take unblocked attack damage this combat, die.|~3|blk|0|Gain 75 Block. If you take unblocked attack damage this combat, die.
Anointed|1|Skill|Put every Rare card from your Draw Pile into your Hand. Exhaust.||exh drw|1|Retain. Put every Rare card from your Draw Pile into your Hand. Exhaust.
Apotheosis|2|Skill|Innate. Upgrade ALL your cards. Exhaust.||special exh|1|Innate. Upgrade ALL your cards. Exhaust.
Apparition|1|Skill|Ethereal. Gain 1 Intangible. Exhaust.||special exh|1|Gain 1 Intangible. Exhaust.
Brightest Flame|0|Skill|Gain Energy. Draw 2 cards. Lose 2 Max HP.||special nrg drw|0|Gain Energy. Draw 3 cards. Lose 2 Max HP.
Byrd Swoop|0|Attack|Deal 14 damage.||special front|0|Deal 18 damage.
Enlightenment|0|Skill|Reduce the cost of ALL cards in your Hand to 1 this turn. Exhaust.||special exh|0|Reduce the cost of ALL cards in your Hand to 1 this combat. Exhaust.
Exterminate|1|Attack|Deal 3 damage to ALL enemies 4 times.||special aoe multi|1|Deal 4 damage to ALL enemies 4 times.
Feeding Frenzy|0|Skill|Gain 5 Strength this turn.||special|0|Gain 7 Strength this turn.
Neow's Fury|1|Attack|Deal 10 damage. Put up to 2 cards from your Discard Pile into your Hand. Exhaust.||special exh|1|Deal 14 damage. Put up to 3 cards from your Discard Pile into your Hand. Exhaust.
Peck|1|Attack|Deal 2 damage 3 times.||special multi|1|Deal 2 damage 4 times.
Relax|3|Skill|Gain 16 Block. Next turn, draw 2 cards and gain Energy. Exhaust.||special blk drw exh|3|Gain 18 Block. Next turn, draw 3 cards and gain Energy. Exhaust.
Squash|1|Attack|Deal 10 damage. Apply 2 Vulnerable.||special vuln|1|Deal 12 damage. Apply 3 Vulnerable.
Toric Toughness|2|Skill|Gain 5 Block. Gain 5 Block at the start of the next 2 turns.||special blk|2|Gain 7 Block. Gain 7 Block at the start of the next 2 turns.
Whistle|2|Attack|Deal 33 damage. Stun the enemy. Exhaust.||special front exh|2|Deal 44 damage. Stun the enemy. Exhaust.
Wish|0|Skill|Put a card from your Draw Pile into your Hand. Exhaust.||special exh|0|Retain. Put a card from your Draw Pile into your Hand. Exhaust.
Byrdonis Egg|-|Quest|Unplayable. Can be hatched at a Rest Site.||special|-|
Lantern Key|-|Quest|Unplayable. Unlocks a special event in the next Act.||special|-|
Spoils Map|-|Quest|Unplayable. Marks a site of 600 extra Gold in the next Act.||special|-|
`;
