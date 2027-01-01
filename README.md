# Train

Training-only app: **Week** (AM/PM grid, drag to move, tap to change distance/time/day, hold a day to block travel/off/sick, Month view), **Coach** (nightly check + Review now, chat with timestamps, weekly focus) and **Season** (blocks, hours by sport, year-to-date, race countdowns). Same Apps Script link and key as before; plan reads/writes the training Google Sheet, actuals come from Strava.

`index.html` is the whole app (no build step). The old 2nd Brain (notes, to-dos) is at `old.html`.

**Turn on the coach:** paste the new `apps-script/Code.gs`, Deploy → Manage deployments → New version. Script Property `ANTHROPIC_KEY` must be set. Run `installCoachTrigger()` once for the nightly check at midnight.

**Open:** https://devaughnwoodyard.github.io/life-board/ (iPhone: Safari → Share → Add to Home Screen)
**Set up sync:** `apps-script/SETUP.md`

## Build
`python3 tools/build_2b.py` → writes `index.html`, `sw.js`, `manifest.webmanifest` from:
- `src/mockup.html`: the design (Weekline · Glass Mosaic). To restyle, drop a new mockup here and update the `must(...)` patches in the build script.
- `src/wire.js`, `src/wire.css`: sync, calendar, training plan, Drive files, quick capture (voice + commands), Granola import/summary

`src/retired/` holds the previous mockup and wiring; `src/lifeboard.html` + `tools/build_app.py` are the retired Life Board app. Don't run that build (it overwrites `index.html`).

## Morning battery (Dec 2026)
Every morning the app scores how fresh you are (0–100) from training load, sleep, resting heart rate and your check-ins. If the score is low, the coach posts a suggestion in Coach. Nothing changes until you tap **Make the changes**.

One-time setup in Apps Script:
1. Paste the new `Code.gs` and deploy a new version (Deploy → Manage deployments → Edit → New version).
2. Run `installMorningTrigger()` once from the editor. It runs at 5:30, 6:30 and 7:30.
3. `ANTHROPIC_KEY` must be set in Script properties (the coach already uses it).

Sleep data comes from Garmin through intervals.icu (⚙ settings). The app doesn't ask on open. Body Battery is optional: tap today's battery, or **BB** in Coach.
Optional Shortcut for Apple Health sleep, run by hand or by an automation:
- Find Health Samples → Sleep Analysis, start date in the last 1 day, value is not In Bed and not Awake → sum the durations → hours.
- Find Health Samples → Resting Heart Rate, latest 1.
- Get Contents of URL: `<your Apps Script /exec link>?payload={"action":"sleep","token":"<your key>","hours":<hours>,"rhr":<rhr>}`
Without the Shortcut, the 5:30 number is a "first guess" from load, and the battery screen asks "How'd you sleep?" (Great / OK / Rough).


## DW Planner (Super App)
Day plan, stickies and to-dos in one place, in [`super-app/`](super-app/). Separate from Train: its own page, service worker, Apps Script and Google Sheet.

- **Open:** https://devaughnwoodyard.github.io/life-board/super-app/
- **Connect it to Google (once):** https://devaughnwoodyard.github.io/life-board/super-app/setup.html
- No build step. Raise the `CACHE` number in `super-app/sw.js` when its files change.
- No keys or personal data belong in this folder. Each device keeps its own copy of the key.
