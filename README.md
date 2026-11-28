# Blue Star Navigator

Planning and operating system for **Blue Star In-Home Pediatrics** — a pediatric
in-home therapy business in Colorado.

**Live app: https://scottyfncodes.github.io/BlueStar/**

Not a business-plan generator. It is an evidence-backed decision system built
around one loop:

```
GOAL → OPTIONS → CONSEQUENCES → DECISION → ROADMAP → EXECUTE → RECORD → REASSESS
```

## The rule that shapes everything

A **fact**, an **estimate**, and a **quote** are different things, and the system
never lets them blur. Every number carries its provenance, and where nothing
defensible is known the value stays `null` — the model reports what it cannot
compute rather than inventing a placeholder.

Source categories are kept distinct: `LIVE_RESEARCH`, `SAVED_EVIDENCE`,
`USER_PROVIDED`, `ACTUAL_QUOTE`, `ASSUMPTION`.

Each evidence record also declares **how it was retrieved** — `direct-read`,
`search-summary` or `not-accessed` — because reading a fee-schedule PDF is not
the same as reading a search engine's summary of it.

## Start here

The app opens on **Start here** — the whole plan on one page: where it stands,
the five things that change it, what one clinician collects in each regulatory
lane, the version that can be built now, a 30-day checklist and four gates.

## What the 2026-11-28 review changed

The original build priced every visit at the home health agency rate ($143.02).
A review against current sources found that base case does not hold for a new
company:

- **The agency lane is closed.** Billing that rate needs Medicare certification,
  and new Medicare home health enrolment is frozen nationwide until at least
  May 12, 2027 (`EV-031`, `EV-032`).
- **The open lane pays by the 15-minute unit**, at rates cut twice in 2026
  (`EV-033`). `model/lanes.ts` compares the same caseload across both lanes.
- **Non-PT ownership appears to be prohibited** for a PT practice (`EV-035`),
  so ownership is now decision `D-005`, ahead of the lane decision.
- **Early Intervention visits are paid separately** (`EV-034`), and Ellen's
  current caseload cannot be assumed to follow her (`EV-036`).

The outpatient per-unit rate and the EI rate are still `null` in the register
(`AS-032`, `AS-033`). The lane comparison runs on labelled test points until
the fee schedules are read.

## Provenance warning

Network egress to `colorado.gov`, `sos.state.co.us` and several legal-reference
hosts is blocked from the build sessions (the proxy refuses them). Every record
was therefore reached through a **search index summarising the primary
document**, not by opening the document. The URLs are correct primary sources,
but **no figure here has been read off a source PDF**, and nothing here is legal
advice. One human verification pass — an attorney and the fee schedules — is
required before any of it drives a real decision.

## Structure

```
src/
  types.ts            Domain model — Evidence, Assumption, Decision, CostItem, …
  data/               The knowledge base (plain TypeScript, no database)
    evidence.ts       36 records with source, URL, dates, confidence, retrieval
    assumptions.ts    Every number the financial model uses
    decisions.ts      Decision log — options, consequences, reversibility
    roadmap.ts        11 phases, tasks as a dependency graph
    costs.ts          Cost database with Overhead Kill List scoring
    paths.ts          Five strategy paths, deliberately unranked
    plan.ts           The one-page plan: plan-breakers, 30-day steps, gates
    automation.ts     AI / automation audit with explicit human floors
    misc.ts           Competitors, unknown unknowns, open questions, EV levers
  model/              Pure, tested financial functions
    economics.ts      Visit economics, loaded clinician cost, viability check
    lanes.ts          Same caseload paid in each regulatory lane
    capital.ts        Five-bucket capital requirement
    cash.ts           Month-by-month cash calendar
  views/              One screen per area of the system
  test/               Data integrity + model correctness
```

## Commands

```bash
npm install
npm test
npm run build   # typecheck + production build
npm run dev     # local dev server
```

## What the tests actually enforce

Not just that the math works, but that the knowledge base stays honest:

- No evidence record may claim `Confirmed` confidence unless it was read directly
- An assumption with no evidence cannot claim high confidence
- A `null` assumption must be explained and marked `Unknown`
- A cost with no figures must be marked `Unknown`, never silently treated as zero
- Roadmap dependencies must resolve, must be acyclic, and must never point forward
- Any process rated unacceptable-to-automate must stay classified `HUMAN` with an
  explicit human floor
- No strategy path may be labelled "best" or "recommended"

## Deployment

Merging to the default branch runs tests, builds, and deploys to GitHub Pages
via `.github/workflows/deploy.yml`. Base path is `/BlueStar/`; routing is
hash-based so deep links work without server rewrites.
