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
