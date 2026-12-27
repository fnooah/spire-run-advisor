# Patch notes

Newest first. Each version's notes also appear on its page under **Releases**.

## v1.40
- **Shop reads stay put:** a shop read in the room you're in is no longer wiped when the game's save for walking in arrives after the read (it happened almost every time with the automatic shop read, leaving only the card removal). Moving on to another room still clears it.

## v1.39
- **Better guesses for shop relics:** for a relic it can't name, the guesses now come only from your save's list of relics that shop can have (dropping ones already found or bought), with the best icon matches first and the rest of the list after. The Fake Merchant still guesses from the fakes only.

## v1.38
- **Named icons are remembered everywhere:** potions and relics you name are now kept by the app, not one window's browser storage, so the overlay knows what you named on the advisor page (and the other way round). Icons named before are carried over.
- **No asking twice:** reading the same shop again doesn't ask about potions or relics you already named there.
- **Events show only what's on screen:** options from the game's own text that appear on screen are read too, and the advice covers only those. Colorful Philosophers ranks the colours on offer by how well that class's best cards fit your deck.
- **Events are read automatically** a moment after you enter one (it stays quiet if the options aren't up yet).

## v1.37
- **Shop prices you can't afford (red) are read:** Windows reads by brightness, and the shop's red prices are as bright as its teal background, so they went missing. In shops the advisor now also reads the red colour on its own, where those prices stand out.
- **Shop reading fixes from your saved shop:** "Storm" is no longer found inside "Storm of Steel"; zoomed pieces Windows reads as tilted (their positions come back wrong) are skipped; a card's price has to sit right under it; stray numbers off the relic and potion rows are ignored; a garbled price gives way to a clean read of the same spot; the Gold coin read as "0" in front of a price is handled. Your saved shop now reads 12 of 13 items right (the 13th was a red price, which the new red read is for).
- **Fake Merchant:** in the event notes (which fakes are worth it), and its stall is read as a shop of fake relics, with icons matched against the fakes only.
- **Closes with the game:** about 10 seconds after Slay the Spire 2 closes, the advisor and overlay close too. Turn it off in the overlay's settings (Close with the game).

## v1.36
- **Taking a card always clears the reward:** the advisor now counts each card reward you open in the game log and each one that's settled (card taken, skipped, or you moved on to the map), per player. When a reward settles, its cards clear from the overlay, and a screen read of it that finishes late is thrown away instead of putting the cards back.

## v1.35
- **Skips far less often:** the Skip line was still set for the old scoring and would have skipped about 61% of card rewards (you skip about 31%). It's now set from your runs (about 20%), and asks for a better card once your deck is 22+ cards. Good/Pass labels moved with it.
- **Starting a build counts:** before your deck has a build, a piece of one (like Blade Dance for Shivs) gets credit as a way to start it, mostly in Act 1.
- **Starting cards don't pick your build:** Survivor no longer makes it think you're leaning Discard.
- Wording: Powers in Act 1 say "take a while to pay off", not "late for a new Power".

## v1.34
- **Card scoring learned from your own runs:** every card reward from your 160 past runs was replayed through the advisor. How much each kind of reason counts (fits your build, fills a gap, off your plan...) is now set by what your winning runs actually picked. On runs it didn't learn from, it matches your winning picks 51% of the time (was 44%) and agrees 8 points more with picks that won than lost (was 3; 0 in v1.32).
- **All characters:** Ironclad's builds now include self-damage (Rupture, Bloodletting, Hemokinesis, Inferno, Crimson Mantle) and Vulnerable key cards. Ironclad went from agreeing more with losing picks to agreeing more with winning ones. Defect is still behind (too few runs to learn from yet).
- **New reasons from your history:** Powers, free cards and AoE pay off in your winning runs; extra Attacks and 2+ cost cards less so.
- **Fresh online stats (Untapped), by act:** shown on every card ("Online, Act 2: picked 43%, runs that take it win -2%"). They don't move the score: tested on your runs, they made picks worse (they're singleplayer stats; most of your runs are co-op).
- **Your own per-card win rates** are still shown but no longer move the score (tested: a few runs per card is mostly luck).

## v1.33
- **Build crafting reworked:** your build is worked out from the cards a deck is built around (Noxious Fumes, Accelerant, Accuracy, Finisher...), and builds that deal their own damage (Poison) count for more than a few loose Shivs. Act 1 stays open; from Act 2 it commits, and cards for a side build drop well behind. Reasons name your cards ("Build: Poison (Outbreak, Deadly Poison, Bouncing Flask)").
- **Set the build yourself:** a Build menu on the overlay (Auto or a build). Every card, relic and shop pick then follows it.
- **What your build is missing:** Poison asks for Block and, from Act 2, AoE; Shivs and Discard ask for draw. Block gets a bump when your HP is low.
- **Your own history:** before your deck has a build, it leans toward the build that wins most often for you with that character.
- **Windows reading only:** no "need Claude" notes, no combat-tips switch, and fights aren't read every turn for nothing.
- **Saved reads record what Windows read** (for testing the reader on your real screens) and go to Documents\Spire Run Advisor\captures; older ones are copied there.
- Smaller: upgraded "+" cards read correctly, a price read twice is kept once, and card text it can't place no longer shows in the shop.

## v1.32
- **Card rewards clear when you take one:** a screen read that finished after you'd picked a card no longer puts the offers back.
- **New act Ancients are read automatically** (like Neow), looking again if the offers aren't up yet.
- **Better shop reading with Windows:** numbers inside card text ("Deal 15 damage") are no longer taken as prices; cards whose title doesn't read (grey titles like Anticipate or Snakebite) are named from their text; the removal coin is found without its label; the bottom row is matched against potions only; a new read updates old prices.
- **Shop Gold is safer:** a Gold change has to read the same twice before it counts, and only the number next to your HP is taken as Gold.
- **No more "name the items" messages:** items it can't name are left out quietly (you can still pick them in the Shop tab).

## v1.31
- **Sharper Windows reader:** when a reading comes back thin (screen not recognized, cards, prices or event options missing), the screen is read a second time, cut into enlarged, higher-contrast tiles, and the better reading is kept. Complete readings stay as fast as before.
- **Look-alike letters forgiven:** misreads like "Acrobatlcs", "Footvvork" or "Survlvor" now snap to the right card; very short names still have to be exact, and a read that's equally close to two names is left unread rather than guessed. Prices like "1O5" or "©75" read as numbers.
- **Events from the game's own text** are recognized even when my notes don't have them.
- **Layout-aware rewards and shops:** card rewards keep only the row of titles (a card named inside a description is ignored), and shop prices go to the closest card first, so neighbours can't swap prices.

## v1.30
- **Hybrid screen reading (new default with Claude):** Windows' free text reading goes first and handles card rewards, events, Ancients, rest sites and fights without combat tips instantly; Claude is only asked for shops, chests, combat tips and anything unclear. Faster, and far less of your Claude plan. Pick it under Screen reading.
- **History fills itself** from the game's own run history on this PC and refreshes after every run: wins, losses (and what killed you), floor reached, deck. Abandoned runs are shown but left out of the numbers. New tables: solo vs co-op, and your record against each boss.
- **Your own win rates in the advice:** cards and relics show how your runs with them went ("won 5 of 11, 45% vs your usual 34%") and nudge the score a little (needs 3+ runs).
- **Boss prep:** the Map tab (and the overlay, when the boss is next) shows your record against the act's boss and the cards your winning decks with this character had against it.
- **Potion reminders:** when an elite or the boss is next, the overlay says which of your potions suits it.
- **Event options from the game's own text** for options my notes don't cover (offers that change each time).
- **The mod option is gone:** the advisor no longer carries or installs Spire Advisor Link. If it's still installed, Status offers to remove it. Everything works from your normal saves.
- **Status never comes up blank:** it shows "Checking…", gives up on a slow check, and reports problems instead.

## v1.29
- **Spire Advisor Link, our own read-only game mod.** Install it from More → Status. It tells the advisor exactly what's on screen (hand, energy, enemies and intents, rewards, shops, map) so nothing has to be read from the screen. It can't play or click anything, answers only this PC, and doesn't affect gameplay (co-op partners don't need it). Built from STS2MCP's state code (MIT) with every action removed. Note: the game keeps modded saves separate from your normal saves.
- **Free turn planner:** with the game link and Windows reading, combat tips work without Claude (take kills, Block only what's coming, then damage), updating after every card you play.
- **The overlay is no longer read as part of the game:** captures paint it out, so its own text can't be mistaken for prices, Gold or card names.
- **Membership Card first:** when it's worth buying, the plan buys it first and prices everything else at half.
- **Shop fixes:** never more potions than free slots; relic icons are matched against the relics the save says the shop has; a card Claude only describes is matched by its text; purchases are picked up from your Gold dropping, without pressing Bought.
- **Card-reward reads retry properly** (a timing bug stopped the retry), and Windows reading tolerates small misreads of "Choose a Card".
- **Save this read:** a button after each read keeps the capture and what the advisor read, in a captures folder, to check a wrong read.

## v1.28
- **Card rewards read reliably:** automatic reads wait for the screen to stay still a little longer, and if a card-reward read finds no cards (it caught the rewards list or a fade), the advisor looks again up to twice.
- **Leaving a room clears it:** picking your next room on the map ends leftover card rewards (logged as skipped), chest advice, shop items, event panels and rest sites.
- **Rest sites register:** solo games don't log Rest or Smith, so the advisor checks the screen with Windows' free text reading; once Proceed shows, the rest is marked done and your HP updated.
- **Chest relics:** after a chest is read, the advisor watches your next relic slot and adds the relic (with a "Got …" note) as soon as it lands in your top bar.
- A relic you take from rewards drops out of the advice right away, and a relic you already own is never suggested.
- **Better turn plans:** no Block when the enemy isn't attacking, no pointless discards, and spend your energy.
- Background screen checks run in one window only (the overlay if open).

## v1.27
- **Shops are read automatically.** Walk into the Merchant and the advisor reads the wares by itself once they're on screen (it looks again if the Merchant is still talking), then shows what to buy in the overlay.
- The "Got …" note in the overlay disappears after 5 seconds.
- The reading status no longer says "this can take up to a minute".
- Fixed: with Winged Boots, standing on the boss could stop the advisor from drawing the current room.
- The auto-read setting is now called "Read rewards, shops, chests and Neow by themselves".

## v1.26
- **Automatic reads wait for the screen to settle.** Turn plans, card rewards, chests and Neow are captured once your hand and the rewards stop moving (checked every 0.3 s, up to 5 s), so cards still being drawn aren't missed. Read screen / Ctrl+Shift+X still captures instantly.
- **Combat tips with Windows reading:** the checkbox is greyed out with "(need Claude)", the fight panel says how to switch, and an old turn plan from Claude is cleared instead of lingering.
- Fight-panel notes and the event "added on its own" line no longer disappear when Reasons is off.

## v1.25
- **The overlay tells you what you got.** Relics, cards and potions from events, rewards and shops show up at the top of the overlay ("Got Venerable Tea Set") with what they do, so nothing needs entering by hand. Event rewards appear when you pick your next room (that's when the game saves them).
- Event panels say that what you get is added on its own.

## v1.24
- **Winged Boots in the route planner.** With Winged Boots, routes can fly to any room on the next row. The advisor reads how many charges you have left from your save and only spends one when it's clearly better than the normal paths (they have to last the whole run). Jumps show as a dotted gold segment on the map, the route text says which rows use them, and the next step says when to fly.

## v1.23
- **Neow is read automatically.** The first room of a new run is recognized as Neow and the screen is read by itself (with a retry if the relics aren't showing yet). The overlay shows the Neow panel right away instead of map advice, and last run's offers no longer carry over.
- The Neow/Ancient panel **clears by itself** once you take one of the relics.
- **Smarter card picks early on:** your starting Defends now count toward Block (no more "light on Block" at floor 2), and in Act 1 attacks get credit while you're still relying on Strikes.
- **Shops value the Gold you keep.** Every buy has to beat what its price would get you later (most important early in a run), so average potions no longer fill every spare bit of Gold. Strong potions still get bought.
- **Choose how screens are read:** Claude or Windows' free text recognition, from the overlay's ⚙ settings or More in the full advisor.
- **Tighter overlay:** card rewards, shops and relic choices show one row per pick (name, verdict, Take); reasons appear when Reasons is on. Ancient options sit next to their "I took this" button.

## v1.22
- **Icon matching knows which screen it's on.** Chests and relic picks never consider Ancient, event or shop-only relics; Ancients only consider Ancient relics; the Fake Merchant's fakes are only considered at the Fake Merchant (their names end in "???"). Fewer candidates means fewer mix-ups, and the self-test now finds no look-alikes that could share a screen.

## v1.21
- **Names and text straight from the game.** The advisor reads every relic, potion and card name and description from the game's files on your PC (read only). Relics or potions it has no ratings for yet are added automatically with the game's exact name and text, marked "No data yet", so they're recognized on screen, through the game link and in saves.
- **Game update notice:** when a patch adds cards, relics or potions the advisor can't rate yet, it says so once and lists them.
- **Yummy Cookie** is matched with the right picture for your character.
- **Icon self-test:** the advisor checks every icon against every other one and asks for a clearer match between the few look-alikes.
- Status now says "Reading the game's icons…" while it works, and shows the self-test result.
- push-update.cmd moves older zips into an "old versions" folder.

## v1.20
- **Relic and potion icons come from the game itself.** The advisor cuts them out of the game's own files on your PC (read only, once per game update), so icon recognition compares against exactly what the game draws. Nobody has to train icons by hand, and it works offline from the first run.
- Icons the game files don't have still come from Untapped.gg as before.
- More → Status shows how many game icons were loaded.

## v1.19
- **Game link**: with the free STS2 MCP mod installed, the advisor reads the game's exact state instead of the screen: card rewards, shops (with prices and removal cost), chests, boss relics, events, Ancients, card choices, HP, Gold, relics and potions.
- The **map works for every player in co-op** through the game link, not just the host.
- **Combat tips** use your exact hand, energy and the enemies' intents when the game link is on (no screenshot).
- Modded play keeps separate saves; the advisor now finds them.
- More → Status shows the game link and has an "Open the mods folder" button.

## v1.18
- **Free screen reading** with no Claude plan and no API key: the text recognition built into Windows 10 and 11 (offline). It reads card rewards, shop cards and prices, the card removal price, events, Ancients, HP and Gold; icon-only relics and potions go through the icon matcher. It's used automatically when nothing else is set up, or pick it under Screenshots.
- Combat tips still need Claude Code or an API key.

## v1.17
- Rest sites: the advice clears once you've rested or smithed (read from the game log), your HP goes up when you heal, and **Done** now sticks.
- Card rewards you skip are cleared right away, and old shop cards or skipped rewards no longer come back as "card rewards" later.
- Ancients like **Orobas** are recognized in co-op, with Gear Glass, Driftwood and Touch of Orobas added. Relics with no data show their text with "No data yet".
- **Prismatic Gem**: cards from other characters are read and scored. A card is never mistaken for a relic any more (Fear is not Pear).
- Route planning: a shop is worth nothing when you'd arrive with under 40 Gold.
- Party: **+ Add a player** moved up next to the Party heading.

## v1.16
- Built to look less suspicious to antivirus: file details, icon and manifest; not stripped; no hidden PowerShell.
- The exe now always has the same name, **Spire Run Advisor.exe**, so updates replace it and shortcuts keep working.
- A newer version asks the running one to close instead of force-closing it.

## v1.15
- Fixed the update check: GitHub renames files with dots instead of spaces, so the Update button never found the download.

## v1.14
- Co-op: fixed the host's run being ignored by teammates. Steam ids were being rounded, so the advisor thought you weren't in the run, and the map never showed.

## v1.13
- **Combat tips** (optional, off by default): tick the box at the top of the overlay and it suggests what to play at the start of each turn.

## v1.12
- **One-click updates**: a bar appears when a new version is out; press **Update** and it downloads, checks and restarts itself. More → Check for updates.

## v1.11
- **Party** tab: each teammate's character, HP, Gold, build, cards and relics.
- The shop advice disappears once you leave the shop; card rewards clear once you take a card.
- Rest-site advice shows even without the map; the floor counter matches the game.
- The overlay hides its empty box when there's nothing to show.

## v1.10
- Co-op saves: the host's run is read from **current_run_mp.save**, solo runs from current_run.save, picked automatically.
- **Chests**: read automatically when you enter a treasure room; take or skip the relic.
- Co-op relics: which player each relic suits best, and a split for the whole party.
- Teammates are shown as Host and Player 2, 3, 4…, any number of players.
- **Load save file** is back in the app.

## v1.9
- The shop list clears once you leave the shop.
- A **Build** line explains what your deck is turning into, what it needs next and where the suggested card fits; duplicate copies are explained and scored lower.
- Ascension is set automatically from the game.
- Upgraded Strikes and Defends can be counted in the deck list.

## v1.8
- **Co-op link**: link your group's advisors with a code; the host's advisor sends the run after every room (encrypted).
- The Neow screen shows each relic's effect and why, in the overlay too.
- All 10 Ascension levels change the advice (potion slots, Ascender's Bane, removal cost, Gold and more).

## v1.7
- Co-op guests follow their run from their own game log, without the host's save.
- **Share run**: the host can copy the run for teammates to paste in.

## v1.6
- Card rewards are read from the screen by themselves when they open.

## v1.5
- Relic and potion icon recognition, and you can teach it icons it misses.

## v1.0 – v1.4
- The Windows app: live save and log reading, the always-on-top overlay (Ctrl+Shift+O), screen reading (Ctrl+Shift+X) with Claude Code or an API key, the main views (Now, Map, Shop, Reference, History) and the dark Spire look.
