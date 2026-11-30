# Spire Run Advisor v{{VERSION}}: setup instructions for Claude Code

The person who sent this folder wants Spire Run Advisor set up on this PC exactly the way they run it: the advisor, the always-on-top overlay, live save reading, and screenshot reading through Claude Code. Follow the steps in order, in PowerShell. Tell the user in a line what you're doing at each step, and ask before any step marked **ask first**.

## What this is

- A Slay the Spire 2 helper. One Windows program, `Spire Run Advisor v{{VERSION}}.exe`: no installer, no admin rights, nothing else to install.
- It serves a page at http://127.0.0.1:47823 (this PC only) and opens it in the default browser.
- It reads the game's save folder `%APPDATA%\SlayTheSpire2\steam` and the game's log `%APPDATA%\SlayTheSpire2\logs\godot.log` to follow the run live. It never writes to either.
- Its own files: settings in `%APPDATA%\SpireRunAdvisor\config.json`, overlay browser profile in `%LOCALAPPDATA%\SpireRunAdvisor\overlay-profile`.
- Overlay: an always-on-top Edge or Chrome window over the game. Ctrl+Shift+O hides and shows it. It remembers its size and position.
- Ctrl+Shift+X (in the game) captures the game screen and has Claude read it: shops, events, card picks, relic choices and "choose a card" screens.
- Screenshot reading (shops, unknown events): the exe runs `claude -p` (this Claude Code, signed in as the user) in a temp folder that holds only the screenshot, with only the Read tool allowed. It uses the user's Claude plan usage. No API key is needed.

## Step 1: Check the basics

```powershell
[Environment]::OSVersion.VersionString
(Get-Command claude -ErrorAction SilentlyContinue).Source
claude --version
Test-Path "$env:APPDATA\SlayTheSpire2\steam"
```

- It must be Windows 10 or 11.
- `Get-Command claude` should print a path. If it prints nothing, find where the Windows `claude` command lives (for example `%USERPROFILE%\.local\bin\claude.exe` or `%APPDATA%\npm\claude.cmd`). You'll need that path in Step 4.
- If Claude Code is only installed inside WSL, the exe can't use it. Install the Windows version of Claude Code (see https://docs.claude.com/en/docs/claude-code/setup), have the user sign in, and continue.
- If the save folder is missing, the user needs to launch Slay the Spire 2 from Steam once. You can keep going; the check in Step 4 will flag it.

## Step 2: Install into a fixed folder

Copy everything in the folder this file is in to `%LOCALAPPDATA%\Programs\Spire Run Advisor`:

```powershell
$src = "<full path of the folder containing this file>"
$dst = Join-Path $env:LOCALAPPDATA "Programs\Spire Run Advisor"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
Copy-Item -Path (Join-Path $src "*") -Destination $dst -Force
$exe = Join-Path $dst "Spire Run Advisor v{{VERSION}}.exe"
Test-Path $exe
```

## Step 3: Windows' downloaded-file warning (**ask first**)

Files from a zip someone sent are marked as downloaded, so the first start shows "Windows protected your PC". Ask the user which they prefer:

- a) They click **More info**, then **Run anyway**, once when it appears. Nothing to do now.
- b) You remove the mark for these files only: `Get-ChildItem $dst | Unblock-File`

## Step 4: Run the self-check

```powershell
& $exe --check
```

Each line starts with `[ok]`, `[--]` (optional, fine) or `[!!]` (needs fixing), and the last line says `RESULT: OK` or how many problems there are. The Claude Code line runs a real test: Claude Code reads a small red test image. It takes 10 to 30 seconds and uses a tiny bit of the user's usage.

For a 1:1 setup, every line should be `[ok]`, including "Claude Code screenshot reading" and "Screenshots will be read with: Claude Code". (No run in progress is fine.)

| Line | Fix |
|---|---|
| `[!!]` Save folder not found | The user launches Slay the Spire 2 from Steam once. Then run the check again. |
| `[!!]` Neither Edge nor Chrome found | Install Microsoft Edge (normally built into Windows). |
| `[!!]` Claude Code couldn't sign in | The user opens a terminal, runs `claude` and signs in (`/login`). Then run the check again. |
| `[!!]` Claude Code didn't read the test image | Update Claude Code (`claude update`), then run the check again. |
| `[--]` Claude Code not found | Claude Code isn't on PATH or in a usual install folder. **Ask first**, then save its full path from Step 1 for the advisor: `[Environment]::SetEnvironmentVariable("ADVISOR_CLAUDE_PATH", "<full path to claude.exe or claude.cmd>", "User")`. Open a new PowerShell window (so the variable is picked up) and run the check again. |

## Step 5: Shortcuts (**ask first**)

Offer two shortcuts on the Desktop and in the Start menu: **Spire Run Advisor** (the full advisor) and **Spire Overlay** (starts it straight into the overlay).

```powershell
$ws = New-Object -ComObject WScript.Shell
$dirs = @([Environment]::GetFolderPath("Desktop"), (Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs"))
foreach ($dir in $dirs) {
  $a = $ws.CreateShortcut((Join-Path $dir "Spire Run Advisor.lnk"))
  $a.TargetPath = $exe; $a.WorkingDirectory = $dst; $a.Description = "Spire Run Advisor v{{VERSION}}"; $a.Save()
  $o = $ws.CreateShortcut((Join-Path $dir "Spire Overlay.lnk"))
  $o.TargetPath = $exe; $o.Arguments = "--overlay"; $o.WorkingDirectory = $dst; $o.Description = "Spire Run Advisor v{{VERSION}} overlay"; $o.Save()
}
```

The shortcut names have no version in them, so after an update you only point them at the new exe (run this step again).

## Step 6: Start it and confirm

```powershell
Start-Process -FilePath $exe -WorkingDirectory $dst
```

A small black console window opens (it has to stay open; closing it quits the advisor) and the advisor opens in the default browser. Have the user confirm:

- The header says **Spire Run Advisor v{{VERSION}}**, and the button at the top right says **Screenshots: on (Claude Code)**.
- With a run in progress, the bar under the header shows HP, Gold, potions and the floor, with a green dot and **Live** on the right.
- **Overlay** (top right, or Ctrl+Shift+O) opens a small always-on-top window. Ctrl+Shift+O hides and shows it.
- In the game, Ctrl+Shift+X reads the screen. If it reports the capture came out black, set the game's display mode to Borderless or Windowed.

If the button says **Set up screenshots** instead, click it, click **Test Claude Code**, and follow the message it shows.

## Step 7: Show the user how to use it

Give them this rundown:

- Start the advisor (or the Spire Overlay shortcut) before or during a run. It follows the run live: deck, relics, potions, gold, HP, the map, the room you're in, and rewards the moment you take them.
- The overlay gives advice for the room you're in: card, relic and potion picks; events (including which card to pick for enchant events, Slippery Bridge, and The Trial's three cases); shops (what to buy, in order); and rest sites.
- Screenshots: on a shop, an event, a card pick, a relic choice or a "choose a card to remove/upgrade/transform" screen, press **Ctrl+Shift+X** (or **Read screen** in the overlay). Claude Code reads it in 10 to 40 seconds and the overlay shows the pick. Pasting a screenshot (Win+Shift+S, then Ctrl+V in the advisor) works too.
- Relic and potion icons in shops are matched against the game's icon art (downloaded once from sts2json.untapped.gg into the user's cache folder). When it isn't sure, the Shop tab shows the icon under **Name these**; naming it once teaches the advisor that icon.
- Overlay settings (the gear button): Compact mode (just the pick), reasons, how see-through it is, text size, and **Hide in fights** (on by default: the overlay steps aside when a fight starts and comes back for the rewards).
- Keys in the advisor and overlay: 1–4 take that pick, S skips, W shows or hides reasons, / searches.
- **More → Status** shows what the advisor can see (save, game log, screen reading, overlay), with buttons to test the screen capture and Claude Code.
- Tabs: **Now** shows the one thing to do right now in big letters (**Show reasons** in the bar explains why). **Map** plans the path through the act. **Shop** is the full shop planner. **Reference** has the tier list, Neow & Ancients, and every event and potion. **History** keeps finished runs; when a run ends, Now asks whether you won.
- **More** (top right) switches character, co-op, Ascension and the look (dark Spire theme or light).
- Co-op: tick **Co-op run** at the top.
- The version is in the window title and next to the name in the header. A newer version comes as a new zip named with its version.

## Updating later

New versions arrive as a zip named like `Spire Run Advisor v1.3.zip`, with this same file inside, updated. Do Steps 2 and 4 again with the new folder, then Step 5 to point the shortcuts at the new exe, then start it. If the old version is still running, the new one closes it and takes over. Then delete the old exe from `%LOCALAPPDATA%\Programs\Spire Run Advisor`. Settings carry over.

## Uninstall

Delete `%LOCALAPPDATA%\Programs\Spire Run Advisor`, `%APPDATA%\SpireRunAdvisor`, `%LOCALAPPDATA%\SpireRunAdvisor` and the four shortcuts. Nothing else was installed.
