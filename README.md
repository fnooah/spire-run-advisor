# Spire Run Advisor

A Slay the Spire 2 run helper: card, relic, potion, event, shop, rest-site and route advice, tuned to your deck and backed by Untapped.gg win-rate data (main branch v0.111.1).

It runs two ways:

- **Windows app (`exe/`)**: one `.exe` that follows your run live from the game's save and log, shows an always-on-top overlay, and reads the screen (Ctrl+Shift+X) with Claude Code or an Anthropic API key.
- **Web page (`web/`)**: the same advisor as a page, published as a Claude artifact. It works from a loaded save file, without live reading or the overlay.

## Install (Windows)

1. On this page, click **Releases** (right side) and open the newest one.
2. Under **Assets**, download **Spire Run Advisor vX.zip**. (Not "Source code": that's the code, not the app.)
3. Right-click the zip → **Extract All**.
4. Open the extracted folder and double-click **Spire Run Advisor vX.exe**. If Windows SmartScreen warns you, click **More info → Run anyway**.
5. Read `README.txt` in that folder for the overlay, hotkeys and screen reading. `SETUP-WITH-CLAUDE-CODE.md` walks Claude Code through setting it all up.

To update: press **Update** when the advisor says a new version is out (or More → Check for updates). It downloads the release, checks it, and restarts itself. Or download the newer zip and run its exe; it takes over from the old one.

## Layout

| Path | What it is |
|---|---|
| `web/index.html`, `web/app.js` | The advisor page and its main logic |
| `web/route.js` | Map reading and route planning |
| `web/enchant.js` | Enchantments, card picks, event helpers |
| `web/icons.js` | Relic and potion icon recognition (exe only) |
| `web/data-*.js` | Cards, relics, events and potions data |
| `exe/*.go` | The Windows app: local server, save/log watcher, overlay, screen capture, Claude Code bridge |
| `exe/README.txt`, `exe/SETUP-WITH-CLAUDE-CODE.md` | Shipped with each release (`{{VERSION}}` is filled in) |
| `tools/bundle.py` | Inlines the web files into `exe/advisor.html` for the exe |
| `tools/merge_untapped.py` | Merges scraped Untapped.gg win rates (`tools/untapped/*.txt`) into the data files |

## Build

Needs Go 1.22+ and Python 3.

- Linux/macOS: `./build.sh` (or `./build.sh bump` to raise the version first). Output: `dist/Spire Run Advisor vX.zip`.
- Windows: `.\build.ps1`. Output: `dist\Spire Run Advisor vX\`.

The version lives in `APP_VERSION` at the top of `web/app.js` and is stamped into the exe and file names.

## What it reads and writes

- Reads only `%APPDATA%\SlayTheSpire2\steam\...\current_run.save` and `%APPDATA%\SlayTheSpire2\logs\godot.log`. It never writes there.
- Settings: `%APPDATA%\SpireRunAdvisor\config.json`. Icon cache: `%LOCALAPPDATA%\SpireRunAdvisor\icons`. Overlay browser profile: `%LOCALAPPDATA%\SpireRunAdvisor\overlay-profile`.
- Listens on `127.0.0.1:47823` only, with a per-launch token.

## Testing

`exe` honors a few environment variables for testing without the game: `ADVISOR_SAVE_ROOT`, `ADVISOR_LOG`, `ADVISOR_CLAUDE_PATH`, `ADVISOR_FAKE_SHOT`, `ADVISOR_ICON_BASE`, `ADVISOR_NO_BROWSER`. Run `"Spire Run Advisor vX.exe" --check` for a setup report.

Win-rate data from [Untapped.gg](https://sts2.untapped.gg). Not affiliated with Mega Crit or Untapped.gg.
