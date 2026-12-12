window.SA_DATA = window.SA_DATA || {};
// Event|Acts|Note (Claude's take)  then choices on following lines starting with ">": Title|Effect|spec
// A choice title can start with {case}: events with several versions (The Trial) are grouped by case.
// spec tokens: rmN remove (chosen) · upN upgrade chosen · urN upgrade random · tfN transform · heal:X · healpct:X · healfull · mhp:X max HP gain · mhpl:X max HP loss
// ench:Name/X/target[/count] enchant cards you choose (target: attack, skill, power, basic, exhaust, attackskill, any; _ = space in names)
// buff:X short-term combat boost worth about X (negative = drawback)
// gold:X gain · cost:X gold cost · costall lose all gold · hp:X HP loss · relic · relicpick · card · cardpick · colorless · rare · potion:N · curse:N · fight · risky
// Acts: 1 = Overgrowth/Underdocks, 2 = Hive, 3 = Glory. Events Untapped lists with placeholder text (Museum of Torture and others) are included in case you meet them.
SA_DATA.events = `
Abyssal Baths|1|Free Max HP while it's cheap. Linger only while the HP cost stays small.
>Abstain|Heal 10 HP.|heal:10
>Immerse|Gain 2 Max HP. Take 3 damage (you can keep lingering for more).|mhp:2 hp:3
Amalgamator|2|Two starter removals plus a usable card. Usually combine Strikes unless you're short on Block.
>Combine Strikes|Remove 2 Strikes. Add Ultimate Strike.|rmS:2 card
>Combine Defends|Remove 2 Defends. Add Ultimate Defend.|rmD:2 card
Aroma of Chaos|1|Upgrade a key card if you have one; transform a Strike or Defend if not.
>Let Go|Transform a card.|tf1
>Maintain Control|Upgrade a card.|up1
Battleworn Dummy|3|Pick the toughest setting your deck can kill in 3 turns. Setting 3's relic is the prize.
>Setting 1|Fight a 75 HP dummy. Get a potion.|potion:1 fight
>Setting 2|Fight a 150 HP dummy. Upgrade 2 random cards.|ur2 fight
>Setting 3|Fight a 300 HP dummy. Get a random relic.|relic fight risky
Fake Merchant|1,2,3|Sells fakes: weak copies of real relics for about 50 Gold each. A couple are worth it; most aren't.
>Buy a fake|Fake Mango (+3 Max HP) and Fake Anchor (4 Block each combat) are the best; Fake Lee's Waffle heals 10% if you're hurt. Skip Fake Snecko Eye (Confused) and Fake Merchant's Rug (does nothing).|
>Proceed|Leave without buying.|
Brain Leech|1,2|The Colorless reward can be skipped; the 1-of-5 pick can't.
>Rip the Leech Off|Lose 5 HP. Colorless card reward (skippable).|hp:5 colorless
>Share Knowledge|Choose 1 of 5 cards (must take one).|cardpick
Bugslayer|2|Forced pick. Exterminate for multi-enemy fights, Squash for single targets.
>Learn Extermination|Add Exterminate (3 damage to ALL 4 times).|card
>Learn Squash|Add Squash (10 damage, 2 Vulnerable).|card
Byrdonis Nest|1|Take the egg and hatch it at a Rest Site for a pet, unless you need the Max HP now.
>Eat the Egg|Gain 7 Max HP.|mhp:7
>Take the Egg|Add Byrdonis Egg (hatch at a Rest Site).|card
Colorful Philosophers|2|Pick a color whose cards work without that class's mechanics. Red and Green are the safest.
>Pick a color|Obtain 3 cards from another class.|cardpick
>Equality|Obtain Prismatic Shard.|relic
Colossal Flower|2|Going to the end for 135 Gold costs 11 HP total. The core relic costs 18 HP.
>Extract Nectar early|Gain 35 Gold.|gold:35
>Go two deep|Lose 11 HP total. Gain 135 Gold.|hp:11 gold:135
>Enter the Center|Lose 18 HP total. Obtain Pollinous Core.|hp:18 relic
Crystal Sphere|2,3|Six divines can find a relic, but you take a Debt curse. Do it if a shop is near.
>Payment Plan|Gain a Debt. Divine 6 times.|curse:1 relic gold:60
>Uncover Future|Pay 51-99 Gold. Divine 3 times.|cost:75 card
Dense Vegetation|1|The fight is 4 Wrigglers. Dangerous on early floors.
>Rest|Heal a rest's worth. Fight some enemies.|healpct:30 fight risky
>Trudge On|Gain 61-99 Gold. Lose 8 HP.|gold:80 hp:8
Doll Room|2|The dolls: Daughter of the Wind (1 Block per Attack), Mr. Struggles (damage to ALL equal to the turn number), Bing Bong (every card you add comes with an extra copy).
>Examine Each|Lose 15 HP. Choose 1 of 3 Doll relics.|hp:15 relicpick
>Pick at Random|Obtain a random Doll relic.|relic
>Take Some Time|Lose 5 HP. Choose 1 of 2 Doll relics.|hp:5 relicpick
Doors of Light and Dark|1|Early in Act 1, 2 upgrades beat a removal. Later, remove.
>Dark Door|Remove 1 card.|rm1
>Light Door|Upgrade 2 random cards.|ur2
Drowning Beacon|1|The potion needs Energy cards to shine. The lens costs a lot of Max HP.
>Bottle|Get Glowwater Potion (Exhaust hand, draw 10).|potion:1
>Climb|Obtain Fresnel Lens. Lose 13 Max HP.|relic mhpl:13
Endless Conveyor|1|Most items are underpriced. Keep feasting while you have Gold.
>Observe the Chef|Upgrade a random card.|ur1
>Feast|Pay 40 Gold per dish (Max HP, heal, transform, upgrade...).|cost:40 ur1
Field of Man-Sized Holes|2|Usually a two-card removal. Perfect Fit only kicks in after your first reshuffle, so it's best on a key card in a small deck.
>Enter Your Hole|Enchant a card with Perfect Fit.|ench:Perfect_Fit/0/any
>Resist|Remove 2 cards. Add Normality.|rm2 curse:1
Grave of the Forgotten|3|Forgotten Soul only deals 1 damage per Exhaust, so it's weak. Soul's Power is worth a Decay on a strong Exhaust card.
>Accept the Forgotten Soul|Obtain Forgotten Soul (deal 1 damage whenever you Exhaust a card).|relic meh
>Confront with Truth|Add Decay. Enchant a card that Exhausts with Soul's Power (it stops Exhausting).|curse:1 ench:Souls_Power/0/exhaust
Hungry for Mushrooms|3|Big Mushroom's Max HP is great for the last fights, but your opening hand is 2 cards smaller. Fragrant costs 15 HP for 2 random upgrades.
>Big Mushroom|Raise Max HP by 20. At the start of each combat, draw 2 fewer cards.|mhp:20 buff:-9
>Fragrant Mushroom|Lose 15 HP. Upgrade 2 random cards.|hp:15 ur2
Infested Automaton|2|Pick whichever pool suits your deck: Powers for scaling, 0-costs for tempo.
>Study|Obtain a random Power.|card
>Touch the Core|Obtain a random 0-cost card.|card
Jungle Maze Adventure|1|Solo is a big Gold payday if you have the HP.
>Join Forces|Gain 35-65 Gold.|gold:50
>Solo Quest|Gain 135-165 Gold. Lose 18 HP.|gold:150 hp:18
The Lost Wisp|2|The Wisp is strong, but Decay sticks around until removed.
>Capture the Wisp|Add Decay. Obtain the Lost Wisp.|curse:1 relic
>Search the Area|Gain 45-75 Gold.|gold:60
Luminous Choir|1|Two removals for a curse is good value early.
>Offer Tribute|Pay 100-149 Gold. Random relic.|cost:125 relic
>Reach into the Flesh|Remove 2 cards. Add Spore Mind.|rm2 curse:1
Morphic Grove|1|Transforming 2 starters is strong, but it takes all your Gold.
>Group|Lose ALL Gold. Transform 2 cards.|costall tf2
>Loner|Gain 5 Max HP.|mhp:5
Potion Courier|2,3|Foul Potions sell to the Merchant for 100 Gold each.
>Grab Potions|Get 3 Foul Potions.|potion:3 gold:100
>Ransack|Get 1 random Uncommon potion.|potion:1
Punch Off|1|Fight only if your deck is in good shape.
>I Can Take Them|Fight for greater rewards.|fight relic risky
>Nab|Add Injury. Random relic.|curse:1 relic
Ranwid the Elder|2,3|Trading a weak relic for 2 random ones is usually good.
>Give 100 Gold|Random relic.|cost:100 relic
>Give a potion|Random relic.|potion:-1 relic
>Give a relic|Obtain 2 random relics.|relic
Reflections|3|Upgrade 4, downgrade 2 is a solid trade. Duplicating your deck is wild.
>Shatter|Duplicate your deck. Receive Bad Luck.|curse:1 risky
>Touch a Mirror|Downgrade 2 random cards. Upgrade 4 random cards.|ur2
Relic Trader|2,3|Trade your weakest relic.
>Trade|Swap one of your relics for a random relic.|relic
Room Full of Cheese|1,2|Two commons rarely help. The Cheese costs 14 HP.
>Gorge|Choose 2 of 8 Common cards to add.|cardpick
>Search|Lose 14 HP. Obtain the Chosen Cheese.|hp:14 relic
The Round Tea Party|3|The tea heals you fully, but Royal Poison makes you lose 4 HP at the start of every fight. Take it only when you're badly hurt.
>Enjoy Your Tea|Obtain Royal Poison (lose 4 HP each combat). Heal to full.|healfull badrelic
>Pick a Fight|Lose 11 HP. Random relic.|hp:11 relic
Sapphire Seed|1|The upgrade plus heal is the steady pick.
>Consume|Heal 9 HP. Upgrade a card.|heal:9 up1
>Plant and Nourish|Enchant a card with Sown (gain 1 Energy the first time you play it each combat).|ench:Sown/0/any
Self-Help Book|1,2,3|Each option enchants one card you choose. The best card for each is listed under it.
>Read the Back|Choose an Attack to Enchant with Sharp 2 (+2 damage per hit).|ench:Sharp/2/attack
>Read a Random Passage|Choose a Skill to Enchant with Nimble 2 (+2 Block when it gives Block).|ench:Nimble/2/skill
>Read the Entire Book|Choose a Power to Enchant with Swift 2 (draw 2 the first time you play it).|ench:Swift/2/power
Slippery Bridge|1,2,3|The game picks a card to take. Let it go if it's a weak card; Hold On to reroll it for 3 HP, then 4, 5 and so on.
>Overcome|The card it shows is removed from your deck.|
>Hold On|Lose 3 HP (more each time). The card it shows is rerolled.|
Spiraling Whirlpool|1|Heal if you're low. Otherwise enchant a Strike.
>Drink|Heal a third of your Max HP.|healpct:33
>Observe|Enchant a Basic Strike or Defend with Spiral (it plays twice).|ench:Spiral/0/basic
>Reach In|Obtain a random Relic. Add Writhe.|relic curse:1
Spirit Grafter|2|Take the heal only if you're low.
>Let It In|Heal 25 HP. Add Metamorphosis.|heal:25 curse:1
>Rejection|Lose 10 HP. Upgrade a card.|hp:10 up1
Stone of All Time|2|10 Max HP for a spare potion is a good deal.
>Drink and Lift|Lose a potion. Gain 10 Max HP.|potion:-1 mhp:10
>Push|Lose 6 HP. Enchant an Attack with Vigorous 8 (+8 damage the first time it's played each combat).|hp:6 ench:Vigorous/8/attack
The Sunken Statue|1|The Gold is reliable; the sword is a relic.
>Dive into the Water|Gain 101-121 Gold. Lose 7 HP.|gold:110 hp:7
>Grab the Sword|Obtain the Sword of Stone.|relic
Sunken Treasury|1|Greed is a curse, but 300+ Gold buys a lot.
>First Chest|Gain 52-67 Gold.|gold:60
>Second Chest|Gain 303-363 Gold. Receive Greed.|gold:330 curse:1
Symbiote|2,3|Corrupted is good on one big hit you play once a turn; a transform is the safer pick otherwise.
>Approach|Enchant an Attack with Corrupted (50% more damage, lose 2 HP each play).|ench:Corrupted/0/attack
>Kill with Fire|Transform a card.|tf1
Tablet of Truth|1|Two upgrades for 9 Max HP is efficient. Stop there.
>Decipher twice|Lose 9 Max HP total. Upgrade 2 random cards.|mhpl:9 ur2
>Smash|Heal 20 HP.|heal:20
Tea Master|1,2|Ember Tea is great before an elite run.
>Bone Tea|Pay 50 Gold. Upgrade your next starting hand.|cost:50 buff:5
>Ember Tea|Pay 150 Gold. +2 Strength for the next 5 combats.|cost:150 buff:20
>Tea of Discourtesy|2 Dazed in your next combat.|buff:-2
The Future of Potions?|1,2,3|Trade a potion you won't use for an upgraded card.
>Insert a potion|Lose a potion. Get an upgraded random card.|potion:-1 card
War Historian Repy|3|Needs the Lantern Key. History Course replays your last Attack every turn, which is huge for Attack decks; the chest is 2 relics and 2 potions.
>Unlock the Cage|Lose the Lantern Key. Obtain History Course (at the start of your turn, play a copy of your last Attack).|relic attackdeck
>Unlock the Chest|Lose the Lantern Key. 2 random potions and 2 random relics.|potion:2 relic relic
The Lantern Key|2|The key unlocks a later event. The Gold is the safe pick.
>Keep the Key|Fight to obtain the Key.|fight
>Return the Key|Gain 100 Gold.|gold:100
The Legends Were True|1|The map leads to treasure later.
>Nab the Map|Receive the Spoils Map.|relic
>Find an Exit|Lose 8 HP. Get a potion.|hp:8 potion:1
This or That?|1,2,3|A relic for Clumsy is usually worth it.
>That|Add Clumsy. Random relic.|curse:1 relic
>This|Lose 6 HP. Gain 41-68 Gold.|hp:6 gold:55
Tinker Time|3|Build a custom card that fills your deck's biggest gap.
>Accept|Create a custom card for your deck.|cardpick
Trash Heap|1|A relic for 8 HP is usually worth it.
>Dive In|Lose 8 HP. Random old relic.|hp:8 relic
>Grab Random Junk|Gain 100 Gold. Random old card.|gold:100 card
The Trial|3|You have to Accept. Then match the two choices on screen to one of the three cases below.
>{Heal 10 HP or 300 Gold}Guilty|Heal 10 HP.|heal:10
>{Heal 10 HP or 300 Gold}Innocent|Add Regret. Obtain 300 Gold.|curse:1 gold:300
>{2 relics or 2 upgrades}Guilty|Add Regret. Obtain 2 random relics.|curse:1 relic relic
>{2 relics or 2 upgrades}Innocent|Add Shame. Upgrade 2 cards.|curse:1 up2
>{2 card rewards or 2 transforms}Guilty|Add Doubt. Gain 2 card rewards.|curse:1 card card
>{2 card rewards or 2 transforms}Innocent|Add Doubt. Transform 2 cards.|curse:1 tf2
Unrest Site|1|Full heal is huge when you're low. The relic costs Max HP.
>Kill the Trees|Lose 8 Max HP. Random relic.|mhpl:8 relic
>Rest Anyways|Heal to full. Receive Poor Sleep.|healfull curse:1
Waterlogged Scriptorium|1|Max HP is the cheap pick. Steady helps key cards.
>Bloody Ink|Gain 6 Max HP.|mhp:6
>Tentacle Quill|Pay 55 Gold. Enchant a card with Steady (Retain).|cost:55 ench:Steady/0/any
>Prickly Sponge|Pay 99 Gold. Enchant 2 cards with Steady (Retain).|cost:99 ench:Steady/0/any/2
Welcome to Wongo's|2|Spend if you have spare Gold and no shop nearby.
>Bargain Bin|Pay 100 Gold. Random Common relic.|cost:100 relic
>Featured Item|Pay 200 Gold. Random relic.|cost:200 relic
Wellspring|1|A removal for a Guilty curse is a wash. Take the potion unless the removal matters.
>Bathe|Remove 1 card. Add Guilty.|rm1 curse:1
>Bottle|Get a random potion.|potion:1
Whispering Hollow|1|Transform a Strike for 9 HP, or buy 2 potions cheaply.
>Exchange Gold|Lose 26-44 Gold. Get 2 potions.|cost:35 potion:2
>Hug the Tree|Lose 9 HP. Transform a card.|hp:9 tf1
Wood Carvings|1|Turning a starter into Peck is a free upgrade.
>Bird|Transform a starter card into Peck.|tf1
>Snake|Enchant a card with Slither (its cost becomes random, 0-3, each draw).|ench:Slither/0/any
>Torus|Transform a starter card into Toric Toughness.|tf1
Zen Weaver|2|Card removal at a fair price.
>Emotional Awareness|Pay 125 Gold. Remove 1 card.|cost:125 rm1
>Arachnid Acupuncture|Pay 250 Gold. Remove 2 cards.|cost:250 rm2
>Breathing Techniques|Pay 50 Gold. Add 2 Enlightenment.|cost:50
Museum of Torture|2|You can't leave the way you came in. Take the relic unless one more curse would really hurt your deck.
>Take It|Obtain Obsidian Vice, Thumbscrew or Tormentous Collar. Add a random Curse.|relic curse:1
>Break Out|Lose 10 Max HP.|mhpl:10
Shrine of the Warlord|3|Mighty Shield and Mighty Weapon are strong cards. The Wings cost a Clumsy.
>Take the Weapon|Add Mighty Weapon to your Deck.|card
>Take the Shield|Add Mighty Shield to your Deck.|card
>Take the Wings|Add Clumsy. Obtain Mighty Wings.|curse:1 relic
Thermae Nonupeipe|3|Only shows up when you're hurt and rich. Thermal Baths pays for itself within a few fights.
>Thermal Baths|Pay 88 Gold. At the start of each combat, heal 8 HP.|cost:88 relic heal:8
>Private Oasis|Lose ALL your Gold. Heal to full at the start of the next Boss fight.|costall healfull
>Drink Bath Water|Lose 31 HP. Add 3 Guilty. Obtain a random Nonupeipe relic.|hp:31 relic buff:-6
Waterfall of Obvious Secrets|1|Guilty leaves your deck after 5 fights, so Beat Up is a cheap relic.
>Beat Up|Obtain a random relic. Add 2 Guilty (gone after 5 fights).|relic buff:-4
>Be Nice|Obtain Dingy Dagger.|relic
>Negotiate|Lose 70 Gold. Obtain a random Rare card.|cost:70 rare
Wuppy in Trouble|1|Wuppy is a pet that fights with you. Be Cautious gets it for a few HP.
>Be Cautious|Lose 5% of your current HP. Obtain Wuppy with 30 HP.|hp:4 relic
>Help Immediately|Add an Injury. Obtain Wuppy with 60 HP.|curse:1 relic buff:3
>Ignore|Procure a random potion.|potion:1
`;
// Potion|pool|rarity|text|tier (Claude's ranking: S A B C)|when to use
SA_DATA.potions = `
Fairy in a Bottle|shared|Rare|When your HP would hit 0, discard this and heal to 30% of Max HP.|S|Hold it. It's an extra life.
Ghost in a Jar|silent|Rare|Gain 1 Intangible.|S|Save for a boss's biggest attack turn.
Lucky Tonic|shared|Rare|Gain 1 Buffer.|A|Blocks one big hit. Great before a boss spike.
Gigantification Potion|shared|Rare|The next Attack you play deals triple damage.|S|Use with your biggest Attack on a boss.
Distilled Chaos|shared|Rare|Play the top 3 cards of your Draw Pile.|A|Free tempo. Best with a lean deck.
Entropic Brew|shared|Rare|Fill all your empty potion slots with random potions.|A|Drink when your slots are empty.
Snecko Oil|shared|Rare|Draw 7 cards. Randomize costs in your hand this turn.|B|Gamble when you need a big turn.
Shackling Potion|shared|Rare|ALL enemies lose 7 Strength this turn.|A|Use on a multi-attacker's big turn.
Beetle Juice|shared|Rare|Enemy attacks deal 30% less damage for 4 turns.|A|Use at the start of a boss fight.
Mazaleth's Gift|shared|Rare|Gain 1 Ritual.|A|Drink early in long fights for scaling Strength.
Orobic Acid|shared|Rare|Add a random Attack, Skill and Power, free this turn.|B|Use early in a fight for the Power.
Bottled Potential|shared|Rare|Shuffle all cards into your Draw Pile. Draw 5.|B|Use when your hand is dead.
Droplet of Precognition|shared|Rare|Choose a card in your Draw Pile and add it to your Hand.|B|Fetch your key card.
Liquid Memories|shared|Rare|Put a card from your Discard Pile into your Hand. It's free this turn.|B|Replay your best card.
Ship in a Bottle|shared|Rare|Gain 10 Block now and next turn.|B|Two turns of defense.
Fruit Juice|shared|Rare|Gain 5 Max HP.|C|Drink right away.
Duplicator|shared|Uncommon|Your next card this turn is played an extra time.|A|Double a Power or big Attack.
Radiant Tincture|shared|Uncommon|Gain 1 Energy now and at the start of your next 3 turns.|A|Use at fight start for 4 Energy total.
Cure All|shared|Uncommon|Gain 1 Energy. Draw 2 cards.|B|Smooths a clunky turn.
Fortifier|shared|Uncommon|Triple your Block.|A|Play after your Block cards on a big hit.
Heart of Iron|shared|Uncommon|Gain 7 Plating.|B|Use early in long fights.
Powdered Demise|shared|Uncommon|Enemy loses 9 HP at the end of each of its turns.|A|Use early on a boss.
Regen Potion|shared|Uncommon|Gain 5 Regen.|B|Heals 15 over time. Use early.
Clarity Extract|shared|Uncommon|Draw 1 now and 1 extra for 3 turns.|B|Use at fight start.
Blessing of the Forge|shared|Uncommon|Upgrade all cards in your Hand for this combat.|B|Use on a full hand of key cards.
Fysh Oil|shared|Uncommon|Gain 1 Strength and 1 Dexterity.|B|Use early in fights.
Gambler's Brew|shared|Uncommon|Discard any number of cards, then draw that many.|C|Fixes a bad hand. Great for Sly.
Liquid Bronze|shared|Uncommon|Gain 3 Thorns.|C|Good against multi-hit enemies.
Potion of Binding|shared|Uncommon|Apply 1 Weak and 1 Vulnerable to ALL enemies.|B|Use on multi-enemy fights.
Stable Serum|shared|Uncommon|Retain your Hand for 2 turns.|C|Set up a big combo turn.
Touch of Insanity|shared|Uncommon|A card in your Hand is free for this combat.|A|Pick your most expensive key card.
Energy Potion|shared|Common|Gain 2 Energy.|A|A flexible big-turn enabler.
Swift Potion|shared|Common|Draw 3 cards.|B|Find answers on a bad draw.
Strength Potion|shared|Common|Gain 2 Strength.|B|Use early in long fights.
Dexterity Potion|shared|Common|Gain 2 Dexterity.|B|Use early in long fights.
Flex Potion|shared|Common|Gain 5 Strength this turn.|B|Use on a multi-hit turn.
Speed Potion|shared|Common|Gain 5 Dexterity this turn.|B|Use on a big Block turn.
Block Potion|shared|Common|Gain 12 Block.|B|Emergency defense.
Fire Potion|shared|Common|Deal 20 damage.|B|Finish an enemy or a lethal check.
Explosive Ampoule|shared|Common|Deal 10 damage to ALL enemies.|B|Great on swarm fights.
Weak Potion|shared|Common|Apply 3 Weak.|B|Use on the biggest attacker.
Vulnerable Potion|shared|Common|Apply 3 Vulnerable.|B|Use before your big Attack turn.
Attack Potion|shared|Common|Choose 1 of 3 Attacks, free this turn.|C|Damage in a pinch.
Skill Potion|shared|Common|Choose 1 of 3 Skills, free this turn.|C|Often finds Block.
Power Potion|shared|Common|Choose 1 of 3 Powers, free this turn.|B|Use turn 1 of a long fight.
Colorless Potion|shared|Common|Choose 1 of 3 Colorless cards, free this turn.|C|Flexible but random.
Ambergris|shared|Event|Heal 50% of Max HP. In combat, take an extra turn.|S|A heal and a free turn. Save for a boss.
Glowwater Potion|shared|Event|Exhaust your Hand. Draw 10 cards.|B|Needs Energy cards to pay for the draw.
Foul Potion|shared|Event|Deal 12 damage to ALL players and enemies, or sell to the Merchant for 100 Gold.|C|Sell it at the next shop.
Potion-Shaped Rock|shared|Token|Deal 15 damage.|C|Throw it.
Blood Potion|ironclad|Common|Heal 20% of Max HP.|B|Out-of-combat heal in a pinch.
Ashwater|ironclad|Uncommon|Exhaust any number of cards in your Hand.|B|Thins Status cards and feeds Exhaust payoffs.
Soldier's Stew|ironclad|Rare|Cards containing Strike gain Replay 1 this combat.|C|Only in Strike-heavy decks.
Poison Potion|silent|Common|Apply 6 Poison.|B|Use early on a tough enemy.
Cunning Potion|silent|Uncommon|Add 3 Upgraded Shivs into your Hand.|A|Great with Accuracy or Afterimage.
Focus Potion|defect|Common|Gain 2 Focus.|A|Use turn 1 of a long fight.
Potion of Capacity|defect|Uncommon|Gain 2 Orb Slots.|B|Use early with lots of Orbs.
Essence of Darkness|defect|Rare|Channel a Dark for each Orb Slot.|A|Huge burst with Focus.
Star Potion|regent|Common|Gain 3 ★.|B|Pay for a big ★ card.
King's Courage|regent|Uncommon|Forge 15.|B|Use before Sovereign Blade turns.
Cosmic Concoction|regent|Rare|Add 3 Upgraded Colorless cards into your Hand.|A|Great with creation payoffs like Arsenal.
Bone Brew|necrobinder|Uncommon|Summon 15.|A|Shields Osty for a big hit.
Potion of Doom|necrobinder|Common|Apply 33 Doom.|A|Can outright kill weakened enemies.
Pot of Ghouls|necrobinder|Rare|Add 2 Souls into your Hand.|B|Card draw on demand.
`;
// Enchantments (Untapped.gg, main branch). Name|Effect|What it can go on|Where you get it
SA_DATA.enchants = `
Adroit|Gain X Block when played.|any|Kifuda (relic)
Clone|This card can be duplicated at Rest Sites.|any|Pael's Growth (relic)
Corrupted|Deal 50% more damage, but lose 2 HP.|attack|Symbiote (event)
Glam|This card has Replay once per combat.|any|Glitter, Silken Tress (relics)
Goopy|Gains Exhaust. When played, permanently increase this card's Block by 1.|defend|Pael's Claw (relic)
Imbued|Played automatically at the start of each combat.|skill|Electric Shrymp (relic)
Inky|This card applies 1 Weak.|any|Cards
Instinct|This card's attack damage is doubled.|attack|Cards
Momentum|Increase this card's attack damage by X this combat when played.|attack|Punch Dagger (relic)
Nimble|Increases Block gained from this card by X.|skill|Self-Help Book (event)
Perfect Fit|Whenever this would be shuffled into your Draw Pile, place it on top instead.|any|Field of Man-Sized Holes (event)
Royally Approved|This card has Innate and Retain.|attackskill|Royal Stamp (relic)
Sharp|Increases damage on this card by X.|attack|Self-Help Book (event), Gnarled Hammer (relic)
Slither|When you draw this card, randomize its cost from 0 to 3.|any|Wood Carvings (event)
Slumbering Essence|If this card is in your hand at the end of turn, reduce its cost by 1 until it is played.|any|Cards
Soul's Power|This card loses Exhaust.|exhaust|Grave of the Forgotten (event)
Sown|The first time you play this card each combat, gain 1 Energy.|any|Sapphire Seed (event)
Spiral|This card gains Replay 1.|basic|Spiraling Whirlpool (event)
Steady|This card gains Retain.|any|Waterlogged Scriptorium (event)
Swift|The first time you play this card, draw X cards.|any|Self-Help Book (event), Wing Charm, Beautiful Bracelet (relics)
Tezcatara's Ember|Costs 0, deals 3 additional damage, and gains Eternal.|strike|Nutritious Soup (relic)
Vigorous|The first time this card is played, it deals X additional damage.|attack|Stone of All Time (event)
`;
