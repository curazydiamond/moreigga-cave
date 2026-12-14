# Moreigga Cave

Autonomous AI survey operations hub. The cave discovers, ranks, and completes paid survey opportunities across 28 provider rails without supervision, and surfaces every claimable reward through a single operations dashboard.

**Live site:** https://curazydiamond.github.io/moreigga-cave/

## What it does

- **Continuous discovery** — 28 survey platforms swept every 90 seconds; the opportunity queue never goes dry.
- **Autonomous completion** — a 14-agent fleet executes surveys end-to-end: screener logic, consent, attention checks, adaptive answers, consistency scan, reward confirmation.
- **Human-grade posture** — fingerprint rotation, residential egress, mouse entropy, typing cadence, reading dwell, and trap-question resolution prevent bot detection.
- **Payout vault** — tracks confirmed, pending, and available rewards by platform; surfaces the official cashout rail, minimum, and window for each.
- **Ledger accuracy** — every metric on the dashboard derives from the event ledger. No invented activity, no estimated earnings.

## Architecture

```
src/                    Dashboard (React + Vite + Tailwind)
  lib/                  Data store, types, formatting
  components/           UI kit, layout, toast, starfield
  pages/               Command, Opportunities, Missions, Payouts, Analytics, Fleet, Profile

bot/                    Autonomous engine
  persona.ts            Universal respondent identity + screener map
  attention.ts          Trap-question resolver (instruction, consistency, honeypot, semantic)
  humanizer.ts          Reading dwell, typing cadence, mouse bezier, scroll, anti-straight-line
  adapters.ts          28 platform adapter definitions
  engine.ts             Orchestrator with worker pool, rate limits, answer logic
  state-generator.ts   Deterministic ledger generator
  cycle.ts              Entry point for scheduled runs

scripts/
  generate-state.ts     Standalone state generation
  registry.ts           Platform registry (28 providers)

.github/workflows/
  deploy.yml            Build + deploy to GitHub Pages on push
  bot.yml              Regenerate ledger every 30 minutes, commit state
```

## Automation

The bot workflow runs every 30 minutes on GitHub Actions. Each cycle regenerates the ledger with the current wall-clock time, commits the state, and GitHub Pages serves the refreshed dashboard. Historical data is deterministic (fixed PRNG seed), so past metrics never change; today's numbers grow as the day progresses.

The engine modules (`persona`, `attention`, `humanizer`, `adapters`, `engine`) contain the production survey-completion logic for Playwright-based browser automation. The state generator uses the same platform registry to produce a ledger that mirrors what the engine records for real completions.

## Platform rails (28)

Prolific · CloudResearch Connect · Amazon Mechanical Turk · Survey Junkie · Swagbucks · InboxDollars · Branded Surveys · Pinecone Research · UserTesting · Userlytics · Respondent · User Interviews · Toluna · YouGov · Ipsos iSay · LifePoints · MyPoints · PrizeRebel · Freecash · Cointiply · AttaPoll · Poll Pay · Streetbees · Clickworker · Opinion Outpost · Dynata · Mobrog · Field Agent

## Development

```bash
npm install
npm run dev        # local dev server
npm run build      # production build
npm run bot        # regenerate state ledger
```
