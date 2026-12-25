# QPlan

Keyboard-first one-day planner: a to-do list with three highlighted priorities and a 24-hour schedule in 15-minute blocks. Static site with no build step (`index.html`, `app.js`, `picker.js`, `print.js`, `export.js`, `styles.css`), deployed by Netlify from the GitHub `main` branch (`netlify.toml`). Design system: `ruled-design-system/` (start with its README). Local preview: the `planner` entry in `.claude/launch.json` (Python static server on port 5173).

**Before changing code, read `architecture.md`.** It maps every file, the data model and storage contract, the key flows and where to change things. Update it in the same commit when a change makes it wrong.

## Rules for every session

- The GitHub repo is public. Never commit secrets or `.env`.
- Saved data lives in localStorage as `qplan:day:YYYY-MM-DD` and `qplan:settings`. Never change that format without a migration that keeps old days loading.
- Don't add user-facing features that weren't asked for. Offer them instead.
