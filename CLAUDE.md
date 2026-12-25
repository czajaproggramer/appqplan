# QPlan

Keyboard-first one-day planner: a to-do list with three highlighted priorities and a 24-hour schedule in 15-minute blocks. Svelte 5 + Vite, plain JavaScript: components in `src/components/`, logic in `src/lib/`. Deployed by Netlify from the GitHub `main` branch (`netlify.toml`). Design system: `ruled-design-system/` (start with its README).

- `npm run dev`: local preview on http://localhost:5173 (the `planner` entry in `.claude/launch.json`)
- `npm test`: all tests; `npm run test:app` (planner, seconds) and `npm run test:calendar` (Google Calendar functions, needs Java) run them separately
- Node 22 (`nvm use`)

**Before changing code, read `architecture.md`.** It maps every file, the data model and storage contract, the key flows and where to change things. Update it in the same commit when a change makes it wrong.

## Rules for every session

- Work on a branch and open a pull request. Don't push to `main`: GitHub has to run the tests first, and merging deploys.
- When behaviour changes, change or add its test in `tests/`. Tests describe what people do and see; element lookups go in `tests/planner.js`.
- The GitHub repo is public. Never commit secrets or `.env`.
- Saved data lives in localStorage as `qplan:day:YYYY-MM-DD` and `qplan:settings`. Never change that format without a migration that keeps old days loading.
- Don't add user-facing features that weren't asked for. Offer them instead.
