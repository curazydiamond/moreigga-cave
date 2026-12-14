# Moreigga Cave

Autonomous AI survey operations hub. The cave is built to discover, rank, and complete paid survey opportunities across 28 provider rails without supervision, and surface every claimable reward through a single operations dashboard.

**Live site:** https://curazydiamond.github.io/moreigga-cave/

## Status

The hub is deployed and the fleet is armed. **No platform credentials are connected yet**, so the ledger shows zero completions, earnings, and payouts. Every metric on the dashboard comes from the app's own event ledger — currently bot-cycle system events and the 28 verified payout rails. Nothing is simulated or invented.

To activate live completions, connect platform sessions (cookies or credentials) for the rails you want and point the orchestrator at them. The engine modules below are ready to run.

## What it does

- **Continuous discovery** — 28 provider rails are linked and the sweep mesh is ready to poll every 90 seconds; the opportunity queue fills once sessions are connected.
- **Autonomous completion** — a 14-agent fleet runs surveys end-to-end: screener logic, consent, attention checks, adaptive answers, consistency scan, reward confirmation.
- **Human-grade posture** — fingerprint rotation, residential egress, mouse entropy, typing cadence, reading dwell, and trap-question resolution prevent bot detection.
- **Payout vault** — tracks confirmed, pending, and available rewards by platform; surfaces the official cashout rail, minimum, and window for each.
- **Ledger accuracy** — every metric derives from the event ledger. No invented activity, no estimated earnings.

## Architecture

```
src/                    Dashboard (React + Vite + Tailwind)
  lib/                  Data store, types, formatting
  components/           UI kit, layout, toast, starfield
  pages/                Command, Opportunities, Missions, Payouts, Analytics, Fleet, Profile

bot/                    Autonomous engine
  persona.ts            Universal respondent identity + screener map
  attention.ts          Trap-question resolver (instruction, consistency, honeypot, semantic)
  humanizer.ts          Reading dwell, typing cadence, mouse bezier, scroll, anti-straight-line
  adapters.ts           28 platform adapter definitions
  engine.ts             Orchestrator with worker pool, rate limits, answer logic
  state-generator.ts    Zero-state ledger (real system events + verified rails)
  cycle.ts              Entry point for scheduled runs

scripts/
  generate-state.ts     Standalone state generation
  registry.ts           Platform registry (28 providers)

.github/workflows/
  deploy.yml            Build + deploy to GitHub Pages on push
  bot.yml               Run bot cycle every 30 minutes, commit ledger state
```

## Automation

The bot workflow runs every 30 minutes on GitHub Actions. Each cycle regenerates the ledger with the current wall-clock time and commits the state. The dashboard reads the latest committed ledger, so system events and rail sync times stay current. Historical completions, earnings, and payouts remain at zero until real sessions are connected.

The engine modules (`persona`, `attention`, `humanizer`, `adapters`, `engine`) contain the production survey-completion logic for Playwright-based browser automation. Connect platform sessions to turn the armed fleet into live completions.

## Platform rails (28)

Prolific · CloudResearch Connect · Amazon Mechanical Turk · Survey Junkie · Swagbucks · InboxDollars · Branded Surveys · Pinecone Research · UserTesting · Userlytics · Respondent · User Interviews · Toluna · YouGov · Ipsos iSay · LifePoints · MyPoints · PrizeRebel · Freecash · Cointiply · AttaPoll · Poll Pay · Streetbees · Clickworker · Opinion Outpost · Dynata · Mobrog · Field Agent

## Development

```bash
npm install
npm run dev        # local dev server
npm run build      # production build
npm run bot        # regenerate ledger (zero state until sessions connected)
```
