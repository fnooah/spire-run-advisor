SPIRE RUN ADVISOR v{{VERSION}} (Windows)
=================================

Setting this up for someone with Claude Code?
---------------------------------------------
Open Claude Code and tell it:
  "Read SETUP-WITH-CLAUDE-CODE.md in this folder and set it up for me."
It installs everything the same way the original is set up, tests it, and
shows you how to use it.

Start it
--------
Double-click "Spire Run Advisor.exe". It opens the advisor in your
browser. Keep the small console window open; closing it quits the app.
If Windows SmartScreen warns you, click "More info" then "Run anyway".

To start straight into the overlay, run the exe with --overlay (the setup
guide makes a "Spire Overlay" shortcut that does this).

Live save reading
-----------------
The app finds your Slay the Spire 2 save and the game's log by itself and
follows your run live: deck, relics, potions, gold, HP, map, the room you're
in, and rewards the moment you take them. It only reads those files and never
writes to them.

Overlay
-------
Click "Open overlay" in the header, or press Ctrl+Shift+O, for a small
always-on-top window over the game with advice for the room you're in (events,
shops, rest sites, card picks). Ctrl+Shift+O hides or shows it. It remembers
where you put it. The gear button has Compact mode, see-through and text size.

Screenshot reading
------------------
Card rewards are read by themselves the moment the reward opens (the game
doesn't save the card choices, so the screen is the only place to see them).
In the game, press Ctrl+Shift+X (or Read screen in the overlay) and Claude
reads the screen: shops, events, card picks, relic choices and "choose a card"
screens. Pasting a screenshot (Win+Shift+S, then Ctrl+V) works too. Claude
reads it in one of two ways:
  1. Claude Code: if it's installed and signed in on this PC, the advisor uses
     it automatically. It counts against your Claude plan. Nothing to set up.
  2. An Anthropic API key (billed to your API account): click "Set up
     screenshots" in the header and paste the key.
Everything else works without either.
Relic and potion icons: the advisor compares each icon with the game's own icon
art. It cuts the icons out of the game's files on this PC (read only, once per
game update) and keeps them in its cache folder; anything missing is downloaded
once from Untapped.gg. When it isn't sure, it shows the icon and asks you to
name it, and it remembers your answer.

Check the setup
---------------
In PowerShell, in this folder:  & ".\Spire Run Advisor.exe" --check

Layout
------
Now: the one thing to do right now, in big letters. "Show reasons" in the bar
under the header explains it. Map: route planner. Shop: full shop planner.
Reference: tier list, Neow & Ancients, events and potions. History: past runs.
Party (co-op only): each teammate's HP, Gold, build, cards and relics.
More (top right): character, co-op, Ascension, dark or light look, and Status
(what the advisor can see, with screen-capture and Claude Code tests).
Keys: 1-4 take that pick, S skip, W reasons, / search.
The overlay steps aside during fights and comes back for the rewards (turn
that off under its gear button: Hide in fights).

Co-op
-----
Only the host's PC keeps the run save. Everyone else's advisor follows the run
from its own game log: it sees your character, cards, relics, gold and potions
as you pick them up ("Co-op guest" in the bar). Start the advisor before the
run starts so it catches the run from the first room.
For the full picture (HP, map, everything from before you joined), link your
advisors once: one of you opens More -> Co-op link -> Make a code and sends the
code to the group; the others paste it there and press Join. From then on the
host's advisor sends the run every room, and each advisor picks its own player.
It stays linked between sessions. The run goes through ntfy.sh (a free relay,
no account) encrypted with your code, so the relay only sees scrambled data.
No link? The host can still use More -> Share run and teammates press Ctrl+V.

Game link (exact, no screen reading): install the free STS2 MCP mod and the
advisor reads the game's own state: card rewards, shops, chests, events,
Ancients, card choices, HP, Gold, relics, potions, the full map (for every
player in co-op, not just the host) and, with combat tips on, your exact hand
and the enemies' intents.
  1. Download it: https://github.com/Gennadiyev/STS2MCP/releases/latest
  2. Put STS2_MCP.dll and STS2_MCP.json in the game's "mods" folder
     (More -> Status -> "Open the mods folder" makes and opens it).
  3. Start the game and choose Play Modded. Status shows "Game link: Connected".
The advisor only reads from the mod; it never makes moves. Notes: the mod
opens the chest and the shop list by itself when you walk in, and anything on
your PC can talk to it while the game runs. Modded play keeps its own saves
(the advisor finds those too). It isn't a gameplay mod, so co-op still works.

Free screen reading: with no Claude plan and no API key, the advisor reads the
screen with the text recognition built into Windows 10 and 11 (offline, free).
It reads card rewards, shop cards and prices, events, Ancients, HP and Gold;
relics and potions that show only as icons go through the icon matcher. It
can't plan fights (combat tips need Claude). Claude Code or a key reads more.

Combat tips (off by default): tick "Combat tips" at the top of the overlay (or
in More). In fights the overlay stays up, and at the start of each of your
turns the advisor reads the screen and suggests what to play, in order. It
uses Claude Code (or your API key) once per turn, so it counts against your
usage. It's a suggestion: check it against the screen.

Chests: when you walk into a treasure room the advisor reads the screen a few
seconds later. If the chest is still closed, open it and press Read screen. It
says take or skip, and in co-op it suggests which player each relic suits best
(from everyone's deck in the host's run) and a split for the whole party.
Co-op save: the host's game keeps co-op runs in current_run_mp.save and solo
runs in current_run.save; the advisor picks the right one by itself.

Versions and updates
--------------------
The version is in the zip and folder name, the window title, and next to the name in
the header. When a new version is out, a bar says so: press Update and the
advisor downloads it from GitHub, checks it, swaps itself and restarts (your
shortcuts, settings and co-op link carry over). More -> Check for updates
checks right away. You can also download the zip from
https://github.com/fnooah/spire-run-advisor/releases and run the new exe: it
takes over from the old copy.

Third-party code
----------------
WebP decoding: golang.org/x/image (BSD licence, Copyright The Go Authors).
BC7 texture decoding: ported from bcdec by Sergii Kudlai (MIT / public domain).
