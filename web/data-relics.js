window.SA_DATA = window.SA_DATA || {};
// name|pool|rarity|text|runDelta|tags|estimate (Claude's guess when no data)
SA_DATA.relics = `
Tough Bandages|silent|Rare|Whenever you discard a card during your turn, gain 3 Block.|6|*disc|
Helical Dart|silent|Rare|Whenever you play a Shiv, gain 1 Dexterity this turn.|3|*shiv|
Twisted Funnel|silent|Uncommon|At the start of each combat, apply 4 Poison to ALL enemies.|4|+psn|
Paper Krane|silent|Rare|Enemies with Weak deal 40% less damage to you rather than 25%.|4|weakpay|
Ninja Scroll|silent|Shop|At the start of each combat, add 3 Shivs into your Hand.|4|+shiv +shiv|
Snecko Skull|silent|Common|Whenever you apply Poison, apply an additional 1 Poison.|2|*psn|
Tingsha|silent|Uncommon|Whenever you discard a card during your turn, deal 3 damage to a random enemy.|-3|*disc|
Brimstone|ironclad|Shop|At the start of your turn, gain 2 Strength and ALL enemies gain 1 Strength.|12|+str +str|
Self-Forming Clay|ironclad|Uncommon|Whenever you lose HP in combat, gain 3 Block next turn.|4|*hp|
Red Skull|ironclad|Common|While your HP is at or below 50%, you have 3 additional Strength.|4|+str *hp|
Charon's Ashes|ironclad|Rare|Whenever you Exhaust a card, deal 3 damage to ALL enemies.|2|*exh|
Ruined Helmet|ironclad|Rare|The first time you gain Strength each combat, double the amount gained.|3|*str|
Paper Phrog|ironclad|Uncommon|Enemies with Vulnerable take 75% more damage rather than 50%.|0|*vuln|
Demon Tongue|ironclad|Rare|The first time you lose HP on your turn, heal HP equal to the amount lost.|-4|*hp|
Data Disk|defect|Common|Start each combat with 1 Focus.|7|*orb|
Runic Capacitor|defect|Shop|Start each combat with 3 additional Orb Slots.|4|*orb|
Symbiotic Virus|defect|Uncommon|At the start of each combat, Channel 1 Dark.|3|+orb|
Gold-Plated Cables|defect|Uncommon|Your rightmost Orb triggers its passive an additional time.|2|*orb|
Metronome|defect|Rare|The first time you Channel 7 Orbs each combat, deal 30 damage to ALL enemies.|2|*orb|
Power Cell|defect|Rare|At the start of each combat, add 2 zero-cost cards from your Draw Pile into your Hand.|1|*zero|
Emotion Chip|defect|Rare|If you lost HP last turn, trigger the passive of all Orbs at the start of your turn.|0|*orb|
Lunar Pastry|regent|Rare|At the end of your turn, gain 1 ★.|13|+star|
Regalite|regent|Uncommon|The first time you create a card each turn, gain 4 Block.|9|*make|
Vitruvian Minion|regent|Shop|Cards containing "Minion" deal double damage and gain double Block.|5|minionpay|
Orange Dough|regent|Rare|At the start of each combat, add 2 random Colorless cards into your Hand.|4|+make|
Mini Regent|regent|Rare|The first time you spend ★ each turn, gain 1 Strength.|3|*star|
Fencing Manual|regent|Common|At the start of each combat, Forge 10.|0|+forge|
Galactic Dust|regent|Uncommon|For every 10 ★ spent, gain 10 Block.|0|*star|
Bone Flute|necrobinder|Common|Whenever Osty attacks, gain 2 Block.|3|*osty|
Big Hat|necrobinder|Rare|At the start of each combat, add 2 random Ethereal cards into your Hand.|4|+eth|
Funerary Mask|necrobinder|Uncommon|At the start of each combat, add 3 Souls into your Draw Pile.|1|+soul|
Book Repair Knife|necrobinder|Uncommon|Whenever a non-Minion enemy dies to Doom, heal 3 HP.|1|*doom|
Undying Sigil|necrobinder|Shop|Enemies with at least as much Doom as HP deal 50% less damage.|0|*doom|
Bookmark|necrobinder|Rare|At the end of each turn, lower the cost of a random Retained card by 1 until played.||retain|1
Ivory Tile|necrobinder|Rare|Whenever you play a card that costs 2 or more, gain Energy.|||2
Pocketwatch|shared|Rare|Whenever you play 3 or fewer cards in a turn, draw 3 additional cards next turn.|13|fewcards|
Toxic Egg|shared|Rare|Whenever you add a Skill into your Deck, Upgrade it.|11|skill|
Miniature Tent|shared|Shop|You may choose any number of options at Rest Sites.|10||
Cloak Clasp|shared|Rare|At the end of your turn, gain 1 Block for each card in your Hand.|10|retain|
Bellows|shared|Rare|The first Hand you draw each combat is Upgraded.|9||
Kifuda|shared|Shop|Upon pickup, Enchant up to 3 cards with Adroit.|9||
Game Piece|shared|Rare|Whenever you play a Power, draw 1 card.|8|pow|
Intimidating Helmet|shared|Rare|Whenever you play a card that costs 2 or more, gain 4 Block.|7||
Centennial Puzzle|shared|Common|The first time you lose HP each combat, draw 3 cards.|7||
Membership Card|shared|Shop|50% discount on all products!|6||
Gorget|shared|Common|At the start of each combat, gain 4 Plating.|6||
Joss Paper|shared|Uncommon|Every 5 times you Exhaust a card, draw 1 card.|7|*exh|
White Star|shared|Rare|Elites drop an additional Rare card reward.|6||
Bag of Preparation|shared|Common|At the start of each combat, draw 2 additional cards.|6||
Toolbox|shared|Shop|At the start of each combat, choose 1 of 3 random Colorless cards to add into your Hand.|6|+make|
Pendulum|shared|Common|Every 3 turns, draw 1 card.|5||
Horn Cleat|shared|Uncommon|At the start of your 2nd turn, gain 14 Block.|5||
Mummified Hand|shared|Rare|Whenever you play a Power, a random card in your Hand is free to play that turn.|5|pow|
Eternal Feather|shared|Uncommon|For every 5 cards in your Deck, heal 3 HP whenever you enter a Rest Site.|5||
Sturdy Clamp|shared|Rare|Up to 10 Block persists across turns.|5||
Wing Charm|shared|Shop|A random card in each card reward is Enchanted with Swift 1.|5||
Happy Flower|shared|Common|Every 3 turns, gain Energy.|5||
Anchor|shared|Common|Start each combat with 10 Block.|5||
Chemical X|shared|Shop|The effects of your X-cost cards are increased by 2.|5|xpay|
Reptile Trinket|shared|Uncommon|Whenever you use a potion, gain 3 Strength this turn.|6||
Rainbow Ring|shared|Rare|The first time you play an Attack, Skill, and Power each turn, gain 1 Strength and 1 Dexterity.|5||
Mystic Lighter|shared|Shop|Enchanted Attacks deal 9 additional damage.|4||
Captain's Wheel|shared|Rare|At the start of your 3rd turn, gain 18 Block.|4||
Bronze Scales|shared|Common|Start each combat with 3 Thorns.|4||
Gambling Chip|shared|Rare|At the start of each combat, discard any number of cards then draw that many.|4|+disc|
Ripple Basin|shared|Uncommon|If you did not play any Attacks during your turn, gain 4 Block.|4||
Candelabra|shared|Uncommon|At the start of your 2nd turn, gain Energy.|4||
Mercury Hourglass|shared|Uncommon|At the start of your turn, deal 3 damage to ALL enemies.|4||
Sparkling Rouge|shared|Uncommon|At the start of your 3rd turn, gain 1 Strength and 1 Dexterity.|3||
Oddly Smooth Stone|shared|Common|Start each combat with 1 Dexterity.|4||
Lee's Waffle|shared|Shop|Upon pickup, raise your Max HP by 7 and heal all of your HP.|4||
Red Mask|shared|Common|At the start of each combat, apply 1 Weak to ALL enemies.|4||
Gnarled Hammer|shared|Shop|Upon pickup, Enchant up to 3 Attacks with Sharp 3.|3||
Lizard Tail|shared|Rare|When your HP would be reduced to 0, heal to 50% of your Max HP instead (once).|3||
Meat on the Bone|shared|Rare|If your HP is at or below 50% at the end of combat, heal 12 HP.|4||
Ornamental Fan|shared|Uncommon|Every time you play 3 Attacks in a single turn, gain 4 Block.|3|*shiv|
Pantograph|shared|Uncommon|At the start of each Boss combat, heal 25 HP.|3||
Belt Buckle|shared|Shop|While you have no Potions, you have 2 additional Dexterity.|2||
Potion Belt|shared|Common|Upon pickup, gain 2 potion slots.|3||
Ice Cream|shared|Rare|Energy is now conserved between turns.|3||
Kunai|shared|Rare|Every time you play 3 Attacks in a single turn, gain 1 Dexterity.|3|*shiv|
Book of Five Rings|shared|Common|Every 5 cards you add to your Deck, heal 20 HP.|3||
Dolly's Mirror|shared|Shop|Upon pickup, obtain an additional copy of a card in your Deck.|3||
Bag of Marbles|shared|Common|At the start of each combat, apply 1 Vulnerable to ALL enemies.|2||
Strike Dummy|shared|Common|Cards containing "Strike" deal 3 additional damage.|3||
Lava Lamp|shared|Shop|At the end of combat, Upgrade all card rewards if you took no damage.|2||
Ringing Triangle|shared|Shop|Retain your Hand on the first turn of combat.|2||
Razor Tooth|shared|Rare|Every time you play an Attack or Skill, Upgrade it for the rest of combat.|3||
Venerable Tea Set|shared|Common|Whenever you enter a Rest Site, start the next combat with extra Energy.|2||
Pen Nib|shared|Uncommon|Every 10th Attack you play deals double damage.|2||
Royal Stamp|shared|Shop|Upon pickup, Enchant an Attack or Skill with Royally Approved.|2||
Mango|shared|Rare|Upon pickup, raise your Max HP by 14.|2||
Chandelier|shared|Rare|At the start of your 3rd turn, gain Energy.|3||
Vajra|shared|Common|Start each combat with 1 Strength.|2||
War Paint|shared|Common|Upon pickup, Upgrade 2 random Skills.|2||
Permafrost|shared|Uncommon|The first time you play a Power each combat, gain 7 Block.|2|pow|
Ghost Seed|shared|Shop|Strikes and Defends gain Ethereal.|2|+eth|
Molten Egg|shared|Rare|Whenever you add an Attack card to your Deck, Upgrade it.|2|atk|
Lantern|shared|Common|Start each combat with an additional Energy.|2||
Sling of Courage|shared|Shop|Start each Elite combat with 2 Strength.|2||
Nunchaku|shared|Uncommon|Every time you play 10 Attacks, gain Energy.|2|*shiv|
Screaming Flagon|shared|Shop|If you end your turn with no cards in your Hand, deal 20 damage to ALL enemies.|1||
Burning Sticks|shared|Shop|The first time each combat you Exhaust a Skill, add a copy of it into your Hand.|2|*exh|
Frozen Egg|shared|Rare|Whenever you add a Power into your Deck, Upgrade it.|1|pow|
Dragon Fruit|shared|Shop|Whenever you gain Gold, raise your Max HP by 1.|1||
Orichalcum|shared|Uncommon|If you end your turn without Block, gain 6 Block.|1||
Shuriken|shared|Rare|Every time you play 3 Attacks in a single turn, gain 1 Strength.|1|*shiv|
Parrying Shield|shared|Uncommon|If you end a turn with at least 10 Block, deal 6 damage to a random enemy.|1||
Orrery|shared|Shop|Upon pickup, gain 5 card rewards.|1||
Art of War|shared|Rare|If you do not play any Attacks during your turn, gain an additional Energy next turn.|1||
Festive Popper|shared|Common|At the start of each combat, deal 9 damage to ALL enemies.|1||
Tuning Fork|shared|Uncommon|Every time you play 10 Skills, gain 7 Block.|1||
Akabeko|shared|Uncommon|At the start of each combat, gain 8 Vigor.|0||
The Abacus|shared|Shop|Whenever you shuffle your Draw Pile, gain 6 Block.|1||
Blood Vial|shared|Common|At the start of each combat, heal 2 HP.|1||
Vexing Puzzlebox|shared|Rare|At the start of each combat, add a random card into your Hand. It's free this turn.|1||
Miniature Cannon|shared|Uncommon|Upgraded Attacks deal 3 additional damage.|0||
Letter Opener|shared|Uncommon|Every time you play 3 Skills in a single turn, deal 5 damage to ALL enemies.|1||
White Beast Statue|shared|Rare|Potions always appear in combat rewards.|0||
Vambrace|shared|Uncommon|The first time you gain Block from a card each combat, double it.|0||
Shovel|shared|Rare|You can now dig at Rest Sites to obtain a random Relic.|0||
Regal Pillow|shared|Common|Whenever you Rest, heal an additional 15 HP.|0||
Punch Dagger|shared|Shop|Upon pickup, Enchant an Attack with Momentum 5.|0||
Kusarigama|shared|Uncommon|Every time you play 3 Attacks in a single turn, deal 6 damage to a random enemy.|0|*shiv|
Unsettling Lamp|shared|Rare|Each combat, the first card that Debuffs an enemy has double effect.|0||
Tiny Mailbox|shared|Uncommon|Whenever you Rest, procure 2 random Potions.|0||
Bread|shared|Shop|First turn, lose Energy. All other turns, gain Energy.|-1||
Whetstone|shared|Common|Upon pickup, Upgrade 2 random Attacks.|-1||
Meal Ticket|shared|Common|Whenever you enter a shop room, heal 15 HP.|-1||
Strawberry|shared|Common|Upon pickup, raise your Max HP by 7.|-2||
Stone Cracker|shared|Uncommon|At the start of each combat, Upgrade 2 random cards in your Draw Pile for that combat.|-2||
Tungsten Rod|shared|Rare|Whenever you would lose HP, lose 1 less.|-1||
Prayer Wheel|shared|Rare|Normal enemies drop an additional card reward.|-2||
Girya|shared|Rare|You can now gain Strength at Rest Sites (3 times max).|-2||
Pear|shared|Uncommon|Upon pickup, raise your Max HP by 10.|-2||
Gremlin Horn|shared|Uncommon|Whenever an enemy dies, gain Energy and draw 1 card.|-3||
Lasting Candy|shared|Uncommon|Every other combat, your card rewards gain an additional Power.|-3||
Petrified Toad|shared|Uncommon|At the start of each combat, procure a Potion-Shaped Rock.|-3||
Planisphere|shared|Uncommon|Whenever you enter a ? room, heal 5 HP.|-4||
Dingy Rug|shared|Shop|Card rewards can now contain Colorless cards.|-4||
Stone Calendar|shared|Rare|At the end of turn 7, deal 52 damage to ALL enemies.|-4||
Juzu Bracelet|shared|Common|Regular enemy combats are no longer encountered in ? rooms.|-5||
Beating Remnant|shared|Rare|You cannot lose more than 20 HP in a single turn.|-6||
Unceasing Top|shared|Rare|Whenever you have no cards in Hand during your turn, draw a card.|-6||
Stone Humidifier|ancient|Ancient|Whenever you Rest at a Rest Site, raise your Max HP by 5.|5||
Neow's Torment|ancient|Ancient|Upon pickup, add 1 Neow's Fury to your Deck.|5||
Neow's Sacrifice|ancient|Ancient|Upon pickup, procure 1 Ambergris and add 1 Guilty to your Deck.|4||
Booming Conch|ancient|Ancient|At the start of Elite combats, draw 2 additional cards and gain Energy.|4||
Lava Rock|ancient|Ancient|The Act 1 Boss drops 2 Relics.|3||
Phial Holster|ancient|Ancient|Upon pickup, gain 1 potion slot and procure 2 random Potions.|2||
Winged Boots|ancient|Ancient|You may ignore paths when choosing the next room 3 times.|2||
Neow's Talisman|ancient|Ancient|Upon pickup, Upgrade 1 of your Strikes and 1 of your Defends.|2||
Small Capsule|ancient|Ancient|Upon pickup, obtain a random Relic.|2||
Dowsing Rod|ancient|Ancient|Upon pickup, add 1 Dowsing to your Deck.|2||
Large Capsule|ancient|Ancient|Upon pickup, obtain 2 random Relics. Add an extra Strike and Defend to your Deck.|2||
Golden Pearl|ancient|Ancient|Upon pickup, gain 150 Gold.|2||
Cursed Pearl|ancient|Ancient|Upon pickup, receive Greed. Gain 333 Gold.|1||
Silken Tress|ancient|Ancient|Upon pickup, lose all Gold. Enchant all cards in your first card reward with Glam.|1||
Precarious Shears|ancient|Ancient|Upon pickup, remove 2 cards from your Deck and lose 16 HP.|1||
Precise Scissors|ancient|Ancient|Upon pickup, remove 1 card from your Deck.|0||
Silver Crucible|ancient|Ancient|The first 3 card rewards are Upgraded. The first Treasure Chest is empty.|0||
Nutritious Oyster|ancient|Ancient|Upon pickup, raise your Max HP by 11.|0||
Leafy Poultice|ancient|Ancient|Upon pickup, Transform 1 Strike and 1 Defend and lose 12 Max HP.|0||
New Leaf|ancient|Ancient|Upon pickup, Transform 1 card.|0||
Fishing Rod|ancient|Ancient|Every 3 normal combats, Upgrade a random card in your Deck.|0||
Pomander|ancient|Ancient|Upon pickup, Upgrade a card.|0||
Lead Paperweight|ancient|Ancient|Upon pickup, choose 1 of 2 Colorless cards to add to your Deck.|-1||
Neow's Bones|ancient|Ancient|Upon pickup, gain 2 random Neow Relics. Add 1 random Curse to your Deck.|-1||
Kaleidoscope|ancient|Ancient|Upon pickup, obtain 2 card rewards from other characters.|-2||
Scroll Boxes|ancient|Ancient|Upon pickup, choose 1 of 2 packs of cards to add to your Deck.|-2||
Lost Coffer|ancient|Ancient|Upon pickup, gain 1 card reward and procure 1 random potion.|-2||
Arcane Scroll|ancient|Ancient|Upon pickup, obtain a random Rare Card to add to your Deck.|-4||
Hefty Tablet|ancient|Ancient|Upon pickup, choose 1 of 3 Rare cards to add, and add 1 Injury to your Deck.|-4||
Driftwood|ancient|Ancient|You may reroll each card reward once.|||2
Gear Glass|ancient|Ancient|See cards from another character. Choose any number of them to add to your Deck.|||3
Touch of Orobas|ancient|Ancient|Replace your starter Relic with an Ancient version.|||2
Alchemical Coffer|ancient|Ancient|Upon pickup, gain 4 potion slots filled with random Potions.|||1
Archaic Tooth|ancient|Ancient|Upon pickup, Transform a starter card into an ancient version.|||1
Astrolabe|ancient|Ancient|Upon pickup, Transform 3 cards, then Upgrade them.|||2
Beautiful Bracelet|ancient|Ancient|Upon pickup, Enchant 4 random cards in your Deck with Swift 2.|||1
Biiig Hug|ancient|Ancient|Remove 4 cards from your Deck. Whenever you shuffle, add a Soot into your Draw Pile.|||1
Black Star|ancient|Ancient|Elites drop an additional Relic when defeated.|||3
Blessed Antler|ancient|Ancient|Gain Energy each turn. Shuffle 3 Dazed into your Draw Pile each combat.|||3
Blood-Soaked Rose|ancient|Ancient|Add 1 Enthralled to your Deck. Gain Energy each turn.|||3
Brilliant Scarf|ancient|Ancient|The 5th card you play from your hand each turn is free.|||3
Calling Bell|ancient|Ancient|Upon pickup, obtain a unique Curse and 3 Relics.|||2
Choices Paradox|ancient|Ancient|Each combat, add 1 of 5 random cards into your Hand with Retain.|||2
Claws|ancient|Ancient|Upon pickup, Transform up to 6 cards into Maul.|||0
Crossbow|ancient|Ancient|At the start of your turn, add a random Attack into your Hand. It's free this turn.|||2
Delicate Frond|ancient|Ancient|At the start of each combat, fill all empty potion slots with random Potions.|||1
Diamond Diadem|ancient|Ancient|Start combat with 20 Block. Block is not removed at the start of your 2nd turn.|||2
Distinguished Cape|ancient|Ancient|Add 2 random Curses and 3 Apparitions to your Deck.|||0
Driftwood|ancient|Ancient|You may reroll each card reward once.|||1
Dusty Tome|ancient|Ancient|Upon pickup, obtain an Ancient Card.|||1
Ectoplasm|ancient|Ancient|You can no longer gain Gold. Gain Energy each turn.|||3
Electric Shrymp|ancient|Ancient|Upon pickup, Enchant a Skill with Imbued.|||0
Empty Cage|ancient|Ancient|Upon pickup, remove 2 cards from your Deck.|||2
Fiddle|ancient|Ancient|Draw 2 more cards each turn. You may not draw cards during your turn.|||0
Fur Coat|ancient|Ancient|Upon pickup, mark 8 random combats. Enemies there have 1 HP.|||2
Glass Eye|ancient|Ancient|Upon pickup, obtain 2 Common, 2 Uncommon and 1 Rare card.|||0
Glitter|ancient|Ancient|Enchant all card rewards with Glam.|||0
Golden Compass|ancient|Ancient|Replace the Act 2 Map with a single special path.|||0
Iron Club|ancient|Ancient|Every 4 cards you play, draw 1 card.|||2
Jeweled Mask|ancient|Ancient|Each combat, put a random Power from your Draw Pile into your Hand, free that combat.|||2
Jewelry Box|ancient|Ancient|Upon pickup, add 1 Apotheosis to your Deck.|||2
Looming Fruit|ancient|Ancient|Upon pickup, raise your Max HP by 31.|||1
Lord's Parasol|ancient|Ancient|When you meet the Merchant, obtain EVERYTHING he sells.|||2
Massive Scroll|ancient|Ancient|Upon pickup, choose 1 of 3 Multiplayer Cards to add to your Deck.|||1
Meat Cleaver|ancient|Ancient|You may Cook at Rest Sites.|||0
Music Box|ancient|Ancient|Create an Ethereal copy of the first Attack you play each turn.|||2
Nutritious Soup|ancient|Ancient|Enchant all Strikes in your Deck with Tezcatara's Ember.|||1
Pael's Blood|ancient|Ancient|At the start of your turn, draw 1 additional card.|||3
Pael's Claw|ancient|Ancient|Enchant all Defends with Goopy.|||1
Pael's Eye|ancient|Ancient|First time each combat you end a turn without playing cards, Exhaust your Hand and take an extra turn.|||1
Pael's Flesh|ancient|Ancient|Gain extra Energy at the start of your 3rd turn and every turn after.|||3
Pael's Growth|ancient|Ancient|Upon pickup, Enchant a card with Clone.|||1
Pael's Horn|ancient|Ancient|Upon pickup, add 2 Relax to your Deck.|||0
Pael's Legion|ancient|Ancient|Doubles Block gained from a card, then sleeps for 2 turns.|||2
Pael's Tears|ancient|Ancient|If you end your turn with unspent Energy, gain an extra Energy next turn.|||1
Pael's Tooth|ancient|Ancient|Remove 5 cards. After each combat, add 1 back Upgraded.|||2
Pael's Wing|ancient|Ancient|Sacrifice card rewards to Pael. Every 2 sacrifices, obtain a Relic.|||1
Pandora's Box|ancient|Ancient|Transform ALL Strikes and Defends.|||0
Philosopher's Stone|ancient|Ancient|Gain Energy each turn. ALL enemies start combat with 1 Strength.|||3
Preserved Fog|ancient|Ancient|Remove 3 cards from your Deck. Add Folly to your Deck.|||1
Prismatic Gem|ancient|Ancient|Gain Energy each turn. Card rewards contain other characters' cards.|||3
Pumpkin Candle|ancient|Ancient|Gain Energy each turn. Goes out after 5 combats; relight at Rest Sites.|||2
Radiant Pearl|ancient|Ancient|At the start of each combat, add 1 Luminesce into your Hand.|||1
Runic Pyramid|ancient|Ancient|At the end of your turn, you no longer discard your Hand.|||2
Sai|ancient|Ancient|At the start of your turn, gain 7 Block.|||3
Sand Castle|ancient|Ancient|Upon pickup, Upgrade 6 random cards.|||2
Sea Glass|ancient|Ancient|See 15 cards from another character and add any of them to your Deck.|||1
Seal of Gold|ancient|Ancient|At the start of your turn, spend 3 Gold to gain Energy.|||1
Sere Talon|ancient|Ancient|Lose 9 Max HP. Add 3 Wishes to your Deck.|||0
Signet Ring|ancient|Ancient|Upon pickup, gain 888 Gold.|||1
Snecko Eye|ancient|Ancient|Draw 2 more cards each turn. Start each combat Confused.|||1
Sozu|ancient|Ancient|Gain Energy each turn. You can no longer obtain Potions.|||3
Spiked Gauntlets|ancient|Ancient|Gain Energy each turn. Powers cost 1 more.|||2
Storybook|ancient|Ancient|Upon pickup, add 1 Brightest Flame to your Deck.|||0
Tanx's Whistle|ancient|Ancient|Upon pickup, add 1 Whistle to your Deck.|||0
Throwing Axe|ancient|Ancient|The first card you play each combat is played an extra time.|||2
Toasty Mittens|ancient|Ancient|At the start of your turn, Exhaust 1 card from your Hand and gain 1 Strength.|||2
Touch of Orobas|ancient|Ancient|Replace your starter Relic with an Ancient version.|||2
Toy Box|ancient|Ancient|Obtain 5 Wax Relics. Every 3 combats, the left-most one melts.|||2
Tri-Boomerang|ancient|Ancient|Choose 3 Attacks in your Deck. Enchant them with Instinct.|||1
Velvet Choker|ancient|Ancient|Gain Energy each turn. You cannot play more than 6 cards per turn.|||2
Very Hot Cocoa|ancient|Ancient|Start each combat with 4 extra Energy.|||2
War Hammer|ancient|Ancient|Whenever you kill an Elite, Upgrade 4 random cards.|||1
Whispering Earring|ancient|Ancient|Gain Energy each turn. Vakuu plays your first turn for you.|||2
Yummy Cookie|ancient|Ancient|Upon pickup, Upgrade 4 cards.|||1
Amethyst Aubergine|shared|Common|Enemies drop 15 additional Gold.|||0
Bowler Hat|shared|Uncommon|Gain 25% additional Gold.|||0
Lucky Fysh|shared|Uncommon|Whenever you add a card to your Deck, gain 15 Gold.|||0
Old Coin|shared|Rare|Upon pickup, gain 300 Gold.|||1
The Courier|shared|Rare|The merchant no longer runs out of cards, relics, or potions and his prices are reduced by 20%.|||1
Cauldron|shared|Shop|Upon pickup, brews 5 random Potions.|||1
Fresnel Lens|shared|Event|Whenever you add a card that gains Block to your Deck, Enchant it with Nimble 2.|||1
Ring of the Snake|silent|Starter|At the start of each combat, draw 2 additional cards.|||0
Maw Bank|shared|Event|Whenever you climb a floor, gain 12 Gold. No longer works when you spend any Gold at the shop.|||1
Big Mushroom|shared|Event|Upon pickup, raise your Max HP by 20. At the start of each combat, draw 2 fewer cards.|||0
Bing Bong|shared|Event|Whenever you add a card to your Deck, add one additional copy.|||0
Bone Tea|shared|Event|At the start of the next combat, Upgrade your starting hand.|||0
Byrdpip|shared|Event|Upon pickup, gain the card Byrd Swoop. A Byrdpip will accompany you in battles.|||1
Darkstone Periapt|shared|Event|Whenever you obtain a Curse, raise your Max HP by 6.|||0
Daughter of the Wind|shared|Event|Whenever you play an Attack, gain 1 Block.|||1
Dream Catcher|shared|Event|Whenever you Rest, you may add a card to your Deck.|||0
Ember Tea|shared|Event|At the start of the next 5 combats, gain 2 Strength.|||1
Forgotten Soul|shared|Event|Whenever you Exhaust a card, deal 1 damage to a random enemy.|||-1
Fragrant Mushroom|shared|Event|Upon pickup, lose 15 HP and Upgrade 2 random cards.|||0
Hand Drill|shared|Event|Whenever you break an enemy's Block, apply 2 Vulnerable.|||0
History Course|shared|Event|At the start of your turn, play a copy of your last played Attack.|||2
Lost Wisp|shared|Event|Whenever you play a Power, deal 8 damage to ALL enemies.|pow||1
Mr. Struggles|shared|Event|At the start of your turn, deal damage equal to the turn number to ALL enemies.|||1
Pollinous Core|shared|Event|Every 4 turns, draw 2 additional cards.|||0
Royal Poison|shared|Event|At the start of each combat, lose 4 HP.|||-3
Sword of Jade|shared|Event|Start each combat with 3 Strength.|||2
Sword of Stone|shared|Event|Transforms into a powerful Relic after defeating 5 Elites.|||1
Tea of Discourtesy|shared|Event|At the start of the next combat, shuffle 2 Dazed into your Draw Pile.|||0
The Boot|shared|Event|Whenever you would deal 4 or less unblocked attack damage, increase it to 5.|||0
The Chosen Cheese|shared|Event|At the end of combat, gain 1 Max HP.|||1
Wongo's Mystery Ticket|shared|Event|Receive 3 random Relics after 5 combats.|||2
Wongo Customer Appreciation Badge|shared|Event|Does nothing.|||0
Fake Anchor|shared|Event|A fake from the Fake Merchant: start each combat with 4 Block.||blk|2
Fake Blood Vial|shared|Event|A fake from the Fake Merchant: at the start of each combat, heal 1 HP.|||1
Fake Happy Flower|shared|Event|A fake from the Fake Merchant: every 5 turns, gain Energy.|||1
Fake Lee's Waffle|shared|Event|A fake from the Fake Merchant: upon pickup, heal 10% of your HP.|||1
Fake Mango|shared|Event|A fake from the Fake Merchant: upon pickup, raise your Max HP by 3.|||2
Fake Orichalcum|shared|Event|A fake from the Fake Merchant: if you end your turn without Block, gain 3 Block.||blk|1
Fake Snecko Eye|shared|Event|A fake from the Fake Merchant: start each combat Confused.|||-4
Fake Strike Dummy|shared|Event|A fake from the Fake Merchant: cards containing "Strike" deal 1 additional damage.|||0
Fake Merchant's Rug|shared|Event|A fake from the Fake Merchant: does nothing.|||-6
Fake Venerable Tea Set|shared|Event|A fake from the Fake Merchant: whenever you enter a Rest Site, start the next combat with an additional Energy.|||0
Burning Blood|ironclad|Starter|At the end of combat, heal 6 HP.|||0
Black Blood|ironclad|Starter|At the end of combat, heal 12 HP.|||0
Cracked Core|defect|Starter|At the start of each combat, Channel 1 Lightning.|||0
Infused Core|defect|Starter|At the start of each combat, Channel 3 Lightning. Lightning deals 1 additional damage.|||0
Bound Phylactery|necrobinder|Starter|At the start of your turn, Summon 1.|||0
Phylactery Unbound|necrobinder|Starter|At the start of each combat, Summon 5. At the start of your turn, Summon 2.|||0
Divine Right|regent|Starter|At the start of each combat, gain Stars.|||0
Divine Destiny|regent|Starter|At the start of each combat, gain Stars.|||0
Ring of the Drake|silent|Starter|At the start of your first 3 turns, draw 2 additional cards.|||0
`;
