// validate-predictions.js — schema + forecast-coherence checks before predictions.json goes live.
// The hourly workflow calls this after any edit. Exits 0 if valid, 1 with a list of problems.
//   node validate-predictions.js [path]
// Concurrency interlock: claim the tree before reading predictions/signals/approvals/floors.
if (require.main === module) require('./pipeline-lock').guard('validate');

const fs = require('fs');
const path = require('path');
const { validateFamilyCoverage } = require('./evidence-families');
const { MONTH_ESTIMATES, HORIZON_ESTIMATES, PREREQUISITES, bandForYear, horizonBandForYear, precisionForBand } = require('./month-estimates');
const FILE = process.argv[2] || path.join(__dirname, 'predictions.json');
const DOMAINS = ['individual', 'social', 'technology', 'economic', 'geopolitical', 'governance'];
const EPISTEMIC_LABELS = new Set(['conditional', 'speculative']);
const SIMULATOR_ANCHORS = new Map([
  ['agi', 2026],
  ['ungoverned', 2028],
  ['managed', 2029],
  ['default', 2030],
  ['handoff', 2040],
]);

const problems = [];
const eventRows = [];
const monthRows = new Map();
const horizonRows = new Map();
let d;
try { d = JSON.parse(fs.readFileSync(FILE, 'utf8').replace(/^\uFEFF/, '')); }
catch (e) { console.log('FAIL: not valid JSON — ' + e.message); process.exit(1); }

if (!d || !Array.isArray(d.years) || !d.years.length) { console.log('FAIL: missing non-empty "years" array'); process.exit(1); }
if (!d.updated || isNaN(Date.parse(d.updated))) problems.push('"updated" missing or not an ISO date');
if (typeof d.basis !== 'string' || !d.basis.trim()) problems.push('"basis" missing or empty');

const seen = new Set();
const seenSimulatorAnchors = new Map();
let events = 0;
for (const y of d.years) {
  const tag = 'year ' + (y && y.year);
  if (!y || typeof y.year !== 'number') { problems.push(tag + ': year is not a number'); continue; }
  if (y.year < 2026 || y.year > 2040) problems.push(tag + ': dated timeline must stay within 2026–2040');
  if (seen.has(y.year)) problems.push(tag + ': duplicate year'); seen.add(y.year);
  if (typeof y.summary !== 'string' || !y.summary.trim()) problems.push(tag + ': summary missing/empty');
  if (!Array.isArray(y.events) || !y.events.length) { problems.push(tag + ': events missing/empty'); continue; }
  for (let i = 0; i < y.events.length; i++) {
    const e = y.events[i];
    events++;
    if (!e || typeof e.t !== 'string' || !e.t.trim()) problems.push(tag + ': an event has no title (t)');
    if (!e || !DOMAINS.includes(e.d)) problems.push(tag + ': event "' + (e && e.t) + '" has invalid domain d=' + (e && e.d));
    if (e && e.prob != null && (typeof e.prob !== 'number' || e.prob < 0 || e.prob > 100)) problems.push(tag + ': event "' + e.t + '" prob out of 0–100');
    if (e && (e.revisedAt != null || e.changeNote != null)) {
      if (typeof e.revisedAt !== 'string' || isNaN(Date.parse(e.revisedAt))) {
        problems.push(tag + ': event "' + e.t + '" revisedAt must be an ISO date');
      }
      if (typeof e.changeNote !== 'string' || !e.changeNote.trim()) {
        problems.push(tag + ': event "' + e.t + '" changeNote must explain the revision');
      }
      if (!isNaN(Date.parse(e.revisedAt)) && Date.parse(e.revisedAt) > Date.parse(d.updated)) {
        problems.push(tag + ': event "' + e.t + '" revisedAt cannot be newer than predictions.updated');
      }
    }
    if (e && e.simAnchor != null) {
      if (!SIMULATOR_ANCHORS.has(e.simAnchor)) {
        problems.push(tag + ': event "' + e.t + '" has unknown simAnchor=' + e.simAnchor);
      } else if (seenSimulatorAnchors.has(e.simAnchor)) {
        problems.push(tag + ': duplicate simAnchor "' + e.simAnchor + '"');
      } else {
        seenSimulatorAnchors.set(e.simAnchor, y.year);
        if (SIMULATOR_ANCHORS.get(e.simAnchor) !== y.year) {
          problems.push(tag + ': simAnchor "' + e.simAnchor + '" must remain in ' + SIMULATOR_ANCHORS.get(e.simAnchor));
        }
        if (!Number.isFinite(e.prob)) problems.push(tag + ': simAnchor "' + e.simAnchor + '" requires a numeric prob');
      }
    }
    // Additive month estimate. It never replaces or edits `t`, which is the sticky binding
    // key every evidence approval is keyed on, and it may never move `prob`. `mYear` moves the
    // best guess out of the year the forecast is filed under (its id stays the same); the band
    // then follows the year the best guess sits in.
    if (e) {
      const id = `${y.year}-${i}`;
      let effectiveYear = y.year;
      if (e.mYear != null) {
        if (!Number.isInteger(e.mYear) || e.mYear < 2026 || e.mYear > 2040) {
          problems.push(tag + ': event "' + e.t + '" mYear must be an integer year within 2026–2040');
        } else if (e.mYear === y.year) {
          problems.push(tag + ': event "' + e.t + '" mYear repeats the year it is filed under; drop it');
        } else {
          effectiveYear = e.mYear;
        }
        if (e.simAnchor != null) problems.push(tag + ': simAnchor "' + e.simAnchor + '" must keep its date in its own year (no mYear)');
        if (/\b20\d{2}\b/.test(String(e.t || ''))) problems.push(tag + ': event "' + e.t + '" names a year in its wording, so its date cannot leave that year (no mYear)');
      }
      const expectedBand = bandForYear(effectiveYear);
      if (!Number.isInteger(e.m) || e.m < 1 || e.m > 12) {
        problems.push(tag + ': event "' + e.t + '" needs an integer month estimate m in 1–12');
      }
      if (e.mBand !== expectedBand) {
        problems.push(tag + ': event "' + e.t + '" mBand must be ' + expectedBand + ' for ' + effectiveYear + ', not ' + e.mBand);
      }
      if (e.mPrecision !== precisionForBand(expectedBand)) {
        problems.push(tag + ': event "' + e.t + '" mPrecision must be ' + precisionForBand(expectedBand) + ' for a ±' + expectedBand + '-month band');
      }
      if (typeof e.mBasis !== 'string' || e.mBasis.trim().length < 40) {
        problems.push(tag + ': event "' + e.t + '" needs a stated month basis tied to a real pace signal');
      }
      const table = MONTH_ESTIMATES[id];
      if (!table) problems.push(tag + ': event ' + id + ' has no entry in month-estimates.js');
      else if (table.m !== e.m || table.basis !== e.mBasis || (table.y ?? null) !== (e.mYear ?? null)) {
        problems.push(tag + ': event ' + id + ' month data does not match month-estimates.js');
      }
      monthRows.set(id, { year: effectiveYear, month: e.m, band: e.mBand, text: e.t });
    }
    if (e && typeof e.t === 'string' && e.t.trim()) eventRows.push({ id: `${y.year}-${i}`, year: y.year, text: e.t.trim() });
  }
  if (y.match) {
    const m = y.match;
    for (const k of ['phrases', 'strong', 'weak']) if (m[k] != null && !Array.isArray(m[k])) problems.push(tag + ': match.' + k + ' must be an array');
    if (m.search != null && typeof m.search !== 'string') problems.push(tag + ': match.search must be a string');
    if (m.headline != null && typeof m.headline !== 'string') problems.push(tag + ': match.headline must be a string');
  }
}
for (const anchor of SIMULATOR_ANCHORS.keys()) {
  if (!seenSimulatorAnchors.has(anchor)) problems.push('missing required probability-simulator simAnchor "' + anchor + '"');
}

function nonEmptyString(v) {
  return typeof v === 'string' && !!v.trim();
}
function validateStringList(value, tag, field) {
  if (!Array.isArray(value) || value.length < 2 || value.length > 4) {
    problems.push(`${tag}: ${field} must contain 2–4 items`);
    return;
  }
  if (value.some(v => !nonEmptyString(v))) problems.push(`${tag}: ${field} contains an empty/non-string item`);
  if (new Set(value.map(v => String(v).trim().toLowerCase())).size !== value.length) problems.push(`${tag}: ${field} contains duplicates`);
}
function horizonItemText(item) {
  return [item.t, item.caveat, ...(item.dependencies || []), ...(item.indicators || [])].join(' ').toLowerCase();
}

const horizon = d.postSuperintelligence;
if (!horizon || typeof horizon !== 'object' || Array.isArray(horizon)) {
  problems.push('missing "postSuperintelligence" object');
} else {
  if (!nonEmptyString(horizon.title)) problems.push('postSuperintelligence.title missing/empty');
  if (!nonEmptyString(horizon.summary)) problems.push('postSuperintelligence.summary missing/empty');
  const summary = String(horizon.summary || '').toLowerCase();
  if (!/\bconditional best-guess date\b/.test(summary)
      || !/\bconditionalprob\b/.test(summary)
      || !/\baligned superintelligence\b/.test(summary)
      || !/\bnot a probability by 2040\b/.test(summary)
      || !/\bmutually exclusive\b/.test(summary)) {
    problems.push('postSuperintelligence.summary must explain the conditional best-guess date, the conditionalProb meaning and mutually exclusive branches');
  }
  if (!Array.isArray(horizon.items) || !horizon.items.length) {
    problems.push('postSuperintelligence.items missing/empty');
  } else {
    const horizonIds = new Set();
    for (let i = 0; i < horizon.items.length; i++) {
      const item = horizon.items[i];
      const tag = `horizon item ${i}`;
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        problems.push(`${tag}: must be an object`);
        continue;
      }
      if (!nonEmptyString(item.id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id)) problems.push(`${tag}: id must be stable kebab-case`);
      else if (horizonIds.has(item.id)) problems.push(`${tag}: duplicate id "${item.id}"`);
      else horizonIds.add(item.id);
      if (!nonEmptyString(item.t)) problems.push(`${tag}: t missing/empty`);
      if (/\b20(?:2[6-9]|3\d|40)\b/.test(String(item.t || ''))) problems.push(`${tag}: t must remain undated`);
      // Horizon items carry a conditional best-guess date (the owner's instruction of 22 November
      // 2026): a year-level estimate of when the item could arrive if aligned superintelligence and
      // every listed prerequisite arrive first. The date lives in its own fields, never in `t`. Since
      // 9 December 2026 (the owner's instruction) it must fall after 2040: an item whose best guess
      // falls inside 2026–2040 belongs in the dated timeline, with an unconditional prob.
      if (!Number.isInteger(item.mYear) || item.mYear < 2028 || item.mYear > 2100) {
        problems.push(`${tag}: mYear must be the conditional best-guess year (an integer within 2028–2100)`);
      } else if (item.mYear <= 2040) {
        problems.push(`${tag}: ${item.id} is dated ${item.mYear}, inside the 2026–2040 timeline; move it into the dated timeline (year ${item.mYear}) instead of the horizon`);
      } else {
        const expectedBand = horizonBandForYear(item.mYear);
        if (!Number.isInteger(item.m) || item.m < 1 || item.m > 12) problems.push(`${tag}: m must be an integer month in 1–12`);
        if (item.mBand !== expectedBand) problems.push(`${tag}: mBand must be ${expectedBand} for ${item.mYear}, not ${item.mBand}`);
        if (item.mPrecision !== precisionForBand(expectedBand)) problems.push(`${tag}: mPrecision must be ${precisionForBand(expectedBand)}`);
        horizonRows.set(item.id, { year: item.mYear, month: item.m });
      }
      if (typeof item.mBasis !== 'string' || item.mBasis.trim().length < 40) {
        problems.push(`${tag}: mBasis must state the pace evidence and the conditional assumption behind its date`);
      }
      const estimate = HORIZON_ESTIMATES[item.id];
      if (!estimate) problems.push(`${tag}: ${item.id} has no entry in month-estimates.js HORIZON_ESTIMATES`);
      else if (estimate.y !== item.mYear || estimate.m !== item.m || estimate.basis !== item.mBasis) {
        problems.push(`${tag}: ${item.id} date does not match month-estimates.js HORIZON_ESTIMATES`);
      }
      if (!DOMAINS.includes(item.d)) problems.push(`${tag}: invalid domain d=${item.d}`);
      if (!EPISTEMIC_LABELS.has(item.epistemic)) problems.push(`${tag}: epistemic must be conditional or speculative`);
      if (typeof item.conditionalProb !== 'number' || item.conditionalProb < 0 || item.conditionalProb > 100) {
        problems.push(`${tag}: conditionalProb out of 0–100`);
      }
      validateStringList(item.dependencies, tag, 'dependencies');
      validateStringList(item.indicators, tag, 'indicators');
      if (!nonEmptyString(item.caveat)) problems.push(`${tag}: caveat missing/empty`);
      const match = item.match;
      if (!match || typeof match !== 'object' || Array.isArray(match)) {
        problems.push(`${tag}: match object missing`);
      } else {
        if (!nonEmptyString(match.headline)) problems.push(`${tag}: match.headline missing/empty`);
        /* X RETIREMENT 2026-08-13 - INVERTED. This required every horizon matcher to carry a
           `from:peterxing` X search operator, so REMOVING X failed validation: a gate that mandated
           the very thing the site owner asked to be removed. It is inverted rather than deleted, on the
           same template as verify-news-evidence.js: the operator must now be ABSENT, so a reinstatement
           fails here instead of slipping back in. match.search itself survives - it carries the topical
           terms the matcher scores against, which were never X-specific. */
        if (!nonEmptyString(match.search)) {
          problems.push(`${tag}: match.search missing/empty`);
        } else if (/\bfrom:\s*peterxing\b|x\.com|twitter\.com/i.test(match.search)) {
          problems.push(`${tag}: match.search reinstates a retired X search operator`);
        }
        for (const field of ['phrases', 'strong', 'weak']) {
          if (!Array.isArray(match[field]) || match[field].some(v => !nonEmptyString(v))) {
            problems.push(`${tag}: match.${field} must be an array of non-empty strings`);
          }
        }
      }
    }

    /* The families below stay explicitly covered wherever their item sits: in the horizon, or, once
       its best guess falls inside 2026–2040, in the dated timeline (the owner's instruction of
       9 December 2026). A dated event has no caveat or dependency lists, so it must carry the same
       distinctions in its title and month basis, which both sites show. */
    const datedEvents = d.years.flatMap(year => (Array.isArray(year.events) ? year.events : []).filter(Boolean));
    const findItem = rx => {
      const item = horizon.items.find(row => rx.test(String(row && row.id || '')) || rx.test(String(row && row.t || '')));
      if (item) return { text: horizonItemText(item) };
      const event = datedEvents.find(row => rx.test(String(row.t || '')));
      return event ? { text: [event.t, event.mBasis].join(' ').toLowerCase() } : null;
    };
    const implant = findItem(/implantable-neural-symbiosis|implantable neural/i);
    const nonInvasive = findItem(/non-invasive-neural-symbiosis|non-invasive neural/i);
    const uploading = findItem(/whole-brain-emulation|mind uploading/i);
    const dyson = findItem(/proto-dyson|dyson trajectory/i);
    const kardashev = findItem(/kardashev/i);
    const transcension = findItem(/transcension/i);
    const ruliad = findItem(/ruliad/i);
    if (!implant || !/\bbidirectional\b/.test(implant.text) || !/\bsensory restoration\b/.test(implant.text)) {
      problems.push('horizon or dated timeline missing distinct implantable bidirectional/sensory neural-symbiosis coverage');
    }
    if (!nonInvasive
        || !/\b(?:eeg|meg|fnirs)\b/.test(nonInvasive.text)
        || !/\bendovascular bcis are minimally invasive, not non-invasive\b/.test(nonInvasive.text)
        || !/\b(?:semg|muscle).*not bcis\b/.test(nonInvasive.text)) {
      problems.push('horizon or dated timeline missing strict genuinely non-invasive neural-interface distinctions');
    }
    if (!uploading
        || !/\bscanning\b/.test(uploading.text)
        || !/\bbiochemical\b/.test(uploading.text)
        || !/\bfunctional emulation\b/.test(uploading.text)
        || !/\bidentity continuity\b/.test(uploading.text)
        || !/\bchatbot or digital replica\b/.test(uploading.text)) {
      problems.push('horizon missing whole-brain-emulation dependencies and upload/replica/identity distinctions');
    }
    if (!dyson
        || !/\bmining\b/.test(dyson.text)
        || !/\bmanufactur/.test(dyson.text)
        || !/\bsolar\b/.test(dyson.text)
        || !/\bsmall orbital clusters are not a dyson swarm\b/.test(dyson.text)) {
      problems.push('horizon missing the gated orbital-compute-to-proto-Dyson trajectory');
    }
    if (!kardashev
        || !/\borders of magnitude\b/.test(kardashev.text)
        || !/\benergy-use classification\b/.test(kardashev.text)
        || !/\btype i and type ii remain long-horizon\b/.test(kardashev.text)) {
      problems.push('horizon missing measurable, non-achievement Kardashev framing');
    }
    if (!transcension
        || !/\binward\b/.test(transcension.text)
        || !/\bspeculative\b/.test(transcension.text)
        || !/\bno empirical confirmation\b/.test(transcension.text)) {
      problems.push('horizon missing speculative, unconfirmed Transcension framing');
    }
    if (!ruliad
        || !/\btestable\b/.test(ruliad.text)
        || !/\b(?:computational-metaphysics|foundational-physics)\b/.test(ruliad.text)
        || !/\bnot an established physical theory\b/.test(ruliad.text)
        || !/\bnot .*simulation to enter\b/.test(ruliad.text)) {
      problems.push('horizon or dated timeline missing cautious, testability-gated ruliad framing');
    }
  }
}

const expectedEvidenceIds = [
  ...d.years.flatMap(year => Array.isArray(year.events)
    ? year.events.map((_, index) => `${year.year}-${index}`)
    : []),
  ...(horizon && Array.isArray(horizon.items)
    ? horizon.items.filter(item => item && item.id).map(item => `horizon-${item.id}`)
    : []),
];
const familyCoverage = validateFamilyCoverage(expectedEvidenceIds);
if (familyCoverage.missing.length || familyCoverage.extra.length) {
  problems.push(`evidence-family coverage mismatch (missing: ${familyCoverage.missing.join(', ') || 'none'}; extra: ${familyCoverage.extra.join(', ') || 'none'})`);
}

/*
 * Month-estimate coherence. Three separate properties, each a hard failure:
 *
 *  1. Coverage — every dated event carries an estimate and no orphan estimate exists.
 *  2. Monotonic bands — uncertainty may never narrow as the forecast moves further out.
 *     This is what stops a confident-looking month appearing in 2038.
 *  3. Dependency ordering — a milestone defined as following another may never be
 *     scheduled before it. Equality is allowed because two milestones can genuinely land
 *     in the same window; only a strict inversion is incoherent.
 */
for (const id of Object.keys(MONTH_ESTIMATES)) {
  if (!monthRows.has(id)) problems.push(`month-estimates.js has an estimate for ${id}, which is not a dated event`);
}
let previousBand = -Infinity;
let previousYear = -Infinity;
for (const year of d.years.map(y => Number(y.year)).sort((a, b) => a - b)) {
  const band = bandForYear(year);
  if (band < previousBand) {
    problems.push(`month band narrows from ±${previousBand} in ${previousYear} to ±${band} in ${year}; uncertainty must widen with distance`);
  }
  previousBand = band;
  previousYear = year;
}
function monthOrdinal(id) {
  const row = monthRows.get(id);
  return row ? row.year * 12 + row.month : null;
}
for (const edge of PREREQUISITES) {
  const after = monthOrdinal(edge.after);
  const before = monthOrdinal(edge.before);
  if (after == null) { problems.push(`prerequisite edge references unknown event ${edge.after}`); continue; }
  if (before == null) { problems.push(`prerequisite edge references unknown event ${edge.before}`); continue; }
  if (after < before) {
    const a = monthRows.get(edge.after);
    const b = monthRows.get(edge.before);
    problems.push(`${edge.after} (${a.year}-${String(a.month).padStart(2, '0')}) is scheduled before its prerequisite ${edge.before} (${b.year}-${String(b.month).padStart(2, '0')}): ${edge.why}`);
  }
}
/*
 * Horizon dates are conditional on superintelligence, so none may fall before the ungoverned
 * superintelligence anchor, and no orphan horizon estimate may exist.
 */
const ungovernedAnchor = d.years.flatMap(y => (y.events || []).map((e, i) => ({ e, id: `${y.year}-${i}` })))
  .find(row => row.e && row.e.simAnchor === 'ungoverned');
const anchorOrdinal = ungovernedAnchor ? monthOrdinal(ungovernedAnchor.id) : null;
for (const [id, row] of horizonRows) {
  if (anchorOrdinal != null && row.year * 12 + row.month <= anchorOrdinal) {
    problems.push(`horizon-${id} (${row.year}-${String(row.month).padStart(2, '0')}) is dated before the ungoverned superintelligence anchor ${ungovernedAnchor.id}; horizon dates assume superintelligence arrives first`);
  }
}
for (const id of Object.keys(HORIZON_ESTIMATES)) {
  if (!(horizon && Array.isArray(horizon.items) && horizon.items.some(item => item && item.id === id))) {
    problems.push(`month-estimates.js has a horizon estimate for ${id}, which is not a horizon item`);
  }
}

const STOP = new Set(('the a an and or of to in on for with by from at as is are be becomes become into '
  + 'over under this that these those its their our your major leading roughly about around across every '
  + 'first multiple one at least can could may might').split(/\s+/));
function coreTokens(text) {
  return String(text || '').toLowerCase()
    .replace(/\b(?:managed|ungoverned|default|unpaused)\s+branch\b/g, ' ')
    .replace(/\b(?:by|in)\s+20\d{2}\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 3 && !STOP.has(w));
}
function branchOf(text) {
  const s = String(text || '').toLowerCase();
  if (/\bmanaged branch\b/.test(s)) return 'managed';
  if (/\b(?:ungoverned|unpaused|default) branch\b|\babsent (?:a sustained slowdown|intervention)\b/.test(s)) return 'unpaused';
  return 'unspecified';
}
function milestoneLevel(text) {
  const s = String(text || '').toLowerCase();
  const vals = [...s.matchAll(/\b(\d{1,3})\s*%/g)].map(m => Number(m[1]));
  if (/\b(?:essentially all|nearly all|almost all)\b/.test(s)) vals.push(99);
  if (/\bmajority\b|\bmore .* than humans\b|\bat least half\b/.test(s)) vals.push(51);
  if (/\bhalf\b/.test(s)) vals.push(50);
  if (/\bone third\b/.test(s)) vals.push(33);
  if (/\bone quarter\b/.test(s)) vals.push(25);
  if (/\bone tenth\b/.test(s)) vals.push(10);
  return vals.length ? Math.max(...vals) : null;
}

// Exact semantic duplicates remain errors even when punctuation, a branch prefix, or a year differs.
const signatures = new Map();
for (const row of eventRows) {
  const sig = coreTokens(row.text).join(' ');
  const prior = signatures.get(sig);
  if (sig && prior) problems.push(`duplicate prediction: ${prior.id} and ${row.id} reduce to "${sig}"`);
  else if (sig) signatures.set(sig, row);
}

// Highly overlapping later events must advance a measurable threshold or state a different branch.
for (let i = 0; i < eventRows.length; i++) {
  const a = eventRows[i]; const as = new Set(coreTokens(a.text));
  for (let j = i + 1; j < eventRows.length; j++) {
    const b = eventRows[j]; const bs = new Set(coreTokens(b.text));
    if (!as.size || !bs.size) continue;
    const shared = [...as].filter(w => bs.has(w)).length;
    const containment = shared / Math.min(as.size, bs.size);
    const jaccard = shared / new Set([...as, ...bs]).size;
    if (containment < 0.86 && jaccard < 0.72) continue;
    const aLevel = milestoneLevel(a.text); const bLevel = milestoneLevel(b.text);
    const advances = aLevel != null && bLevel != null && bLevel > aLevel;
    const branchesDiffer = branchOf(a.text) !== branchOf(b.text)
      && branchOf(a.text) !== 'unspecified' && branchOf(b.text) !== 'unspecified';
    if (!advances && !branchesDiffer) {
      problems.push(`redundant/near-duplicate predictions: ${a.id} and ${b.id} (containment ${containment.toFixed(2)}, Jaccard ${jaccard.toFixed(2)})`);
    }
  }
}

// Known high-impact milestones are easy to restate with different words, so guard their semantic families.
const duplicateFamilies = [
  {
    name: 'trillion-dollar AI valuation',
    test: s => /\b(?:trillion dollar.*valuation|valuation.*trillion dollar|1t valuation)\b/.test(s),
  },
  {
    name: '10x scientific-progress acceleration',
    test: s => /\baccelerat\w* scientific progress\b/.test(s) && /\b10x\b/.test(s),
  },
  {
    name: 'fully automated frontier AI R&D endpoint',
    test: s => /\bai fully automat\w* frontier ai r d\b/.test(s) || /\bai r d is fully automated\b/.test(s),
  },
];
for (const family of duplicateFamilies) {
  const hits = eventRows.filter(r => family.test(r.text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ')));
  if (hits.length > 1) problems.push(`duplicate milestone family "${family.name}": ${hits.map(h => h.id).join(', ')}`);
}

// Once the timeline itself predicts full AI-R&D automation, conventional career-reskilling milestones
// are no longer coherent. Later work predictions must describe transition, ownership, or post-work life.
const automationYears = eventRows
  .filter(r => duplicateFamilies[2].test(r.text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ')))
  .map(r => r.year);
if (automationYears.length) {
  const pivot = Math.min(...automationYears);
  for (const row of eventRows) {
    const s = row.text.toLowerCase();
    const conventionalCareer = /\b(?:career|careers|reskill|reskilling|job tenure|employability)\b/.test(s);
    const postWork = /\b(?:post work|life after work|rather than employability|meaning|ownership)\b/.test(s);
    if (row.year >= pivot && conventionalCareer && !postWork) {
      problems.push(`chronologically inconsistent after ${pivot} full AI-R&D automation: ${row.id} "${row.text}"`);
    }
  }
}

// A later top-expert milestone after Peter's ungoverned ASI window must identify its alternate branch.
const ungovernedAsi = eventRows.find(r => /\bsuperintelligence emerges\b/i.test(r.text) && /\bungoverned\b/i.test(r.text));
if (ungovernedAsi) {
  for (const row of eventRows) {
    const normalized = row.text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ');
    if (row.year <= ungovernedAsi.year || !/\b(?:top expert|top human expert)\b/.test(normalized)) continue;
    if (branchOf(row.text) === 'unspecified') {
      problems.push(`post-ASI top-expert milestone lacks an explicit alternate branch: ${row.id} "${row.text}"`);
    }
  }
}

const horizonCount = Array.isArray(horizon && horizon.items) ? horizon.items.length : 0;
console.log(`predictions.json: ${d.years.length} years, ${events} events, ${horizonCount} horizon items, updated ${d.updated}`);
if (problems.length) { console.log('FAIL (' + problems.length + ' problem(s)):'); problems.forEach(p => console.log('  - ' + p)); process.exit(1); }
console.log('RESULT: PASS — predictions.json is well-formed, non-duplicative, and chronologically coherent.');
