# Moreigga Cave

Static React + Vite dashboard, a 28-rail survey-adapter registry, and a scheduled bot cycle that runs on GitHub Actions. The dashboard renders the generated state and event ledger; the bot regenerates them on a 30-minute cycle.

**Live site:** https://curazydiamond.github.io/moreigga-cave/

## Current status

- **Zero / standby.** 0 platforms authenticated, 0 surveys completed, $0.00 earned, $0.00 available, 0 payouts.
- The bot cycle runs in **dry-run** until a valid session is added. It runs self-checks and regenerates system events, but does not launch a browser, attempt surveys, or claim rewards.
- All **28 provider adapters are linked** 1:1 by ID with the provider registry (`bot/adapters.ts` and `scripts/registry.ts`). Each cycle self-checks adapter/registry ID coverage and that every registry payout URL is HTTPS.
- **0 authenticated until session storage is added.** A platform counts as authenticated when its storage state exists and contains at least one valid cookie. Origins are optional.
- No completion or earnings claims are pre-populated. Dashboard metrics come from `data/state.json`, generated from cycle telemetry and `data/live-ledger.json`.

## Add sessions

Give the bot a Playwright storage state for each platform you want to run:

1. **GitHub Actions secret:** create a repository secret named `MOREIGGA_SESSION_<PLATFORM_ID>`. The ID is upper-cased and every non-alphanumeric character becomes `_`. For example, `survey-junkie` uses `MOREIGGA_SESSION_SURVEY_JUNKIE`, and `user-interviews` uses `MOREIGGA_SESSION_USER_INTERVIEWS`.
2. **Local file:** write `.sessions/<id>.json`, e.g. `.sessions/prolific.json` for `prolific`. The `.sessions/` directory is gitignored.

The secret value can be plain JSON or a gzip-compressed payload prefixed with `gz:` (useful when localStorage makes the JSON exceed GitHub's 48 KB secret limit). A plain value looks like:

The value must be a JSON storage state such as:

```json
{ "cookies": [{ "name": "...", "value": "...", "domain": "...", "path": "/" }], "origins": [] }
```

`cookies` must contain at least one valid cookie (`name`, `value`, `domain`, `path`); `origins` is optional and, if present, must be an array. Do not commit session cookies. To capture one locally, run `npm run session -- <platform-id>`; the helper opens a headed browser, waits for you to log in and press Enter, then writes `.sessions/<id>.json`. The Setup page lists every platform ID and copies its secret name. With one or more valid sessions, the next cycle runs live. In Actions, live runs also need repository variable `MOREIGGA_LIVE=true`, which installs Playwright Chromium; the variable gates the browser install, not the mode (session count determines the mode). If a session exists but the variable is unset, Playwright cannot launch Chromium and the cycle records a `live-cycle` failure.

## Bot cycle

`.github/workflows/bot.yml` runs every 30 minutes and on manual dispatch with `TZ=America/Chicago`:

- **Dry-run (0 authenticated sessions):** runs self-checks, then rewrites `data/state.json`, `public/data/state.json`, and `data/events.jsonl`. No browser and no survey attempt.
- **Live (>= 1 authenticated session):** launches Chromium, runs authenticated adapters (up to 4 concurrently across 14 worker IDs), and records discoveries, missions, attention checks, and payout metadata in `data/live-ledger.json`.
- If any ledger file changed, the workflow commits only `data/state.json`, `data/events.jsonl`, `public/data/state.json`, and `data/live-ledger.json`, then rebases on `origin/main` before pushing. It never force-pushes; a failed rebase/push is retried up to three times.
- `GITHUB_TOKEN` is limited to `contents: write`.

In production, the dashboard fetches `data/state.json` from GitHub raw on refresh and falls back to the Pages-bundled copy. Bot-only state commits therefore do not need a Pages rebuild; the bundled fallback refreshes on the next deploy.

## Adapters and payout rails

Prolific · CloudResearch Connect · Amazon Mechanical Turk · Survey Junkie · Swagbucks · InboxDollars · Branded Surveys · Pinecone Research · UserTesting · Userlytics · Respondent · User Interviews · Toluna · YouGov · Ipsos iSay · LifePoints · MyPoints · PrizeRebel · Freecash · Cointiply · AttaPoll · Poll Pay · Streetbees · Clickworker · Opinion Outpost · Dynata · Mobrog · Field Agent

Each adapter defines a discovery URL, a payout balance selector, and an hourly rate limit. The provider registry holds payout methods, minimums, and payout windows. Payout methods include PayPal, bank transfer, gift cards, crypto, and partner rewards; each rail's cashout minimum and window are shown in the dashboard. Selectors are best-effort and may need platform-specific updates; a live session does not guarantee every survey completes.

`npm run check:links` sends a GET to every registry payout URL with a browser user-agent, follows redirects, and retries 5xx/network failures twice (20s timeout per attempt). 2xx responses and 401/403/405/429 are treated as reachable; 404/410, other unexpected statuses, 5xx after retries, and network errors fail with exit code 1.

## CI and tests

`.github/workflows/ci.yml` runs on pushes to `main` and pull requests targeting `main` with Node 22:

```bash
npm ci
npm run lint        # oxlint
npm test            # vitest
npm run typecheck:bot
npm run check:links
npm run build
```

Unit tests cover answer selection, attention-trap resolution, registry/adapter alignment, live-ledger completion filtering, and state generation. `check:links` is part of the gate.

## Local development

```bash
npm ci
npm run dev       # dev server, base /
npm run build     # production build, default base /moreigga-cave/
npm run bot       # one cycle; dry-run unless a valid session exists
```

For a custom domain or a different Pages base, override the production base:

```bash
VITE_BASE_PATH=/ npm run build
```

## Deploy

`.github/workflows/deploy.yml` builds and deploys `dist` to GitHub Pages on pushes to `main` and on manual dispatch. The path filter triggers on `src/**`, `public/**` except `public/data/**`, `index.html`, `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig*.json`, and the workflow itself. `data/**` and `public/data/**` do not trigger deploys, so bot ledger commits do not rebuild the site; the bundled fallback refreshes on the next deploy. The workflow passes the Pages base path to the build as `VITE_BASE_PATH`, with `/moreigga-cave/` as the fallback.

## Layout

```
src/                  Dashboard (React + Vite + Tailwind)
bot/                  Adapters, auth/session loading, engine, ledger, cycle entry
scripts/              Provider registry and payout-link checker
data/                 Generated state, event log, live ledger
public/data/          Bundled state fallback
.github/workflows/    ci.yml, bot.yml, deploy.yml
```
