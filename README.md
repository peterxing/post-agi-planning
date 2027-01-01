# Post-AGI Planning

A living, data-driven civilization forecast and long-form guide to the post-AGI transition. The
REHOBOAM timeline spans **2026–2040** across six domains, plus a dependency-gated
post-superintelligence horizon whose items carry conditional best-guess dates after 2040 (dated
since 22 Nov 2026; since 9 Dec 2026 an item dated inside 2040 moves into the timeline), and is
published at [peterxing.com](https://peterxing.com).

## Evidence contract

Every prediction is accounted for in exactly one of three channels. A **cited** prediction carries
authoritative news or research published inside a 14-day **currency window**. Where nothing qualifies
inside that window, a **context** entry may carry the most recent genuinely-supporting article found at
any age — held to the identical relevance bar, verified by the same live fetch and verbatim quote, and
rendered with its true publication date and age so dated background can never be read as current
evidence. Everything else is published as an explicit **uncited** record carrying its reason and search
statement — never left blank, never padded with a weaker source, never stretched to improve the ratio.

Today that is **6 cited, 5 carrying dated background and 92 uncited of 103**, drawn from 6 distinct
publishers. Those numbers are generated rather than asserted: the page renders them from
`signals.json`, so they cannot drift from what actually shipped.

A citation must clear all of the following, at review time **and** again at publish time:

- live fetch of the URL, HTTP 200 on the resolved address after redirects;
- headline, publisher, byline and date extracted from the fetched page, not from a feed;
- an exact verbatim supporting quote located in that extracted text;
- a SHA-256 of the extracted main text re-checked against the reviewed hash;
- rejection of aggregators, shorteners, press-release mills and content farms;
- no auto-approval — every mapping is reviewed by a human before it can publish.

`refresh-signals.js` exits nonzero and leaves the last complete `signals.json` untouched if any of
this fails. Prediction search fallbacks are forbidden: `signals.search` must remain empty.

## Browser discovery (2026-08-18)

An uncited record used to say *"No authoritative source published in the last 14 days was found."*
That reads as a statement about the world, and it was partly a statement about the **transport**:
discovery reached publishers only through a fixed feed harvest, and every candidate was read with a
plain HTTPS GET. A publisher with no feed for the relevant section, or one that refuses non-browser
clients, was never seen — not judged and rejected, simply unreachable.

> if you can't match any news sources or x posts, try using computer use to scrape the information
> through browsing. include this in the daily automations

`browse-evidence.js` closes that gap by looking the way a reader looks — a real browser, on the
publishers' own on-site search pages — and `browse-transport.js` renders a candidate so a
JavaScript-only or challenge-walled article can be read at all. What it deliberately does **not**
do is make anything new admissible:

| Unchanged (imported whole) | Changed |
| --- | --- |
| GATE 1 curated subject + GATE 2 distinctive term, at `DEFAULT_MIN_SCORE` | what can be **reached** |
| source-quality gate, extraction chain, verbatim quote, text hash | how a page is **read** |
| the 14-day currency window, enforced at the producer | nothing |
| promotion into `news-evidence.js` stays a **human act** | nothing |

- **It cannot publish.** It writes proposals; nothing in the build reads that file. `verify-browse-evidence.js`
  asserts this rather than describing it.
- **It cannot admit the archive.** A publisher's site search reaches fifteen years of reporting,
  where the imported gates were built to rank a pool of *recent* feed items. Measured on the first
  working run: a 2011 primer on corporate valuation cleared both gates for a 2026 trillion-dollar
  valuation prediction. A **365-day discovery ceiling** now bounds the channel. It is a tightening,
  never a widening, and it is not the currency window — the context channel legitimately carries
  older background, but its published sentence is *"the most recent authoritative source found"*,
  and an article from the previous decade cannot make that sentence true.
- **Transport is declared, per source, and fails closed.** A reviewed row may declare
  `transport: "browser"`; anything else takes the ordinary fetch. The build opens a browser **only**
  if such a row exists, and refuses to verify one with a plain fetch it is declared to fail.
  Provenance then records `browser-render+quote-match`, so a browser-read citation is never
  indistinguishable from a fetched one.
- **The search surface is first-party.** Publishers' own search pages, every host already on the
  egress allow-list. Never a web search engine: its results page is exactly the aggregator hop the
  source-quality gate exists to refuse.

## X evidence retirement and separate supplement

This site previously required exactly one reviewed **direct X (Twitter) evidence card** per
prediction, sourced from @peterxing's posts and reposts plus authoritative external X statuses, and
backed by a private Wayback/first-party/oEmbed archive corpus. **That evidence contract is retired**,
at the site owner's instruction:

> remove all references to x posts and stop using the x api for the predictions — replace and add any
> references based on the latest news from the last 2 weeks instead

On August 26 the owner separately authorized `signals.xSignals`: labelled trajectory activity,
not evidence. NEWS (`signals.embeds`, `signals.context`, `signals.uncited` and evidence accounting)
and `signals.referencePoints` remain X-free. The supplement's post links, activity dates and UI are
allowed; their presence does not approve a citation or a forecast. Only the X archive workflow collects
X under `XSIGNALS-RUN.md`; daily and author workflows preserve the supplement without recollecting,
rebuilding or advancing its timestamps. A failed weekly harvest retains the previous valid snapshot.
Invalid or stale bindings still fail their existing guards. Verify channel isolation, not a blanket
text ban across the runtime payload or frontend.

| Retired | Replaced by |
| --- | --- |
| `x-archive.js` — Wayback CDX discovery, first-party hydration, oEmbed cross-check | `news-evidence.js` — the reviewed, live-verified news ledger |
| `verify-peter-evidence.js`, `verify-archive-corpus.js`, `verify-external-evidence.js` | `verify-news-evidence.js`, `verify-currency.js` |
| `verify-id.js` — a live `cdn.syndication.twimg.com` call | deleted; network egress is now an allow-list (below) |
| `evidence-approvals.json` (sticky X ledger) and the `external-evidence.js` X statuses | retired evidence input remains absent/empty; reinstatement fails publication |
| `peterTotal` / `peterAuthored` / `maxReuse` floors in `evidence-floors.json` | removed rather than zeroed — a floor of 0 reads as a *satisfied* gate |
| Private X evidence/archive corpus | never recreated; weekly-only activity collection uses its separate private cache, never shipped |

**The evidence retirement is enforced by inversion, not by deletion.** Reinstating X as evidence fails:

- `assertNoXIngestFiles()` fails the build if any retired X ingest file reappears — the previous
  invariant rested on a file's *absence*, which is not enforcement;
- the coverage, per-prediction and observatory verifiers assert **zero** X links in NEWS, **zero**
  `from:peterxing` evidence requirements and **zero** X-owned embeds;
- any embed claiming `evidenceOwner: "peterxing"` or `"external"` is rejected **by name**, so a
  reinstatement fails as a reinstatement rather than as a generic schema error;
- retired syndication, widget and archive hosts are refused; X's oEmbed service (`publish.twitter.com`,
  redirecting to `publish.x.com`) is permitted only in the operator-local verifier `x-oembed.js`, and
  `api.x.com` only for the dormant, explicit-only legacy harvester; neither serves NEWS or references.

`verify:xsignals` guards the separate supplement, including partial-cache refusal and its
coexistence with X-free NEWS and reviewed references. Daily and author publication use that same gate.
The pure `x-harvest-contract.js` is mirrored with the builder; the authenticated collector remains
operator-local. `verify:xharvest` separately checks the local collector's shared-function binding and
validation-before-write ordering without collecting activity. It is included by the derived local
suite, not shipped as a proof over a missing private operator tool. The mirrored verifier explicitly
does not claim that operator wiring was examined.
The publisher generates the mirror's `package.json` without the explicitly operator-only browsing,
backfill and X-harvest commands. The local manifest retains those gates. Every remaining mirror
script must target a curated file; an unknown missing target fails publication rather than being
silently dropped.
The generated package declares `publicationScope: "curated-mirror"`. The interlock proof uses that
explicit scope to verify every published guard while refusing private operator files/commands;
it does not claim to inspect absent operator wiring. The local package must retain all operator
commands and cannot impersonate this generated scope.

## How it works

```text
index.html ──loads──> styles.css + app.js
           ├─fetch──> predictions.json   (forecast source of truth)
           ├─fetch──> signals.json       (generated evidence + Reality Signals)
           └─fetch──> author.json        (About the Author)
                              ^
                              |
                  refresh-signals.js ──> news-evidence.js      (reviewed news ledger)
                                     ├──> currency-evidence.js (currency ledger)
                                     ├──> browse-transport.js  (browser re-read, if declared)
                                     └──> evidence-families.js (declared reuse families)

browse-evidence.js ──browses──> publishers' own search pages ──> proposals ──human review──> news-evidence.js
```

- **`predictions.json`** contains the probabilistic 2026–2040 forecast and the conditionally dated
  horizon. Every best guess (`m`, `mBand`, `mPrecision`, `mBasis`, and `mYear` when a dated
  forecast's best guess sits outside the year it is filed under, or always for a horizon item)
  must match `month-estimates.js` exactly.
- **`validate-predictions.js`** enforces schema plus portfolio coherence: exact/near duplicates,
  repeated valuation/science/AI-R&D endpoints, conventional career milestones after full automation,
  and unlabelled top-expert milestones after an earlier ungoverned ASI branch all fail publication.
  Similar later events must advance a threshold, scope, deployment stage, or branch. A horizon item
  dated inside 2040 fails too: it belongs in the dated timeline (REVISE-PREDICTIONS.md).
- **`refresh-signals.js`** builds `signals.json`: it verifies every reviewed news citation live,
  publishes an uncited record for every prediction without one, and fails closed rather than
  approximating.
- **`news-evidence.js`** is the reviewed news ledger. Each entry binds a prediction to one article
  with its publisher, published date, date provenance, verbatim quote and text hash.
- **`currency-evidence.js`** is the reviewed currency ledger — the published half of a
  secondary layer of *newer* references. It is fed by two **operator-local** tools,
  `currency-harvest.js` and `currency-build-ledger.js`, which are deliberately *not* in this
  repository: each reads `currency-candidates.json`, a generated review intermediate, so
  publishing them would put a file here whose input nobody could fetch. They discover and stage
  candidates; only a human-reviewed entry ever reaches `currency-evidence.js`, which is published
  in full. A currency link must be **strictly later** (day precision)
  than the origin evidence it claims to refresh; one that is not is withheld and reported, because a
  same-day link cannot demonstrate anything. With origin evidence now always inside the 14-day
  window, this layer is legitimately empty and is reported as inert rather than as verified.
- **`evidence-families.js`** declares the only families within which reuse is compatible. A **source**
  is the resolved article URL, never the ledger row name: two reviewed rows quoting different
  sentences of one article are one source used twice.
- **`browse-evidence.js`** is the browser discovery channel described above. It runs against the
  predictions carrying **no** reviewed mapping, emits proposals only, and refuses (exit 6) rather
  than reporting an empty success. Like `currency-harvest.js` and `currency-build-ledger.js` it is
  **operator-local and deliberately not in this repository**: it imports `currency-match.js`, which
  reads `currency-candidates.json` — a generated review intermediate — so publishing it would put a
  file here whose input nobody could fetch. `verify-browse-evidence.js`, the executable proof that
  the channel cannot lower the bar, stays local **with its subject**, because a proof published
  without the thing it proves is unfalsifiable from the mirror.
- **`browse-transport.js`** *is* published, because `refresh-signals.js` imports it: it is the
  browser read itself, shaped as a drop-in for the plain fetch so discovery and publish-time
  re-verification cannot diverge. Its published behaviour is gated from the published set —
  `verify-news-evidence.js` refuses an unknown `transport`, and `verify-deploy-surface.js` holds
  every host it names to the egress allow-list.
- **`evidence-floors.json`** is a committed, public-safe monotonic ratchet. Environment variables may
  tighten a gate but can never loosen one, and lowering a registered value is a reviewed manual edit.
- **`pipeline-lock.js`** is a crash-safe advisory lock. Guarded entry points claim the tree before
  their first read, so nothing verifies or publishes from a half-applied state. A scheduled run that
  finds a live holder exits 75 = DEFERRED: it publishes nothing and never force-breaks a live lock.
- **`index.html`**, **`styles.css`** and **`app.js`** are the cacheable static shell. Forecast data is
  never duplicated inline; a missing sidecar produces an explicit unavailable state.
- **`author.json`** drives the daily-refreshed About the Author section.
- **Leading forecasters' predictions and the path map** (since 23 November 2026, at the owner's
  request: Elon Musk first, then the AI 2027 team one by one, Ray Kurzweil, Dario Amodei, Jakub Pachocki,
  Noam Brown, Eliezer Yudkowsky, Sam Altman, Demis Hassabis, Shane Legg, Geoffrey Hinton, Yann LeCun and
  Leopold Aschenbrenner) are not files of this tree. On the production domains only, after the curated
  record loads, `app.js` reads `/daily/data/forecasters.json` and `/daily/data/paths.json`, which
  vercel.json proxies to the Singularity Daily's site, where its daily site sync keeps them: each
  person's own dated predictions on this guide's subjects, quoted verbatim from a checked public source,
  each with a test written when it was added and, once its date has passed, a verdict; and a map of
  which path the evidence suggests we are on (rules and method in the Daily's
  `engine/build/forecasters.py`). The timeline shows the ones dated to a month in that month's forecast
  column, and all of them, with a brief of the path map, in the hidden-until-loaded **Leading
  forecasters on the same timeline** lane, in the link colour and labelled with each person's name.
  They are never Peter's forecasts or reviewed NEWS, and a failed load leaves the timeline as it was
  (local previews and the gates never request them).

## Boundaries

Both of the tree's external boundaries are **allow-lists**, because both were previously fail-open.

- **Deploy surface** — `.vercelignore` excludes everything with `*` and then re-includes exactly the
  public files. `verify-deploy-surface.js` simulates those rules against the real on-disk inventory,
  so a newly added file is caught automatically rather than remembered.
- **Network egress** — every `http(s)` host named anywhere in the tree's JavaScript must appear in
  `ALLOWED_EGRESS_HOSTS`. Adding a publisher is a one-line reviewed edit; an undeclared host fails
  closed. Retired X hosts are listed separately and refused with a stated reason. This exists because
  the X API is not on `x.com` — it was on `cdn.syndication.twimg.com`, and a deny-list built from the
  hosts anyone happened to think of did not see it.

Credentials and any private material stay outside the repository and are never served, deployed or
committed.

## Mission-control workspace

The dashboard records four **planning activities**, a self-reported checklist and a prediction
watchlist. These are completion records, not a scientific readiness score. Reading is recorded only
with the reader's explicit confirmation; selecting a preparation step does not mean it was performed.
The versioned `pap-mission-control:v1` browser-storage record is never sent to a server. Unavailable,
corrupt or unsupported storage is labelled session-only without overwriting the old record. Reset
requires confirmation and affects only this workspace's planning data.

The observation desk keeps published probabilities separate from assessed trajectory. News and X
presence never determine direction. In the absence of a reviewed measurement and criterion, the
desk says **Trajectory not yet assessed**. A saved forecast retains its original content identity
and observation snapshot; reused IDs, removed forecasts and changed observations are surfaced
rather than silently treated as the same forecast.

### Published updates, not real-time upstream ingestion

While visible, the reader checks the existing same-origin JSON artifacts every five minutes, with
a manual check, a 12-second timeout, cancellation on hiding and exponential backoff capped at
30 minutes. It retains the last valid bundle on errors and defers applying updates while the reader
or an evidence control has focus. Updates patch evidence rather than rebuilding timeline or reader
containers. The displayed request duration measures the browser round trip only, **not** how fresh
the underlying news is. The daily operator-side collection/review/publication schedule is unchanged.

`signals.forecastVersion = { schemaVersion: 1, sha256 }` binds the bundle to the SHA-256 of
`JSON.stringify(JSON.parse(predictions.json))`. The producer emits it on every build. The client
rejects mismatches and older bundles; a changed forecast requires an explicit reload, never a
silent probability update. The redesign added this binding to the existing artifact without changing
its source dates, review dates or published timestamp. A browser check cannot advance those dates.
Both publication and collection must be within 36 hours for the freshness label; article timestamps
and date-only review records retain their original precision.

An optional future `signals.observations` layer must declare `schemaVersion: 1`,
`forecastSha256` matching the same fingerprint, and an `items` map of prediction IDs to observation
arrays. Every observation requires `reviewed: true`, `reviewedBy`, `reviewedAt`, a `direction`
of `supporting`, `mixed` or `challenging`, `criterion: { id, version, description }`,
`measurement: { value, unit, observedAt }`, `source: { name, url, publishedAt, fetchedAt }`,
`rationale` and `limitations`. Conflicting directions display as mixed. Invalid or absent records
remain unassessed. This is a rendering contract, not an automated assessor or a connected feed;
no observation records were invented or added in the redesign.

### Connected METR capability instrument

`npm run refresh:metr` collects the primary
[METR v1.1 YAML](https://metr.org/assets/benchmark_results_1_1.yaml). The existing daily contract
calls it before `refresh-signals.js`; the latter validates and preserves the independent
`signals.capabilities.metr` layer on every build. It never adds a news citation, changes news
accounting/timestamps, edits a forecast or asserts a trajectory verdict.

The unit is **human-expert minutes**, at **50% or 80% task success**, with **95% confidence
intervals**. Reviewed source: the [official chart implementation](https://metr.org/assets/js/time-horizon-chart.js)
divides each horizon/interval by 60 to display hours and labels the tooltip "95% CI".
YAML does not declare a unit, so this is an explicit version-pinned adapter contract, not a
guessed field. [METR's methodology](https://metr.org/time-horizons/) limits the interpretation
to primarily self-contained software, ML and cybersecurity tasks. Estimates above 16 hours
are unreliable with the current task suite. These are neither autonomous runtimes nor proof
of general AGI or all-job automation.

The normalized payload retains exact source numeric values, model identifiers/release dates,
scaffolds, task revisions and the response SHA-256. It excludes legacy v1.0 rows from v1.1
comparisons. The context-only relation to 2026-0 is pinned to its exact text hash and full
forecast fingerprint; it covers software-task capability, not human review, persistent monitored
operation or safeguards. No criterion resolving that composite forecast is assigned. All other
forecasts remain unrelated, and every whole-forecast trajectory remains unassessed.

Source checks and successful 200 fetches have separate timestamps. A 304 advances check/health,
not source dates or snapshots. Model release is not evaluation/publication time; those dates
remain null because this dataset does not supply them. HTTP Last-Modified is labelled as a
file timestamp only. Two successful 200 snapshots are required for site change history;
304 does not invent one. Task revision or scaffold changes prevent like-for-like comparisons.

The collector uses exact-URL redirect approval, a 256 KiB body limit, 12-second requests,
conditional ETag/Last-Modified, up to three attempts and persisted Retry-After cooldowns.
Malformed/version/unit/interval failures never replace last-good data. Collector exit 10 reports
an unavailable/refused source and atomically saves explicit health plus retained data; daily
news collection continues. Exit 75 still means interlock deferral and stops the run. Other
collector errors fail closed. No raw cache, secrets, new served file, cloud resource or scheduler
was introduced: replay state is the normalized layer already mirrored in signals.json.
The pinned `yaml` parser and `package-lock.json` support `npm ci` in the source mirror.
`npm run verify:metr` exercises schema, transport, dates, retention and UI controls.

Collection is daily and source releases are periodic, not real-time. Browser polling still
retrieves only the latest published artifact.

### Individually reviewed real-world reference points

`reference-ledger.json` is a public review input, not a generated news match score.
`npm run refresh:references` checks its canonical sources before the ordinary producer in
`DAILY-RUN.md`, publishing only the sibling `signals.referencePoints` layer. Every dated and
horizon forecast is individually bound to its exact text AND full content SHA-256. Changing
wording, probabilities, domains or other forecast content invalidates the old mapping and
requires renewed review; removed IDs remain explicit review debt rather than silently reused.

Each reference names a specific facet, typed relationship, short exact source excerpt,
individual relevance explanation and what the source **does not establish**. A deployment,
trial, theoretical constraint or precursor can be informative without resolving a composite
forecast. Counterevidence stays challenging. Whole-forecast assessment and the strict
news cited/context/uncited partition are unchanged; references never enter X or METR records.
All forecasts expose a lightweight Inspect link; only the selected reference details are
mounted. The observation desk and watchlist reuse the existing controls and refresh lifecycle.

Sources are deduplicated by canonical URL and explicitly reviewed reuse family/domain/ID;
at most six separately justified forecast mappings may use one source. The UI discloses
actual reuse rather than implying independent corroboration. Original publication dates
retain their precision; unknown dates stay unknown. Older foundational work is not expired
by a news-window cap and is never relabelled as new because it was checked today.

The collector uses bounded HTTPS requests (15 seconds, 4 MiB decoded response; 8 MiB for PDFs), exact
approved redirect URLs, conditional ETag/Last-Modified and one retry for transient faults.
It honours Retry-After. Explicitly declared browser sources reuse the existing first-party
browser transport (45-second navigation, six-second settle, 4 MiB returned-document cap)
with pre-navigation exact URL approval; they do not claim conditional HTTP metadata.
The separately reviewed PRIME `NCT06429735` registry reference uses its exact public
ClinicalTrials.gov v2 study endpoint, native JSON parsing and protocol/NCT identity checks.
It records sponsor-submitted study design, not NLM-verified efficacy or completed endpoints.
This is a specific reference-page/record check, not the proposed general clinical-results adapter.
When a chapter omits its date, `dateEvidenceUrl` names a separately fetched, explicitly approved
same-publisher parent report; chapter text is never assigned a guessed publication timestamp.
Explicitly reviewed official PDFs use pinned `pdf-parse@2.4.5` in a separate worker process, with a
10-second extraction deadline, 128-page limit, 1 MiB extracted-text limit and no rendering,
embedded-script evaluation or remote document loading. PDF bytes are never cached or served.
The Commission's reviewed download reports the unusual media type `/`; that exact source
declares the exception and still must pass the PDF signature and parser checks. Other sources
cannot silently change format. The PDF bounds accommodate the measured 4.1 MiB, 101-page UN report;
HTML/JSON and all browser performance budgets are unchanged.
Long reports may declare up to 32 specific PDF pages in the reviewed ledger. For the UN report,
the cover and recommendation's summary/full-discussion pages are checked instead of re-extracting
all 101 pages on every run. The response is still downloaded under the byte bound; its recorded
text hash covers the declared pages, not an implied full-document semantic review.
The current-policy claim is separately bound to the official Anthropic version index, checked
even after an unchanged PDF response. A changed index produces an explicit last-good warning
and review debt; an unchanged PDF cannot renew a claim that its policy remains current.
The PDF helper and locked dependency path are mirrored; operator tooling requires Node 22.13
or later (the current environment uses Node 22). Run `npm ci` in a fresh mirror checkout.
Live normalized excerpt and date-provenance checks are required
before a source first becomes publishable. A 304 changes check time only. Later source
outage or excerpt drift preserves last-good references and their timestamps/hash with
explicit unavailable/changed-source warnings; it queues semantic review, not automatic
acceptance of replacement text. Source checks become stale after seven days; source age,
review age and transport health are distinct. No whole-source HTML is cached or mirrored.

`refresh-signals.js` deterministically rebuilds the reviewed layer while retaining source
health, so daily/weekly builds cannot erase a manually reviewed roster. The mirror includes
the ledger, collector, shared validation and verifier; no new browser-served file is added.
For initial publication only, `node refresh-reference-points.js --receipts=ABSOLUTE_PATH`
can replay completed source checks from a complete, exact-ledger receipt bundle. It cannot
replace an existing layer. This optional operator-local bootstrap artifact is not a dependency
of daily runs or the mirror: normal collection reproduces receipts from the published ledger,
and subsequent builds retain them in `signals.json`.
`verify:references` covers exact dynamic ID coverage, invalidation, canonical/reuse refusals,
timestamps, source failures/304 and accessible selected UI. `--live` additionally re-fetches
all approved sources without writing. The existing daily scheduler invokes this contract;
five-minute browser checks still poll published artifacts, not the upstream web.

### Proposed quantitative adapters (not enabled)

| Source | Bounded collection proposal | What it could measure | What it cannot establish |
| --- | --- | --- | --- |
| ClinicalTrials.gov | Check its version/data timestamp daily, then fetch only curated NCT IDs when the source changes. Deduplicate by NCT ID plus registry update version. | Registered trial phase/status and posted results for the exact intervention under review. | Clinical efficacy from registration alone, or regulatory approval from trial phase. |
| EIA / BLS / ABS | Select specific series and their actual release calendar first; collection must not outrun publication. EIA requires a separately approved free key; no key or adapter was added. | Geography-specific capacity, electricity demand or employment, with units and revisions kept distinct. | That capacity equals demand, or that an employment movement was caused by AI. |

An adapter should preserve a last-good observation on HTTP errors, honour Retry-After, use bounded
exponential backoff, and retain source-specific error and last-success timestamps. A 304 response
advances `checkedAt`, not the measurement's `observedAt` or the publisher's date. Deduplicate news
by canonical story URL, and measurements by source ID, metric, release/version and observation
period; syndication and reposts are not independent confirmations.

Before promotion, a reviewer must bind the metric (unit, geography, population and uncertainty) to a
versioned criterion for an exact prediction fingerprint, explain supporting **and** conflicting
observations, and state what is still missing. Keep original publication, retrieval, measurement and
review timestamps separate. A source-specific expected update cadence determines staleness; an
outage does not change direction, and a missing measurement is unknown, not off-track. Publish the
reviewed normalized records through the existing `signals.json`/allow-listed pipeline only after its
gates pass. Raw collection remains operator-local and cannot rewrite authored probabilities.

These remaining adapters are proposals, not background jobs. The present
UI can discover a *published* update on its next visible-page check; the time from upstream release
to reviewed publication remains governed by collection, review and deployment, not the browser
request duration. No additional scheduler or paid provider access has been enabled.

The existing UI runner includes the mission tests:

```powershell
node verify-observatory.js http://127.0.0.1:8787 --mission-only
```

Optional `PAP_UI_ARTIFACT_DIR` saves responsive screenshots outside the public tree.
`PAP_CONTENT_BASELINE` compares immutable-content snapshots during a preserve-content redesign.

## Local commands

### AI scenarios and actual events

Both reader timelines now flow month by month from **January 2026**, rather than
switching between year views. Reports use original publication dates (the companion
also retains explicitly documented occurrence dates). Only authored month-precision
forecasts enter a named month; quarter/half/year estimates remain in the labelled
**Not month-dated** lane with their original bands. Pre-2026 reports remain Earlier
background. Existing year, forecast and article links still locate the appropriate
month or explicitly broader timing lane.

The single daily **07:00 Sydney** actuals automation follows
[`TIMELINE-DAILY-RUN.md`](TIMELINE-DAILY-RUN.md), not the forecast-reassessment portions
of `DAILY-RUN.md`. The existing canonical NEWS/reference/METR producers remain the
source of the homepage. `refresh-timeline-actuals.js --review=ABSOLUTE_REVIEW_JSON`
reverifies selected existing reviewed NEWS sources and applies separately reviewed
companion mappings, with page/scenario identity checks, duplicate refusal, correction
history and last-good retention. It is source-only tooling, not a browser asset or
a new collector. The contract and helper are mirrored but not served.

Checks and substantive content changes have separate timestamps:
`signals.actualsRefresh` for canonical NEWS and embedded `actualsCheck` for the
companion. A no-change check does not redate old facts. Failed runs do not publish
partial results; the live last-good view marks overdue checks. Original companion
curation dates remain visible for historical records. The schedule requires the
local host/automation service to be available; creating it is not a completed run.
An existing published NEWS item blocked only by a recognised publisher bot challenge
may be kept for at most 14 days after its last real live verification. It is shown
as "Couldn't recheck today" (publisher bot protection) with that date, and is never
counted as re-verified. The rules are in `TIMELINE-DAILY-RUN.md`.
A plain HTTP 403 (no bot-protection marker of any kind) is requested once more,
immediately and unchanged, because one publisher's edge refuses only the first request
on a fresh connection; a repeated 403 still fails, and nothing else is re-requested.
A quiet fortnight in which every reviewed NEWS mapping has aged into dated context
publishes as an explicit EMPTY-CURRENT warning (exit 70), never a pass. The homepage
then shows "No news from the last 14 days is linked yet — last linked news: <date>".
Empty channels caused by a missing partition, a lost news tally, dropped mappings or
failed verification still fail. The rules are in `TIMELINE-DAILY-RUN.md`.

`/ai-timeline` (also `ai-timeline.html`) is an independent, self-contained companion to the
existing site, linked from the homepage and footer. It compares original summaries of
[AI 2027](https://ai-2027.com/) and [AI 2040](https://ai-2040.com/) with a curated public-source
event record. AI 2040's Plan A remains a **policy recommendation**, not a competing unconditional
prediction. Scenario alternatives remain explicitly conditional.

The embedded `timelineData` JSON is the only data source for this page. Its snapshot was first reviewed
on **22 September 2026** and last revised on **11 November 2026** (an owner-requested editorial review adding
METR's 5 November 2026 assessment of AI R&D acceleration at Anthropic and the AI Futures Project's
10 November 2026 timelines update), with the latest precisely dated included event on **10 November 2026**.
This is not a live feed or exhaustive news archive. Each event has a primary source, its own date,
one or more individually explained checkpoint mappings, and an explicit limitation. Source dates
are separate from event dates; revisions, effective dates, undated guidance, and month-only dates
retain their meaning. Company announcements are not independently replicated results, and
investment agreements are not installed capacity. Historical METR findings link to their later
update through the same checkpoint rather than being presented as current estimates.

The comparison, chronological event view, source library, topic/search/year filters, ordering,
scenario alternatives, and selected evidence dialog can be addressed through URL parameters.
The page uses no external assets, analytics, storage, or background requests and opens directly
as a local HTML file. Source links require internet access. It does not read or alter
`predictions.json`, `signals.json`, author data, existing evidence accounting, or scheduled collection.

To revise the snapshot, edit the embedded source, event, and checkpoint records together after
reading the primary sources; do not advance `reviewedAt` merely because the page was opened.
Run `node verify-ai-timeline.js` for monthly grouping, incremental/no-change/failure controls,
data, date, source-link, accessibility/interaction, responsive,
and serving checks. Optional `PAP_UI_ARTIFACT_DIR` saves screenshots outside the public tree.
The page is included explicitly in the existing local-server and deployment allow-lists; the
verification script is mirrored as tooling, never served. No deployment is performed by the test.

### Reader-first guide and chronological NEWS

The homepage keeps **The Hitchhiker's Guide To The Singularity** identity and uses four reading
destinations: Timeline, Read the guide, Explore and About. The timeline advances from 2026 by
article publication date, never by the year of a related forecast. Forecasts retain their exact
authored text, estimates and timing basis; dependency-gated horizons and earlier source background
remain separate. `news-timeline.js` is an explicit same-origin, intent-loaded runtime asset, not
a second news ledger. It projects only reviewed `signals.embeds` and `signals.context.items`;
reference points, METR and X keep their distinct meanings in progressively opened dossiers.

Explore initializes the original simulator, portfolio, planner, field notes and watchlist on intent.
Their canonical literals, formulas, input models and saved keys are unchanged. The complete
13-entry book remains verbatim; its 70,914-byte outer UTF-8 payload and parser-normalized 70,170
inner characters describe different units, not different authored content. The real game extractor
checks both book and tool identities. The separate AI 2027 / AI 2040 companion retains its own
reviewed snapshot and is linked from Explore and the footer, never merged into canonical NEWS.

The approved root aggregate is 432,000 source bytes; other per-file, transfer, timing and base-game
limits remain unchanged. Performance checks charge the complete restored tools, the intent-loaded
NEWS module, all declared base-game assets and the separate companion without hiding code in data.
The publisher refuses non-repositories, dirty/staged/untracked/ignored mirror work, wrong branches
or remotes, and unpublished/diverged commits. It fetches and fast-forwards only a clean expected
checkout. A failed validation leaves files and the index intact; it never resets, stashes, cleans
or recursively deletes a mirror directory.

### Headline cards, report photos, X snippet cards and illustrations

Opening a reported story, or a forecast's NEWS dossier, shows a **headline card** drawn from the
reviewed record. It is not a screenshot of the publisher's page. The card shows the publisher, the
headline linked to the original, the original publication date with its precision, a short excerpt
of the reviewed quote and, where it applies, "Couldn't recheck today" with the last verified date.
No publisher page is captured or reproduced, and no publisher photo or `og:image` is used.

Where a photo is genuinely relevant, the card also shows one **openly licensed photo**. Each is a
small self-hosted WebP (480×270), loaded lazily and only after a report is opened. Allowed sources are
Wikimedia Commons, NASA and other US-government public-domain works. Allowed licences are public
domain, CC0, CC BY and CC BY-SA. NC, ND and fair-use material is refused, and nothing is hotlinked.
`PHOTO_LIBRARY` in `app.js` records, for every photo:

- the Commons source page, the author, and the licence with its link;
- the retrieval date, the changes made, and the file's size and SHA-256;
- the reports it illustrates.

The credit is shown beside the photo. Unless a photo truly shows the event, its caption says it is
illustrative. A CC BY-SA adaptation is shared under the same licence.

X appears as snippet cards drawn only from the retained `signals.xSignals` supplement:

- The card shows the @handle. A display name appears only where this page already knows it (the
  site's own author); other names are not stored and are never guessed.
- The original timestamp links to the post, and the card carries the same "Stale snapshot" state as
  the dossier's retention warning.
- The cards make no X request and load no image.

Every story, forecast, living signal, and companion checkpoint, event and source also carries one
original topic illustration from an inline sprite shared by both pages. These are icons, not
photographs. The companion stays self-contained and shows no photos.

`node verify-visuals.js` (`npm run verify:visuals`) proves:

- no page capture or embedded raster image exists, and the cards come from the reviewed record;
- every photo's licence, credit, hash, size, binding to current reports and explicit serving;
- photos load only on intent, from this origin;
- X card parity with no X traffic;
- illustration coverage on both pages;
- licence, source, caption and binding tamper cases are refused.

### Coalition campaign

`/game` is an additive thirteen-mission exploration-and-strategy campaign across seven original
procedural districts. It loads the pinned Three.js 0.180.0 WebGPU renderer only after Start, uses
genuine WebGL2 compatibility when needed, and offers the same decision/travel progression without
3D. The actual initialized backend is displayed. No accounts, analytics, audio, pointer lock or
external game assets are required.

The user deferred the unpublished cinematic extension on 23 September 2026. Its full candidate,
policies, tests, six material JPEGs and license were hash-preserved outside serving and mirror
closure before staging this release. The active game is the already-published base feature set,
not a silently enabled or partially tested HD mode. None of the seven parked assets is served.
Historical cinematic failures and later candidate receipts remain part of that preserved record.

`game-policy.json` accounts for the eleven base files and canonical JSON inputs. All base
performance limits remain, including the 6,000 ms cold-mobile startup limit. The only base-runtime
correctness backport awaits the existing graphics module after validated bundle/resume decisions
and checks cancellation before mounting provisional campaign DOM. Failed imports remain errors.
Accessible and read-only entry do not import graphics. `verify-game.js --startup` retains
mixed/invalid/import-failure/cancel-data/cancel-import and late-completion checks; the full default
suite still proves campaign controls, save compatibility, native GPU loss/recovery and cleanup.
`verify-game-performance.js` runs both actual base-GPU profiles and complete lifecycle accounting.
Timing readings can vary with the host. If only the landing-interactive, startup or frame-p95
reading misses its budget, and the nine game runtime files are byte-identical on disk, as served,
in `game-performance-baseline.json` and in the published remote main, the gate exits 70. That is a
named warning that cites the baseline's real pass, never a pass. Real game errors, every byte,
transfer and resource limit, a changed runtime, unexpected readings and a missing or inconsistent
baseline still fail. The baseline records the last real full pass of the current runtime bytes in
a release postflight. Only a real full pass of new runtime bytes may replace it.

Game resources and endings are fictional, not financial advice, a preparedness score or an AGI
assessment. Every forecast has a reviewed connection to an implemented station/task/choice, with
explicit limits on what is not simulated. The original thirteen book entries, source forecasts,
tool assumptions and evidence remain independently inspectable and unchanged.

`build-game.js` derives the book/tool projection and source bindings; `game-map.json` is the
individually reviewed adaptation, not an automatically generated narrative. All live source
details come from canonical `signals.json`, with NEWS, referencePoints, METR and weekly X kept
separate. A gameplay-only mapping gap pauses new campaigns without relaxing any existing evidence
or reference integrity requirement.

The game-owned save is `pap-branch-campaign:v1`. Unsupported/corrupt/quota-denied storage is
explicitly session-only without overwriting the old record. Forecast, book, tool, mapping and
rule identities bind progress; reset never clears the original mission-control/watchlist key.
Root budgets stay unchanged; the exact game files, pinned vendor/license hashes and whole-set
budgets are declared in `game-policy.json`. The previous WebGL-only renderer is not an extra asset.

Use `node build-game.js --write`, then the dynamically derived
`powershell -File .\run-gates.ps1 -IsolatedPreview`. The runner owns and cleans up only its own
loopback process. `-CandidateSurface` explicitly checks that candidate, not production; actual
both-domain surface/runtime checks still follow deployment and the Git mirror rebuild.
Initial campaign publication uses the approved helpers' `-RequireGameReady` switch.
No dependency restoration is needed during ordinary data-only runs.

Three.js and the build parsers parse5/Acorn use MIT licenses; the pinned entities parser dependency
uses BSD-2-Clause. `THREE-LICENSE.txt` preserves Three's complete upstream notice. Build-only parser
packages and their notices are not browser assets.

```powershell
npm install
npm run validate
npm run refresh
npm run verify:matcher
npm run verify:coverage
npm run verify:news
npm run verify:currency
npm run verify:browse
npm run verify:surface
npm run serve
```

Browser discovery is run on demand (and daily), never as part of the build:

```powershell
npm run browse:report                                  # which predictions carry no mapping
npm run browse -- --limit=12 --searches=6              # propose, for review only
```

In a second terminal, against the local server:

```powershell
npm run verify
npm run verify:predictions
npm run verify:reality
npm run verify:author
npm run verify:ui
npm run verify:performance
npm run verify:interlock
```

`npm run verify:currency` exits **70** when the currency layer is entirely demoted. That is
`PASSED BUT INERT`: nothing failed, nothing was verified, publication proceeds, and it must not be
recorded as a verified currency layer. `npm run verify:surface:live` probes the production domains.

## Deploy

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy.ps1
```

There is no build step. Vercel serves the split HTML/CSS/JS shell and the JSON sidecars as static
files. Production is a Vercel **Git-integration** deployment, so the repository mirror is the deploy
surface and the repository copy of `.vercelignore` is the live gate.

### Home page: The Singularity Daily

At the owner's instruction (25 October 2026) peterxing.com opens on **The Singularity Daily**, the
daily three-minute show on the last 24 hours in AI, and the Guide moves to `/guide`. No Guide file
changed; only routing: `middleware.ts` (Vercel Routing Middleware) and `vercel.json`, both mirrored from
`pap-site` like the rest of the deploy config:

| Path | Serves |
| --- | --- |
| `/` on peterxing.com (and www) | The Singularity Daily, rewritten by `middleware.ts` from [peterxing.github.io/singularity-daily](https://peterxing.github.io/singularity-daily/) ([`peterxing/singularity-daily`](https://github.com/peterxing/singularity-daily)); the address stays peterxing.com |
| `/` on post-agi-planning.vercel.app | this site's unchanged `index.html`, as before, so the Guide's live verifiers still open a document-root Guide |
| `/daily`, `/daily/*` | the Daily, proxied by `vercel.json` on both domains (`/daily` is an alias; `/daily/*` carries its files) |
| `/support` | the Daily's supporter page (`support.html` on its GitHub Pages site, built by its `engine\build\support.js` from Transhumanism Australia's Stripe payment links), proxied by `vercel.json` on both domains |
| `/speaking` | Peter's speaking page (`speaking.html` on the Daily's GitHub Pages site, written by hand; its deposit button is the Stripe payment link the Daily's `engine\build\support.js speaking` makes), proxied by `vercel.json` on both domains |
| `/play` | *Singularity: Clash of Futures*, the Daily's own game: a platform fighter crossed with a lane battler and an age-building strategy game, alone, on one screen or online, in which every power rolls one of the Guide's forecasts at its real odds (`play.html` and `daily/play/clash/` on the Daily's GitHub Pages site; since 23 December 2026), proxied by `vercel.json` on both domains. Online matches connect players' browsers directly, introduced by PeerJS's public server; nothing runs here. Not this site's own game at `/game` |
| `/eacc-vs-ea`, `/neural-clash`, `/vector-raid` | the Daily's arcade, three more of Peter's games starring the people who argue over AI's future: *Singularity: e/acc vs EA*, a five-a-side arena battle, *Neural Clash*, a one-on-one fighter, and *Vector Raid*, a side-scrolling shooter for one or two (`eacc-vs-ea.html`, `neural-clash.html` and `vector-raid.html` on the Daily's GitHub Pages site, which frame them from singularity-five.peterxing.chatgpt.site, neural-clash.peterxing.chatgpt.site and vector-raid.peterxing.chatgpt.site, say that they're satire and list the real predictions of the people in them; since 27 December 2026), proxied by `vercel.json` on both domains. Online rooms run on the games' own servers |
| `/lifelong-loop` | *Lifelong Loop*, Peter's free, open-source game about learning in Singapore: cross the island by learning bus, MRT, bike or plane, from preschool to coming back as an adult, and design AI helpers that keep people in charge (`lifelong-loop.html` on the Daily's GitHub Pages site, which frames the browser version from [peterxing.github.io/lifelong-loop](https://peterxing.github.io/lifelong-loop/), from [`peterxing/lifelong-loop`](https://github.com/peterxing/lifelong-loop), and says that its people and stories are made up; since 2 January 2027), proxied by `vercel.json` on both domains |
| `/light-geometry` | Light Geometry, an interactive periodic table of Hopf fields (`light-geometry.html` on the Daily's GitHub Pages site, which frames it from light-geometry.peterxing.chatgpt.site beside the Daily's "Problems solved" section, with the caveat that the preprint it models is unverified; since 13 December 2026), proxied by `vercel.json` on both domains |
| `/chiral-lattice`, `/de-sitter-lab` | the Chiral Lattice Lab and the de Sitter Lab, interactive models of two December 2026 physics papers (`chiral-lattice.html` and `de-sitter-lab.html` on the Daily's GitHub Pages site, which frame them from chiral-lattice.peterxing.chatgpt.site and de-sitter-lab.peterxing.chatgpt.site beside the Daily's "Problems solved" section, with the caveat that neither paper is peer reviewed; since 23 December 2026), proxied by `vercel.json` on both domains |
| `/ruliad-lab` | the Ruliad Lab, a hands-on introduction to Stephen Wolfram's idea of the ruliad (`ruliad-lab.html` on the Daily's GitHub Pages site, which frames it from ruliad-lab.peterxing.chatgpt.site beside the Daily's "Problems solved" section, with the caveat that the essay behind it isn't peer reviewed and the idea isn't an established theory; since 24 December 2026), proxied by `vercel.json` on both domains |
| `/shape-of-now`, `/afterlight` | The Shape of Now, on how two people moving past each other disagree about what's happening now, carried on into a hypothetical multiverse and Stephen Wolfram's ruliad, and Afterlight, a thought experiment in which empty space remembers the order of two flashes of light (`shape-of-now.html` and `afterlight.html` on the Daily's GitHub Pages site, which frame them from the-shape-of-now-multiverse.peterxing.chatgpt.site and afterlight-vacuum.peterxing.chatgpt.site beside the Daily's "Problems solved" section, with the caveats that only the first one's relativity is established physics and that there's no evidence for the second one's effect; since 25 December 2026), proxied by `vercel.json` on both domains |
| `/hypothesis-atlas` | the Hypothesis Atlas, a collection of small untested ideas, each with a model to run beside a rival explanation's and the result that would rule it out (`hypothesis-atlas.html` on the Daily's GitHub Pages site, which frames it from hypothesis-atlas-48.peterxing.chatgpt.site beside the map of all its studies in the Daily's "Problems solved" section, with the caveat that none of it is peer reviewed or tested and every result is simulated; `/hypothesis-atlas#67` opens one study; since 26 December 2026), proxied by `vercel.json` on both domains |
| `/gravity-lab` | the Gravity Lab, an interactive guide to the first of six December 2026 papers on gravitational collapse written by an unreleased OpenAI model, in which waves of gravity run a program that keeps a collapse going with no black hole to hide it (`gravity-lab.html` on the Daily's GitHub Pages site, which frames it from gravity-computer-lab.peterxing.chatgpt.site beside the Daily's "Problems solved" section, with the caveats that the paper isn't peer reviewed and that it doesn't show anyone could build such a computer or read an answer from it; since 1 January 2027), proxied by `vercel.json` on both domains |
| `/2027` | The forecast for 2027, a special from the Daily: a 2:53 film of a weather house with a room for each month, with the forecasts in each room and their marks as they're judged (`2027.html` and `daily/2027/` on the Daily's GitHub Pages site; since 28 December 2026), proxied by `vercel.json` on both domains |
| `/navigate` | *Singularity: Navigate the Future*, Peter's first 3D game, of the nine paths through Sydney (`navigate.html` on the Daily's GitHub Pages site, which frames the game from peterxing-singularity.peterxing.chatgpt.site and links players to the real forecasts; at `/play` from 12 December 2026 and here since 23 December), proxied by `vercel.json` on both domains |
| `/guide` | this site's unchanged `index.html` on both domains. Links into the Guide that point at `/` (the AI timeline's "Back to the field guide", the game's header) land on the Daily on peterxing.com, whose `route.js` forwards them here |

The Daily forwards old links to the Guide's homepage (`/#chapter-3`, `/#event-2027-1`, `/?fd=economic`
and so on) to `/guide`. Its **Predictions vs reality** tracker reads this site's live `predictions.json`
whenever an episode is published and links every forecast back to `/guide#event-…`. Those links are the
show's editorial mapping of its own verified stories; they are separate from, and never feed, the NEWS
evidence channel, `signals.json` or any probability. `verify-deploy-surface.js --live` accepts a 200 root
(or a redirect only to `/daily`), asserts that `/guide` and `/daily` both answer 200, and expects
`middleware.ts`, like `vercel.json`, to be consumed rather than served. The timeline postflight in
`TIMELINE-DAILY-RUN.md` byte-checks the Guide at `/guide` on peterxing.com and at `/` on the Vercel domain,
confirms peterxing.com serves the Daily, and runs the rendered verifiers where the Guide is the document root.
Deleting `middleware.ts` (and its lines in `.vercelignore`, `verify-deploy-surface.js` and `publish-github.ps1`)
restores the Guide at `/`.

## Security

- Credentials are loaded from outside the repository and are never served or committed.
- Raw caches, debug output, logs, `.vercel`, `.pipeline.lock` and `node_modules` are excluded from
  GitHub and refused by `server.js`.
- `server.js` is default-deny and serves only the site, the public JSON sidecars and static assets.

See `REVISE-PREDICTIONS.md` for the forecast revision rules.
