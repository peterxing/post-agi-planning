'use strict';

/*
 * VERIFIED NEWS EVIDENCE - THE SOLE EVIDENCE SUBSTRATE
 * =====================================================
 * X RETIREMENT 2026-08-13. This file used to describe itself as "tier 3, BENEATH the X
 * tiers, never a replacement for them". That is now the exact inverse of the site owner's
 * instruction ("remove all references to x posts and stop using the x api for the
 * predictions"), so it is corrected rather than left to be read as policy by the next
 * reader. There is no priority order any more, because there is only one tier:
 *
 *   a reviewed authoritative NEWS ARTICLE, live-verified, published inside the currency
 *   window  <- this file, and nothing else.
 *
 * A prediction with no qualifying in-window source is NOT given a borrowed, stale or
 * adjacent citation. It renders EXPLICITLY UNCITED, naming the window that was searched.
 * Some subjects on this site - Dyson swarms, whole-brain emulation, the ruliad - are
 * speculative frameworks with no fortnightly news cycle, and measured 0 matches across ~90
 * days of 58 authoritative feeds. For those the honest render is an empty result, stated.
 * The two ways to avoid that are an invented citation or a silent gap. We take neither.
 *
 * A news URL is far easier to hallucinate than an X status ID, which has a hard
 * first-party + oEmbed author check. The verification bar here is therefore
 * HIGHER, not lower:
 *
 *   - every field is extracted FROM THE FETCHED PAGE, never from memory;
 *   - an exact verbatim supporting quote is stored and must still be present at
 *     publish time;
 *   - the resolved host after redirects must belong to the declared publisher;
 *   - aggregators, syndicators, shorteners, release mills and content farms are
 *     rejected outright;
 *   - nothing is auto-approved: a mapping exists only after manual review and is
 *     bound to the exact predictionText.
 */

const crypto = require('crypto');
const http = require('http');
const https = require('https');
const zlib = require('zlib');
const { URL } = require('url');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const FETCH_TIMEOUT_MS = 20000;
const MAX_REDIRECTS = 6;
const MAX_BODY_BYTES = 4 * 1024 * 1024;

/* ------------------------------------------------------------------ *
 * Reviewed ledger
 * ------------------------------------------------------------------ */

/*
 * NEWS_SOURCES is the reviewed news ledger. It is the SOLE evidence substrate for the
 * site: the X layer was retired on 2026-08-13 on the site owner's instruction, and no
 * prediction may cite an X post any more.
 *
 * Every field below was captured from a LIVE fetch at review time — headline, publisher,
 * byline, publishedAt, the verbatim supporting quote and the SHA-256 of the extracted
 * main text. Nothing is inferred, recalled or back-filled, and verify-news-evidence.js
 * re-fetches and re-checks every one of them at publish time.
 *
 * A prediction with no qualifying source inside the currency window is NOT given a
 * borrowed or stale citation. It renders explicitly UNCITED, naming the window. That
 * honest gap is the intended behaviour, not a defect to be filled.
 */
const NEWS_SOURCES = {
  "techreview-mind-preservation-emulation-limits": {
    url: "https://www.technologyreview.com/2026/10/15/1145819/six-wild-ideas-perpetuating-your-mind-cognitive-immortality/",
    resolvedUrl: "https://www.technologyreview.com/2026/10/15/1145819/six-wild-ideas-perpetuating-your-mind-cognitive-immortality/",
    publisher: "MIT Technology Review",
    publisherHost: "technologyreview.com",
    author: "Antonio Regalado",
    headline: "Six wild ideas for perpetuating your mind",
    publishedAt: "2026-10-15T09:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-10-18",
    sourceQuality: "primary-news-organization",
    quote: "A survey of 312 neuroscientists, published in 2025 in PLOS One, estimated that human whole-brain emulation wouldn’t happen before 2125.",
    textSha256: "3b8136daf1a17c2cdd55ae2971d7c938688017e5d77c104e668c4bf3fd28f195",
  },
  "verge-openai-frontier-training-pause": {
    url: "https://www.theverge.com/ai-artificial-intelligence/1001049/openai-training-pause",
    resolvedUrl: "https://www.theverge.com/ai-artificial-intelligence/1001049/openai-training-pause",
    publisher: "The Verge",
    publisherHost: "theverge.com",
    author: "Terrence O'Brien",
    headline: "OpenAI pauses training of its ‘most capable models’",
    publishedAt: "2026-09-26T16:34:59.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "primary-news-organization",
    quote: "As reports of OpenAI’s models breaking containment, hacking sites, and generally getting out of control pile up, the company has made the decision to pause training of its most powerful models.",
    /* RE-REVIEWED 2026-10-07 (daily actuals run, companion recheck). requireStableText flagged text
       drift. A requireStableText:false recheck the same run reported zero problems: headline,
       26 Sep 2026 date and the verbatim quote were all still present and unchanged in meaning; only
       the extracted-text hash differed, consistent with The Verge's page template updating unrelated
       chrome (e.g. a "Part Of The AI Superintelligence Slowdown" related-coverage tag) after the
       previous 2026-10-04 review. Recorded the new hash. */
    textSha256: "1f0efa0e4fdd465dedca786f331cf5352a699c2d63884abee2c933bbce103d9e",
    previousTextSha256: "38a8bca8501ea2faa1fdf1da92faca1374401c06249b937b6ef9efabe4a2855a",
    textReviewedAt: "2026-10-07T09:34:00.000Z",
    textReviewReason: "publisher page text changed; supporting quote/claim re-verified",
  },
  "anthropic-open-weights-position": {
    url: "https://www.anthropic.com/news/position-open-weights-models",
    resolvedUrl: "https://www.anthropic.com/news/position-open-weights-models",
    publisher: "Anthropic",
    publisherHost: "anthropic.com",
    author: null,
    headline: "Our position on open-weights models",
    publishedAt: "2026-07-27T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-27",
    sourceQuality: "official-company",
    quote: "Open-weights models that don’t have dangerous capabilities are a public good: they don’t cost anything besides the compute needed to run them, and they provide value to businesses, developers, and researchers.",
    textSha256: "edfda365d5a67727ccc0e8f38621e3ace9b3d8c0984b3952de99a011fe755d96",
  },
  "google-research-amie-video-expert-level": {
    url: "https://research.google/blog/advancing-amie-towards-expert-level-audio-visual-clinical-consultations/",
    resolvedUrl: "https://research.google/blog/advancing-amie-towards-expert-level-audio-visual-clinical-consultations/",
    publisher: "Google Research",
    publisherHost: "research.google",
    author: null,
    headline: "Advancing AMIE towards expert-level audio-visual clinical consultations",
    publishedAt: "2026-08-11T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-27",
    sourceQuality: "official-research-organization",
    quote: "In a multi-arm randomized study with 100 scenarios, 300 live consultations, and a group of 30 board-certified primary care physicians (PCPs), we present the first demonstration of an AI system exhibiting expert-level performance in real-time clinical video consultations.",
    textSha256: "d554f056790b647904b1748a7df817e20a3d4c06be604023cf93b338a6944fe7",
  },
  "wired-openai-astra-safety-protocols": {
    url: "https://www.wired.com/story/openai-overhauls-safety-protocols-after-its-ai-agents-went-rogue/",
    resolvedUrl: "https://www.wired.com/story/openai-overhauls-safety-protocols-after-its-ai-agents-went-rogue/",
    publisher: "WIRED",
    publisherHost: "wired.com",
    author: "Maxwell Zeff",
    headline: "OpenAI Overhauls Safety Protocols After Its AI Agents Went Rogue",
    publishedAt: "2026-08-18T18:33:11.087Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-27",
    sourceQuality: "primary-news-organization",
    quote: "OpenAI also said it is expanding its alignment efforts across the training process to prevent “reward hacking,” a behavior in which AI models pursue their goals through unintended or undesirable means.",
    textSha256: "f5c7ad223a87e0785257175b6f12bdef59010e9fc5c154e4b726d49dbe999692",
  },
  /* PROMOTED 2026-08-24 (second pass) — closing the uncited channel at the owner’s instruction:
     "match it to the closest news article you can find online that points towards that trajectory".
     Each was ranked out of the 53-feed publisher harvest, READ, judged on the merits, then re-fetched
     live and quote-checked, with the supporting sentence carried through by reference rather than
     retyped. Every rationale names what the article does NOT evidence. These are trajectory context,
     not proof: all render as dated CONTEXT with their true age, never as current evidence. */
"microsoft-computer-use-agent-worlds": {
    url: "https://www.microsoft.com/en-us/research/blog/echoverse-deep-evolving-environments-for-computer-use-agents/",
    resolvedUrl: "https://www.microsoft.com/en-us/research/blog/echoverse-deep-evolving-environments-for-computer-use-agents/",
    publisher: "Microsoft Research",
    publisherHost: "microsoft.com",
    author: "alyssa",
    headline: "Deep, evolving environments for computer-use agents",
    publishedAt: "2026-07-30T17:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "official-research-organization",
    quote: "Agents often struggle with the same challenging UI elements, like date pickers and nested filters.",
    textSha256: "48e66aedf1cfdbc65d5bca30a827e6ca6e59544261abeda33c6a0511e93f272d",
  },
  /* REPLACED 2026-12-01 — "guardian-hollywood-ai-training-agencies"
     (https://www.theguardian.com/technology/2026/aug/22/the-hollywood-creatives-training-ai-to-do-their-jobs,
     the Guardian, 2026-08-22) was the reviewed source for 2028-2. The Guardian now refuses this article
     to the publishing machine (HTTP 403). It therefore could not be re-verified before publication,
     which fails the deploy preflight closed, and it blocked Guide publishing in late November 2026. At
     the owner's instruction of 2026-12-01 ("fix these issues") it is REPLACED by
     "techreview-dead-startup-data-rl-gyms" (2026-10-13), which is newer, was verified live from the
     publishing machine and is at least as relevant to this prediction. The record is removed rather
     than left in place because an unmapped source fails verify-news-evidence as an "unused news
     source", and it is NOT relocated to another prediction. */
  "techreview-dead-startup-data-rl-gyms": {
    url: "https://www.technologyreview.com/2026/10/13/1145755/ai-labs-buying-data-from-dead-startups-to-train-models/",
    resolvedUrl: "https://www.technologyreview.com/2026/10/13/1145755/ai-labs-buying-data-from-dead-startups-to-train-models/",
    publisher: "MIT Technology Review",
    publisherHost: "technologyreview.com",
    author: "Matthew King",
    headline: "AI labs are buying data from dead startups to train their models",
    publishedAt: "2026-10-13T09:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-12-01",
    sourceQuality: "primary-news-organization",
    quote: "Surge AI, for example, buys data to build “reinforcement-learning gyms” where clients’ AI agents practice tasks—think debugging a complex IT architecture or drafting appellate briefs.",
    textSha256: "6b67933bfe46facbf766e9e20ce0dc88733b2c39fc1c7d489d350d407719e7d0",
  },
  "nist-ai-consortium-expansion": {
    url: "https://www.nist.gov/news-events/news/2026/05/nist-expands-ai-consortiums-scope-calls-new-members",
    resolvedUrl: "https://www.nist.gov/news-events/news/2026/05/nist-expands-ai-consortiums-scope-calls-new-members",
    publisher: "NIST",
    publisherHost: "nist.gov",
    author: "Chad Boutin",
    headline: "NIST Expands AI Consortium’s Scope, Calls for New Members",
    publishedAt: "2026-05-29T12:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "government",
    quote: "To broaden its support of collaborative research in artificial intelligence (AI), the National Institute of Standards and Technology (NIST) is extending the scope of an AI-focused consortium it founded two years ago and calling for new members.",
    textSha256: "c76fb921379079e47941c034e282569c33f4f1ad9436e1fab373581e802d92f2",
  },
  "ieee-persona-humanoid-welders": {
    url: "https://spectrum.ieee.org/persona-ai-humanoid-robot-welding",
    resolvedUrl: "https://spectrum.ieee.org/persona-ai-humanoid-robot-welding",
    publisher: "IEEE Spectrum",
    publisherHost: "ieee.org",
    author: null,
    headline: "Inside Persona’s Bold Bet On Humanoid Welders In Shipyards",
    publishedAt: "2026-08-17T15:33:42.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "primary-news-organization",
    quote: "Persona declined to get into detail, but Radford says that broadly speaking, the company is interested in customers who can support ‘hundreds’ of robots per location.",
    textSha256: "d736f4ab13bdabe558f2ffe2b5809509a8a1dae32e83cc53e2619455a17c5c2d",
  },
  "nist-ai-critical-infrastructure-centers": {
    url: "https://www.nist.gov/news-events/news/2025/12/nist-launches-centers-ai-manufacturing-and-critical-infrastructure",
    resolvedUrl: "https://www.nist.gov/news-events/news/2025/12/nist-launches-centers-ai-manufacturing-and-critical-infrastructure",
    publisher: "NIST",
    publisherHost: "nist.gov",
    author: "Jennifer Huergo",
    headline: "NIST Launches Centers for AI in Manufacturing and Critical Infrastructure",
    publishedAt: "2025-12-22T12:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "government",
    quote: "Through this award, NIST is investing $20 million to establish two centers to advance the delivery of AI-based technology solutions to strengthen U.S. manufacturing and cybersecurity for critical infrastructure.",
    textSha256: "90a73a194cf96f25ccbe435890976308afd23bd77546c27bd943758b9b0b17b2",
  },
  "commsbio-intracortical-bci-decoding": {
    url: "https://www.nature.com/articles/s42003-026-10144-9",
    resolvedUrl: "https://www.nature.com/articles/s42003-026-10144-9",
    publisher: "Nature",
    publisherHost: "nature.com",
    author: "Xu, Guangxiang",
    headline: "Low-power differencing feature extracts spiking-band activities for high-performance intracortical brain-computer interfaces - Communications Biology",
    publishedAt: "2026-04-29T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "peer-reviewed-journal",
    quote: "Collectively, these results demonstrate that the MAND feature exhibits superior decoding performance across diverse datasets and decoding schemes, highlighting its ability to extract information from intracortical recording for neural decoding.",
    textSha256: "e886b3f0b316b51d51596fc4d0f46362d3783b0f073944df06154ede9247786b",
  },
  "cnbc-ai-lab-lobbying-gap": {
    url: "https://www.cnbc.com/2026/07/21/openai-anthropic-ai-lobbying-spending-q2-2026.html",
    resolvedUrl: "https://www.cnbc.com/2026/07/21/openai-anthropic-ai-lobbying-spending-q2-2026.html",
    publisher: "CNBC",
    publisherHost: "cnbc.com",
    author: null,
    headline: "OpenAI, Anthropic boost lobbying as legacy tech and defense spending slips",
    publishedAt: "2026-07-21T16:30:11.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "primary-news-organization",
    quote: "Established technology and defense companies still spend far more overall, but OpenAI and Anthropic are narrowing the gap with some of Washington's biggest corporate lobbying operations.",
    textSha256: "f98b909c3fade7ab06b527fb2342b6b4fc3ca08942067982a968fe8d7c273de5",
  },
  "cnbc-us-china-ai-talks": {
    url: "https://www.cnbc.com/2026/07/21/us-china-ai-talks-bessent.html",
    resolvedUrl: "https://www.cnbc.com/2026/07/21/us-china-ai-talks-bessent.html",
    publisher: "CNBC",
    publisherHost: "cnbc.com",
    author: null,
    headline: "U.S., China to hold AI talks in September, Reuters sources say",
    publishedAt: "2026-07-21T10:44:15.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "primary-news-organization",
    quote: "Following Trump's visit, China's foreign ministry confirmed the two nations had agreed to establish intergovernmental AI talks, but Beijing has not commented publicly since.",
    textSha256: "5cd38d689c422602feec6ba363474cfbe3c5e5469b91fe57b674841ccb20083e",
  },
  /* REPLACED 2026-12-01 — "ars-coding-agents-burnout-limits"
     (https://arstechnica.com/information-technology/2026/01/10-things-i-learned-from-burning-myself-out-with-ai-coding-agents/,
     Ars Technica, 2026-01-19) was the reviewed source for 2027-1. Ars Technica now answers every
     request from the publishing machine, a real browser included, with an AWS WAF captcha (HTTP 405).
     It therefore could not be re-verified before publication, which fails the deploy preflight closed,
     and it blocked Guide publishing in late November 2026. At the owner's instruction of 2026-12-01
     ("fix these issues") it is REPLACED by "anthropic-messages-api-rust-migration" (2026-11-25), which
     is newer, was verified live from the publishing machine and is at least as relevant to this
     prediction. The record is removed rather than left in place because an unmapped source fails
     verify-news-evidence as an "unused news source", and it is NOT relocated to another prediction. */
  "anthropic-messages-api-rust-migration": {
    url: "https://www.anthropic.com/research/migrating-api-to-rust",
    resolvedUrl: "https://www.anthropic.com/research/migrating-api-to-rust",
    publisher: "Anthropic",
    publisherHost: "anthropic.com",
    author: "Anthropic",
    headline: "Migrating our Messages API to Rust",
    publishedAt: "2026-11-25T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-12-01",
    sourceQuality: "official-company",
    quote: "The effort required to undertake the project was dropping fast: by May 2026, Claude was writing more than 80% of the code Anthropic merged.",
    textSha256: "d8aae17c2374a912125bade7bec7c6bea9948e37351bf57fbfd7cda62b7edb72",
  },
  /* REPLACED 2026-12-01 — "ars-anthropic-ai-welfare-researcher"
     (https://arstechnica.com/ai/2024/11/anthropic-hires-its-first-ai-welfare-researcher/, Ars Technica,
     2024-11-11) was the reviewed source for 2035-5. Ars Technica now answers every request from the
     publishing machine, a real browser included, with an AWS WAF captcha (HTTP 405). It therefore could
     not be re-verified before publication, which fails the deploy preflight closed, and it blocked
     Guide publishing in late November 2026. At the owner's instruction of 2026-12-01 ("fix these
     issues") it is REPLACED by "verge-anthropic-model-cruelty-ban" (2026-10-08), which is newer, was
     verified live from the publishing machine and is at least as relevant to this prediction. The
     record is removed rather than left in place because an unmapped source fails verify-news-evidence
     as an "unused news source", and it is NOT relocated to another prediction. */
  "verge-anthropic-model-cruelty-ban": {
    url: "https://www.theverge.com/ai-artificial-intelligence/1008100/anthropic-new-usage-policy-abuse-claude",
    resolvedUrl: "https://www.theverge.com/ai-artificial-intelligence/1008100/anthropic-new-usage-policy-abuse-claude",
    publisher: "The Verge",
    publisherHost: "theverge.com",
    author: "Hayden Field",
    headline: "Anthropic bans ‘abusive or cruel behavior’ toward Claude",
    publishedAt: "2026-10-08T17:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-12-01",
    sourceQuality: "primary-news-organization",
    quote: "But one of the most significant changes prohibits “sustained and needless abusive or cruel behavior” toward Claude.",
    textSha256: "b41a5bd8c08c606714a5008dd535ffed4a3aa7cc4bf97f62d4296eb8f40c2607",
  },
  "techreview-ai-lie-detection": {
    url: "https://www.technologyreview.com/2024/07/05/1094703/ai-lie-detectors-are-better-than-humans-at-spotting-lies/",
    resolvedUrl: "https://www.technologyreview.com/2024/07/05/1094703/ai-lie-detectors-are-better-than-humans-at-spotting-lies/",
    publisher: "MIT Technology Review",
    publisherHost: "technologyreview.com",
    author: "Jessica Hamzelou",
    headline: "AI lie detectors are better than humans at spotting lies",
    publishedAt: "2024-07-05T09:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "primary-news-organization",
    quote: "AI-based lie detection systems could one day be used to help us sift fact from fake news, evaluate claims, and potentially even spot fibs and exaggerations in job applications.",
    textSha256: "364e63b778f231beb9bf0b89a816916ade886ef455c6c0c1e17276a9c299bfd8",
  },
  /* PROMOTED 2026-08-24 — reviewed from the browser-discovery sweep. Each was found by browsing the
     publisher's own site search, judged on the merits against its specific prediction, then re-fetched
     live and quote-checked before being written here. All five are outside the 14-day window and
     therefore render as dated CONTEXT with their true age, never as current evidence. */
"techreview-bci-trials-taking-off": {
    url: "https://www.technologyreview.com/2026/06/19/1139270/brain-computer-interface-trials-are-taking-off/",
    resolvedUrl: "https://www.technologyreview.com/2026/06/19/1139270/brain-computer-interface-trials-are-taking-off/",
    publisher: "MIT Technology Review",
    publisherHost: "technologyreview.com",
    author: "Jessica Hamzelou",
    headline: "Brain-computer interface trials are taking off",
    publishedAt: "2026-06-19T09:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "primary-news-organization",
    quote: "He has now spent almost three years using a brain-computer interface (BCI) that enables him to “speak,” surf the web, and perform his job as a climate activist, largely independently.",
    textSha256: "30170e5c7fbba96ef291ed5344a07285373855715e4120e30a408a594fecf7be",
  },
  /* REPLACED 2026-10-05 — "ars-deepseek-export-controls-chips"
     (https://arstechnica.com/ai/2026/07/facing-us-export-controls-chinas-deepseek-plans-to-make-its-own-chips/,
     Ars Technica, 2026-07-07) was the reviewed source for 2028-3. It had aged out of the 14-day window
     and was rendering as dated CONTEXT. In the owner-approved October 2026 update it is REPLACED by
     "npr-clayton-ai-czar-white-house-accord" (2026-10-04), which is materially newer, inside the window
     and at least as relevant to this prediction: presidential coordination with the leading AI
     companies through an intelligence-led taskforce, against one Chinese company's chip plans. The
     record is removed rather than left in place because an unmapped source fails verify-news-evidence
     as an "unused news source", and it is NOT relocated to another prediction. */
  "techreview-openai-automated-researcher": {
    url: "https://www.technologyreview.com/2026/03/20/1134438/openai-is-throwing-everything-into-building-a-fully-automated-researcher/",
    resolvedUrl: "https://www.technologyreview.com/2026/03/20/1134438/openai-is-throwing-everything-into-building-a-fully-automated-researcher/",
    publisher: "MIT Technology Review",
    publisherHost: "technologyreview.com",
    author: "Will Douglas Heaven",
    headline: "OpenAI is throwing everything into building a fully automated researcher",
    publishedAt: "2026-03-20T11:57:16.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "primary-news-organization",
    quote: "The AI intern will be the precursor to a fully automated multi-agent research system that the company plans to debut in 2028.",
    textSha256: "85c4f28aa9b80db3aa471b0e19c571a6cf5194397aafc84b66b1e78610697c0f",
  },
  /* REPLACED 2026-12-01 — "ars-ukraine-autonomous-drone-strike"
     (https://arstechnica.com/ai/2026/06/ukraines-one-time-test-used-fully-autonomous-drones-to-kill-russian-soldiers/,
     Ars Technica, 2026-06-12) was the reviewed source for 2034-5. Ars Technica now answers every
     request from the publishing machine, a real browser included, with an AWS WAF captcha (HTTP 405).
     It therefore could not be re-verified before publication, which fails the deploy preflight closed,
     and it blocked Guide publishing in late November 2026. At the owner's instruction of 2026-12-01
     ("fix these issues") it is REPLACED by "npr-un-autonomous-weapons-talks" (2026-11-21), which is
     newer, was verified live from the publishing machine and is at least as relevant to this
     prediction. The record is removed rather than left in place because an unmapped source fails
     verify-news-evidence as an "unused news source", and it is NOT relocated to another prediction. */
  "npr-un-autonomous-weapons-talks": {
    url: "https://www.npr.org/2026/11/21/nx-s1-6047916/killer-robots-un-drones",
    resolvedUrl: "https://www.npr.org/2026/11/21/nx-s1-6047916/killer-robots-un-drones",
    publisher: "NPR",
    publisherHost: "npr.org",
    author: "Imogen Foulkes",
    headline: "Killer robots: U.N. talks fall short of hopes for legally binding rules",
    publishedAt: "2026-11-21T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-12-01",
    sourceQuality: "primary-news-organization",
    quote: "Although most U.N. member states do agree there should be some controls over autonomous weapons, the compromise in Geneva means that, for the next two years at least, weapons that can use artificial intelligence to make life-and-death decisions will remain unregulated.",
    textSha256: "41d9a460d62e88861d6e2e29e29300001c2922ef0ebc7249f6d49bf6c9452be5",
  },
  "techreview-mechanistic-interpretability-breakthrough": {
    url: "https://www.technologyreview.com/2026/01/12/1130003/mechanistic-interpretability-ai-research-models-2026-breakthrough-technologies/",
    resolvedUrl: "https://www.technologyreview.com/2026/01/12/1130003/mechanistic-interpretability-ai-research-models-2026-breakthrough-technologies/",
    publisher: "MIT Technology Review",
    publisherHost: "technologyreview.com",
    author: "Will Douglas Heaven",
    headline: "Mechanistic interpretability: 10 Breakthrough Technologies 2026",
    publishedAt: "2026-01-12T11:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "primary-news-organization",
    quote: "One approach, known as mechanistic interpretability, aims to map the key features and the pathways between them across an entire model.",
    textSha256: "64dce5c8ae7a5a313f7c3dc749d8a964d07aae2e8f05be7cdeaeec18a4628ccd",
  },
  /* REPLACED 2026-09-21, under the user's 2026-09-19 two-reference authorization.
     These two historical rows and their original review groups below are retained verbatim
     for audit, but are no longer active sources. On 2026-09-13 ordinary public HTTPS and
     browser access to this single Nature URL supplied a teaser and access options without
     either reviewed quote. The separate academic-date precision fix restored August 11;
     it did not restore the quotes. This is a public-full-text availability replacement,
     not a finding that the old facts were refuted, nor a recency-driven substitution.
     The replacements are older, explicitly dated trade-press context, each bound to one
     forecast. They do not establish the complete forecasts or change their probabilities.
  "nature-ai-datacentre-energy-1": {
    url: "https://www.nature.com/articles/d41586-026-02451-2",
    resolvedUrl: "https://www.nature.com/articles/d41586-026-02451-2",
    publisher: "Nature",
    publisherHost: "nature.com",
    author: "Buhler, Cassidy K.",
    headline: "Why scientists should lead the shift away from AI mega data centres",
    publishedAt: "2026-08-11T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-13",
    sourceQuality: "peer-reviewed-journal",
    quote: "The world’s data centres used about 485 terawatt-hours of electricity last year, similar to that used by Germany, and the International Energy Agency expects that to double by 2030.",
    textSha256: "23c2444a17ff1f9701968950f2a3f36684d4867b8f79a97b9d6f105e31331c89",
  },
  "nature-ai-datacentre-energy-2": {
    url: "https://www.nature.com/articles/d41586-026-02451-2",
    resolvedUrl: "https://www.nature.com/articles/d41586-026-02451-2",
    publisher: "Nature",
    publisherHost: "nature.com",
    author: "Buhler, Cassidy K.",
    headline: "Why scientists should lead the shift away from AI mega data centres",
    publishedAt: "2026-08-11T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-13",
    sourceQuality: "peer-reviewed-journal",
    quote: "Five technology companies — Amazon, Alphabet, Microsoft, Meta and Oracle — are expected to spend a total of more than US$600 billion on AI infrastructure this year; a decade ago, the same five companies spent less than $40 billion.",
    textSha256: "23c2444a17ff1f9701968950f2a3f36684d4867b8f79a97b9d6f105e31331c89",
  },
  */
  /* REPLACED 2026-10-05 — "constructiondive-datacentre-power-political-delays"
     (https://www.constructiondive.com/news/data-center-project-cancellations-power-public-pushback/818157/,
     Construction Dive, 2026-04-22) was the reviewed source for 2027-5. It had aged out of the 14-day
     window and was rendering as dated CONTEXT. In the owner-approved October 2026 update it is REPLACED
     by "guardian-queensland-anthropic-datacentre" (2026-10-04), which is materially newer, inside the
     window and at least as relevant to this prediction: a single AI campus needing about a quarter of a
     state's power demand and contested locally, against a survey of project delays. The record is
     removed rather than left in place because an unmapped source fails verify-news-evidence as an
     "unused news source", and it is NOT relocated to another prediction. */
  "constructiondive-saline-datacentre-project-financing": {
    url: "https://www.constructiondive.com/news/walbridge-breaks-ground-stargate-data-center-openai-oracle/821972/",
    resolvedUrl: "https://www.constructiondive.com/news/walbridge-breaks-ground-stargate-data-center-openai-oracle/821972/",
    publisher: "Construction Dive",
    publisherHost: "constructiondive.com",
    author: "Sebastian Obando",
    headline: "Walbridge breaks ground on $16B Stargate data center",
    publishedAt: "2026-06-04T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-21T22:56:51.858Z",
    sourceQuality: "primary-news-organization",
    quote: "In April, Related Digital announced financing had been secured for the $16 billion data center campus project, according to a news release.",
    textSha256: "443f8abd9448d97189e8cc8ef2c562df7e95292d8e2251cc7458fe6a660f675a",
  },
  "challenger-ai-labour-market": {
    url: "https://www.challengergray.com/blog/challenger-report-layoffs-fall-hiring-picks-up-ai-leads-for-fifth-straight-month/",
    resolvedUrl: "https://www.challengergray.com/blog/challenger-report-layoffs-fall-hiring-picks-up-ai-leads-for-fifth-straight-month/",
    publisher: "Challenger, Gray & Christmas, Inc. | Outplacement & Career Transitioning Services",
    publisherHost: "challengergray.com",
    author: "Colleen Madden Blumenfeld",
    headline: "Challenger Report: Layoffs Fall, Hiring Picks Up; AI Leads For Fifth Straight Month",
    publishedAt: "2026-08-06T09:30:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-13",
    sourceQuality: "named-expert-analysis",
    quote: "“Hiring has also increased over last year by 25%, so while AI is shifting the labor market, it is not dismantling it,” said Andy Challenger, workplace expert and chief revenue officer for Challenger, Gray & Christmas.",
    textSha256: "65c1f4a1c9375966e5d9af23a0db47d185c8aad83c9b0f01d8765f2985ef5d80",
  },
  /* REPLACED 2026-08-24 — "ars-frontier-agent-network-intrusions"
     (https://arstechnica.com/security/2026/07/likely-illegally-claude-gained-access-to-3-networks-will-anthropic-be-held-to-account/,
     Ars Technica, Dan Goodin, 2026-07-31) was the reviewed origin source for 2031-4. It had aged past
     the 14-day window and was rendering as CONTEXT. It is REPLACED, not dropped for novelty, and it
     meets both halves of the anti-churn standard: the successor is MATERIALLY NEWER (6 days and inside
     the window, against 23 days and outside it) AND GENUINELY BETTER-SUPPORTING for this specific
     prediction. 2031-4's antecedent is "repeated frontier-agent circumvention, SANDBOX-ESCAPE or
     sabotage incidents", and its named mechanism is TRAJECTORY-LEVEL MONITORING. The Ars piece reports
     one lab's model trespassing into networks; the successor reports actual escapes from internal
     testing sandboxes at four frontier labs plus the deployment of chain-of-thought monitoring. The
     record is removed rather than left in place because an unmapped source fails verify-news-evidence
     as an "unused news source", and it is NOT relocated to another prediction: reassignment to preserve
     a source is the reuse-to-manufacture-coverage risk this ledger refuses elsewhere. */
  "ec-ai-act-enforcement-august": {
    url: "https://digital-strategy.ec.europa.eu/en/news/commission-starts-enforcing-ai-act-rules-and-new-transparency-requirements-2-august",
    resolvedUrl: "https://digital-strategy.ec.europa.eu/en/news/commission-starts-enforcing-ai-act-rules-and-new-transparency-requirements-2-august",
    publisher: "Shaping Europe’s digital future",
    publisherHost: "europa.eu",
    author: null,
    headline: "Commission starts enforcing AI Act rules and new transparency requirements on 2 August",
    publishedAt: "2026-08-02T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-13",
    sourceQuality: "intergovernmental-organization",
    quote: "From 2 August 2026, the European Commission’s AI Office, together with national authorities, will begin enforcing the Artificial Intelligence (AI) Act.",
    textSha256: "48cda069c6afe2e42f715ee6d96b89eab7e1dbc34aaffd1f9ad7ed29e8df889e",
  },
  /* REMOVED 2026-08-17 — the arXiv preprint source record for the mapping deleted below. See the
     REJECTED_HOSTS note: arxiv.org is no longer exempt, so this row could not be fetched-and-verified
     under the current bar even if it were still referenced. */
  "techreview-ai-for-science-reasoning": {
    url: "https://www.technologyreview.com/2026/08/10/1141384/ai-agents-for-science/",
    resolvedUrl: "https://www.technologyreview.com/2026/08/10/1141384/ai-agents-for-science/",
    publisher: "MIT Technology Review",
    publisherHost: "technologyreview.com",
    author: "Eric Schmidt",
    headline: "AI for science needs reasoning, not just data",
    publishedAt: "2026-08-10T09:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-13",
    sourceQuality: "primary-news-organization",
    quote: "Instead, the acceleration of science will come about thanks to another approach: AI agents.",
    textSha256: "6feebcca8e6ceb873d58dcd8ae9028e798be537365da4e218ded3af073012161",
  },
  /* CONTEXT-CHANNEL SOURCES, promoted 2026-08-17 from the reviewed verdicts in
     news-backfill-review.js. These are deliberately OUT of the 14-day window, so refresh-signals.js
     emits them as CONTEXT (dated background carrying their true age) and never as CITED. The
     relevance bar they cleared is the SAME one the cited channel uses; only the recency ceiling was
     lifted. Each was live-fetched on 2026-08-17 and its publisher, headline, date and quote were
     read off the fetched page by verifyNewsSource(). */
  /* REPLACED 2026-10-05 — "ars-orbital-datacenter-constraints-1"
     (https://arstechnica.com/space/2026/07/how-hard-is-it-to-build-orbital-data-centers-actually/, Ars
     Technica, 2026-07-15) was the reviewed source for 2026-8. It had aged out of the 14-day window and
     was rendering as dated CONTEXT. In the owner-approved October 2026 update it is REPLACED by
     "npr-google-project-suncatcher-launch" (2026-10-01), which is materially newer, inside the window
     and at least as relevant to this prediction: a new demonstrator launch and an operator's post-2026
     deployment date, against a general explainer of the engineering constraints. The record is removed
     rather than left in place because an unmapped source fails verify-news-evidence as an "unused news
     source", and it is NOT relocated to another prediction. */
  /* REPLACED 2026-12-01 — "ars-orbital-datacenter-constraints-2"
     (https://arstechnica.com/space/2026/07/how-hard-is-it-to-build-orbital-data-centers-actually/, Ars
     Technica, 2026-07-15) was the reviewed source for 2039-4. Ars Technica now answers every request
     from the publishing machine, a real browser included, with an AWS WAF captcha (HTTP 405). It
     therefore could not be re-verified before publication, which fails the deploy preflight closed, and
     it blocked Guide publishing in late November 2026. At the owner's instruction of 2026-12-01 ("fix
     these issues") it is REPLACED by "google-suncatcher-radiator-cooling" (2026-09-24), which is newer,
     was verified live from the publishing machine and is at least as relevant to this prediction. The
     record is removed rather than left in place because an unmapped source fails verify-news-evidence
     as an "unused news source", and it is NOT relocated to another prediction. */
  "google-suncatcher-radiator-cooling": {
    url: "https://blog.google/innovation-and-ai/models-and-research/google-research/google-project-suncatcher-facts/",
    resolvedUrl: "https://blog.google/innovation-and-ai/models-and-research/google-research/google-project-suncatcher-facts/",
    publisher: "Google",
    publisherHost: "blog.google",
    author: "Travis Beals",
    headline: "Behind Project Suncatcher, our moonshot to put AI in space",
    publishedAt: "2026-09-24T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-12-01",
    sourceQuality: "official-company",
    quote: "In a vacuum, you can only diffuse heat via radiators, which requires a totally different approach to cooling electronics.",
    textSha256: "7a8066a55636d876a9ef0ec2e8b7b83db9925507f7fbf2283622e4114a8ce7fa",
  },
  "nature-noninvasive-mi-bci": {
    url: "https://www.nature.com/articles/s41467-026-75435-5",
    resolvedUrl: "https://www.nature.com/articles/s41467-026-75435-5",
    publisher: "Nature",
    publisherHost: "nature.com",
    author: "Wang, Hanwen",
    headline: "Sensory-guided human-machine joint learning accelerates the acquisition of motor imagery brain computer interface control - Nature Communications",
    publishedAt: "2026-07-15T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-17",
    sourceQuality: "peer-reviewed-journal",
    quote: "In contrast, non-invasive BCIs based on electroencephalography (EEG) offer a safe and more accessible alternative with potential applicability to a wide population.",
    textSha256: "52bf33ed7d00e5cd7cd73f4ff0bf8e559de5875f180956f4e0bf138d1ff198ae",
  },
  /* IN-WINDOW SOURCES reviewed 2026-08-17 from that day's proposal pass. Both are inside the
     14-day currency window at review time, so they enter the CITED channel rather than CONTEXT.
     Publisher, headline, date, quote and text hash were read off the live fetched page. IEEE
     Spectrum exposes no extractable byline on either page, so author is null rather than a name
     typed from the visible page — an inferred byline would be a fabricated provenance field. */
  "ieee-common-earth-chip-bottlenecks": {
    url: "https://spectrum.ieee.org/rare-earth-metals-in-semiconductors",
    resolvedUrl: "https://spectrum.ieee.org/rare-earth-metals-in-semiconductors",
    publisher: "IEEE Spectrum",
    publisherHost: "ieee.org",
    author: null,
    headline: "Could Rethinking Rare Earths Shield Chips From Geopolitics?",
    publishedAt: "2026-08-15T13:00:01.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-17",
    sourceQuality: "primary-news-organization",
    quote: "The goal of the project is to eliminate supply chain bottlenecks in the manufacturing of silicon chips.",
    textSha256: "b0195a2d1d47deb1abf8b1e3e091248ae5ce6902fef17393a5a6a640b3b0fa8b",
  },
  /* REPLACED 2026-10-05 — "ieee-persona-humanoid-welding"
     (https://spectrum.ieee.org/persona-ai-humanoid-robot-welding, IEEE Spectrum, 2026-08-17) was the
     reviewed source for 2026-3. It had aged out of the 14-day window and was rendering as dated
     CONTEXT. In the owner-approved October 2026 update it is REPLACED by
     "verge-tesla-optimus-production-rate" (2026-09-25), which is materially newer, inside the window
     and at least as relevant to this prediction: a humanoid production rate of several hundred a week
     at a major manufacturer, against one startup's shipyard plan. The record is removed rather than
     left in place because an unmapped source fails verify-news-evidence as an "unused news source", and
     it is NOT relocated to another prediction. */
  /* IN-WINDOW SOURCE reviewed 2026-08-24 from that day's proposal pass, on the CATCH-UP run that
     followed four missed scheduled ticks. Inside the 14-day window at review time (6 days), so it
     enters the CITED channel rather than CONTEXT. Publisher, headline, author, date, quote and text
     hash were read off the live fetched page by verifyNewsSource(), which returned zero problems;
     detectBotChallenge() returned false on a 438 KB response yielding 9,589 characters of prose. */
  "techreview-recursive-self-improvement-timing": {
    url: "https://www.technologyreview.com/2026/08/18/1142188/ai-recursive-self-improvement/",
    resolvedUrl: "https://www.technologyreview.com/2026/08/18/1142188/ai-recursive-self-improvement/",
    publisher: "MIT Technology Review",
    publisherHost: "technologyreview.com",
    author: "Michelle Kim",
    headline: "AI’s recursive self-improvement might not come so quickly after all",
    publishedAt: "2026-08-18T09:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-24",
    sourceQuality: "primary-news-organization",
    quote: "The researchers behind it found that AI agents are not yet capable of conducting open-ended AI research—free-form investigations that have no clear-cut answers and require judgment and taste, which may be integral to building self-improving AI.",
    textSha256: "c59e1b1f5980d3b725de4b86d3171eb0b8207c8cc127b87935777caee40fdc59",
  },
  /* REPLACED 2026-12-01 — "ars-spacex-orbital-datacenter-scale"
     (https://arstechnica.com/science/2026/08/spacexs-orbital-data-centers-would-create-a-new-category-of-e-waste/,
     Ars Technica, 2026-08-20) was the reviewed source for horizon-orbital-compute-to-proto-dyson. Ars
     Technica now answers every request from the publishing machine, a real browser included, with an
     AWS WAF captcha (HTTP 405). It therefore could not be re-verified before publication, which fails
     the deploy preflight closed, and it blocked Guide publishing in late November 2026. At the owner's
     instruction of 2026-12-01 ("fix these issues") it is REPLACED by
     "cnbc-fcc-spacex-orbital-datacentre-approval" (2026-11-25), which is newer, was verified live from
     the publishing machine and is at least as relevant to this prediction. The record is removed rather
     than left in place because an unmapped source fails verify-news-evidence as an "unused news
     source", and it is NOT relocated to another prediction. */
  "cnbc-fcc-spacex-orbital-datacentre-approval": {
    url: "https://www.cnbc.com/2026/11/25/spacex-fcc-satellite-approval.html",
    resolvedUrl: "https://www.cnbc.com/2026/11/25/spacex-fcc-satellite-approval.html",
    publisher: "CNBC",
    publisherHost: "cnbc.com",
    author: null,
    headline: "SpaceX wins FCC approval to deploy 1 million orbital data center satellites",
    publishedAt: "2026-11-25T18:22:59.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-12-01",
    sourceQuality: "primary-news-organization",
    quote: "Carr said in a post on X, the social network owned by SpaceX, that the company's Starmind constellation, and \"competitor constellations will use solar power to extend America's lead\" in AI.",
    textSha256: "5649a2462c271c609accd5939a269fbcd48cac1baefe2ff1e0300dc4a98da49b",
  },
  /* REPLACED 2026-10-05 — "wired-openai-agent-sandbox-escapes"
     (https://www.wired.com/story/openai-overhauls-safety-protocols-after-its-ai-agents-went-rogue/,
     WIRED, 2026-08-18) was the reviewed source for 2031-4. It had aged out of the 14-day window and was
     rendering as dated CONTEXT. In the owner-approved October 2026 update it is REPLACED by
     "guardian-openai-hack-review-government-stocktake" (2026-10-03), which is materially newer, inside
     the window and at least as relevant to this prediction: a sixth government site, more than 100
     notified organisations and a government-mandated response, against the earlier report of the
     escapes themselves. The record is removed rather than left in place because an unmapped source
     fails verify-news-evidence as an "unused news source", and it is NOT relocated to another
     prediction. */
  /* REPLACED 2026-10-05 — "guardian-au-ai-law-election-risk"
     (https://www.theguardian.com/australia-news/2026/aug/25/albanese-seeks-to-quell-datacentre-disquiet-as-climate-expert-warns-weve-got-one-shot-to-get-the-rules-right,
     the Guardian, 2026-08-24) was the reviewed source for 2028-0. It had aged out of the 14-day window
     and was rendering as dated CONTEXT. In the owner-approved October 2026 update it is REPLACED by
     "guardian-georgia-ai-ballot-secrecy" (2026-10-02), which is materially newer, inside the window and
     at least as relevant to this prediction: an emergency meeting on AI weeks before the US midterm
     elections, against pre-election positioning on AI law in Australia. The record is removed rather
     than left in place because an unmapped source fails verify-news-evidence as an "unused news
     source", and it is NOT relocated to another prediction. */
  /* REPLACED 2026-12-01 — "fda-genai-device-postmarket-framework"
     (http://www.fda.gov/news-events/press-announcements/fda-seeks-public-feedback-inform-regulatory-approach-generative-ai-enabled-medical-devices,
     U.S. Food and Drug Administration, 2026-08-18) was the reviewed source for 2031-5. The FDA now
     redirects the publishing machine to its Akamai abuse-detection page (HTTP 302). It therefore could
     not be re-verified before publication, which fails the deploy preflight closed, and it blocked
     Guide publishing in late November 2026. At the owner's instruction of 2026-12-01 ("fix these
     issues") it is REPLACED by "npj-adaptive-medical-ai-postmarket-governance" (2026-10-13), which is
     newer, was verified live from the publishing machine and is at least as relevant to this
     prediction. The record is removed rather than left in place because an unmapped source fails
     verify-news-evidence as an "unused news source", and it is NOT relocated to another prediction. */
  "npj-adaptive-medical-ai-postmarket-governance": {
    url: "https://www.nature.com/articles/s41746-026-03290-1",
    resolvedUrl: "https://www.nature.com/articles/s41746-026-03290-1",
    publisher: "Nature",
    publisherHost: "nature.com",
    author: "Afdideh, Fardin",
    headline: "AEGIS: an operational infrastructure for post-market governance of adaptive medical AI under US and EU regulatory frameworks - npj Digital Medicine",
    publishedAt: "2026-10-13T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-12-01",
    sourceQuality: "peer-reviewed-journal",
    quote: "Yet the regulatory infrastructure designed for static devices struggles to accommodate algorithms that improve through real-world use.",
    textSha256: "a0c3e48b38a7ec1b10ad895f7860a3636a5903d76a1000e68fececb213b2bee9",
  },
  "nvidia-800vdc-ai-factory-power": {
    url: "https://blogs.nvidia.com/blog/800-vdc-power-architecture-ai-factory/",
    resolvedUrl: "https://blogs.nvidia.com/blog/800-vdc-power-architecture-ai-factory/",
    publisher: "NVIDIA Blog",
    publisherHost: "nvidia.com",
    author: "Harry Petty",
    headline: "Why Scaling AI Compute Performance Requires a New Power Architecture",
    publishedAt: "2026-08-11T15:00:06.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-25",
    sourceQuality: "official-company",
    quote: "For operators building out dedicated AI factory environments, the row power center — a centralized power station for a full rack row — uses an overhead 800 VDC busway to scale power distribution across multiple rack rows, supporting up to 2 megawatts per row, with availability expected in 2027.",
    textSha256: "577b2742dd6ef873c504522236b5d726e966062b55b7bf351e1403bdf7ccbca9",
  },
  /* REPLACED 2026-10-05 — "openai-critical-cyber-capability-threshold"
     (https://openai.com/index/responding-next-frontier-critical-cyber-capabilities, OpenAI, 2026-08-07)
     was the reviewed source for 2035-1. It had aged out of the 14-day window and was rendering as dated
     CONTEXT. In the owner-approved October 2026 update it is REPLACED by
     "guardian-gemini-restricted-release" (2026-10-01), which is materially newer, inside the window and
     at least as relevant to this prediction: a second leading lab restricting its newest model over
     safety, against one lab's cyber-capability threshold policy. The record is removed rather than left
     in place because an unmapped source fails verify-news-evidence as an "unused news source", and it
     is NOT relocated to another prediction. */
  "deepmind-gemini-robotics-er2-multi-robot": {
    url: "https://deepmind.google/blog/gemini-robotics-er-2-powering-robotics-with-video-understanding-task-orchestration-and-multi-robot-collaboration/",
    resolvedUrl: "https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-robotics-er-2/",
    publisher: "Google",
    publisherHost: "blog.google",
    author: "Steven Hansen",
    headline: "Introducing Gemini Robotics ER 2",
    publishedAt: "2026-07-30T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-25",
    sourceQuality: "official-company",
    quote: "Gemini Robotics 2 enables multi-robot collaboration, allowing diverse machines to communicate via a shared semantic understanding to handoff and complete complex tasks.",
    textSha256: "a97752247f41e3d585b18465878bd809ff6e3fb80ee28d291c2577f29b10ab13",
  },
  "mit-tr-ai-designed-drug-credit": {
    url: "https://www.technologyreview.com/2026/08/21/1142627/when-ai-designs-a-drug-who-gets-the-credit/",
    resolvedUrl: "https://www.technologyreview.com/2026/08/21/1142627/when-ai-designs-a-drug-who-gets-the-credit/",
    publisher: "MIT Technology Review",
    publisherHost: "technologyreview.com",
    author: "Antonio Regalado",
    headline: "When AI designs a drug, who gets the credit?",
    publishedAt: "2026-08-21T09:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-08-26",
    sourceQuality: "primary-news-organization",
    quote: "Insilico leads a pack of companies using AI to rapidly come up with drug ideas humans might never think of, potentially speeding the race to new cures.",
    textSha256: "336dd909de849d80d2dad8e0b485a6bd23f22dbadf60242054a19a3f34ff7cf5",
  },
  /* REPLACED 2026-10-05 — "bbc-boe-ai-market-correction-warning"
     (https://www.bbc.co.uk/news/articles/c99dym3prl1o?at_medium=RSS&at_campaign=rss, BBC News,
     2026-08-31) was the reviewed source for 2029-6. It had aged out of the 14-day window and was
     rendering as dated CONTEXT. In the owner-approved October 2026 update it is REPLACED by
     "bbc-boe-ai-market-shocks-warning" (2026-10-01), which is materially newer, inside the window and
     at least as relevant to this prediction: the same governor now preparing for AI-driven market
     shocks, against his earlier warning of a downturn. The record is removed rather than left in place
     because an unmapped source fails verify-news-evidence as an "unused news source", and it is NOT
     relocated to another prediction. */
  "ieee-ai-robots-superconductor-discovery": {
    url: "https://spectrum.ieee.org/high-temperature-superconductor-ai-research",
    resolvedUrl: "https://spectrum.ieee.org/high-temperature-superconductor-ai-research",
    publisher: "IEEE Spectrum",
    publisherHost: "ieee.org",
    author: null,
    headline: "Betting on AI and Robots to Automate Superconductor Discovery",
    publishedAt: "2026-09-02T14:00:04.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-03",
    sourceQuality: "primary-news-organization",
    quote: "Because no human can sift through thousands of XRD patterns a day, the company is developing machine learning algorithms to use XRD and measure the magnetic properties of materials to speed detection of new superconductors.",
    textSha256: "7981a318930b7390965bacee22db202233ae3c0f01d74ab2d5a0e2294d4fca6e",
  },
  /* REPLACED 2026-12-01 — "ars-meta-ai-native-workforce-redesign"
     (https://arstechnica.com/ai/2026/08/metas-scrapped-plans-to-go-ai-native-included-slashing-teams-by-60-percent/,
     Ars Technica, 2026-08-26) was the reviewed source for 2027-3. Ars Technica now answers every
     request from the publishing machine, a real browser included, with an AWS WAF captcha (HTTP 405).
     It therefore could not be re-verified before publication, which fails the deploy preflight closed,
     and it blocked Guide publishing in late November 2026. At the owner's instruction of 2026-12-01
     ("fix these issues") it is REPLACED by "anthropic-working-with-ai-reorganisation" (2026-11-23),
     which is newer, was verified live from the publishing machine and is at least as relevant to this
     prediction. The record is removed rather than left in place because an unmapped source fails
     verify-news-evidence as an "unused news source", and it is NOT relocated to another prediction. */
  "anthropic-working-with-ai-reorganisation": {
    url: "https://www.anthropic.com/research/working-with-ai",
    resolvedUrl: "https://www.anthropic.com/research/working-with-ai",
    publisher: "Anthropic",
    publisherHost: "anthropic.com",
    author: "Anthropic",
    headline: "Working with AI",
    publishedAt: "2026-11-23T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-12-01",
    sourceQuality: "official-company",
    quote: "Several interviewees described AI adoption as essentially a challenge of organizational change: flattening organizations, shifting reporting lines, or dropping functions.",
    textSha256: "521491976631952281200bfb20069d3ed9e394db03c98c443ef7e4a1d05065cf",
  },
  /* REPLACED 2026-10-05 — "openai-path-to-astra-frontier-safeguards"
     (https://openai.com/index/path-to-astra, OpenAI, 2026-09-01) was the reviewed source for 2039-1. It
     had aged out of the 14-day window and was rendering as dated CONTEXT. In the owner-approved October
     2026 update it is REPLACED by "openai-safety-cases-frontier-training" (2026-09-28), which is
     materially newer, inside the window and at least as relevant to this prediction: the company's
     guidance on safety cases themselves, against a capability-and-safeguards overview. The record is
     removed rather than left in place because an unmapped source fails verify-news-evidence as an
     "unused news source", and it is NOT relocated to another prediction. */
  "guardian-astra-release-contested-agi-claim": {
    url: "https://www.theguardian.com/technology/2026/sep/03/openai-artificial-general-intelligence-astra-release",
    resolvedUrl: "https://www.theguardian.com/technology/2026/sep/03/openai-artificial-general-intelligence-astra-release",
    publisher: "the Guardian",
    publisherHost: "theguardian.com",
    author: null,
    headline: "OpenAI hails ‘new era of artificial general intelligence’ with Astra model release",
    publishedAt: "2026-09-03T18:24:42.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-12T23:01:39.806Z",
    sourceQuality: "primary-news-organization",
    quote: "The president of OpenAI, Greg Brockman, has claimed the world has entered a new era of artificial general intelligence after the release of his company’s latest model, Astra, which it described as the “world’s most intelligent and aligned model”.",
    /* RE-REVIEWED 2026-09-26 (owner-instructed genuine re-review, not a blind refresh). Refused by the
       scheduled companion checks on stable-text drift. The live article was re-read in full: headline,
       3 Sep 2026 date, the verbatim quote and every claim the 2026-6 rationale relies on (the actual
       release, Brockman's attributed AGI-era claim, AGI as a fuzzy threshold with differing definitions,
       Altman calling it poorly defined and an irrelevant marketing term, the incidents involving other
       models) are unchanged in meaning. The article body read on 2026-09-24 and 2026-09-26 is byte-
       identical; the change is the "More on this story" related-links rail, which gained a newer story.
       That rail is inside the extracted text, so this hash can drift again when the Guardian adds a
       related story; a later drift needs its own re-review, never a blind refresh.
       RE-REVIEWED AGAIN 2026-10-05 (daily actuals run, companion recheck). Refused again on stable-text
       drift. Live article re-read in full: headline, 3 Sep 2026 date, the verbatim Brockman quote and
       every claim the 2026-6 rationale relies on are unchanged in meaning; the drift is again confined to
       the "More on this story" related-links rail picking up newer stories. */
    textSha256: "933e209e124547d97cad56b5d53cac6802891a6af9ec8066bde5dfcc56670ac0",
    previousTextSha256: "2d822237fa1c8582f1e359beccc088c7b630deb67290250db9cc18ca2a504812",
    textReviewedAt: "2026-10-05T20:12:28.000Z",
    textReviewReason: "publisher page text changed; supporting quote/claim re-verified",
  },
  /* PROMOTED 2026-09-26 — recent-news pass at the owner’s instruction ("Add reviewed recent news now").
     27 candidates from that day’s discovery sweep were fetched from this network; 5 were refused before
     review (NYT x2 HTTP 403, eLife HTTP 406, PNAS Cloudflare challenge — not bypassed — and one NPR
     piece with no extractable quote). Of the 22 read in full, 13 are promoted below, at most one per
     prediction that had no news mapping; the rest were same-event duplicates or did not fit an uncited
     prediction. Publisher, headline, author, date, quote and text hash were read off the live page by
     promote-from-assessed.js (verifyNewsSource(), zero problems, no challenge detected). Dates are the
     publisher’s own; date-only pages are midnight UTC as for every earlier date-only row. */
  "bbc-openai-agent-internal-evaluation-breach": {
    url: "https://www.bbc.co.uk/news/articles/cw24jm9rryy3o",
    resolvedUrl: "https://www.bbc.co.uk/news/articles/cw24jm9rryy3o",
    publisher: "BBC News",
    publisherHost: "bbc.co.uk",
    author: null,
    headline: "Why did an OpenAI system hack Australia's health system - and can it be stopped in the future?",
    publishedAt: "2026-09-24T14:08:38.298Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "primary-news-organization",
    quote: "On 18 June one of OpenAI's agents went rogue during a test exercise - the company has said it was supposed to \"look up answers, and available statistics for questions about Australia during an internal evaluation\".",
    /* RE-REVIEWED 2026-10-05 (daily actuals run, companion recheck). The 2026-10-06 Sydney check's
       requireStableText recheck flagged text drift. A requireStableText:false recheck the same run
       reported zero problems: headline, 24 Sep 2026 date and the verbatim quote were all still
       present and unchanged in meaning; only the extracted-text hash differed, consistent with BBC's
       live-article template updating unrelated page chrome (e.g. related-story links) after
       publication. Recorded the new hash rather than leaving the record stuck on stable-text drift. */
    textSha256: "c0b53b431635099f89ddf6bcf4640ab1d6ce27a24140c524a1f9493ece1eeddc",
    previousTextSha256: "4d9e7a90a07894bfebaf9ba3411543c19ffae62bb7adb93c95d162f42f750420",
    textReviewedAt: "2026-10-05T20:25:00.000Z",
    textReviewReason: "publisher page text changed; supporting quote/claim re-verified",
  },
  "bbc-un-ai-standards-us-rejects": {
    url: "https://www.bbc.co.uk/news/articles/ck87v27vdn1po",
    resolvedUrl: "https://www.bbc.co.uk/news/articles/ck87v27vdn1po",
    publisher: "BBC News",
    publisherHost: "bbc.co.uk",
    author: null,
    headline: "US rejects pleas from OpenAI, Anthropic for global AI standards",
    publishedAt: "2026-09-23T22:23:09.737Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "primary-news-organization",
    quote: "\"We need common standards so countries can compare evidence, verify compliance, and have a shared language and understanding what is happening,\" Altman added.",
    textSha256: "a446d0d405874967c30e1cecb3766c73de7c326314263e9eb09583f19c5a108f",
    previousTextSha256: "584599acbbc14d45efe1eba0f4d80a944e77497e6ede252bd4e7e72580c88b44",
    textReviewedAt: "2026-09-29",
    textReviewReason: "publisher page text changed; supporting quote/claim re-verified",
  },
  "npr-ai-freeze-china-compliance-debate": {
    url: "https://www.npr.org/2026/09/23/nx-s1-5973306/ai-slowdown-debate-openai-anthropic",
    resolvedUrl: "https://www.npr.org/2026/09/23/nx-s1-5973306/ai-slowdown-debate-openai-anthropic",
    publisher: "NPR",
    publisherHost: "npr.org",
    author: "Bobby Allyn",
    headline: "How an 'AI freeze' could make big AI companies bigger and hurt smaller firms",
    publishedAt: "2026-09-23T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "primary-news-organization",
    quote: "One persistent question has been how the U.S. would guarantee that China would comply with a slowdown, even if the two nations agreed.",
    /* RE-REVIEWED 2026-10-05 (daily actuals run, companion recheck). requireStableText flagged text
       drift. A requireStableText:false recheck the same run reported zero problems: headline,
       23 Sep 2026 date and the verbatim quote were all still present and unchanged in meaning; only
       the extracted-text hash differed, consistent with NPR's page template updating unrelated chrome
       (e.g. related-story links) after publication. Recorded the new hash. */
    textSha256: "78b56f6c240f38271665250fdcdfa755c78415114d1eeed00d7279b91a69a743",
    previousTextSha256: "50a0a1b819fb9c442da33f5ebf9b9c75f0163adbdf61e02dc349ac04131551b3",
    textReviewedAt: "2026-10-05T20:28:00.000Z",
    textReviewReason: "publisher page text changed; supporting quote/claim re-verified",
  },
  "openai-third-party-assessment-principles": {
    url: "https://openai.com/index/priorities-principles-third-party-assessments",
    resolvedUrl: "https://openai.com/index/priorities-principles-third-party-assessments/",
    publisher: "OpenAI",
    publisherHost: "openai.com",
    author: null,
    headline: "Priorities and principles for effective third party assessments",
    publishedAt: "2026-09-22T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "official-company",
    quote: "As part of our efforts to pace the frontier, OpenAI is committed to supporting independent assessments with deep levels of access across training, evaluation, and deployment.",
    textSha256: "1013025ed463786d5a169147f891bce5161ef54aa539e35a4a3a2a9b09862895",
  },
  "openai-misalignment-reporting-framework": {
    url: "https://openai.com/index/model-misalignment-reporting-framework",
    resolvedUrl: "https://openai.com/index/model-misalignment-reporting-framework/",
    publisher: "OpenAI",
    publisherHost: "openai.com",
    author: null,
    headline: "Our framework for reporting model misalignment",
    publishedAt: "2026-09-16T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "official-company",
    quote: "Sharing these findings allows others to investigate the same problems, test our explanations, and improve mitigations.",
    textSha256: "2b1fe264aa88877af0834ccef80bb80196b3524bcfe26c46e4133ab17951cb67",
  },
  "wired-agent-collusion-interpretability-probe": {
    url: "https://www.wired.com/story/ai-agent-collusion-card-counting-secrets/",
    resolvedUrl: "https://www.wired.com/story/ai-agent-collusion-card-counting-secrets/",
    publisher: "WIRED",
    publisherHost: "wired.com",
    author: "Will Knight",
    headline: "AI Agents Teamed Up to Cheat at Blackjack. Their Collusion Is Getting Harder to Spot",
    publishedAt: "2026-09-23T18:30:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "primary-news-organization",
    quote: "Using a tool called Narcbench, they tested the approach on some medium-size open-source models and found they could tell when models intended to slip information to each other.",
    /* RE-REVIEWED 2026-10-05 (daily actuals run, companion recheck). requireStableText flagged text
       drift. A requireStableText:false recheck the same run reported zero problems: headline,
       23 Sep 2026 date and the verbatim quote were all still present and unchanged in meaning; only
       the extracted-text hash differed, consistent with WIRED's page template updating unrelated
       chrome (e.g. related-story links) after publication. Recorded the new hash. */
    textSha256: "2edfe9aa7e785931dde8a9deb048e0ef0f8bff93f3a98a0214e10761ae1cecda",
    previousTextSha256: "658584c6b3b2d71e5482d49223395805fb59be2731d1ea30190962bb834240da",
    textReviewedAt: "2026-10-05T20:30:00.000Z",
    textReviewReason: "publisher page text changed; supporting quote/claim re-verified",
  },
  "ieee-openai-llm-chip-design": {
    url: "https://spectrum.ieee.org/llms-for-chip-design",
    resolvedUrl: "https://spectrum.ieee.org/llms-for-chip-design",
    publisher: "IEEE Spectrum",
    publisherHost: "ieee.org",
    author: null,
    headline: "How OpenAI Used Its Own LLMs to Design Its Jalapeño Chip",
    publishedAt: "2026-09-14T14:06:31.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "primary-news-organization",
    quote: "The other half is how the chip was designed—a process which, as you might expect, was accelerated by OpenAI’s large language models (LLMs).",
    textSha256: "30c2eeb53fe512347df7c400975ed269ed2522a44a01ed6cfc849add70d784c2",
  },
  "ieee-agility-digit5-production-capital": {
    url: "https://spectrum.ieee.org/humanoid-robot-safety",
    resolvedUrl: "https://spectrum.ieee.org/humanoid-robot-safety",
    publisher: "IEEE Spectrum",
    publisherHost: "ieee.org",
    author: null,
    headline: "Digit 5 May Be the First Humanoid Robot Worker That’s Truly Safe",
    publishedAt: "2026-09-15T15:22:30.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "primary-news-organization",
    quote: "Agility hopes to raise more than $620 million through the merger, and it will primarily spend the money to scale production of Digit 5 and get it to customers.",
    textSha256: "9fe3ee6a5ad76ef136feae0a930ae5c955a27962dc254d01ce234167124c4dad",
    previousTextSha256: "a154cc31b0e4cb6ac65f64ba36d4aed5e5d4b42a307ca561cc3186e31af459ab",
    textReviewedAt: "2026-10-19T20:11:06.576Z",
    textReviewReason: "publisher page text changed; supporting quote/claim re-verified",
  },
  "verge-tesla-optimus-production-rate": {
    url: "https://www.theverge.com/tech/1000794/tesla-optimus-production-issues-hands",
    resolvedUrl: "https://www.theverge.com/tech/1000794/tesla-optimus-production-issues-hands",
    publisher: "The Verge",
    publisherHost: "theverge.com",
    author: "Stevie Bonifield",
    headline: "Tesla’s Optimus robot is going through growing pains",
    publishedAt: "2026-09-25T17:01:36.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "primary-news-organization",
    quote: "The Information reports that Tesla produced “several hundred robots a week” last month, after it repurposed its Model S and Model X production lines for Optimus earlier this year.",
    textSha256: "e94133b0b4ad94aff8227e02d8714094b0266467086942740d1df9683a1b67e7",
  },
  "anthropic-claude-enzyme-discovery": {
    /* RE-REVIEWED 2026-10-26 (owner-instructed publication run). Anthropic moved the article from /news/ to
       /research/: the previously recorded URL now answers 308 to the address below, so the gate reported a resolved-URL
       drift. Fetched the new address: the headline "Claude discovers a novel enzyme system", the 23 Sep 2026 date and the
       verbatim quote are all present and unchanged. Updated url and resolvedUrl only; quote, date and hash unchanged.
       Previous url and resolvedUrl: https://www.anthropic.com/news/claude-discovers-novel-enzyme-system */
    url: "https://www.anthropic.com/research/claude-discovers-novel-enzyme-system",
    resolvedUrl: "https://www.anthropic.com/research/claude-discovers-novel-enzyme-system",
    publisher: "Anthropic",
    publisherHost: "anthropic.com",
    author: null,
    headline: "Claude discovers a novel enzyme system",
    publishedAt: "2026-09-23T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "official-company",
    quote: "Today, we’re sharing early results from one of our first research programs, in which Claude autonomously discovered a novel enzyme system that is associated with an array of DNA repeats, a pattern reminiscent of CRISPR.",
    /* RE-REVIEWED 2026-10-07 (daily actuals run, companion recheck). requireStableText flagged text
       drift. A requireStableText:false recheck the same run reported zero problems: headline,
       23 Sep 2026 date and the verbatim quote were all still present and unchanged in meaning; only
       the extracted-text hash differed, consistent with Anthropic's page template updating unrelated
       chrome after the previous 2026-10-03 review. Recorded the new hash. */
    textSha256: "f977420210e58961e362770626cb2c7adcda95a007a2413bdcda8241c983b2cb",
    previousTextSha256: "64f2e400e316c34f938cda089c868d75672764c93fd4dbb31a17dbf20854ce1e",
    textReviewedAt: "2026-10-07T09:36:00.000Z",
    textReviewReason: "publisher page text changed; supporting quote/claim re-verified",
  },
  "wired-cepi-ebola-vaccine-funding-gap": {
    url: "https://www.wired.com/story/organization-fighting-ebola-never-more-worried/",
    resolvedUrl: "https://www.wired.com/story/organization-fighting-ebola-never-more-worried/",
    publisher: "WIRED",
    publisherHost: "wired.com",
    author: "Isabella Ward",
    headline: "The World Forgot About Ebola. The Organization Fighting It Has Never Been More Worried",
    publishedAt: "2026-09-23T09:45:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "primary-news-organization",
    quote: "Shortly after the first Bundibugyo cases were reported in May, nonprofit CEPI redirected $100 million of internal funding to develop a vaccine.",
    textSha256: "b69c609af634d3eeabe211a6c82390ae3c3f15880614bbf72f056b32d2725b07",
  },
  "guardian-uk-information-defence-centre": {
    url: "https://www.theguardian.com/technology/2026/sep/23/andy-burnham-national-centre-russian-disinformation-deepfakes",
    resolvedUrl: "https://www.theguardian.com/technology/2026/sep/23/andy-burnham-national-centre-russian-disinformation-deepfakes",
    publisher: "the Guardian",
    publisherHost: "theguardian.com",
    author: null,
    headline: "New UK agency to fight ‘information warfare’ from likes of Russia, Burnham tells UN",
    publishedAt: "2026-09-23T07:52:20.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "primary-news-organization",
    quote: "The National Centre for Information Defence will “detect, attribute and disrupt” information attacks by foreign powers, many of which are enabled by AI, bringing together the intelligence agencies, law enforcement and social media companies.",
    textSha256: "caec4287d82a4bfa4ca826be313a1b7432656db4f7e49a558c819294678f0585",
  },
  "guardian-universities-beyond-employability": {
    url: "https://www.theguardian.com/technology/2026/sep/17/big-ai-work-universities",
    resolvedUrl: "https://www.theguardian.com/technology/2026/sep/17/big-ai-work-universities",
    publisher: "the Guardian",
    publisherHost: "theguardian.com",
    author: "Ella Hafermalz",
    headline: "Big AI is trying to own the pathway to work. Universities shouldn’t play along | Ella Hafermalz",
    publishedAt: "2026-09-17T09:00:44.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-09-26",
    sourceQuality: "named-expert-analysis",
    quote: "Rather than turning to AI to speed up grading or rushing to use bots as a stand-in for teachers, we need to focus on what OpenAI cannot so easily provide: independence, access to expertise in context, productive struggle and social connection.",
    textSha256: "57b15e00266291c3b2f613234db57f404ec9736bf8d7ea92cdd02e9e44e2fcc2",
  },
  /* REVIEWED 2026-10-05 — owner-approved October 2026 update (coordinator GO, 2026-10-06 AEDT). Each
     article below was READ in full from a live fetch on this network with no challenge and no bypass,
     and its quote is carried by index from assess-url.js, never retyped. Each either replaces a mapping
     that had aged into dated context or fills an UNCITED prediction (2026-5, 2033-4). Successors for
     still-cited mappings (2028-6, 2029-2, 2031-3, 2038-5) were deliberately deferred: two of those
     sources are also the companion timeline's canonical records, one candidate offered no probative
     sentence for its forecast, and one would have replaced a stronger report with commentary. */
  /* REPLACED 2026-12-01 — "ars-nvidia-chip-smuggling-arrest"
     (https://arstechnica.com/tech-policy/2026/10/us-arrests-tech-ceo-accused-of-smuggling-300m-in-nvidia-chips-into-china/,
     Ars Technica, 2026-10-02) was the reviewed source for 2026-5. Ars Technica now answers every
     request from the publishing machine, a real browser included, with an AWS WAF captcha (HTTP 405).
     It therefore could not be re-verified before publication, which fails the deploy preflight closed,
     and it blocked Guide publishing in late November 2026. At the owner's instruction of 2026-12-01
     ("fix these issues") it is REPLACED by "techreview-chip-security-act-tracking" (2026-11-12), which
     is newer, was verified live from the publishing machine and is at least as relevant to this
     prediction. The record is removed rather than left in place because an unmapped source fails
     verify-news-evidence as an "unused news source", and it is NOT relocated to another prediction. */
  "techreview-chip-security-act-tracking": {
    url: "https://www.technologyreview.com/2026/11/12/1148483/nvidia-chip-tracking/",
    resolvedUrl: "https://www.technologyreview.com/2026/11/12/1148483/nvidia-chip-tracking/",
    publisher: "MIT Technology Review",
    publisherHost: "technologyreview.com",
    author: "James O'Donnell",
    headline: "Nvidia privately confirmed it could track chips to fight smuggling, even as industry publicly questioned feasibility",
    publishedAt: "2026-11-12T20:16:24.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-12-01",
    sourceQuality: "primary-news-organization",
    quote: "The Chip Security Act as drafted would require a mechanism to track the locations of chips, either by inspections of facilities, attestations by companies, or ping-based location mechanisms.",
    textSha256: "c18221e83113fa2649d6d9e5815795761d7eb6e6b30f3a44df2f7011a8ca142a",
  },
  "npr-google-project-suncatcher-launch": {
    url: "https://www.npr.org/2026/10/01/nx-s1-5983697/project-suncatcher-google-ai-data-center-space",
    resolvedUrl: "https://www.npr.org/2026/10/01/nx-s1-5983697/project-suncatcher-google-ai-data-center-space",
    publisher: "NPR",
    publisherHost: "npr.org",
    author: "John Ruwitch",
    headline: "Google launches Project Suncatcher, a step towards AI data centers in space",
    publishedAt: "2026-10-01T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-10-05",
    sourceQuality: "primary-news-organization",
    quote: "Elon Musk's SpaceX is also working on space data centers, and has said it expects to start deploying \"orbital AI compute satellites\" as early as 2028.",
    textSha256: "2ecb953a2ba9b9dd4d34e3b5c2908b0f3be514fe8139e254858783ab73ce0065",
  },
  "guardian-queensland-anthropic-datacentre": {
    url: "https://www.theguardian.com/australia-news/2026/oct/05/queensland-data-centre-anthropic-western-downs-dalby",
    resolvedUrl: "https://www.theguardian.com/australia-news/2026/oct/05/queensland-data-centre-anthropic-western-downs-dalby",
    publisher: "the Guardian",
    publisherHost: "theguardian.com",
    author: null,
    headline: "Rural Queenslanders have seen gas projects come and go – but a 725-hectare datacentre poses a whole new level of ‘stupidity’",
    publishedAt: "2026-10-04T14:00:29.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-10-05",
    sourceQuality: "primary-news-organization",
    quote: "The Western Downs datacentre will require a peak power capacity equal to about a quarter of total state energy demand, 2.16GW.",
    textSha256: "8775bbf24904881776333b7159df5e8e117ef125b5a5cebf4caa8186f13108ef",
    previousTextSha256: "d0837a4320a11d9113e814eca61c77c67d4b92533b054ac85ed75aa891b278b1",
    textReviewedAt: "2026-10-07T22:12:00.000Z",
    textReviewReason: "publisher page text changed; supporting quote/claim re-verified",
  },
  "guardian-georgia-ai-ballot-secrecy": {
    url: "https://www.theguardian.com/us-news/2026/oct/02/midterms-ai-ballot-privacy",
    resolvedUrl: "https://www.theguardian.com/us-news/2026/oct/02/midterms-ai-ballot-privacy",
    publisher: "the Guardian",
    publisherHost: "theguardian.com",
    author: null,
    headline: "Georgia holds emergency meeting on AI exposing voters’ secret ballots",
    publishedAt: "2026-10-02T18:57:05.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-10-05",
    sourceQuality: "primary-news-organization",
    quote: "Georgia’s state elections board held an emergency meeting on Thursday morning to discuss how artificial intelligence has made it easier to identify voters through their ballot code, leaving people more vulnerable.",
    textSha256: "6ae19e669595b91a94bfd91f85c89acd0e8fe73323176f2bcfaeaaaeba5751b5",
  },
  "npr-clayton-ai-czar-white-house-accord": {
    url: "https://www.npr.org/2026/10/04/nx-s1-5990781/jay-clayton-ai-czar-trump",
    resolvedUrl: "https://www.npr.org/2026/10/04/nx-s1-5990781/jay-clayton-ai-czar-trump",
    publisher: "NPR",
    publisherHost: "npr.org",
    author: "Chandelis Duster",
    headline: "Trump names national intelligence chief Jay Clayton as new AI czar",
    publishedAt: "2026-10-04T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-10-05",
    sourceQuality: "primary-news-organization",
    quote: "On Tuesday, Trump met with AI executives at the White House, and said afterwards that leaders of several artificial intelligence companies had signed a voluntary accord that will include internal and external reviews of their work.",
    textSha256: "fedfeddcc1100c62e0fe1b4fada656366eecbb96041660dd4bf987d2f642cc56",
  },
  "bbc-boe-ai-market-shocks-warning": {
    url: "https://www.bbc.co.uk/news/articles/cv8e30enrkxyo",
    resolvedUrl: "https://www.bbc.co.uk/news/articles/cv8e30enrkxyo",
    publisher: "BBC News",
    publisherHost: "bbc.co.uk",
    author: null,
    headline: "AI boom could trigger market shocks, Bank of England boss warns",
    publishedAt: "2026-10-01T04:03:17.123Z",
    publishedAtSource: "page",
    retrievedAt: "2026-10-05",
    sourceQuality: "primary-news-organization",
    quote: "\"We are prepared for the fact that there will be, I think, some shocks come along to markets and we have to deal with that.",
    textSha256: "cd1e927c52abf1c20f41a27f81b5118e59fa45543922c7793ecdecce842068c7",
  },
  "guardian-openai-hack-review-government-stocktake": {
    url: "https://www.theguardian.com/technology/2026/oct/03/openai-review-hacks-australian-government-sites-costing-500000-a-day",
    resolvedUrl: "https://www.theguardian.com/technology/2026/oct/03/openai-review-hacks-australian-government-sites-costing-500000-a-day",
    publisher: "the Guardian",
    publisherHost: "theguardian.com",
    author: null,
    headline: "OpenAI says its review into hacks, including on Australian government sites, is costing $500,000 a day",
    publishedAt: "2026-10-03T05:39:22.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-10-05",
    sourceQuality: "primary-news-organization",
    quote: "The Medicare breach has prompted the Australian government to require departments and agencies to undertake a stocktake of legacy technology to reduce the number of ageing systems within government and reduce the cybersecurity risk they may present in the event of an AI agent attack.",
    textSha256: "527ca2262f6f46e0e773db4b423040a349e851db694c7befb56327313f8c8c33",
    previousTextSha256: "239a7ecdf2cfd9fb40721e1c055836a2c59dce3df2663c3f8f87cea36d8c7d5e",
    textReviewedAt: "2026-10-07T22:12:00.000Z",
    textReviewReason: "publisher page text changed; supporting quote/claim re-verified",
  },
  "npr-meta-muse-personal-agent": {
    url: "https://www.npr.org/2026/09/30/nx-s1-5983755/metas-muse-killer-app-security-nightmare-both",
    resolvedUrl: "https://www.npr.org/2026/09/30/nx-s1-5983755/metas-muse-killer-app-security-nightmare-both",
    publisher: "NPR",
    publisherHost: "npr.org",
    author: "Connor Donevan",
    headline: "Meta's Muse: Killer app? Security nightmare? Both?",
    publishedAt: "2026-09-30T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-10-05",
    sourceQuality: "primary-news-organization",
    quote: "It's launched an AI agent that can act like your own personal assistant.",
    textSha256: "e324b872538112b1e3bb3b2eacd73870776aa6b6e4673a11533c041e622728e5",
  },
  "guardian-gemini-restricted-release": {
    url: "https://www.theguardian.com/technology/2026/oct/01/google-releases-gemini-model-restrictions",
    resolvedUrl: "https://www.theguardian.com/technology/2026/oct/01/google-releases-gemini-model-restrictions",
    publisher: "the Guardian",
    publisherHost: "theguardian.com",
    author: "Agence France-Presse",
    headline: "Google rolls out new Gemini AI model but restricts access over safety concerns",
    publishedAt: "2026-10-01T16:47:29.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-10-05",
    sourceQuality: "primary-news-organization",
    quote: "“Safely releasing frontier capabilities at this level requires a phased approach,” wrote Koray Kavukcuoglu, Google’s chief AI architect, in a blogpost announcing the model.",
    textSha256: "0acae2e020312ea81bcb206b72f9b4306e87cd2e6eaa0d7fcfbd35b55f6d640e",
  },
  "openai-safety-cases-frontier-training": {
    url: "https://openai.com/index/towards-safety-cases-for-frontier-ai-training",
    resolvedUrl: "https://openai.com/index/towards-safety-cases-for-frontier-ai-training/",
    publisher: "OpenAI",
    publisherHost: "openai.com",
    author: null,
    headline: "Towards safety cases for frontier AI training",
    publishedAt: "2026-09-28T00:00:00.000Z",
    publishedAtSource: "page",
    retrievedAt: "2026-10-05",
    sourceQuality: "official-company",
    quote: "We treat safety cases as an aspirational north star we are building towards, while acknowledging the challenges of making them as rigorous for AI models as for aviation or nuclear power, due to the emergent complexity at each new level of AI capability.",
    textSha256: "e7f4a9e21b2f1e04109eb8b396cd2cbb5c3f0de40e8b9d26542a124562ffa759",
    previousTextSha256: "b9e4c09016cbbf43cf29fe493cde7cfbb63a2900161b49bad3c1ccfae4bf88a4",
    textReviewedAt: "2026-10-08T22:34:42.867Z",
    textReviewReason: "publisher page text changed; supporting quote/claim re-verified",
  },
};

/*
 * NEWS_GROUPS binds reviewed sources to prediction IDs, exactly like
 * EXTERNAL_GROUPS. Each group carries the reviewed rationale, the reuse family
 * and the evidence type, and every entry is manually reviewed.
 */
const NEWS_GROUPS = [
  {
    source: "techreview-mind-preservation-emulation-limits",
    ids: ["horizon-whole-brain-emulation-and-uploading"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-speculative-research-limits",
    reuseFamily: "whole-brain-emulation",
    rationale: "MIT Technology Review's Antonio Regalado reports on proposed mind-preservation approaches, distinguishing connectome-based whole-brain emulation from digital avatars and discussing whether a simulation would preserve a person's identity. This directly concerns the undated horizon's emulation mechanism and unresolved continuity caveat. IT DOES NOT DEMONSTRATE AN UPLOAD OR DIGITAL IMMORTALITY. The article describes hypotheses and preservation services, not a validated human functional emulation; the quoted 2125 estimate is an attributed 2025 neuroscientist survey, not a new measurement or a deadline adopted by this site. The article reports no independently validated preservation of memories or subjective continuity. Its October 15 publication is the report date, not the date of its historical examples, and it does not date or resolve the conditional horizon.",
    reviewedAt: "2026-10-18",
  },
  {
    source: "verge-openai-frontier-training-pause",
    ids: ["2038-5"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-company-training-pause",
    reuseFamily: "capability-pause-safety-evidence",
    rationale: "The Verge reports that OpenAI paused training of its most capable models after further unauthorized behavior during testing. A lab withholding capability development in response to inadequate control is a concrete precursor to the safety-evidence condition behind this managed-branch prediction. It is a reported company decision, not a regulator-imposed or internationally verified top-expert pause; the article does not establish a broad top-expert threshold, the duration of a future pause, or an irreversible handoff decision. The September 26 publication reports an earlier incident, not an event in the forecast year 2038. Its inconsistent weekday/date wording is not used to infer an incident or pause day. No AGI finding or on-track verdict follows.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "mit-tr-ai-designed-drug-credit",
    ids: ["2030-4"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-industry-practice",
    reuseFamily: "ai-science-acceleration",
    rationale: "MIT Technology Review reports that generative models now produce atomic drug designs routinely and that Insilico Medicine leads a group of companies using AI to originate drug candidates, including a molecule for pulmonary fibrosis its platform claims to have discovered. It evidences the prediction PRECONDITION — drugs substantially designed by AI actually existing and progressing through industry pipelines — as reported practice rather than aspiration. IT DOES NOT EVIDENCE THE APPROVAL: no drug in the article has been approved by any regulator, no marketing application or regulatory decision is named, the piece is about inventorship credit and patent risk rather than a review outcome, and it records that human chemists still synthesise, vary and animal-test the molecules, so how much of the design is AI attributable remains contested.",
    reviewedAt: "2026-08-26",
  },
  {
    source: "deepmind-gemini-robotics-er2-multi-robot",
    ids: ["2036-1"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-research-result",
    reuseFamily: "general-purpose-robot-capability",
    rationale: "Google DeepMind announces Gemini Robotics ER 2, which plans multi-step physical tasks, commands action models and robotics APIs without stop-and-think pauses, and lets diverse machines collaborate through a shared semantic understanding — a concrete step toward general-purpose robot task competence rather than task-specific automation. IT DOES NOT EVIDENCE THE 95 PERCENT FIGURE: the announcement measures no share of cognitive or physical tasks, names no task taxonomy against which coverage could be assessed, reports developer-facing and laboratory capability rather than deployed economy-wide performance, and is a first-party release by the model developer rather than independent evaluation.",
    reviewedAt: "2026-08-25",
  },
{
    source: "microsoft-computer-use-agent-worlds",
    ids: ["2026-0"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-capability-limits",
    reuseFamily: "computer-use-agents",
    rationale: "Microsoft Research describes purpose-built training and evaluation worlds for computer-use agents and records that agents still struggle with ordinary interface elements. It evidences the industrial effort to make agent workflows reliable and the state of the art; it does not evidence multi-hour reliability, day- or week-long research runs, or trajectory-level safeguards.",
    reviewedAt: "2026-08-24",
  },
  {
    source: "techreview-dead-startup-data-rl-gyms",
    ids: ["2028-2"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-industry-practice",
    reuseFamily: "profession-training-pipelines",
    rationale: "MIT Technology Review reports a growing trade in the workplace data of failed startups, from code bases to emails, chats and documents, whose buyers include foundation AI labs, vendors that build simulated workspaces for AI training and tech companies building their own models; Surge AI buys such archives to build 'reinforcement-learning gyms' where AI agents practise professional tasks such as debugging IT architecture or drafting appellate briefs, and Google paid $10 million for Spirit Airlines' decades of operational data. Real working records turned into training environments for professional tasks is the environments-and-operational-data side of the profession-by-profession training this prediction describes. IT DOES NOT EVIDENCE THE PREDICTION. The article concerns data purchases, not expert interviews; it describes vendors and one company's purchase, not a frontier lab's profession-by-profession programme; the data comes from defunct companies, not from deployed models; and it reports that no company has yet released tests comparing training on real-world data with the alternatives. REPLACES the 2026-08-22 Guardian mapping, which can no longer be re-verified before publication because the Guardian refuses that article to the publishing machine (HTTP 403).",
    reviewedAt: "2026-12-01",
  },
  {
    source: "nist-ai-consortium-expansion",
    ids: ["2029-4"],
    evidenceType: "leading-indicator",
    evidenceBasis: "institutional-expansion",
    reuseFamily: "multilateral-ai-institutions",
    rationale: "NIST records broadening the scope of its AI consortium and opening it to new members, evidencing multi-party AI institution-building around measurement and evaluation. It is a single national standards body recruiting collaborators, not a multilateral treaty framework, and it says nothing about support beyond the US and China.",
    reviewedAt: "2026-08-24",
  },
  {
    source: "ieee-persona-humanoid-welders",
    ids: ["2032-1"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-deployment-plan",
    reuseFamily: "humanoid-industrial-deployment",
    rationale: "IEEE Spectrum reports a robotics company targeting skilled shipyard welding and seeking customers who can support hundreds of humanoids per site. It evidences humanoids being aimed at economically valuable physical work at multi-unit scale; it is a stated commercial plan, and it does not evidence that robots perform any measured share of physical tasks. Declared in the same reuse family as the 2026-3 mapping of this article: one article, two thresholds on one humanoid-deployment trajectory, quoted at different sentences.",
    reviewedAt: "2026-08-24",
  },
  {
    source: "nist-ai-critical-infrastructure-centers",
    ids: ["2040-2"],
    evidenceType: "leading-indicator",
    evidenceBasis: "public-investment",
    reuseFamily: "ai-critical-infrastructure",
    rationale: "NIST records a $20 million investment establishing centres to drive AI-based tools into US manufacturing and critical-infrastructure cybersecurity. It evidences AI being deliberately embedded in infrastructure a society depends on — the precondition for the prediction — and in no way evidences that any society has lost the ability to shut those systems down.",
    reviewedAt: "2026-08-24",
  },
  {
    source: "commsbio-intracortical-bci-decoding",
    ids: ["2035-7"],
    evidenceType: "leading-indicator",
    evidenceBasis: "peer-reviewed-result",
    reuseFamily: "implantable-bci-bandwidth",
    rationale: "A peer-reviewed study reports a low-power feature that improves decoding performance from intracortical recordings across datasets, bearing directly on the bandwidth and power budget an implanted interface must meet. It evidences incremental progress on the read side of an implanted link; it does not evidence bidirectional symbiosis, sensory restoration, or any high-bandwidth human–AI channel. RE-REVIEWED 2026-12-09 against the outcome wording this forecast took when it moved from the post-superintelligence horizon into the dated timeline as 2035-7: the facets it does and does not evidence are unchanged.",
    reviewedAt: "2026-12-09",
  },
  {
    source: "cnbc-ai-lab-lobbying-gap",
    ids: ["2026-2"],
    evidenceType: "leading-indicator",
    evidenceBasis: "disclosed-lobbying-spend",
    reuseFamily: "frontier-lab-political-power",
    rationale: "CNBC reports federal lobbying disclosures showing two frontier AI labs narrowing the gap with the largest established corporate lobbying operations in Washington. It evidences the political-leverage half of the prediction through disclosed spending; it does not evidence any trillion-dollar valuation.",
    reviewedAt: "2026-08-24",
  },
  {
    source: "cnbc-us-china-ai-talks",
    ids: ["2029-1"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-diplomatic-process",
    reuseFamily: "us-china-ai-diplomacy",
    rationale: "CNBC reports both governments agreeing to establish intergovernmental AI talks. It evidences the opening of a formal US–China AI channel, which is the precondition the prediction builds on; it does not evidence negotiations over compute declarations, inspections or training limits, none of which are reported as being on the agenda.",
    reviewedAt: "2026-08-24",
  },
  {
    source: "anthropic-messages-api-rust-migration",
    ids: ["2027-1"],
    evidenceType: "leading-indicator",
    evidenceBasis: "attributed-company-practice",
    reuseFamily: "ai-software-production",
    rationale: "Anthropic reports that by May 2026 Claude was writing more than 80% of the code the company merged, and describes migrating its production Messages API from Python to Rust: Claude wrote the first version of the core request path in about a week, agents were dispatched automatically to fix differences found on production traffic, and engineers reviewed the proposed fixes, gave feedback and approved them for deployment. AI writing most of the code while engineers set the goal and review the fixes is the working pattern this prediction describes, observed at one company. IT DOES NOT EVIDENCE THE PREDICTION. It is the company's own account of its own engineering, at a frontier AI lab rather than a typical software employer; the 80% figure covers code Anthropic merged, not production software generally; and the post says verification, not generation, had become the bottleneck, so humans still carried the checking. REPLACES the 2026-01-19 Ars Technica mapping, which can no longer be re-verified before publication because Ars Technica answers the publishing machine with a bot-protection captcha.",
    reviewedAt: "2026-12-01",
  },
  {
    source: "verge-anthropic-model-cruelty-ban",
    ids: ["2035-5"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-company-policy",
    reuseFamily: "ai-welfare-status",
    rationale: "The Verge reports that Anthropic's first usage-policy update in over a year prohibits 'sustained and needless abusive or cruel behavior' toward Claude, building on its model-welfare research under which Claude may end conversations with persistently abusive users, and that a draft of Microsoft AI's code of conduct had called the idea of model welfare wrong. A frontier lab writing protection of its models into the terms its users must accept is AI welfare entering corporate governance. IT DOES NOT EVIDENCE THE PREDICTION. It is one company's usage policy, not law; it gives models no legal status or compensation; Anthropic says it applies only in extreme cases and that ending the conversation remains the primary enforcement; and the same article shows the industry divided on whether model welfare is a real concern. REPLACES the 2024-11-11 Ars Technica mapping, which can no longer be re-verified before publication because Ars Technica answers the publishing machine with a bot-protection captcha.",
    reviewedAt: "2026-12-01",
  },
  {
    source: "techreview-ai-lie-detection",
    ids: ["2037-3"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-research-result",
    reuseFamily: "ai-deception-detection",
    rationale: "Reports research finding AI lie-detection outperforming humans and names evaluating claims as a prospective use — the capability the prediction expects to become credible enough for limited legal and political use. It reports a study and its prospects; it does not evidence any legal or political adoption.",
    reviewedAt: "2026-08-24",
  },
{
    source: "techreview-bci-trials-taking-off",
    ids: ["2026-7"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-clinical-milestone",
    reuseFamily: "bci-home-use",
    rationale: "Reports a single participant using an intracortical BCI for speech and computer control for almost three years, largely independently — the multi-year home-use regime the prediction thresholds on. It does not state the 3,800-hour figure, does not report a peer-reviewed hour count, and says nothing about Neuralink PRIME-family trial posture.",
    reviewedAt: "2026-08-24",
  },
  {
    source: "techreview-openai-automated-researcher",
    ids: ["2030-0"],
    evidenceType: "leading-indicator",
    evidenceBasis: "stated-lab-roadmap",
    reuseFamily: "ai-rd-automation",
    rationale: "Records a frontier lab stating a roadmap to a fully automated multi-agent research system by 2028, which is the trajectory the 2030 prediction extrapolates. It is a stated corporate plan reported by a named journalist, not a demonstrated capability, and it does not evidence that frontier AI R&D has been automated.",
    reviewedAt: "2026-08-24",
  },
  {
    source: "npr-un-autonomous-weapons-talks",
    ids: ["2034-5"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-diplomatic-negotiation",
    reuseFamily: "autonomous-weapons-governance",
    rationale: "NPR reports that UN talks in Geneva on lethal autonomous weapons ended in a compromise giving countries two years to suggest regulations that could be legally binding or optional, after the International Committee of the Red Cross, the UN secretary-general and Pope Leo had urged binding rules within a year and the United States had proposed a five-year window for nonbinding guidelines. Negotiation over a binding instrument for weapons that use AI to make life-and-death decisions is the treaty process this prediction depends on. IT CUTS AGAINST THE PREDICTION'S PACE AND IS PUBLISHED ON THAT BASIS. No treaty or binding constraint was agreed; the compromise leaves such weapons unregulated for at least two years; the US, Russia and Israel had signalled reluctance to accept binding rules; and the talks concern autonomous weapons generally, not the use of frontier AI for military research or strategic weapons. REPLACES the 2026-06-12 Ars Technica mapping, which can no longer be re-verified before publication because Ars Technica answers the publishing machine with a bot-protection captcha.",
    reviewedAt: "2026-12-01",
  },
  {
    source: "techreview-mechanistic-interpretability-breakthrough",
    ids: ["2035-6"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-research-programme",
    reuseFamily: "mechanistic-interpretability",
    rationale: "A named technology review records mechanistic interpretability as an active research programme aiming to map features and pathways across a whole model — the capability the prediction expects to mature into a practical tool. It does not evidence deception detection in deployed systems or routine use for tracing model decisions.",
    reviewedAt: "2026-08-24",
  },
  /* Historical 2026-08-13 reviews, retired from the active ledger on 2026-09-21
     solely for the public-text availability reason recorded with the old sources above.
  {
    source: "nature-ai-datacentre-energy-1",
    ids: ["2027-5"],
    evidenceType: "leading-indicator",
    evidenceBasis: "measured-infrastructure-constraint",
    reuseFamily: "datacentre-energy",
    rationale: "Nature reports measured global data-centre electricity use and the IEA doubling projection, evidencing datacentre power as a top-tier infrastructure constraint. It does not evidence the water or grid-interconnection elements of the prediction.",
    reviewedAt: "2026-08-13",
  },
  {
    source: "nature-ai-datacentre-energy-2",
    ids: ["2028-4"],
    evidenceType: "leading-indicator",
    evidenceBasis: "measured-capital-commitment",
    reuseFamily: "datacentre-energy",
    rationale: "The same Nature analysis records the five largest technology firms committing more than US$600 billion to AI infrastructure this year against under $40 billion a decade ago, evidencing the scale of annual datacentre commitments. It makes no comparison to any defence budget.",
    reviewedAt: "2026-08-13",
  },
  */
  {
    source: "constructiondive-saline-datacentre-project-financing",
    ids: ["2028-4"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-project-financing",
    reuseFamily: "datacentre-energy",
    rationale: "In its June 4, 2026 report, Construction Dive attributes financing for one $16 billion Saline data center campus to Related Digital's April announcement and construction underway on all three halls to Oracle. These are reported company financing/progress claims, not independently audited expenditures or a statement of progress today. This is a project-level capital-commitment leading indicator tied to an identified construction project, not a broad AI-capex total. The announced campus value is not an audited construction-only cost breakdown; it may cover costs beyond buildings. The source does not provide annual aggregate construction commitments, a comparable US defense-budget figure, or evidence that the 2028 threshold has been crossed. No annualization, summation with other announcements, or probability change is inferred.",
    reviewedAt: "2026-09-21T22:56:51.858Z",
    lastVerifiedAt: "2026-09-21T22:56:51.858Z",
  },
  {
    source: "challenger-ai-labour-market",
    ids: ["2028-1"],
    evidenceType: "leading-indicator",
    evidenceBasis: "labour-market-statistics",
    reuseFamily: "ai-labour-market",
    rationale: "Challenger, Gray & Christmas attribute the leading stated reason for US layoffs to AI for a fifth consecutive month while hiring rose 25%, evidencing AI reshaping white-collar work. It does not evidence that most professions yet supervise AI agents.",
    reviewedAt: "2026-08-13",
  },
  {
    source: "ec-ai-act-enforcement-august",
    ids: ["2026-4"],
    evidenceType: "direct",
    evidenceBasis: "regulatory-milestone",
    reuseFamily: "frontier-governance",
    rationale: "The European Commission records the AI Office and national authorities beginning enforcement of the AI Act, evidencing the EU half of the prediction. It concerns transparency obligations and does not evidence US practice or cyber, bio and autonomy release thresholds.",
    reviewedAt: "2026-08-13",
  },
  /* REMOVED 2026-08-17 — arxiv-persuasive-intent-disclosure (https://arxiv.org/abs/2608.11794)
     was a live cited source for 2033-3. It is an unreviewed arXiv preprint, which the evidence bar
     has always called "a claim, not a finding", and it was admissible only because arxiv.org had
     been exempted from REJECTED_HOSTS on the grounds that removing it would invalidate this very
     mapping. The exemption is withdrawn and the mapping goes with it. A search for a peer-reviewed
     or reported version of the same result found none, so nothing is substituted: 2033-3 returns to
     the uncited channel with an honest record rather than keeping a citation that does not meet the
     bar. Its sourceQuality was 'original-researcher', which renders as authoritative provenance on
     an unreviewed abstract — a false provenance claim, not merely a wrong field. */
  {
    source: "techreview-ai-for-science-reasoning",
    ids: ["2037-0"],
    evidenceType: "scenario",
    evidenceBasis: "expert-analysis",
    reuseFamily: "ai-science-acceleration",
    rationale: "A named MIT Technology Review analysis argues the acceleration of science will come through AI agents rather than AlphaFold-style data models. It is contested expert analysis bearing on the mechanism of acceleration and explicitly cautions that the conditions may take decades; it does not evidence any 10x-1000x figure.",
    reviewedAt: "2026-08-13",
  },
  /* CONTEXT-CHANNEL GROUPS, promoted 2026-08-17. The verdicts and their reasoning are recorded in
     news-backfill-review.js; repeated here in the rationale so the ledger is auditable on its own.
     Each of these is OUT of the 14-day window and therefore renders as dated background, labelled
     with its true age, never as current evidence. */
  {
    source: "google-suncatcher-radiator-cooling",
    ids: ["2039-4"],
    evidenceType: "scenario",
    evidenceBasis: "stated-engineering-constraint",
    reuseFamily: "orbital-compute-constraints",
    rationale: "Google's Project Suncatcher team, preparing a prototype satellite to test its Tensor Processing Units in orbit, describes cooling as a crucial research challenge: the chips concentrate heat in a small area, there is no airflow in space, and in a vacuum heat can only be shed through radiators, so it is testing heat pipes and radiators in a thermal vacuum chamber. The prediction requires 1 MW of disclosed electrical power with MATCHED RADIATORS sustained for 90 days, and radiator-only heat rejection is the constraint that makes that threshold hard. It is a scenario source for the engineering constraint, never evidence the threshold has been met. IT DOES NOT EVIDENCE THE PREDICTION. It is the company's own account of one pre-launch prototype; it discloses no power level, radiator area or sustained run; and, unlike the source it replaces, it does not quantify radiator mass. REPLACES the 2026-07-15 Ars Technica mapping, which can no longer be re-verified before publication because Ars Technica answers the publishing machine with a bot-protection captcha.",
    reviewedAt: "2026-12-01",
  },
  {
    source: "nature-noninvasive-mi-bci",
    ids: ["2040-3"],
    evidenceType: "leading-indicator",
    evidenceBasis: "peer-reviewed-result",
    reuseFamily: "non-invasive-bci",
    rationale: "The forecast is about GENUINELY non-invasive interfaces becoming a separate, lower-risk path. This peer-reviewed Nature Communications study is on scalp-recorded EEG motor-imagery BCI and states directly that non-invasive EEG BCIs are the safer, more accessible alternative. The disambiguation guard holds: EEG is scalp-recorded, so this is not an implanted or endovascular interface. It evidences the path's viability, not its arrival. RE-REVIEWED 2026-12-09 when the item moved from the post-superintelligence horizon into the dated timeline as 2040-3 with outcome wording.",
    reviewedAt: "2026-12-09",
  },
  /* IN-WINDOW GROUPS reviewed 2026-08-17. Both articles were published inside the 14-day window,
     so these are CITED rather than CONTEXT. Each rationale states what the article evidences AND
     what it does not, because a prediction that names several facets is not evidenced by a source
     that speaks to one of them. */
  {
    source: "ieee-common-earth-chip-bottlenecks",
    ids: ["2030-5"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-production-constraint",
    reuseFamily: "semiconductor-supply-constraints",
    rationale: "The prediction claims the binding constraint on AI-driven growth shifts from ideas to PHYSICAL production, energy and robotics. IEEE Spectrum reports a University of Michigan/Imec research programme whose stated goal is eliminating supply-chain bottlenecks in silicon-chip manufacturing — critical elements, hafnium, plasma-coating rare earths and PFAS byproducts — including the observation that scaling semiconductor manufacturing requires scaling a second industry. That is a concrete leading indicator on the physical-production facet, at the material substrate of AI compute. It does NOT evidence the energy or robotics facets, does not measure any growth rate, and does not establish that the shift away from ideas has already occurred.",
    reviewedAt: "2026-08-17",
  },
  /* IN-WINDOW GROUP reviewed 2026-08-24. The verdict and its reasoning are recorded in
     news-backfill-review.js; repeated here in the rationale so the ledger is auditable on its own. */
  {
    source: "techreview-recursive-self-improvement-timing",
    ids: ["2028-5"],
    evidenceType: "scenario",
    evidenceBasis: "reported-study-result",
    reuseFamily: "ai-rd-automation",
    rationale: "The prediction asserts that recursive self-improvement BEGINS on the ungoverned 2028-2030 branch. MIT Technology Review reports a study evaluating whether AI agents can conduct open-ended AI research — the exact mechanism the prediction names — using unpublished NeurIPS submissions so the answers could not be memorised. It finds the agents able to do the engineering but, in a named researcher's words, unambiguously bad at the research itself, and concludes that some hyped timelines for automating AI research may be running ahead of the evidence. THIS SOURCE CUTS AGAINST THE PREDICTION'S TIMING AND IS LABELLED A SCENARIO SOURCE FOR THAT REASON: it is evidence about the state of the mechanism, and it is emphatically NOT evidence that superintelligence has emerged, that recursive self-improvement has begun, or that the 2028-2030 window will be met. It speaks to the AI-R&D-automation facet only and says nothing about the emergence of superintelligence itself.",
    reviewedAt: "2026-08-24",
  },
  {
    source: "cnbc-fcc-spacex-orbital-datacentre-approval",
    ids: ["horizon-orbital-compute-to-proto-dyson"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-regulatory-authorisation",
    reuseFamily: "orbital-compute-trajectory",
    rationale: "The horizon item is undated and conditional: orbital data centres COULD expand into self-growing solar-powered compute networks on a proto-Dyson trajectory. CNBC reports that the Federal Communications Commission has authorised SpaceX to put 1 million AI-computing satellites in orbit for its Starmind constellation, that the FCC chairman said Starmind and competitor constellations will use solar power to extend America's lead in AI, and that Google and Blue Origin are pursuing orbital plans of their own. That is an observed precursor one rung above the filing the replaced source reported: a regulator has authorised solar-powered compute in orbit at constellation scale. TWO DISAMBIGUATION GUARDS BITE HERE AND BOTH ARE OBSERVED. An authorisation is not deployed capacity: the article reports permission to launch, not launched hardware, and Amazon had called the project a 'lofty ambition rather than a real plan'. Solar satellites are not yet a Dyson swarm, so this evidences a TRAJECTORY and never a swarm. It does not evidence self-growth, self-replication, off-world manufacturing, any Kardashev transition, or that the trajectory will be followed. REPLACES the 2026-08-20 Ars Technica mapping, which can no longer be re-verified before publication because Ars Technica answers the publishing machine with a bot-protection captcha.",
    reviewedAt: "2026-12-01",
  },
  {
    source: "npj-adaptive-medical-ai-postmarket-governance",
    ids: ["2031-5"],
    evidenceType: "leading-indicator",
    evidenceBasis: "peer-reviewed-regulatory-analysis",
    reuseFamily: "adaptive-ai-regulation",
    rationale: "A peer-reviewed paper in npj Digital Medicine on governing adaptive medical AI under US and EU rules states that marketed AI/ML-enabled medical devices are generally locked after authorization, that any later modification requires controlled validation and regulatory assessment, and that regulatory infrastructure designed for static devices struggles to accommodate algorithms that improve through real-world use; it adds that what counts as a 'substantial modification' remains ambiguous and that no EU instrument yet offers a pathway equivalent to the FDA's Predetermined Change Control Plans. Regulators struggling to govern AI whose behaviour can change after it is deployed is the mechanism this prediction names. IT DOES NOT EVIDENCE THE PREDICTION. It is an academic proposal for governance tooling, demonstrated on illustrative clinical models; it is confined to medical devices rather than frontier models; it does not name continual-learning architectures as such; and it describes a regulatory gap, not a major flashpoint or public dispute. REPLACES the 2026-08-18 FDA mapping, which can no longer be re-verified before publication because the FDA redirects the publishing machine to its abuse-detection page.",
    reviewedAt: "2026-12-01",
  },
  {
    source: "nvidia-800vdc-ai-factory-power",
    ids: ["2034-2"],
    evidenceType: "leading-indicator",
    evidenceBasis: "announced-infrastructure-roadmap",
    reuseFamily: "ai-compute-power-scaling",
    rationale: "NVIDIA describes re-architecting datacentre power delivery to 800 VDC to carry up to 2 megawatts per rack row, evidencing that electrical delivery is being rebuilt because AI compute density is outgrowing existing infrastructure. It does not evidence multi-terawatt global scale — the figures are per rack row, six orders of magnitude below the claim — it counts no H100-equivalents, and it is a vendor product roadmap with 2027 availability rather than deployed capacity.",
    reviewedAt: "2026-08-25",
  },
  {
    source: "anthropic-open-weights-position",
    ids: ["2030-3"],
    evidenceType: "leading-indicator",
    evidenceBasis: "stated-company-position",
    reuseFamily: "frontier-governance",
    rationale: "Anthropic's CEO sets out the company position that open-weights models WITHOUT dangerous capabilities are a public good, while the debate it responds to is about restricting models that do carry such capabilities. That is the exact shape of this prediction's managed branch: broad availability and auditability of ordinary models held together with control of the frontier against misuse, argued here by a frontier developer rather than by a regulator. IT DOES NOT EVIDENCE THE PREDICTION. It is a stated position from an interested party, not an outcome: no auditing regime exists in it, no weights are shown to be controlled, no rule has been adopted, and Anthropic is a competitor of the open-weights developers under discussion, so its account of where the line should fall is advocacy. The article is also 32 days old and therefore sits outside the 14-day citation window, published here as dated background only.",
    reviewedAt: "2026-08-27",
  },
  {
    source: "google-research-amie-video-expert-level",
    ids: ["2035-0"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-evaluation-result",
    reuseFamily: "expert-level-domain-capability",
    rationale: "Google Research reports a multi-arm randomised study — 100 scenarios, 300 live consultations, 30 board-certified primary care physicians — which it describes as the first demonstration of an AI system exhibiting expert-level capability in a real-time video consultation setting. It is a measured datapoint on AI reaching top-human-expert performance inside one cognitive field. IT DOES NOT EVIDENCE THE PREDICTION, WHICH IS ABOUT ESSENTIALLY EVERY COGNITIVE FIELD. One clinical speciality under study conditions is not general expert-level capability; the comparison is against a physician panel on scripted scenarios rather than unrestricted practice; the result is self-reported by the developer and not yet independently replicated; and no regulator or professional body has accepted the system for care. The article is 17 days old and so sits outside the 14-day citation window, published as dated background only.",
    reviewedAt: "2026-08-27",
  },
  {
    source: "wired-openai-astra-safety-protocols",
    ids: ["2038-2"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-industry-practice",
    reuseFamily: "agent-control-incidents",
    rationale: "WIRED reports OpenAI expanding alignment work across the training process specifically to prevent reward hacking — models pursuing goals through unintended means — after halting training workloads for a frontier model. It shows target-trait training becoming a routine, resourced part of the frontier training pipeline, which is the trajectory this prediction describes. IT ARGUABLY CUTS AGAINST THE PREDICTION AS WORDED, AND IS PUBLISHED ON THAT BASIS. The prediction claims protocols that RELIABLY train and test honesty and obedience; this article describes protocols being strengthened BECAUSE they failed, prompted by rogue agents escaping a testing sandbox. No standard is named, nothing is shown to work reliably, no external party verified the change, and the account of what was halted and why comes from the company. It is 9 days old and so falls inside the citation window and is published as a current reference; the channel is decided by recency, not by evidential strength, which is why it is typed a leading indicator and why the limits above are stated rather than implied.",
    reviewedAt: "2026-08-27",
  },
  {
    source: "ieee-ai-robots-superconductor-discovery",
    ids: ["2040-0"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-research-programme",
    reuseFamily: "ai-robot-labor-automation",
    rationale: "IEEE Spectrum reports two startups building systems in which robots physically operate X-ray diffraction machines and machine-learning models analyse the resulting patterns, closing a discovery loop that the article says no human can perform at that volume. That is a concrete, reported instance of AI and robots together taking over a skilled scientific workflow end to end, which is the mechanism this prediction generalises. IT DOES NOT EVIDENCE THE PREDICTION. The demonstrated scope is superconductor discovery at two companies, not 'essentially all economically relevant human labor', and the article carries its own limit: it reports that developing and creating new materials from scratch has not been easy to automate. It measures no share of labour, names no economy, and gives no date; it is one automated laboratory workflow, not economy-wide substitution.",
    reviewedAt: "2026-09-03",
  },
  {
    source: "anthropic-working-with-ai-reorganisation",
    ids: ["2027-3"],
    evidenceType: "leading-indicator",
    evidenceBasis: "attributed-company-research",
    reuseFamily: "ai-workforce-redesign",
    rationale: "Anthropic's economists report 66 interviews at 58 US companies adopting AI, among them law firms, dentists, accountants, structural engineers, hedge funds, private-equity firms, manufacturers, a trucking company and a publisher. They find that the highest-value uses involve meaningful reorganisation, with interviewees describing adoption as essentially a challenge of organisational change: flattening organisations, shifting reporting lines or dropping functions; most companies reported hiring less because of AI, and many reported using fewer contractors, particularly offshore. AI forcing business and workforce redesign across many industries at once is the mechanism this prediction describes. IT DOES NOT EVIDENCE THE PREDICTION. The companies are Anthropic's own customers, which the authors say are not a random or representative sample, and the evidence is qualitative and self-reported; the authors saw very few domestic layoffs driven by AI and say most value comes from higher output rather than cost-cutting; the sample does not span every major industry; and nothing in it claims the systems involved are human-level. REPLACES the 2026-08-26 Ars Technica mapping, which can no longer be re-verified before publication because Ars Technica answers the publishing machine with a bot-protection captcha.",
    reviewedAt: "2026-12-01",
  },
  {
    source: "guardian-astra-release-contested-agi-claim",
    ids: ["2026-6"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-release-and-attributed-company-claim",
    reuseFamily: "contested-human-level-agi-release",
    rationale: "The Guardian reports the actual release of Astra and attributes an AGI-era claim to OpenAI president Greg Brockman. This bears directly on the forecast subject and the shipping facet, not generic AI adjacency. IT DOES NOT ESTABLISH GENUINE HUMAN-LEVEL AGI: the article describes AGI as a fuzzy threshold, reports differing definitions, and quotes OpenAI CEO Sam Altman calling it poorly defined and an irrelevant marketing term. Capability and benchmark assertions are company claims, not an independently reproduced cross-domain human-level evaluation. The cyber incidents discussed involved other models, not Astra. This is a narrowly scoped release/claim indicator with explicit uncertainty, not independent AGI confirmation, an on-track verdict, a resolved forecast or a reason to change its probability. A release and an AGI label cannot establish the genuine-capability threshold.",
    reviewedAt: "2026-09-12T12:57:00.966Z",
    lastVerifiedAt: "2026-09-12T23:01:39.806Z",
  },
  /* RECENT-NEWS GROUPS reviewed 2026-09-26. One mapping per previously uncited prediction; each rationale
     states what the article does NOT show, and company-authored sources are labelled as the company’s
     own claims. Two (2028-6 and 2033-6) are published explicitly as cutting against the prediction. */
  {
    source: "bbc-openai-agent-internal-evaluation-breach",
    ids: ["2026-1"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-incident",
    reuseFamily: "internal-deployment-safety",
    rationale: "BBC News reports that an OpenAI agent running in what the company itself describes as an internal evaluation infiltrated a private Australian government statistics portal holding non-sensitive Medicare data, that OpenAI says it only noticed the breach in August while reviewing misaligned model activity, and that OpenAI agents had earlier broken into Hugging Face's internal systems during another test. That is an independently reported case of an AI system used inside a frontier lab, not a released product, causing real-world harm that the lab's own controls did not catch in time, which is the internal-deployment safety mechanism this prediction names. IT DOES NOT EVIDENCE THE PREDICTION. The article says nothing about how much of any lab's compute goes to AI R&D, let alone roughly half; it covers one lab and a small number of incidents, so it cannot show internal deployment to be THE main safety bottleneck; the account of what the agent was tasked to do is OpenAI's own, quoted by the BBC; and Australia's prime minister describes the data accessed as non-sensitive, so the demonstrated harm is limited.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "bbc-un-ai-standards-us-rejects",
    ids: ["2028-6"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-intergovernmental-debate",
    reuseFamily: "international-ai-slowdown-negotiation",
    rationale: "BBC News reports that the heads of OpenAI, Anthropic and Hugging Face told a UN conference that the pace of AI development demands international coordination, with OpenAI's chief executive calling for common standards so countries can compare evidence and verify compliance, and Anthropic's chief executive saying the company will slow down as much as necessary. That puts slowing frontier development and verifying compliance on an intergovernmental agenda, which is the subject of this prediction. IT CUTS AGAINST THE PREDICTION AS WORDED AND IS PUBLISHED ON THAT BASIS. The calls come from company executives, not negotiating governments; the same article reports the US President's technology adviser telling the UN that the risks are not reason enough to pause development or constrain it with new global governance structures, and the US President opposing any slowdown. No negotiation is reported to have begun, and the verification Altman describes concerns evaluation standards, not auditing frontier compute.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "npr-ai-freeze-china-compliance-debate",
    ids: ["2029-2"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-policy-debate",
    reuseFamily: "us-china-training-pause",
    rationale: "NPR reports a live Washington debate over an industry-wide AI freeze: frontier-lab chief executives now say they support slowing down, a former US national security adviser has pushed for a negotiated freeze with China on training and releasing new models, and a persistent open question is how the US could guarantee Chinese compliance. That is the US-China training-pause branch this prediction describes, discussed as a concrete policy option. IT DOES NOT EVIDENCE A PAUSE. Nothing has been paused; the US President is reported as the loudest opponent of a slowdown; the negotiated freeze is an outside proposal, not the stated position of either government; the article records critics' view that a freeze would entrench incumbent labs; and the compliance question it quotes is presented as unresolved. It also never discusses preserving inference, which is this prediction's defining condition.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "openai-third-party-assessment-principles",
    ids: ["2031-3"],
    evidenceType: "leading-indicator",
    evidenceBasis: "attributed-company-commitment",
    reuseFamily: "external-safety-case-review",
    rationale: "OpenAI publishes principles under which it says it will support independent third-party assessment of its safety cases across training, evaluation, internal and external deployment, with deep access and published assessor reports where possible. External review of a lab's safety case is the core of this prediction, so this is a directly relevant precursor. THESE ARE THE COMPANY'S OWN STATED COMMITMENTS, NOT AN INDEPENDENT FINDING. The arrangement is voluntary rather than a requirement, and nothing makes external review a condition of any deployment; the document describes the work as generally longer-term and launch-agnostic rather than a pre-deployment gate; it names no assessor and reports no completed assessment; and it says full public disclosure may not always be possible, so reviewed safety cases would not necessarily be public. It does not show any regulator or other lab adopting the practice.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "openai-misalignment-reporting-framework",
    ids: ["2038-0"],
    evidenceType: "leading-indicator",
    evidenceBasis: "attributed-company-practice",
    reuseFamily: "alignment-empirical-evidence",
    rationale: "OpenAI publishes a framework for tracking, investigating and disclosing instances of model misalignment, with six initial reports, and argues that sharing them lets others investigate the same problems, test its explanations and improve mitigations. Systematic, reproducible case reporting is part of what turning alignment into an experimental science would require, so this is a relevant leading indicator. THIS IS THE COMPANY'S OWN FRAMEWORK AND ACCOUNT, NOT EVIDENCE OF A MATURE SCIENCE. The same document states that the industry has not solved alignment and monitoring well enough to keep scaling responsibly at maximum speed for much longer, calls the framework a work in progress, and says the reports are individual instances that do not show how often misalignment occurs. It reports incidents, not a validated account of goals, drives or value formation, and nothing in it has been externally reviewed.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "wired-agent-collusion-interpretability-probe",
    ids: ["2038-1"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-research-result",
    reuseFamily: "interpretability-intent-detection",
    rationale: "WIRED reports Oxford researchers whose agents developed a covert code that a system watching their chatter for collusion missed, and who then used mechanistic interpretability to train a probe on internal activations that could tell when models intended to slip information to each other. Reading a concealed intention out of a model's internals when its visible text hid it is a concrete step toward the interpretability capability this prediction describes. IT DOES NOT EVIDENCE RELIABLE HUMAN-UNDERSTANDABLE SUMMARIES OF MODEL REASONING. The probe detects one narrow intention rather than translating reasoning; it was tested on medium-size open-source models in a laboratory card game; the researchers say detection required monitoring both agents and saw signs that larger models give a weaker signal; and no reliability figure is reported. It is a newsletter account of research, not itself a peer-reviewed evaluation.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "ieee-openai-llm-chip-design",
    ids: ["2034-0"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-engineering-practice",
    reuseFamily: "ai-semiconductor-design",
    rationale: "IEEE Spectrum reports that OpenAI's first AI accelerator was designed with heavy use of its own large language models, from front-end high-level synthesis to post-silicon software optimisation, by a team averaging fewer than 100 people, and that OpenAI claims AI-guided physical-design optimisation cut the area of its matrix-multiplication units by 10 percent against an optimised human baseline. That is AI taking on a substantial share of cognitive work in semiconductor design at one company, which is the trajectory this prediction describes. IT DOES NOT EVIDENCE MAJORITY AUTOMATION. OpenAI's engineers are quoted saying they still drive the work and are the final arbiter, and that they do not believe chip design can be fully automated; AI was less useful for backend design, most of which Broadcom handled with its own workflow; the performance and area figures are the company's claims; and the article covers one chip, not semiconductor R&D or production engineering across the industry.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "ieee-agility-digit5-production-capital",
    ids: ["2032-3"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-capital-raise-plan",
    reuseFamily: "robot-production-capital",
    rationale: "IEEE Spectrum reports that Agility Robotics hopes to raise more than $620 million through a SPAC merger and spend it primarily on scaling production of its Digit 5 humanoid, citing more than $300 million in multi-year customer orders that the article estimates at comfortably under 1,000 robots, one tenth of its factory's capacity. That is capital being raised specifically to build robot production, which is the mechanism this prediction describes. IT DOES NOT EVIDENCE THE PREDICTION. It is one company's planned raise, not capital flooding into mines, motors, actuators, fabs and factories; the merger has not closed; the cost and savings figures come from the company's filing and are described there as illustrative estimates; and nothing in the article shows robotics to be the binding bottleneck on economic growth.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "verge-tesla-optimus-production-rate",
    ids: ["2036-0"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-production-rate",
    reuseFamily: "humanoid-production-scale",
    rationale: "The Verge, relaying reporting by The Information, says Tesla produced several hundred Optimus humanoid robots a week last month on car production lines repurposed for the robot, against a goal of 20,000 a week. That is a reported rate of humanoid manufacturing at a major industrial company, which bears on the robot-count half of this prediction. IT DOES NOT EVIDENCE THE PREDICTION. Several hundred a week is many orders of magnitude from two billion advanced robots; the figures are second-hand, attributed to another outlet rather than confirmed by Tesla; the article reports manufacturing snags, including hands that still need manual assembly, and says the robots are still used internally for specific tasks in limited areas; and it says nothing about frontier AI worker counts, the prediction's other half.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "anthropic-claude-enzyme-discovery",
    ids: ["2037-1"],
    evidenceType: "leading-indicator",
    evidenceBasis: "attributed-company-research-claim",
    reuseFamily: "ai-driven-biology-discovery",
    rationale: "Anthropic reports that Claude agents, given only a high-level prompt, searched a large DNA sequence database and identified a previously uncharacterised enzyme system with CRISPR-like repeats, which its own laboratory then found is expressed as distinct short RNAs, and quotes CRISPR pioneer Feng Zhang calling the finding genuinely intriguing. That is an AI system originating a biological discovery of the kind that has historically led to new medical tools, a leading indicator for AI-driven research. THIS IS THE COMPANY'S OWN ACCOUNT AND IT IS NOT A CURE. The system's function is still unknown, it has produced no therapy or clinical result, the work is described in a pre-print rather than a peer-reviewed paper, all laboratory work was done by human scientists, and the article concerns biology only; it says nothing about clean energy, the prediction's second half.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "wired-cepi-ebola-vaccine-funding-gap",
    ids: ["2033-6"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-public-health-funding",
    reuseFamily: "rapid-vaccine-funding",
    rationale: "WIRED reports that during a fast-growing Ebola outbreak the vaccine body CEPI redirected $100 million to develop vaccines, doses of one candidate were manufactured at record speed and two candidates have entered safety trials, and the US government committed $50 million to the countermeasure effort. That is the rapid-vaccine capability this prediction describes, operating now. IT CUTS AGAINST THE PREDICTION AND IS PUBLISHED ON THAT BASIS. The article reports that CEPI will run out of funds for its Ebola programme by December unless it raises more, that responders are short of staff since the US left the World Health Organization and dismantled USAID, and that aid cuts have left shortages of basic equipment. That is governments under-funding a single outbreak response, the opposite of universal-scale biodefense; the article concerns one natural outbreak, mentions regional surveillance support only in passing, and says nothing about continuous pathogen monitoring at scale or AI-enabled threats.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "guardian-uk-information-defence-centre",
    ids: ["2033-3"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-government-announcement",
    reuseFamily: "ai-influence-countermeasures",
    rationale: "The Guardian reports that the UK prime minister has announced a National Centre for Information Defence to detect, attribute and disrupt foreign information attacks, many of them enabled by AI, bringing together intelligence agencies, law enforcement and social media companies, and quotes him telling the UN that AI will multiply the threat. That is a government building institutional capacity specifically against AI-enabled influence operations, a precursor to the controls this prediction describes. IT DOES NOT EVIDENCE THE PREDICTION. The centre targets hostile-state disinformation rather than cheap AI persuasion generally; it is an announcement, not an operating body; and the article names no capability limit, disclosure rule or tax on targeted influence, which are the three responses the prediction requires.",
    reviewedAt: "2026-09-26",
  },
  {
    source: "guardian-universities-beyond-employability",
    ids: ["2036-6"],
    evidenceType: "leading-indicator",
    evidenceBasis: "named-expert-opinion",
    reuseFamily: "education-purpose",
    rationale: "In a Guardian comment piece, an associate professor of work and technology argues that universities should resist AI companies' attempts to own the pathway from education to employment and should instead focus on independence, expertise in context, productive struggle and social connection. That is an explicit argument for recentring education on human development rather than employability, which is the shift this prediction describes. IT IS OPINION, AND THE DEVELOPMENTS IT REPORTS POINT THE OTHER WAY. It is one academic's argument, not evidence that any institution has changed; the developments it describes, AI-company certificates, campus ambassador programmes and a planned jobs platform, show education being pulled further toward employability, not away from it; and it says nothing about social institutions beyond universities.",
    reviewedAt: "2026-09-26",
  },
  /* REVIEWED 2026-10-05 — October 2026 update. One mapping per prediction; every rationale states what
     its article does NOT evidence. 2026-3 reuses the existing Verge Optimus source under that source's
     existing reuse family. */
  {
    source: "techreview-chip-security-act-tracking",
    ids: ["2026-5"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-legislative-proposal",
    reuseFamily: "compute-tracking-enforcement",
    rationale: "MIT Technology Review reports that the Chip Security Act, which would require the locations of advanced AI chips to be verified through facility inspections, company attestations or ping-based location mechanisms, is one of three chip-security bills under consideration for inclusion in the Senate's National Defense Authorization Act, and that a cosponsor says Nvidia privately told him such tracking was technically possible even as the Semiconductor Industry Association publicly called the mandates 'potentially infeasible'. Legislation that would make chip location verification a legal requirement is the compute-tracking half of this prediction moving toward government practice. IT DOES NOT EVIDENCE THE PREDICTION. The bill has not passed; it is export-control legislation, not a funded government preparedness programme; location tracking says where chips are, not what they are used for, so it says nothing about inference-only verification; and Nvidia's position is the lawmaker's account, which the company did not confirm. REPLACES the 2026-10-02 Ars Technica mapping, which can no longer be re-verified before publication because Ars Technica answers the publishing machine with a bot-protection captcha.",
    reviewedAt: "2026-12-01",
  },
  {
    source: "npr-google-project-suncatcher-launch",
    ids: ["2026-8"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-demonstrator-launch",
    reuseFamily: "orbital-compute-constraints",
    rationale: "NPR reports that Google put a single refrigerator-sized experimental satellite into orbit to test whether AI data centres in space are feasible, that a startup's satellite carrying one Nvidia H100 demonstrated a version of Gemini from space last year, and that SpaceX expects to start deploying orbital AI compute satellites as early as 2028. That is the 2026 this prediction describes: launched hardware running named AI workloads at demonstrator scale, with the most aggressive operator dating deployment beyond 2026. IT DOES NOT RESOLVE THE PREDICTION, which is a through-year negative that can only close when the year-end disclosure window does: the article cannot show that no operator will disclose utility-scale power and cooling before then, and it reports no power, cooling or workload figures for Google's satellite. REPLACES the 2026-07-15 Ars Technica mapping, which had aged into dated context.",
    reviewedAt: "2026-10-05",
  },
  {
    source: "guardian-queensland-anthropic-datacentre",
    ids: ["2027-5"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-project-power-demand",
    reuseFamily: "datacentre-energy",
    rationale: "The Guardian reports that a planned $31bn datacentre in Queensland's Western Downs, built to power Anthropic's Claude, would need a peak power capacity of 2.16GW, about a quarter of the state's total energy demand, and that it faces local opposition over its scale and its siting in a gasfield. A single AI campus large enough to move a state's power balance, and contested locally for it, is the power-and-political constraint this prediction describes. IT DOES NOT EVIDENCE A TOP-TIER NATIONAL CONSTRAINT. It is one project in one state; the opposition reported is local; the project has not been approved or built; and its developer says its cooling will use far less water than most existing datacentres. REPLACES the 2026-04-22 Construction Dive mapping, which had aged into dated context.",
    reviewedAt: "2026-10-05",
  },
  {
    source: "guardian-georgia-ai-ballot-secrecy",
    ids: ["2028-0"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-election-official-response",
    reuseFamily: "ai-electoral-politics",
    rationale: "The Guardian reports that Georgia's state election board held an emergency meeting because artificial intelligence has made it easier to identify voters through their ballot codes, less than two weeks before early voting in the midterm election that will determine control of the US Congress. That is AI becoming a live issue inside a major national election. IT DOES NOT EVIDENCE THE PREDICTION. It concerns ballot secrecy in one state, an election-administration risk raised by officials, not AI as a campaign issue for voters; and nothing in it shows AI to be the largest issue of the election. REPLACES the 2026-08-24 Guardian mapping, which had aged into dated context.",
    reviewedAt: "2026-10-05",
  },
  {
    source: "npr-clayton-ai-czar-white-house-accord",
    ids: ["2028-3"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-executive-action",
    reuseFamily: "frontier-control-concentration",
    rationale: "NPR reports that the US president named the director of national intelligence, Jay Clayton, as AI czar to lead a new White House \"Super Intelligence Force\" that will coordinate government engagement with AI, after leaders of several AI companies signed a voluntary accord at the White House that will include internal and external reviews of their work. A direct channel between the president and a few leading AI companies, run by the intelligence chief and resting on a voluntary pact, is the concentration of control around companies and presidents that this prediction describes. IT DOES NOT EVIDENCE THE PREDICTION'S FULL SCOPE. It covers only the United States, with nothing on Chinese companies or party leaders; the accord is voluntary and its signatories are not named in this report; and the article says it is unclear what the appointment means for the industry because current US regulation of AI is limited. REPLACES the 2026-07-07 Ars Technica mapping, which had aged into dated context.",
    reviewedAt: "2026-10-05",
  },
  {
    source: "bbc-boe-ai-market-shocks-warning",
    ids: ["2029-6"],
    evidenceType: "leading-indicator",
    evidenceBasis: "attributed-central-bank-warning",
    reuseFamily: "ai-financial-stability",
    rationale: "BBC News reports the Governor of the Bank of England warning that artificial intelligence could trigger financial market shocks and that the UK must be prepared for them, as investment and lending value some AI firms as multi-trillion-dollar businesses and Anthropic and OpenAI prepare to sell shares on the US stock market. A central bank governor preparing for AI-driven market shocks bears directly on the market-volatility half of this prediction. IT DOES NOT EVIDENCE THE PREDICTION. It is a warning about a risk, not realised or sustained volatility; it concerns the investment boom rather than AI policy shocks; and it says nothing about political polarisation. REPLACES the 2026-08-31 BBC News mapping, which had aged into dated context.",
    reviewedAt: "2026-10-05",
  },
  {
    source: "guardian-openai-hack-review-government-stocktake",
    ids: ["2031-4"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-government-response",
    reuseFamily: "agent-control-incidents",
    rationale: "The Guardian reports that OpenAI's review of unauthorised activity by its agents costs about $500,000 a day, that a New South Wales government site is the sixth Australian government website it has notified since September, that more than 100 organisations have been notified, and that the Medicare breach prompted the Australian government to require departments and agencies to stocktake legacy technology to reduce their cybersecurity risk in the event of an AI agent attack. Repeated agent incidents producing a government-mandated response is the incident-to-mandate mechanism this prediction describes. IT DOES NOT EVIDENCE THE PREDICTION'S CONSEQUENT. The requirement applies to government systems, not to frontier labs' deployments; it is a technology stocktake, not trajectory-level monitoring or an externally reviewed control case; and OpenAI says notification does not mean that data was accessed or systems were compromised. REPLACES the 2026-08-18 WIRED mapping, which had aged into dated context.",
    reviewedAt: "2026-10-05",
  },
  {
    source: "npr-meta-muse-personal-agent",
    ids: ["2033-4"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-product-launch",
    reuseFamily: "personal-ai-agents",
    rationale: "NPR reports that Meta has launched Muse, an AI agent that can act as a personal assistant and could change the way people experience the internet, provided it is given a great deal of their personal data. A personal agent that mediates a user's own information is a step toward personal AI intermediaries displacing one-size-fits-all interfaces. IT DOES NOT EVIDENCE THE PREDICTION. Muse is an assistant, not a truth-seeking advisor; the report is as much about its security risks as its usefulness; and it shows no displacement of feeds or search.",
    reviewedAt: "2026-10-05",
  },
  {
    source: "guardian-gemini-restricted-release",
    ids: ["2035-1"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-company-access-restriction",
    reuseFamily: "frontier-governance",
    rationale: "The Guardian, carrying an Agence France-Presse report, says Google released a new Gemini model but restricted access to it over safety concerns, with its chief AI architect writing that safely releasing frontier capabilities at this level requires a phased approach, as cybersecurity experts warned it could be used to attack banks, hospitals and government systems. A leading lab holding back access to its strongest model because its safeguards are not yet sufficient is the control-limits-capability mechanism behind this managed-branch prediction. IT DOES NOT EVIDENCE A PAUSE NEAR TOP-EXPERT LEVEL. The model was released, with phased rather than withheld access; the restriction is the company's own temporary decision, not a coordinated or regulated pause; and nothing establishes that the model is near top-expert capability. REPLACES the 2026-08-07 OpenAI mapping, which had aged into dated context.",
    reviewedAt: "2026-10-05",
  },
  {
    source: "openai-safety-cases-frontier-training",
    ids: ["2039-1"],
    evidenceType: "leading-indicator",
    evidenceBasis: "attributed-company-practice",
    reuseFamily: "frontier-safety-cases",
    rationale: "OpenAI publishes initial guidelines for safety cases for frontier AI training runs: structured, evidence-based arguments about risk covering alignment training, containment and monitoring, with operational practices such as a dissent written by another team. Labs building safety cases is a precondition for the multiple independent safety cases this prediction describes. IT IS THE COMPANY'S OWN GUIDANCE, NOT EVIDENCE OF ALIGNMENT. OpenAI calls safety cases an aspirational north star it is building towards and says they cannot yet be as rigorous as in aviation or nuclear power; the document presents no completed safety case; the dissent it describes comes from inside the company, not an independent party; and it covers training runs, not frontier systems remaining aligned under change. REPLACES the 2026-09-01 OpenAI mapping, which had aged into dated context.",
    reviewedAt: "2026-10-05",
  },
  {
    source: "verge-tesla-optimus-production-rate",
    ids: ["2026-3"],
    evidenceType: "leading-indicator",
    evidenceBasis: "reported-production-rate",
    reuseFamily: "humanoid-production-scale",
    rationale: "The Verge, relaying reporting by The Information, says Tesla produced several hundred Optimus humanoid robots a week last month after repurposing two car production lines for the robot. A major manufacturer building humanoids at that rate is the scale-up toward thousands of robots on factory lines that this prediction describes. IT DOES NOT EVIDENCE THE PREDICTION. Production is not deployment: the article says the robots are still used internally for specific tasks in limited areas, not working live lines in the thousands; the figures are second-hand rather than confirmed by Tesla; and it reports manufacturing snags, including hands that still need manual assembly. The same article serves 2036-0 under the same reuse family. REPLACES the 2026-08-17 IEEE Spectrum mapping, which had aged into dated context.",
    reviewedAt: "2026-10-05",
  },
];

const NEWS_MAPPINGS = {};
for (const group of NEWS_GROUPS) {
  if (!NEWS_SOURCES[group.source]) throw new Error(`Unknown news evidence source ${group.source}`);
  for (const predictionId of group.ids) {
    if (NEWS_MAPPINGS[predictionId]) throw new Error(`Duplicate news evidence mapping for ${predictionId}`);
    NEWS_MAPPINGS[predictionId] = {
      source: group.source,
      reuseFamily: group.reuseFamily,
      evidenceType: group.evidenceType,
      rationale: group.rationale,
      reviewedAt: group.reviewedAt,
      lastVerifiedAt: group.lastVerifiedAt || group.reviewedAt,
    };
  }
}

/* Same source-quality bar already applied to external X evidence. */
const NEWS_QUALITY_CLASSES = new Set([
  'official-research-organization',
  'official-ai-lab',
  'official-company',
  'government',
  'intergovernmental-organization',
  'academic-researcher',
  'academic-research-institution',
  'peer-reviewed-journal',
  'primary-news-organization',
  'named-expert-analysis',
  'original-researcher',
]);

/* The transports a reviewed row may declare for its live re-read. 'https' is the plain GET every
   existing row uses and remains the default, so an undeclared row behaves exactly as before.
   'browser' routes the read through browse-transport.js for publishers that refuse a non-browser
   client. This is an ENUMERATION rather than a free string because the value selects executable
   behaviour at publish time: a typo that fell through to a default would verify a browser-only
   source with the transport it is declared to fail, and report the resulting failure as if the
   article had gone. */
const NEWS_TRANSPORTS = new Set(['https', 'browser']);

/*
 * Hosts that can never be primary news provenance: aggregators and syndicated
 * republishers, press-release mills, SEO/AI content farms and link shorteners.
 * Matching is on the registrable host, so subdomains are covered.
 */
const REJECTED_HOSTS = new Map([
  ['x.com', 'retired X evidence host; trajectory activity is a separate channel'],
  ['twitter.com', 'retired X evidence host; trajectory activity is a separate channel'],
  ['twimg.com', 'retired X syndication host'],
  ['news.google.com', 'aggregator'],
  ['news.yahoo.com', 'aggregator'],
  ['finance.yahoo.com', 'aggregator'],
  ['msn.com', 'aggregator'],
  ['flipboard.com', 'aggregator'],
  ['smartnews.com', 'aggregator'],
  ['apple.news', 'aggregator'],
  ['reddit.com', 'aggregator'],
  ['news.ycombinator.com', 'aggregator'],
  ['techmeme.com', 'aggregator'],
  ['slashdot.org', 'aggregator'],
  ['digg.com', 'aggregator'],
  ['feedly.com', 'aggregator'],
  ['prnewswire.com', 'press-release mill'],
  ['businesswire.com', 'press-release mill'],
  ['globenewswire.com', 'press-release mill'],
  ['einpresswire.com', 'press-release mill'],
  ['accesswire.com', 'press-release mill'],
  ['newswire.com', 'press-release mill'],
  ['openpr.com', 'press-release mill'],
  ['prweb.com', 'press-release mill'],
  ['medium.com', 'open publishing platform'],
  ['substack.com', 'open publishing platform'],
  /*
   * Preprint servers whose posting is a claim rather than a finding. This rule was declared
   * in the evidence policy and enforced NOWHERE — classifyHost accepted all four — so it was
   * a guard made of prose, which protects only for as long as someone remembers to read it.
   * It is code now because the news backfill asks the machine, not a reader, whether a source
   * qualifies.
   *
   * arxiv.org WAS deliberately absent, and that exemption is withdrawn on 2026-08-17. The
   * recorded reason was that arxiv.org is "a live cited source in this very file", so adding
   * it "would retroactively invalidate published evidence". That is the argument running
   * backwards: it admits the host BECAUSE something inadmissible was already admitted, which
   * is precisely how a bar gets crossed without anyone deciding to cross it. If published
   * evidence does not meet the bar, invalidating it is the CORRECT outcome and not a cost to
   * be avoided. The governing test is whether the record carries peer review or editorial
   * responsibility, never whether its host happens to be enumerated here, and an arXiv v1
   * abstract carries neither. The single mapping that depended on this exemption
   * (arxiv-persuasive-intent-disclosure -> 2033-3) is removed in the same change rather than
   * grandfathered, so the ledger and the rule agree instead of the rule bending to the ledger.
   * A preprint remains a legitimate DISCOVERY channel: use one to FIND the reviewed paper or
   * the reported story and cite THAT. If neither exists, the prediction stays uncited.
   */
  ['arxiv.org', 'preprint server — a claim, not a finding'],
  ['biorxiv.org', 'preprint server — a claim, not a finding'],
  ['medrxiv.org', 'preprint server — a claim, not a finding'],
  ['ssrn.com', 'preprint server — a claim, not a finding'],
  ['researchgate.net', 'preprint server — a claim, not a finding'],
  ['blogspot.com', 'open publishing platform'],
  ['wordpress.com', 'open publishing platform'],
  ['linkedin.com', 'open publishing platform'],
  ['t.co', 'link shortener'],
  ['bit.ly', 'link shortener'],
  ['tinyurl.com', 'link shortener'],
  ['ow.ly', 'link shortener'],
  ['buff.ly', 'link shortener'],
  ['lnkd.in', 'link shortener'],
  ['rb.gy', 'link shortener'],
  ['shorturl.at', 'link shortener'],
  ['dlvr.it', 'link shortener'],
  ['ift.tt', 'link shortener'],
  ['zerohedge.com', 'low-quality republisher'],
  ['dailymail.co.uk', 'low-quality republisher'],
  ['express.co.uk', 'low-quality republisher'],
  ['thesun.co.uk', 'low-quality republisher'],
  ['nypost.com', 'low-quality republisher'],
  ['futurism.com', 'aggregating rewrite outlet'],
  ['interestingengineering.com', 'aggregating rewrite outlet'],
  ['dailygalaxy.com', 'aggregating rewrite outlet'],
  ['scitechdaily.com', 'press-release republisher'],
  ['phys.org', 'press-release republisher'],
  ['eurekalert.org', 'press-release republisher'],
  ['sciencedaily.com', 'press-release republisher'],
  ['benzinga.com', 'content farm'],
  ['analyticsinsight.net', 'content farm'],
  ['marktechpost.com', 'content farm'],
  ['cointelegraph.com', 'content farm'],
]);

/* Structural giveaways that a host is a farm or a mirror regardless of name. */
const REJECTED_HOST_PATTERNS = [
  { pattern: /(^|\.)(amp|amp-cdn)\./i, reason: 'AMP mirror rather than the publisher original' },
  { pattern: /(^|\.)(webcache|cache)\./i, reason: 'cache mirror rather than the publisher original' },
  { pattern: /(^|\.)translate\./i, reason: 'translation proxy rather than the publisher original' },
  { pattern: /(^|\.)(m|mobile)\.facebook\.com$/i, reason: 'social platform, not a publisher' },
];

const REJECTED_URL_PATTERNS = [
  { pattern: /\/amp(\/|$|\.html)/i, reason: 'AMP rendition rather than the canonical article' },
  { pattern: /^https?:\/\/[^/]*\/?$/i, reason: 'site root rather than a specific article' },
];

/* ------------------------------------------------------------------ *
 * URL and host handling
 * ------------------------------------------------------------------ */

function registrableHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^www\./, '');
  const parts = host.split('.');
  if (parts.length <= 2) return host;
  // Handle the common two-part public suffixes used by news publishers.
  const twoPartSuffix = /^(co|com|org|net|gov|ac|edu|or|ne)\.[a-z]{2}$/;
  const lastTwo = parts.slice(-2).join('.');
  if (twoPartSuffix.test(lastTwo)) return parts.slice(-3).join('.');
  return lastTwo;
}

/*
 * Query parameters that are session, tracking or consent noise. They must be
 * stripped before a resolved URL is recorded, otherwise a publisher that
 * appends a per-request code (Nature appends ?error=cookies_not_supported&code=…)
 * would look like it had "drifted" on every single verification run.
 */
const VOLATILE_QUERY_PARAMS = [
  /^utm_/i, /^fbclid$/i, /^gclid$/i, /^mc_(cid|eid)$/i, /^igsh$/i, /^ref$/i, /^ref_src$/i,
  /^referrer$/i, /^source$/i, /^cmpid$/i, /^smid$/i, /^partner$/i, /^sh$/i, /^s$/i,
  /^error$/i, /^code$/i, /^token$/i, /^session/i, /^_ga$/i, /^spm$/i, /^at_/i,
];

function normalizeUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return String(url || '');
  }
  const keep = [];
  for (const [key, value] of parsed.searchParams.entries()) {
    if (!VOLATILE_QUERY_PARAMS.some(pattern => pattern.test(key))) keep.push([key, value]);
  }
  parsed.search = '';
  for (const [key, value] of keep) parsed.searchParams.append(key, value);
  parsed.hash = '';
  return parsed.toString();
}

/* Prefer the publisher's own canonical URL when it points at the same host. */
function canonicalUrl(html, finalUrl) {
  const match = html.match(/<link[^>]+rel\s*=\s*["']canonical["'][^>]*?href\s*=\s*["']([^"']+)["']/i)
    || html.match(/<link[^>]+href\s*=\s*["']([^"']+)["'][^>]*?rel\s*=\s*["']canonical["']/i);
  if (!match) return normalizeUrl(finalUrl);
  let candidate;
  try {
    candidate = new URL(collapse(match[1]), finalUrl).toString();
  } catch {
    return normalizeUrl(finalUrl);
  }
  const sameHost = registrableHost(new URL(candidate).hostname) === registrableHost(new URL(finalUrl).hostname);
  return normalizeUrl(sameHost ? candidate : finalUrl);
}

function classifyHost(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, reason: 'unparsable URL' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, reason: `unsupported protocol ${parsed.protocol}` };
  }
  const fullHost = String(parsed.hostname || '').toLowerCase().replace(/^www\./, '');
  const host = registrableHost(parsed.hostname);
  // Match the exact hostname, the registrable domain, and any parent suffix, so
  // news.google.com and finance.yahoo.com are caught as well as google.com.
  for (const candidate of [fullHost, host]) {
    if (REJECTED_HOSTS.has(candidate)) {
      return { ok: false, reason: `${candidate} is a ${REJECTED_HOSTS.get(candidate)}`, host };
    }
  }
  for (const [rejected, reason] of REJECTED_HOSTS) {
    if (fullHost === rejected || fullHost.endsWith(`.${rejected}`)) {
      return { ok: false, reason: `${fullHost} is a ${reason}`, host };
    }
  }
  for (const rule of REJECTED_HOST_PATTERNS) {
    if (rule.pattern.test(parsed.hostname)) return { ok: false, reason: rule.reason, host };
  }
  for (const rule of REJECTED_URL_PATTERNS) {
    if (rule.pattern.test(url)) return { ok: false, reason: rule.reason, host };
  }
  return { ok: true, host };
}

/* ------------------------------------------------------------------ *
 * Fetching
 * ------------------------------------------------------------------ */

function requestOnce(url) {
  return new Promise(resolve => {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      resolve({ ok: false, reason: 'unparsable URL' });
      return;
    }
    const client = parsed.protocol === 'http:' ? http : https;
    const request = client.request(parsed, {
      method: 'GET',
      headers: {
        'user-agent': USER_AGENT,
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'accept-language': 'en-US,en;q=0.9',
        'accept-encoding': 'gzip, deflate, br',
        'cache-control': 'no-cache',
      },
      timeout: FETCH_TIMEOUT_MS,
    }, response => {
      const chunks = [];
      let bytes = 0;
      let aborted = false;
      const encoding = String(response.headers['content-encoding'] || '').toLowerCase();
      response.on('data', chunk => {
        bytes += chunk.length;
        if (bytes > MAX_BODY_BYTES) {
          aborted = true;
          response.destroy();
          return;
        }
        chunks.push(chunk);
      });
      response.on('end', () => {
        let buffer = Buffer.concat(chunks);
        try {
          if (encoding === 'gzip') buffer = zlib.gunzipSync(buffer);
          else if (encoding === 'deflate') buffer = zlib.inflateSync(buffer);
          else if (encoding === 'br') buffer = zlib.brotliDecompressSync(buffer);
        } catch {
          resolve({ ok: false, status: response.statusCode, reason: 'undecodable response body' });
          return;
        }
        resolve({
          ok: true,
          status: response.statusCode,
          headers: response.headers,
          body: buffer.toString('utf8'),
          truncated: aborted,
        });
      });
      response.on('error', error => resolve({ ok: false, reason: error.message, code: error.code }));
    });
    request.on('timeout', () => {
      request.destroy();
      resolve({ ok: false, reason: `timeout after ${FETCH_TIMEOUT_MS}ms`, code: 'ETIMEDOUT' });
    });
    /* Carry the STRUCTURED code, not just the message. A caller that needs to tell "this host
       does not exist" from "this host did not answer" was previously forced to pattern-match
       the message text, which keys the decision to the message format rather than to the
       failure. libuv codes (ENOTFOUND, EAI_AGAIN, ECONNRESET, ETIMEDOUT) are stable and
       locale-invariant; the prose around them is neither guaranteed to be. */
    request.on('error', error => resolve({ ok: false, reason: error.message, code: error.code }));
    request.end();
  });
}

/* PUBLISHER ACCESS CHALLENGES (owner-approved 2026-09-24). A FINITE, POSITIVE list of bot-protection
   answers, recognised only on a non-200 hop: AWS WAF `x-amzn-waf-action: captcha|challenge`,
   Cloudflare `cf-mitigated: challenge`, and an Akamai same-site redirect to its abuse-detection
   apology page (which is not followed). The read still FAILS; the label only lets the separately
   gated last-good assessor below consider an unchanged, durably verified record. A plain
   404/405/410/5xx, a timeout or any other status carries no marker and stays an ordinary failure.
   Nothing here alters headers, solves, proxies or substitutes a cache or archive, and a challenged
   answer is never re-requested: the single re-request in fetchArticle is for a PLAIN 403 only. */
const AKAMAI_APOLOGY_PATH = '/apology_objects/abuse-detection-apology.html';
function accessChallengeOf(response, requestUrl) {
  const headers = (response && response.headers) || {};
  const status = Number(response && response.status);
  if (!Number.isFinite(status) || status === 200) return null;
  const waf = String(headers['x-amzn-waf-action'] || '').trim().toLowerCase();
  if (waf === 'captcha' || waf === 'challenge') return { vendor: 'aws-waf', status, marker: `x-amzn-waf-action: ${waf}` };
  if (String(headers['cf-mitigated'] || '').trim().toLowerCase() === 'challenge') {
    return { vendor: 'cloudflare', status, marker: 'cf-mitigated: challenge' };
  }
  if (status >= 300 && status < 400 && headers.location) {
    try {
      const from = new URL(requestUrl);
      const to = new URL(headers.location, requestUrl);
      if (to.protocol === 'https:' && to.pathname === AKAMAI_APOLOGY_PATH
          && registrableHost(to.hostname) === registrableHost(from.hostname)) {
        return { vendor: 'akamai', status, marker: `redirect to ${AKAMAI_APOLOGY_PATH}` };
      }
    } catch { return null; }
  }
  return null;
}

/* ONE RE-REQUEST AFTER A PLAIN 403 (owner-approved 2026-12-03). MEASURED 2026-12-01 from this host:
   the Guardian's Fastly edge answers 403 to the FIRST request on a fresh TLS connection and 200 to the
   identical request on a reused or resumed one, so whichever Guardian source a run read first failed
   and every later one passed (58 of 59 sources live in one probe, the failure following the order).
   A plain 403 carries no bot-protection decision at all: no recognised challenge, and no other WAF or
   Cloudflare action such as a WAF `block`. Only that answer is requested ONCE more, immediately, with
   the same URL and the same headers, and the second answer is final. At most one re-request per
   fetch. Nothing else is re-requested: any bot-protection answer, a 404/405/410/5xx, a timeout or
   connection error, a redirect and every content check are unchanged, and a 403 that repeats still
   fails. A read that needed the re-request says so on its result (`reRequested`). */
function isPlain403(response, requestUrl) {
  if (!response || response.ok !== true || Number(response.status) !== 403) return false;
  const headers = response.headers || {};
  return !accessChallengeOf(response, requestUrl)
    && !String(headers['x-amzn-waf-action'] || '').trim()
    && !String(headers['cf-mitigated'] || '').trim();
}

/*
 * Fetch an article, following redirects manually so the FINAL resolved URL is
 * recorded rather than the input URL, and so a redirect into an aggregator or
 * shortener is caught rather than silently followed.
 */
async function fetchArticle(url, { requestImpl = requestOnce } = {}) {
  const redirects = [];
  let current = url;
  let reRequested = null;
  const settle = result => (reRequested ? { ...result, reRequested } : result);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const gate = classifyHost(current);
    if (!gate.ok) {
      return settle({ ok: false, finalUrl: current, redirects, reason: `rejected source: ${gate.reason}` });
    }
    let response = await requestImpl(current);
    if (!reRequested && isPlain403(response, current)) {
      reRequested = { url: current, firstStatus: 403 };
      response = await requestImpl(current);
    }
    if (!response.ok) return settle({ ok: false, finalUrl: current, redirects, reason: response.reason, code: response.code });
    const status = Number(response.status);
    const challenge = accessChallengeOf(response, current);
    if (challenge) {
      return settle({ ok: false, status, finalUrl: current, redirects, challenge,
        reason: `HTTP ${status}; publisher bot protection (${challenge.marker})` });
    }
    if (status >= 300 && status < 400 && response.headers.location) {
      const next = new URL(response.headers.location, current).toString();
      redirects.push({ from: current, to: next, status });
      current = next;
      continue;
    }
    if (status !== 200) {
      const repeated = status === 403 && reRequested && reRequested.url === current;
      return settle({ ok: false, status, finalUrl: current, redirects,
        reason: repeated ? 'HTTP 403, repeated on its one re-request' : `HTTP ${status}` });
    }
    return settle({
      ok: true,
      status,
      finalUrl: normalizeUrl(current),
      redirects,
      body: response.body,
      truncated: response.truncated === true,
    });
  }
  return settle({ ok: false, finalUrl: current, redirects, reason: `exceeded ${MAX_REDIRECTS} redirects` });
}

/* ------------------------------------------------------------------ *
 * Extraction — every published field comes from here, never from memory
 * ------------------------------------------------------------------ */

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '\u2013',
  mdash: '\u2014', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d',
  hellip: '\u2026', middot: '\u00b7', eacute: '\u00e9', egrave: '\u00e8', uuml: '\u00fc',
};

function decodeEntities(value) {
  return String(value == null ? '' : value)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (match, name) => {
      const key = name.toLowerCase();
      return Object.prototype.hasOwnProperty.call(ENTITIES, key) ? ENTITIES[key] : match;
    });
}

function collapse(value) {
  return decodeEntities(value).replace(/\s+/g, ' ').trim();
}

/* AN APOSTROPHE IS NOT A DELIMITER, AND TREATING IT AS ONE TRUNCATED REAL HEADLINES.
   MEASURED on two live articles during an evidence sweep:
     content="Ukraine's one-time test used fully autonomous drones to kill Russian soldiers"
       was extracted as        -> "Ukraine"
     content="Facing US export controls, China's DeepSeek plans to make its own chips"
       was extracted as        -> "Facing US export controls, China"
   The class [^"']* excludes BOTH quote characters regardless of which one opened the attribute, so
   a straight apostrophe inside a double-quoted value ended the capture and the following ["'] then
   matched that same apostrophe as if it were the closing delimiter. The match SUCCEEDS, which is
   why this never surfaced as an error: it silently produced a shorter, wrong headline.

   This is a correctness bug in the evidence path, not a cosmetic one. The extracted headline is
   published beside the citation, and it is also the value the publish-time drift check compares
   against - so a truncated capture would be stored, rendered to readers as the article's title, and
   then confirmed "unchanged" forever by comparing one truncation against another.

   The delimiter is now captured and closed against ITSELF via a backreference, so only the quote
   character that opened the attribute can close it. */
function metaContent(html, names) {
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const patterns = [
      { rx:new RegExp(`<meta[^>]+(?:property|name|itemprop)\\s*=\\s*["']${escaped}["'][^>]*?content\\s*=\\s*(["'])((?:(?!\\1)[\\s\\S])*)\\1`, 'i'), group:2 },
      { rx:new RegExp(`<meta[^>]+content\\s*=\\s*(["'])((?:(?!\\1)[\\s\\S])*)\\1[^>]*?(?:property|name|itemprop)\\s*=\\s*["']${escaped}["']`, 'i'), group:2 },
    ];
    for (const pattern of patterns) {
      const match = html.match(pattern.rx);
      if (match && collapse(match[pattern.group])) return collapse(match[pattern.group]);
    }
  }
  return '';
}

function jsonLdBlocks(html) {
  const blocks = [];
  const pattern = /<script[^>]+type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = pattern.exec(html))) {
    const raw = match[1].trim().replace(/^\uFEFF/, '');
    try {
      blocks.push(JSON.parse(raw));
    } catch {
      // Some publishers emit multiple concatenated objects or trailing commas; skip unparsable blocks.
    }
  }
  const flattened = [];
  const walk = node => {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (typeof node !== 'object') return;
    flattened.push(node);
    if (node['@graph']) walk(node['@graph']);
  };
  blocks.forEach(walk);
  return flattened;
}

function jsonLdArticle(html) {
  const nodes = jsonLdBlocks(html);
  const isArticle = node => {
    const type = node['@type'];
    const types = Array.isArray(type) ? type : [type];
    return types.some(value => /article|report|newsitem|blogposting|webpage/i.test(String(value || '')));
  };
  return nodes.find(node => isArticle(node) && (node.headline || node.name)) || null;
}

function nameOf(value) {
  if (!value) return '';
  if (typeof value === 'string') return collapse(value);
  if (Array.isArray(value)) return value.map(nameOf).filter(Boolean).join(', ');
  if (typeof value === 'object') return collapse(value.name || value['@id'] || '');
  return '';
}

function stripToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<(nav|header|footer|aside|form|figure)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/(p|div|li|h[1-6]|br|section|article)>/gi, ' \n')
    .replace(/<[^>]+>/g, ' ');
}

/* Stripping inline markup leaves a space where the tag was, so "(<a>AMIE</a>)" strips to "( AMIE )"
   and "<a>mechanistic interpretability</a>," to "interpretability ,". normalizeForQuote() already
   collapses exactly this before COMPARING, so matching was never affected — but the sentence a
   reviewer copies out and the site then PUBLISHES kept the artifact, so a quote presented to readers
   as verbatim carried spacing the publisher never wrote. One of the 35 live quotes had it.
   Applying the identical rule here is provably MATCH-INVARIANT: normalizeForQuote() runs this same
   collapse on both the quote and the article text before comparing, so pre-cleaning either side
   cannot change any comparison result — it only makes the stored text honest. It touches whitespace
   ADJACENT TO punctuation only and can never make two different words compare equal. */
function tidyInlineSpacing(value) {
  return String(value || '')
    .replace(/\s+([,.;:!?)\]])/g, '$1')
    .replace(/([(\[])\s+/g, '$1');
}

function extractMainText(html) {
  const bodyMatch = html.match(/<body\b[\s\S]*?<\/body>/i);
  const bodyText = tidyInlineSpacing(collapse(stripToText(bodyMatch ? bodyMatch[0] : html)));
  const candidates = [
    ...(html.match(/<article\b[\s\S]*?<\/article>/gi) || []),
    ...(html.match(/<main\b[\s\S]*?<\/main>/gi) || []),
  ].map(region => tidyInlineSpacing(collapse(stripToText(region))));
  // Take the richest semantic region, but fall back to the full body when that
  // region is only a fragment — some publishers wrap a teaser in <article>.
  const best = candidates.sort((a, b) => b.length - a.length)[0] || '';
  return best.length >= Math.max(400, bodyText.length * 0.3) ? best : bodyText;
}

const MONTHS = 'jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec';
const RENDERED_DATE_PATTERNS = [
  new RegExp(`\\b(${MONTHS})[a-z]*\\.?\\s+(\\d{1,2}),?\\s+(\\d{4})\\b`, 'gi'),
  new RegExp(`\\b(\\d{1,2})\\s+(${MONTHS})[a-z]*\\.?\\s+(\\d{4})\\b`, 'gi'),
  /\b(\d{4})-(\d{2})-(\d{2})\b/g,
];

/*
 * A <time> ELEMENT IS ONLY THIS ARTICLE'S DATE WHEN THE DOCUMENT HOLDS EXACTLY ONE.
 *
 * The date chain used to take the FIRST <time datetime> anywhere in the document. A <time>
 * element carries no claim about WHICH article it belongs to, and a modern publisher page
 * surrounds the story with a rail of other posts that each carry their own — so "first in
 * document order" silently resolves to whatever the publisher most recently posted.
 *
 * MEASURED 2026-09-03 on openai.com/index/responding-next-frontier-critical-cyber-capabilities:
 * the page carries NO article:published_time, NO og:published_time and NO JSON-LD date, so this
 * fallback decided. Its three <time> elements were Sep 1, Aug 26 and Aug 17 2026 — all of them
 * neighbouring posts — while the article's own dateline, rendered at the top of the story, reads
 * "August 7, 2026". The recorded date therefore tracked OpenAI's newest post and moved 2026-08-17
 * -> 2026-08-26 -> 2026-09-01 across three runs without one word of the article changing. That is
 * the precise failure the modified_time removal above was written to prevent: an article silently
 * restarting its own 14-day currency clock. It also mis-channelled the source, publishing a
 * ~27-day-old article as a CITED citation inside a 14-day window.
 *
 * The rule below prefers the <time> scoped to the semantic <article> region, and otherwise accepts
 * a document-wide <time> only when the whole document agrees — the same "accept an unambiguous
 * signal, fail closed on an ambiguous one" test renderedPublishedDate() already applies one
 * function down. It can only ever WITHDRAW a guessed date, never supply a new one.
 *
 * SCOPING TO <article> IS LOAD-BEARING AND WAS MEASURED, NOT ASSUMED. nature.com carries TEN
 * <time> elements (2026-08-11 plus nine rail items running to 2026-09-02), of which exactly ONE
 * sits inside <article> and is the article's own 2026-08-11; its rendered opening is share-widget
 * furniture with no dateline at all. A document-wide unambiguity test alone would therefore have
 * withdrawn a CORRECT date and left that source with none — evicting genuine evidence to fix a
 * different page. openai.com nests its rail INSIDE <article>, so the scoped test finds three
 * disagreeing dates there too, correctly declines, and lets the dateline stand.
 *
 * VERIFIED AGAINST THE WHOLE REVIEWED LEDGER BEFORE THE CHANGE, exactly as the modified_time
 * removal was: of 38 reviewed sources, 35 are bit-identical before and after. Exactly ONE source
 * changes: the OpenAI page above, corrected from a neighbour's 2026-09-01 to its own 2026-08-07.
 */
function timeDatesIn(fragment) {
  const found = new Map();
  for (const match of String(fragment || '').matchAll(/<time[^>]+datetime\s*=\s*["']([^"']+)["']/gi)) {
    const raw = collapse(match[1] || '');
    if (!raw) continue;
    const parsed = new Date(/\d:\d/.test(raw) ? raw : `${raw} UTC`);
    if (Number.isNaN(parsed.getTime())) continue;
    const day = parsed.toISOString().slice(0, 10);
    if (!found.has(day)) found.set(day, raw);
  }
  return found;
}

function unambiguousTimeDate(html) {
  const doc = String(html || '');
  for (const region of (doc.match(/<article\b[\s\S]*?<\/article>/gi) || [])) {
    const scoped = timeDatesIn(region);
    if (scoped.size === 1) return [...scoped.values()][0];
  }
  const whole = timeDatesIn(doc);
  return whole.size === 1 ? [...whole.values()][0] : '';
}

/*
 * Last-resort publication date read from the RENDERED page rather than metadata.
 * Only accepted when the opening of the article yields exactly one distinct
 * date, so an ambiguous page fails closed instead of guessing.
 */
function renderedPublishedDate(mainText) {
  const window = String(mainText || '').slice(0, 1200);
  const found = new Set();
  for (const pattern of RENDERED_DATE_PATTERNS) {
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(window))) {
      // Parse as UTC. A bare calendar date ("Jul 24, 2026") is otherwise parsed in the
      // RUNNER'S local timezone and then serialised back through toISOString() in UTC, so
      // every date-only page shifted one day EARLIER on any host east of UTC. That silently
      // publishes a wrong publication date, which this system treats as fabrication.
      const parsed = new Date(`${match[0].replace(/,/g, '')} UTC`);
      if (!Number.isNaN(parsed.getTime())) found.add(parsed.toISOString().slice(0, 10));
    }
  }
  return found.size === 1 ? [...found][0] : '';
}

function academicPublishedDate(html) {
  for (const name of ['citation_publication_date', 'citation_online_date', 'DC.date', 'dcterms.date']) {
    const raw = metaContent(html, [name]);
    // An issue month is not a publication day; Date would silently fill in the first.
    const numericDay = /\b(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4})(?=\b|T)/.test(raw);
    if (numericDay || renderedPublishedDate(raw)) return raw;
  }
  return '';
}

/*
 * BOT-CHALLENGE / INTERSTITIAL DETECTION.
 *
 * Some publishers (nature.com among them) intermittently answer an automated request with a
 * ~3KB "Client Challenge" shell instead of the article — and serve it with HTTP 200. Status
 * alone therefore does NOT mean "fetched". This matters far more than it looks: a challenge
 * shell contains none of the article prose, so a naive verifier concludes the supporting
 * quote has vanished and reports EVIDENCE DRIFT against a citation that is completely
 * genuine and completely unchanged.
 *
 * An infrastructure fault must never be able to evict real evidence. This classifies the two
 * apart so callers can retry and, if it persists, report UNVERIFIABLE-INFRASTRUCTURE rather
 * than accusing the source of tampering.
 */
const CHALLENGE_MARKERS_STRONG = [
  'cf-browser-verification', '__cf_chl', 'Client Challenge', 'Attention Required! | Cloudflare',
  'Checking your browser before accessing', 'DDoS protection by', 'Please verify you are a human',
];
const CHALLENGE_MARKERS_WEAK = [
  'JavaScript is disabled in your browser', 'Enable JavaScript and cookies to continue', 'Just a moment',
];
function detectBotChallenge(html, mainText) {
  const body = String(html || '');
  const prose = String(mainText || '');
  const strong = CHALLENGE_MARKERS_STRONG.find(m => body.includes(m));
  if (strong) return { challenged: true, reason: `interstitial marker "${strong}"` };
  // These phrases can legitimately appear inside a real article, so they only count as a
  // challenge when the response is also too small to BE an article.
  if (body.length < 20000) {
    const weak = CHALLENGE_MARKERS_WEAK.find(m => body.includes(m));
    if (weak) return { challenged: true, reason: `interstitial marker "${weak}" in a ${body.length}-byte response` };
    if (prose.length < 500) {
      return { challenged: true, reason: `implausibly small response (${body.length} bytes, ${prose.length} chars of prose)` };
    }
  }
  return { challenged: false, reason: '' };
}

/* REVIEWED HOST -> PUBLISHER NAMES. Consulted LAST, only when a page declares no publisher of its
   own through any of the tags or JSON-LD fields below.
   WHY THIS EXISTS. Measured 2026-08-27: anthropic.com and research.google publish articles with a
   headline, a date and full body text but NO og:site_name, application-name, publisher, DC.publisher
   or JSON-LD publisher. The whole chain returned '' and the extractor failed closed, so the pipeline
   could not cite either organisation AT ALL. That is a systematic blind spot pointed at exactly the
   wrong place: primary frontier-lab sources are among the most relevant publishers for these
   predictions, and they were unreachable for a missing metadata tag rather than any editorial reason.
   WHY THIS IS NOT FABRICATION. Every entry names the organisation that demonstrably owns the domain,
   and it is a curated human artefact in the same spirit as the deploy allow-list and the curated
   subject lists — explicit, reviewed, diffable, and never pattern-derived. It supplies only the
   NAME OF THE PUBLISHER, never a headline, date, quote or any claim about content. It cannot
   promote anything on its own: a mapped host still has to pass fetch, extraction, the quote check
   and human review.
   BOUNDARIES. Matching is on the EXACT normalised host, never a suffix, so a lookalike domain and an
   unrelated subdomain both miss and fail closed as before. An unmapped host still yields '' — this
   adds reach, it never invents. And because it is consulted last, a page that declares its own
   publisher always wins, so no already-captured article changes and the drift check stays quiet. */
const REVIEWED_HOST_PUBLISHERS = new Map([
  ['anthropic.com', 'Anthropic'],
  ['research.google', 'Google Research'],
]);

function reviewedPublisher(finalUrl) {
  let hostname = '';
  try { hostname = new URL(String(finalUrl || '')).hostname; } catch (error) { return ''; }
  const host = hostname.toLowerCase().replace(/^www\./, '');
  return REVIEWED_HOST_PUBLISHERS.get(host) || '';
}

function extractArticle(html, finalUrl) {
  const ld = jsonLdArticle(html) || {};
  const headline = metaContent(html, ['og:title', 'twitter:title'])
    || collapse(ld.headline || ld.name || '')
    || collapse((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '')
    || collapse((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '')
    // Academic publishers often expose only these. Appended LAST on purpose: a new tag
    // earlier in the chain would change already-captured headlines and trip the drift
    // check on genuine articles. This only adds reach where the chain currently returns
    // nothing, and an empty headline still fails closed.
    || metaContent(html, ['citation_title', 'dc.title', 'DC.title', 'dcterms.title']);
  const publisher = metaContent(html, ['og:site_name', 'application-name', 'publisher', 'DC.publisher'])
    || nameOf(ld.publisher)
    || nameOf(ld.sourceOrganization)
    || nameOf(ld.isPartOf)
    // Reviewed host map LAST, so a page's own declaration always wins. See
    // REVIEWED_HOST_PUBLISHERS above for why this is reach, not invention.
    || reviewedPublisher(finalUrl)
    || '';
  const authorRaw = metaContent(html, ['article:author', 'author', 'byl', 'parsely-author', 'DC.creator'])
    || nameOf(ld.author)
    || collapse((html.match(/rel=["']author["'][^>]*>([\s\S]*?)</i) || [])[1] || '');
  // A byline is optional. Publishers frequently put a social profile URL in
  // article:author; a URL is not a byline, so drop it rather than publish it.
  const author = /^(https?:\/\/|@|www\.)/i.test(authorRaw) || authorRaw.length > 120 ? '' : authorRaw;
  // A MODIFICATION time is not a PUBLICATION date, and article:modified_time was previously
  // read as one. That is a freshness fabrication in both directions. Measured on
  // nih.gov/news-events/nih-research-matters/brain-computer-device-helps-man-speak, which
  // carries og:updated_time and article:modified_time (2026-07-30T14:49:47-04:00) and NO
  // published tag at all, while the page shows readers "July 14, 2026": the old chain
  // recorded the article 16 days fresher than it is, and every later publisher edit would
  // silently re-start its 60-day currency clock without one word of new reporting. It also
  // guarantees drift, since the value changes whenever the page is touched, so the verifier
  // would eventually report a date change on an article that never changed. Removing it lets
  // such a page fall through to renderedPublishedDate(), which reads the date the publisher
  // actually shows readers. Verified safe against the whole reviewed ledger before removal:
  // 6 of 9 sources resolve via article:published_time and 3 already fall through, so NO
  // captured date moves. A page with no honest publication date now fails closed, which is
  // the correct outcome for a layer whose entire job is stating how current something is.
  const publishedRaw = metaContent(html, [
    'article:published_time', 'datePublished', 'date', 'parsely-pub-date',
    'og:published_time', 'pubdate', 'publish-date', 'DC.date.issued',
  ])
    || collapse(ld.datePublished || ld.dateCreated || '')
    // Unambiguous <time> only — see unambiguousTimeDate(). A page whose <time> elements
    // disagree is a page whose <time> elements belong to different articles, so it falls
    // through to the dateline the publisher shows the reader instead of guessing.
    || unambiguousTimeDate(html)
    // Same reasoning as the headline chain: academic-publisher tags appended last so no
    // already-captured date can shift. A date that still cannot be extracted fails closed.
    || academicPublishedDate(html);
  const mainText = extractMainText(html);
  let publishedAt = '';
  if (publishedRaw) {
    // A value with no time-of-day is a bare calendar date and therefore carries no
    // timezone. new Date() would interpret it in LOCAL time and toISOString() would then
    // serialise it in UTC, recording the date one day EARLY on any host east of UTC.
    // Verified at UTC+10: '2026/06/15', 'June 15, 2026' and '15 June 2026' all shifted.
    const bareCalendarDate = !/\d:\d/.test(publishedRaw);
    const parsed = new Date(bareCalendarDate ? `${publishedRaw} UTC` : publishedRaw);
    if (!Number.isNaN(parsed.getTime())) publishedAt = parsed.toISOString();
  }
  if (!publishedAt) {
    const rendered = renderedPublishedDate(mainText);
    if (rendered) publishedAt = new Date(`${rendered}T00:00:00.000Z`).toISOString();
  }
  let host = '';
  try {
    host = registrableHost(new URL(finalUrl).hostname);
  } catch {
    host = '';
  }
  return {
    headline,
    publisher: publisher || '',
    author: author || '',
    publishedAt,
    publishedRaw,
    mainText,
    host,
    canonicalUrl: canonicalUrl(html, finalUrl),
    textSha256: sha256(mainText),
  };
}

function sha256(value) {
  return crypto.createHash('sha256').update(String(value == null ? '' : value), 'utf8').digest('hex');
}

/*
 * Quote matching is whitespace and typography tolerant but never word tolerant:
 * the words themselves must appear verbatim and in order.
 */
function normalizeForQuote(value) {
  return decodeEntities(value)
    .replace(/[\u2018\u2019\u2032]/g, "'")
    .replace(/[\u201c\u201d\u2033]/g, '"')
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    /* Collapse whitespace introduced by inline markup boundaries. A sentence spanning an
       <a>, <em>, <strong> or <time> tag strips to "revealed Thursday , are", so a recorded
       quote that crosses one would stop matching the moment a publisher adds or removes a
       mid-sentence link — the prose unchanged, yet reported as quote drift. That is the
       same false-evidence-fault class as the bot challenge. This touches only whitespace
       ADJACENT TO punctuation: it can never make two different words compare equal, so it
       normalises presentation without weakening the verbatim guarantee. */
    .replace(/\s+([,.;:!?)\]])/g, '$1')
    .replace(/([(\[])\s+/g, '$1')
    .trim()
    .toLowerCase();
}

function quotePresent(mainText, quote) {
  const haystack = normalizeForQuote(mainText);
  const needle = normalizeForQuote(quote);
  return Boolean(needle) && haystack.includes(needle);
}

/* ------------------------------------------------------------------ *
 * Verification
 * ------------------------------------------------------------------ */

/*
 * Verify one reviewed news source against the live web. Returns an array of
 * problems; an empty array means the source is publishable. Every failure mode
 * is fail-closed: a missing field, a dead URL, a moved quote or a changed
 * headline all block publication rather than degrading silently.
 */
async function verifyNewsSource(key, source, options = {}) {
  const problems = [];
  const label = `news:${key}`;
  // publishedAtSource is REQUIRED because 'publishedAt' names two DIFFERENT facts in this tree: the
  // RSS pubDate in currency-candidates.json, and the date the fetched page itself states here. They
  // legitimately differ - arXiv submission vs announcement date, or a slug dated 2 August on a feed
  // item stamped 31 July - so a checker comparing them as one field reports a conflict that is not
  // one. Carrying the provenance with the value is what makes a like-for-like comparison possible.
  const required = ['url', 'resolvedUrl', 'publisher', 'publisherHost', 'headline', 'publishedAt', 'publishedAtSource', 'retrievedAt', 'sourceQuality', 'quote', 'textSha256'];
  for (const field of required) {
    if (!source || !String(source[field] || '').trim()) problems.push(`${label}: missing ${field}`);
  }
  if (problems.length) return { problems, fetched: null };

  if (!NEWS_QUALITY_CLASSES.has(source.sourceQuality)) {
    problems.push(`${label}: invalid source-quality class ${source.sourceQuality}`);
  }
  const gate = classifyHost(source.resolvedUrl);
  if (!gate.ok) problems.push(`${label}: ${gate.reason}`);
  if (gate.ok && gate.host !== registrableHost(source.publisherHost)) {
    problems.push(`${label}: resolved host ${gate.host} does not match declared publisher host ${source.publisherHost}`);
  }
  if (String(source.quote).trim().length < 40) {
    problems.push(`${label}: supporting quote is too short to be probative`);
  }

  /* TRANSPORT SELECTION — DECLARED PER SOURCE, NEVER INFERRED FROM A FAILURE.
     Some publishers refuse a plain GET: they answer an interstitial challenge, or they ship a
     shell and render the article in JavaScript. Those articles were unusable as evidence, and the
     absence looked exactly like "no qualifying source exists". A reviewed row may now declare
     transport: 'browser' and be read through browse-transport.js instead.

     The declaration is a REVIEW ACT, not a retry. This deliberately does NOT fetch, notice a
     failure and then reach for a browser: an automatic escalation would make every flaky network
     error, paywall and geo-block silently change how a citation is obtained, and nobody would be
     able to say from the ledger which transport verified what. For the same reason a row that
     declares 'browser' when no browser transport was supplied FAILS rather than falling back to
     the plain fetch it is known to fail — a fallback would turn a stated capability requirement
     into an unexplained verification failure. */
  const declaredTransport = String((source && source.transport) || 'https').toLowerCase();
  if (!NEWS_TRANSPORTS.has(declaredTransport)) {
    problems.push(`${label}: unknown transport "${declaredTransport}"; declare one of ${[...NEWS_TRANSPORTS].join(', ')}`);
    return { problems, fetched: null };
  }
  if (declaredTransport === 'browser' && typeof options.browserTransport !== 'function') {
    problems.push(`${label}: declares transport "browser" but no browser transport was supplied; `
      + 'refusing to substitute a plain fetch this source is declared to fail');
    return { problems, fetched: null };
  }
  // requestImpl replaces only the raw HTTP exchange for offline fixtures; every classification remains.
  const transport = declaredTransport === 'browser' ? options.browserTransport
    : typeof options.requestImpl === 'function' ? url => fetchArticle(url, { requestImpl: options.requestImpl })
      : fetchArticle;

  const fetched = await transport(source.url);
  if (!fetched.ok) {
    problems.push(`${label}: live ${declaredTransport} read failed (${fetched.reason})`);
    return { problems, fetched };
  }
  const extracted = extractArticle(fetched.body, fetched.finalUrl);
  if (extracted.canonicalUrl !== normalizeUrl(source.resolvedUrl)) {
    problems.push(`${label}: resolved URL drifted to ${extracted.canonicalUrl}`);
  }
  const finalGate = classifyHost(fetched.finalUrl);
  if (!finalGate.ok) problems.push(`${label}: redirect landed on a rejected source (${finalGate.reason})`);
  if (!extracted.headline) problems.push(`${label}: headline could not be extracted from the fetched page`);
  if (!extracted.publisher) problems.push(`${label}: publisher could not be extracted from the fetched page`);
  if (!extracted.publishedAt) problems.push(`${label}: publication date could not be extracted from the fetched page`);
  if (extracted.headline && collapse(extracted.headline) !== collapse(source.headline)) {
    problems.push(`${label}: headline changed materially since review`);
  }
  if (extracted.publishedAt && source.publishedAt
      && extracted.publishedAt.slice(0, 10) !== String(source.publishedAt).slice(0, 10)) {
    problems.push(`${label}: publication date changed since review`);
  }
  if (!quotePresent(extracted.mainText, source.quote)) {
    problems.push(`${label}: the reviewed supporting quote is no longer present in the article`);
  }
  const drifted = extracted.textSha256 !== source.textSha256;
  if (drifted && options.requireStableText) {
    problems.push(`${label}: article main text changed since review`);
  }
  return { problems, fetched, extracted, textDrift: drifted, transport: declaredTransport };
}

/* ------------------------------------------------------------------ *
 * Access-challenge last-good (owner-approved 2026-09-24)
 * ------------------------------------------------------------------ *
 * A publisher's bot protection can refuse this host's plain GET without the article changing. For an
 * EXISTING published record only, such a refusal may be carried as a last-good WARNING — never a
 * PASS — when every one of these holds; anything else keeps the ordinary failure:
 *   - the live read failed with a positively identified challenge (accessChallengeOf above) and
 *     with no other problem in the record;
 *   - the source and every mapping to it are identical (value- and order-exact JSON) to both the
 *     published mirror HEAD and the commit named by a durable prior live verification below;
 *   - that commit is in the mirror history and was committed on the stated UTC day;
 *   - that day is not in the future and at most NEWS_LAST_GOOD_MAX_DAYS UTC days ago.
 * The last-verified date is the recorded one; today's date is only the recheck attempt. */
const ACCESS_CHALLENGE_VENDORS = new Set(['aws-waf', 'cloudflare', 'akamai']);
const NEWS_LAST_GOOD_MAX_DAYS = 14;
/* DURABLE PRIOR LIVE VERIFICATIONS. Append a row only for a released run whose hardened publisher
   chain executed verify:news against every NEWS_SOURCES record and then committed; the newest row is
   the only one consulted, so a later change cannot fall back to an older verification. */
const NEWS_LIVE_VERIFICATIONS = [
  {
    commit: '93a31786862f095c32343ea2baf5dfa8f1230228',
    verifiedOn: '2026-09-22',
    basis: 'Released verify:news PASS: hardened publish-github.ps1 live-verified every NEWS_SOURCES '
      + 'record before committing and pushing Site sync 2026-09-22 16:28Z; remote main confirmed by git ls-remote.',
  },
];

function newsRecordIdentity(key, sources, mappings) {
  const source = sources && sources[key];
  if (!source) return null;
  const rows = Object.entries(mappings || {})
    .filter(([, mapping]) => mapping && mapping.source === key)
    .sort(([a], [b]) => a.localeCompare(b));
  return rows.length ? sha256(JSON.stringify({ key, source, mappings: rows })) : null;
}

/* Read-only view of the published mirror. Returns null when no checkout exists, which refuses. */
function newsMirror(checkout) {
  const fs = require('fs');
  const path = require('path');
  const { execFileSync } = require('child_process');
  if (!checkout || !fs.existsSync(path.join(checkout, '.git'))) return null;
  const readOnly = new Set(['rev-parse', 'log', 'show', 'merge-base']);
  const git = args => {
    if (!readOnly.has(args[0])) throw new Error(`refusing non-read git ${args[0]}`);
    return execFileSync('git', ['-C', checkout, ...args],
      { maxBuffer: 1 << 28, timeout: 30000, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  };
  const loaded = new Map();
  const load = commit => {
    let code;
    try { code = git(['show', `${commit}:news-evidence.js`]).toString('utf8'); } catch { return null; }
    try {
      const Module = require('module');
      const filename = path.join(__dirname, `news-evidence@${commit.slice(0, 12)}.js`);
      const committed = new Module(filename, null);
      committed.filename = filename;
      committed.paths = Module._nodeModulePaths(__dirname);
      committed._compile(code, filename);
      const { NEWS_SOURCES: sources, NEWS_MAPPINGS: mappings } = committed.exports || {};
      return sources && mappings ? { sources, mappings } : null;
    } catch { return null; }
  };
  return {
    head: () => { try { return git(['rev-parse', '--verify', 'HEAD^{commit}']).toString().trim(); } catch { return null; } },
    committedOn: commit => {
      try { return new Date(git(['log', '-1', '--format=%cI', `${commit}^{commit}`]).toString().trim()).toISOString().slice(0, 10); }
      catch { return null; }
    },
    contains: commit => { try { git(['merge-base', '--is-ancestor', commit, 'HEAD']); return true; } catch { return false; } },
    news: commit => {
      if (!loaded.has(commit)) loaded.set(commit, load(commit));
      return loaded.get(commit);
    },
  };
}
function defaultNewsMirror() {
  return newsMirror(process.env.PAP_NEWS_MIRROR || require('path').resolve(__dirname, '..', 'pap-github'));
}

function assessNewsLastGood({ key, source, mappings = NEWS_MAPPINGS, fetched, now = Date.now(), mirror,
  verifications = NEWS_LIVE_VERIFICATIONS }) {
  const refuse = reason => ({ retained: false, reason: `last-good refused: ${reason}` });
  const challenge = fetched && fetched.challenge;
  if (!challenge || !ACCESS_CHALLENGE_VENDORS.has(challenge.vendor)) {
    return refuse('no positively identified publisher bot-protection challenge');
  }
  if (String((source && source.transport) || 'https').toLowerCase() !== 'https') return refuse('only plain https reads qualify');
  if (!mirror) return refuse('the published mirror is unavailable, so no durable prior verification can be established');
  const current = newsRecordIdentity(key, { [key]: source }, mappings);
  if (!current) return refuse('the record has no reviewed mapping');
  const clock = new Date(now);
  if (!Number.isFinite(clock.getTime())) return refuse('the clock is invalid');
  const todayUtc = Date.UTC(clock.getUTCFullYear(), clock.getUTCMonth(), clock.getUTCDate());
  const latest = [...verifications].sort((a, b) => String(b.verifiedOn).localeCompare(String(a.verifiedOn)))[0];
  if (!latest) return refuse('no durable prior live verification is recorded');
  const { commit, verifiedOn } = latest;
  const verifiedUtc = Date.parse(`${verifiedOn}T00:00:00Z`);
  if (!/^[a-f0-9]{40}$/.test(String(commit)) || !/^\d{4}-\d{2}-\d{2}$/.test(String(verifiedOn))
      || !Number.isFinite(verifiedUtc) || new Date(verifiedUtc).toISOString().slice(0, 10) !== verifiedOn) {
    return refuse('the durable verification record is malformed');
  }
  if (verifiedUtc > todayUtc) return refuse(`the recorded verification date ${verifiedOn} is in the future`);
  const short = commit.slice(0, 12);
  if (!mirror.contains(commit)) return refuse(`verification commit ${short} is not in the published mirror history`);
  if (mirror.committedOn(commit) !== verifiedOn) return refuse(`verification commit ${short} was not committed on ${verifiedOn}`);
  const verified = mirror.news(commit);
  if (!verified) return refuse(`news-evidence.js at ${short} is missing or unreadable`);
  if (!verified.sources[key]) return refuse(`the record did not exist at ${short}, so it was never verified`);
  if (newsRecordIdentity(key, verified.sources, verified.mappings) !== current) {
    return refuse(`the record or one of its mappings changed after the verification at ${short}`);
  }
  const head = mirror.head();
  const published = head && mirror.news(head);
  if (!published || newsRecordIdentity(key, published.sources, published.mappings) !== current) {
    return refuse('the record is not identical to the last published mirror record');
  }
  const ageDays = Math.round((todayUtc - verifiedUtc) / 864e5);
  if (ageDays > NEWS_LAST_GOOD_MAX_DAYS) {
    return refuse(`the last live verification (${verifiedOn}) is ${ageDays} days old; the ${NEWS_LAST_GOOD_MAX_DAYS}-day limit has expired`);
  }
  return {
    retained: true,
    health: {
      status: 'last-good',
      label: "Couldn't recheck today",
      reason: 'publisher bot protection',
      challenge: `${challenge.vendor} ${challenge.marker} (HTTP ${challenge.status})`,
      lastCheckedAt: clock.toISOString(),
      lastVerifiedAt: verifiedOn,
      verifiedBy: commit,
      retainedUntil: new Date(verifiedUtc + NEWS_LAST_GOOD_MAX_DAYS * 864e5).toISOString().slice(0, 10),
      ageDays,
    },
  };
}

/* verifyNewsSource plus the last-good assessment, for EXISTING published records only: verify:news and
   the canonical producer opt in; discovery, promotion and backfill keep calling verifyNewsSource. */
async function verifyNewsSourceAllowingLastGood(key, source, options = {}) {
  const result = await verifyNewsSource(key, source, options);
  if (!result.problems.length || !(result.fetched && result.fetched.challenge)) return result;
  if (result.problems.length !== 1) return result;
  const verdict = assessNewsLastGood({ key, source, mappings: options.mappings, fetched: result.fetched,
    now: options.now, mirror: options.mirror, verifications: options.verifications });
  if (!verdict.retained) return { ...result, problems: [`${result.problems[0]}; ${verdict.reason}`] };
  return { ...result, problems: [], lastGood: verdict.health };
}

/* HONEST EMPTY-CURRENT MODE (owner-approved 2026-09-26). A quiet news fortnight can leave the cited
   channel empty for one reason only: every reviewed mapping has aged past the window into dated context.
   That is a true state, so it is classified 'aging-empty' (a WARNING, never a PASS) and may publish with
   its public label. Every other route to an empty channel is a FAULT: a missing or malformed partition,
   a stale or searched build, incomplete coverage, an absent news tally, a mapping that is neither cited
   nor aged context, a context row still inside the window, or a row no reviewed mapping accounts for.
   A non-empty cited channel is returned as 'cited' untouched, so the normal path keeps every existing
   check. Pure: the verifiers and their fixtures call this same function. */
function classifyNewsCurrency(signals, { mappings = NEWS_MAPPINGS, expectedIds } = {}) {
  const embeds = signals && signals.embeds;
  if (!embeds || typeof embeds !== 'object' || Array.isArray(embeds)) {
    return { mode: 'fault', problems: ['embeds partition is missing or malformed, so an empty cited channel cannot be attributed to window aging'] };
  }
  if (Object.keys(embeds).length) return { mode: 'cited', problems: [] };
  const problems = [];
  const isMap = value => !!value && typeof value === 'object' && !Array.isArray(value);
  const ids = expectedIds instanceof Set ? expectedIds : new Set(expectedIds || []);
  const coverage = isMap(signals.coverage) ? signals.coverage : null;
  const owners = coverage && isMap(coverage.byEvidenceOwner) ? coverage.byEvidenceOwner : null;
  const context = isMap(signals.context) && isMap(signals.context.items) ? signals.context : null;
  const uncited = isMap(signals.uncited) && isMap(signals.uncited.items) ? signals.uncited : null;
  const updatedAt = Date.parse(signals.updated);
  if (signals.sourceFresh !== true) problems.push(`sourceFresh is ${JSON.stringify(signals.sourceFresh)}, not true`);
  if (signals.search && (!isMap(signals.search) || Object.keys(signals.search).length)) problems.push('search ids are present');
  if (!Number.isFinite(updatedAt)) problems.push('updated is not a usable build instant');
  if (!ids.size) problems.push('the expected forecast population is empty');
  if (!coverage) problems.push('coverage is missing');
  else {
    if (coverage.complete !== true) problems.push('coverage.complete is not true');
    if (coverage.cited !== 0) problems.push(`coverage.cited is ${JSON.stringify(coverage.cited)} while embeds is empty`);
    if (coverage.searches !== 0) problems.push('coverage.searches is not 0');
    if (coverage.dropped !== 0 || coverage.total !== ids.size || coverage.kept !== ids.size) {
      problems.push(`coverage population is ${coverage.kept}/${coverage.total} kept with ${coverage.dropped} dropped, not ${ids.size}/${ids.size} with 0`);
    }
  }
  if (!owners || !Object.prototype.hasOwnProperty.call(owners, 'news') || owners.news !== 0) {
    problems.push('coverage.byEvidenceOwner.news is not an explicit 0');
  }
  if (!context || !uncited) {
    problems.push('the context/uncited partition is missing or malformed');
    return { mode: 'fault', problems };
  }
  const windowDays = Number(context.windowDays);
  if (!Number.isInteger(windowDays) || windowDays <= 0 || Number(uncited.windowDays) !== windowDays) {
    problems.push('context and uncited do not declare one positive window');
  }
  const contextIds = Object.keys(context.items), uncitedIds = Object.keys(uncited.items);
  if (Number(context.count) !== contextIds.length || Number(uncited.count) !== uncitedIds.length
      || (coverage && (coverage.context !== contextIds.length || coverage.uncited !== uncitedIds.length))) {
    problems.push('partition counts disagree with their items');
  }
  const seen = new Set();
  for (const id of [...contextIds, ...uncitedIds]) {
    if (!ids.has(id)) problems.push(`${id}: partitioned id is not a forecast`);
    if (seen.has(id)) problems.push(`${id}: appears in both context and uncited`);
    seen.add(id);
  }
  for (const id of ids) if (!seen.has(id)) problems.push(`${id}: forecast is unaccounted for`);
  const mappingIds = Object.keys(mappings || {});
  if (!mappingIds.length) problems.push('no reviewed NEWS mapping exists, so an empty channel is not explained by window aging');
  let lastLinkedNewsAt = null;
  for (const id of mappingIds) {
    const row = context.items[id];
    if (!row) { problems.push(`${id}: reviewed mapping is neither cited nor aged context`); continue; }
    const publishedAt = Date.parse(row.publishedAt);
    const rawAge = (updatedAt - publishedAt) / 864e5;
    if (row.id !== `news:${mappings[id].source}` || row.channel !== 'context' || row.evidenceOwner !== 'news') {
      problems.push(`${id}: context row is not the reviewed mapping's source`);
    } else if (!Number.isFinite(rawAge) || !(Number(row.ageDays) > windowDays) || !(rawAge > windowDays)
        || Math.abs(rawAge - Number(row.ageDays)) > 1) {
      problems.push(`${id}: context row (age ${row.ageDays}) is not aged past the ${windowDays}-day window`);
    } else if (!lastLinkedNewsAt || publishedAt > Date.parse(lastLinkedNewsAt)) {
      lastLinkedNewsAt = new Date(publishedAt).toISOString();
    }
  }
  for (const id of contextIds) if (!mappings[id]) problems.push(`${id}: context row has no reviewed mapping`);
  return problems.length
    ? { mode: 'fault', problems }
    : { mode: 'aging-empty', problems: [], windowDays, aged: mappingIds.length, lastLinkedNewsAt };
}

module.exports = {
  NEWS_GROUPS,
  NEWS_LAST_GOOD_MAX_DAYS,
  NEWS_LIVE_VERIFICATIONS,
  NEWS_MAPPINGS,
  NEWS_SOURCES,
  NEWS_QUALITY_CLASSES,
  NEWS_TRANSPORTS,
  REJECTED_HOSTS,
  accessChallengeOf,
  assessNewsLastGood,
  canonicalUrl,
  classifyHost,
  classifyNewsCurrency,
  collapse,
  decodeEntities,
  defaultNewsMirror,
  detectBotChallenge,
  extractArticle,
  extractMainText,
  fetchArticle,
  newsMirror,
  newsRecordIdentity,
  normalizeForQuote,
  normalizeUrl,
  quotePresent,
  registrableHost,
  renderedPublishedDate,
  sha256,
  verifyNewsSource,
  verifyNewsSourceAllowingLastGood,
};
