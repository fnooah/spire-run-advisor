# Notes for Claude

Project: Spire Run Advisor, a Slay the Spire 2 helper for Taylor (plays Silent, solo and co-op with any number of players; teammates are shown as Host and Player N, never by name). Main branch game version v0.111.1. Beta-only content is left out unless Untapped.gg lists it without a beta flag.

## How it ships
- Windows exe (`exe/`, Go, no cgo). `./build.sh bump` raises `APP_VERSION` in `web/app.js`, bundles `web/` into `exe/advisor.html` via `tools/bundle.py`, cross-compiles, and zips to `dist/`. Every update bumps the version; the version is in the exe and zip names.
- Web version (`web/`) is also published as a Claude artifact (slug `01270cec-35a5-4d38-9bb2-82b8b9e06364`, shared with users). Republish changed files with the artifact tools after each update.
- Deliver the zip to Taylor in chat. Commit and push each version here.

## Rules Taylor set
- Never write to `%APPDATA%\SlayTheSpire2` (the save folder). Read only.
- Never enter API keys or tokens; the user enters their own.
- Keep explanations short; deliver finished builds.

## Architecture
- `exe/watch.go`: watches `current_run.save` and tails `logs/godot.log`; pushes changes to pages via long-poll `/api/live`. The save is written on room entry and just before a fight ends (before rewards roll), so card reward choices are never in the save: the exe auto-captures the screen ~1.1s after the log line "selected card reward".
- `exe/capture*.go`: GDI BitBlt of the game window (skips the layered overlay). `exe/overlay_windows.go`: Edge/Chrome `--app` overlay, topmost, remembers its rect, hides during fights, Ctrl+Shift+O / Ctrl+Shift+X hotkeys.
- `exe/claudecode.go`: screen reading through the user's `claude -p` (found on PATH or `~/.local/bin/claude.exe`), else an Anthropic API key. `--check` prints a setup report.
- `exe/icons.go` + `web/icons.js`: relic/potion icon matching against `sts2json.untapped.gg/art/{relics,potions}/<slug>.png` (cached locally), plus examples learned from the user's corrections (localStorage `sraIconsLearned`).
- `web/app.js`: state `S` (localStorage), scoring, offers, shop planner, screenshot prompt/parse (`readShot`/`applyShot`), live event application (`applyLiveEvent`). `web/route.js`: map + route planner + room box (`renderRoomNow`). `web/enchant.js`: enchant/card-pick helpers, grouped events (The Trial).
- Data: `web/data-*.js` (pipe-delimited). Win rates ("runDelta") come from Untapped.gg's card/relic pages ("Run" column, `~` prefix = small sample); `tools/merge_untapped.py` merges `tools/untapped/*.txt`.

## Testing without Windows
Build a Linux binary and run with `ADVISOR_SAVE_ROOT`, `ADVISOR_LOG`, `ADVISOR_CLAUDE_PATH` (a fake `claude` script), `ADVISOR_FAKE_SHOT`, `ADVISOR_ICON_BASE`, `ADVISOR_NO_BROWSER=1`; drive pages with Playwright at http://127.0.0.1:47823/ and /overlay. Windows-only parts (capture, hotkeys, overlay window) can only be checked on Taylor's PC (More → Status, `--check`).
