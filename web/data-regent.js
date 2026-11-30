window.SA_DATA = window.SA_DATA || {};
// Regent costs: "energy/stars★". Icon amounts recovered from the source's icon labels.
SA_DATA.regent = `
Big Bang|0|Skill|Draw 1 card. Gain 1 Energy. Gain 1 ★. Forge 5. Exhaust.|9|nrg +star +forge drw exh|0|Innate. Draw 1 card. Gain 1 Energy. Gain 1 ★. Forge 5. Exhaust.
Void Form|3|Power|Ethereal. End your turn. The first 2 cards you play each turn are free.|3|uniq nrg|3|End your turn. The first 2 cards you play each turn are free.
Bombardment|3|Attack|Deal 18 damage. At the start of your turn, if this is in your Exhaust Pile, play it. Exhaust.|9|exh front|3|Deal 24 damage. At the start of your turn, if this is in your Exhaust Pile, play it. Exhaust.
Tyranny|1|Power|At the start of your turn, draw 1 card and Exhaust 1 card from your Hand.|7|drw uniq0|1|Innate. At the start of your turn, draw 1 card and Exhaust 1 card from your Hand.
Bulwark|2|Skill|Gain 12 Block. Forge 10.|4|blk +forge|2|Gain 15 Block. Forge 13.
Reflect|1/3★|Skill|Gain 15 Block. Blocked attack damage is reflected to your attacker this turn.|1|blk *star|1/3★|Gain 20 Block. Blocked attack damage is reflected to your attacker this turn.
Arsenal|1|Power|Whenever you create a card, gain 1 Strength.|5|*make|1|Innate. Whenever you create a card, gain 1 Strength.
Make It So|0|Attack|Deal 6 damage. Every 3 Skills you play in a turn, put this into your Hand.|4||0|Deal 9 damage. Every 3 Skills you play in a turn, put this into your Hand.
GUARDS!!!|2|Skill|Transform any number of cards in your Hand into Minion Sacrifice. Exhaust.|3|+make minion blk exh|2|Transform any number of cards in your Hand into Minion Sacrifice+. Exhaust.
Comet|0/5★|Attack|Deal 33 damage. Apply 3 Weak. Apply 3 Vulnerable.|5|*star weak vuln front|0/5★|Deal 44 damage. Apply 3 Weak. Apply 3 Vulnerable.
CHARGE!!|1|Skill|Choose 2 cards in your Draw Pile to Transform into Minion Dive Bombs.|2|+make minion|1|Choose 2 cards in your Draw Pile to Transform into Minion Dive Bombs+.
Manifest Authority|1|Skill|Gain 7 Block. Add 1 random Colorless card into your Hand.|4|blk +make|1|Gain 8 Block. Add 1 random Upgraded Colorless card into your Hand.
Crash Landing|1|Attack|Deal 21 damage to ALL enemies. Fill your Hand with Debris.|2|aoe +make|1|Deal 26 damage to ALL enemies. Fill your Hand with Debris.
I Am Invincible|1|Skill|Gain 10 Block. At end of turn, if this is on top of your Draw Pile, play it.|0|blk|1|Gain 13 Block. At end of turn, if this is on top of your Draw Pile, play it.
Spectrum Shift|2|Power|At the start of your turn, add 1 random Colorless card into your Hand.|3|+make|1|At the start of your turn, add 1 random Colorless card into your Hand.
Gamma Blast|0/3★|Attack|Deal 13 damage. Apply 2 Weak. Apply 2 Vulnerable.|4|*star weak vuln|0/3★|Deal 18 damage. Apply 2 Weak. Apply 2 Vulnerable.
Decisions, Decisions|0/6★|Skill|Draw 3 cards. Choose a Skill in your Hand and play it 3 times. Exhaust.|0|*star drw exh|0/6★|Draw 5 cards. Choose a Skill in your Hand and play it 3 times. Exhaust.
Heavenly Drill|X|Attack|Deal 8 damage X times. Double X if it's 4 or more.|1|x multi|X|Deal 10 damage X times. Double X if it's 4 or more.
Bundle of Joy|1|Skill|Add 3 random Colorless cards into your Hand. Exhaust.|3|+make exh|1|Add 4 random Colorless cards into your Hand. Exhaust.
Gather Light|1|Skill|Gain 8 Block. Gain 1 ★.|1|blk +star|1|Gain 11 Block. Gain 1 ★.
Dying Star|1/3★|Attack|Ethereal. Deal 9 damage to ALL enemies. ALL enemies lose 9 Strength this turn.|-4|*star aoe|1/3★|Ethereal. Deal 11 damage to ALL enemies. ALL enemies lose 11 Strength this turn.
Genesis|2|Power|At the start of your turn, gain 2 ★.|-1|+star|2|At the start of your turn, gain 3 ★.
Tutor|1|Skill|Another player chooses a card in their Draw Pile to add into their Hand.|~7|coop|0|Another player chooses a card in their Draw Pile to add into their Hand.
Seeking Edge|1|Power|Forge 7. Sovereign Blade now deals damage to ALL enemies.|-2|*forge aoe uniq|1|Forge 11. Sovereign Blade now deals damage to ALL enemies.
The Smith|1/4★|Skill|Forge 30.|-3|+forge *star|1/4★|Forge 40.
Sword Sage|2|Power|Sovereign Blade gains Replay 1.|5|*forge uniq|1|Sovereign Blade gains Replay 1.
Shining Strike|1|Attack|Deal 8 damage. Gain 2 ★. Put this card on top of your Draw Pile.|1|+star|1|Deal 11 damage. Gain 2 ★. Put this card on top of your Draw Pile.
Orbit|2|Power|Every 4 Energy you spend, gain 1 Energy.|-1|nrg|1|Every 4 Energy you spend, gain 1 Energy.
Glitterstream|2|Skill|Gain 11 Block. Next turn, gain 5 Block.|1|blk|2|Gain 13 Block. Next turn, gain 7 Block.
Convergence|1|Skill|Next turn, gain 1 Energy and 1 ★. Retain your Hand this turn.|0|nrg +star retain|1|Next turn, gain 1 Energy and 2 ★. Retain your Hand this turn.
Know Thy Place|0|Skill|Apply 1 Weak. Apply 1 Vulnerable. Exhaust.|1|weak vuln exh|0|Apply 1 Weak. Apply 1 Vulnerable.
Heirloom Hammer|2|Attack|Deal 20 damage. Choose a Colorless card in your Hand and add a copy of it.|-1|*make +make front|2|Deal 25 damage. Choose a Colorless card in your Hand and add a copy of it.
BEGONE!|1|Skill|Choose a card in your Hand to Transform into Minion Strike.|0|+make minion|1|Choose a card in your Hand to Transform into Minion Strike+.
Pillar of Creation|1|Power|Whenever you create a card, gain 2 Block.|3|*make blk|1|Whenever you create a card, gain 3 Block.
Hammer Time|2|Power|Whenever you Forge, all allies Forge as well.|~-2|coop *forge|1|Whenever you Forge, all allies Forge as well.
Collision Course|0|Attack|Deal 10 damage. Add a Debris into your Hand.|2|+make|0|Deal 14 damage. Add a Debris into your Hand.
Black Hole|1|Power|Whenever you spend or gain ★, deal 3 damage to ALL enemies.|-2|*star aoe|1|Whenever you spend or gain ★, deal 4 damage to ALL enemies.
Child of the Stars|1|Power|Whenever you spend ★, gain 2 Block for each ★ spent.|-1|*star blk|1|Whenever you spend ★, gain 3 Block for each ★ spent.
Hidden Cache|1|Skill|Gain 1 ★. Next turn, gain 3 ★.|-2|+star|1|Gain 1 ★. Next turn, gain 4 ★.
Particle Wall|0/2★|Skill|Gain 9 Block. Return this card to your Hand.|0|blk *star|0/2★|Gain 12 Block. Return this card to your Hand.
Kingly Kick|4|Attack|Deal 27 damage. Whenever you draw this card, reduce its cost by 1.|-1|front|4|Deal 35 damage. Whenever you draw this card, reduce its cost by 1.
Seven Stars|2/7★|Attack|Deal 7 damage to ALL enemies 7 times.|-3|*star aoe multi|1/7★|Deal 7 damage to ALL enemies 7 times.
Supermassive|1|Attack|Deal 5 damage. Deals 3 additional damage for each card you created this combat.|1|*make|1|Deal 5 damage. Deals 4 additional damage for each card you created this combat.
Plot|1|Skill|Next turn, ALL players draw 2 cards.|11|coop drw|1|Next turn, ALL players draw 3 cards.
Beat into Shape|1|Attack|Deal 5 damage. Forge 5, +5 more for every other time you've hit the enemy this turn.|-4|+forge|1|Deal 7 damage. Forge 7, +7 more for every other time you've hit the enemy this turn.
Kingly Punch|1|Attack|Deal 8 damage. Whenever you draw this card, increase its damage by 4 this combat.|-2||1|Deal 10 damage. Whenever you draw this card, increase its damage by 6 this combat.
Royalties|1|Power|At the end of combat, gain 30 Gold.|-1||1|At the end of combat, gain 40 Gold.
Largesse|0|Skill|Another player adds 1 random Colorless card to their Hand.|0|coop|0|Another player adds 1 random Upgraded Colorless card to their Hand.
Summon Forth|1|Skill|Put Sovereign Blade into your Hand from anywhere. Forge 8.|-1|+forge *forge|1|Put Sovereign Blade into your Hand from anywhere. Forge 11.
Constellation|0/2★|Skill|Another player draws 1 card, gains 1 Energy, and gains 9 Block.|3|coop *star|0/2★|Another player draws 1 card, gains 1 Energy, and gains 12 Block.
Furnace|1|Power|At the start of your turn, Forge 5.|-2|+forge|1|At the start of your turn, Forge 7.
Neutron Aegis|1/5★|Power|Gain 8 Plating.|-3|blk *star|1/5★|Gain 11 Plating.
Refine Blade|1|Skill|Forge 8. Next turn, gain 1 Energy.|0|+forge nrg|1|Forge 12. Next turn, gain 1 Energy.
Glow|1|Skill|Gain 1 ★. Draw 1 card. Next turn, draw 1 card.|-1|+star drw|1|Gain 2 ★. Draw 1 card. Next turn, draw 1 card.
Royal Gamble|0/5★|Skill|Gain 9 ★. Exhaust.|-2|+star exh|0/5★|Retain. Gain 9 ★. Exhaust.
Quasar|0/2★|Skill|Choose 1 of 3 random Colorless cards to add into your Hand.|-1|+make *star|0/2★|Choose 1 of 3 random Upgraded Colorless cards to add into your Hand.
Astral Pulse|0/3★|Attack|Deal 6 damage to ALL enemies twice.|-3|*star aoe|0/3★|Deal 8 damage to ALL enemies twice.
Cosmic Indifference|1|Skill|Gain 6 Block. Put a card from your Discard Pile on top of your Draw Pile.|-1|blk|1|Gain 9 Block. Put a card from your Discard Pile on top of your Draw Pile.
Crush Under|1|Attack|Deal 8 damage to ALL enemies. All enemies lose 1 Strength this turn.|-2|aoe|1|Deal 9 damage to ALL enemies. All enemies lose 2 Strength this turn.
Foregone Conclusion|1|Skill|Next turn, put 2 cards from your Draw Pile into your Hand.|-2|drw|1|Next turn, put 3 cards from your Draw Pile into your Hand.
Patter|1|Skill|Gain 8 Block. Gain 2 Vigor.|-2|blk|1|Gain 10 Block. Gain 3 Vigor.
Monarch's Gaze|2|Power|Whenever you attack an enemy, it loses 1 Strength this turn.|-4||1|Whenever you attack an enemy, it loses 1 Strength this turn.
Parry|1|Power|Sovereign Blade now gains 10 Block.|-2|*forge blk|1|Sovereign Blade now gains 14 Block.
Conqueror|1|Skill|Forge 3. Sovereign Blade deals double damage to the enemy this turn.|-3|*forge +forge|1|Forge 5. Sovereign Blade deals double damage to the enemy this turn.
Radiate|0|Attack|Deal 3 damage to ALL enemies for each ★ gained this turn.|-2|*star aoe|0|Deal 4 damage to ALL enemies for each ★ gained this turn.
Hegemony|2|Attack|Deal 15 damage. Next turn, gain 2 Energy.|-2|nrg|2|Deal 18 damage. Next turn, gain 3 Energy.
Stardust|0/X★|Attack|Deal 5 damage to a random enemy X times.|-1|*star x multi|0/X★|Deal 7 damage to a random enemy X times.
Cloak of Stars|0/1★|Skill|Gain 7 Block.|-1|blk *star|0/1★|Gain 10 Block.
Guiding Star|1/1★|Attack|Deal 12 damage. Next turn, draw 2 cards.|0|*star drw|1/1★|Deal 13 damage. Next turn, draw 3 cards.
Wrought in War|1|Attack|Deal 7 damage. Forge 7.|-1|+forge|1|Deal 9 damage. Forge 9.
Solar Strike|1|Attack|Deal 9 damage. Gain 1 ★.|-3|+star|1|Deal 10 damage. Gain 2 ★.
Photon Cut|1|Attack|Deal 10 damage. Draw 1 card. Put 1 card from your Hand on top of your Draw Pile.|0|drw|1|Deal 13 damage. Draw 2 cards. Put 1 card from your Hand on top of your Draw Pile.
Knockout Blow|3|Attack|Deal 30 damage. If this kills an enemy, gain 5 ★.|-2|front|3|Deal 38 damage. If this kills an enemy, gain 5 ★.
Celestial Might|2|Attack|Deal 6 damage 3 times.|-1|multi|2|Deal 6 damage 4 times.
Devastate|1/4★|Attack|Deal 35 damage.|-3|*star front|1/4★|Deal 45 damage.
Alignment|0/2★|Skill|Gain 2 Energy.|-5|*star nrg|0/2★|Gain 3 Energy.
Resonance|1/2★|Skill|Gain 1 Strength. ALL enemies lose 1 Strength.|-6|*star|1/2★|Gain 2 Strength. ALL enemies lose 1 Strength.
Terraforming|1|Skill|Gain 7 Vigor.|-5||1|Gain 10 Vigor.
Spoils of Battle|1|Skill|Forge 6. Draw 2 cards.|-2|+forge drw|1|Forge 9. Draw 2 cards.
Crescent Spear|1/1★|Attack|Deal 8 damage. Deals 2 additional damage for ALL your cards that have a ★ cost.|-5|*star|1/1★|Deal 8 damage. Deals 3 additional damage for ALL your cards that have a ★ cost.
Pale Blue Dot|1|Power|If you play 5 or more cards in a turn, draw 1 card at the start of your next turn.|-1|drw|1|If you play 5 or more cards in a turn, draw 2 cards at the start of your next turn.
Glimmer|1|Skill|Draw 3 cards. Put 1 card from your Hand on top of your Draw Pile.|-2|drw|1|Draw 4 cards. Put 1 card from your Hand on top of your Draw Pile.
Lunar Blast|0|Attack|Deal 4 damage for each Skill already played this turn.|-3||0|Deal 5 damage for each Skill already played this turn.
Monologue|0|Skill|Whenever you play a card this turn, gain 1 Strength this turn.|-6||0|Retain. Whenever you play a card this turn, gain 1 Strength this turn.
Prophesize|2|Skill|Draw 6 cards.|-3|drw|2|Draw 9 cards.
Meteor Shower|0/2★|Attack|Deal 14 damage to ALL enemies. Apply 2 Weak and Vulnerable to ALL enemies.||*star aoe weak vuln|0/2★|Deal 21 damage to ALL enemies. Apply 2 Weak and Vulnerable to ALL enemies.
The Sealed Throne|1/3★|Power|Whenever you play a card, gain 1 ★.||+star uniq|0/3★|Whenever you play a card, gain 1 ★.
Falling Star|0/2★|Attack|Deal 8 damage. Apply 1 Weak. Apply 1 Vulnerable.||starter *star weak vuln|0/2★|Deal 12 damage. Apply 1 Weak. Apply 1 Vulnerable.
Venerate|1|Skill|Gain 2 ★.||starter +star|1|Gain 3 ★.
`;
