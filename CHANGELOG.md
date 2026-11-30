# Patch notes

Newest first. Each version's notes also appear on its page under **Releases**.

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
