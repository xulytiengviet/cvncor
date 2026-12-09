# CVNCor v0.3 — Production Browser Runtime (candidate release)

Live site: https://xulytiengviet.github.io/cvncor/

- Public runtime: 6,427 codec-checked single-syllable spellings, 1,518 ASCII keys, 67 collision groups. Same-origin pinned Underthesea model: 13,563 unigrams / 224,993 bigrams. Separate from the private Canonical Core v0.2 (19,642 units).
- Immediate input events; Web Worker; one in-flight request plus latest revision; visible loading / partial / error states; fallback seed if model fails. Unknown words and protected capitalization remain unchanged, no full code for partial result. Core does not accept digits or special symbols. Proper-name detection is heuristic; only ordinary Vietnamese text.
- Local Core import verifies the exact v0.2 fingerprint before indexing. Browser uses syllable Viterbi; SDK remains unchanged and supports lexical DAG. No semantic proof, independent benchmark or production SLA yet.
- MIT code, Apache-2.0 model / derived vocabulary (see [sources](site/SOURCES.md)); converter and OCR dictionary not republished. Public CI: npm run test:public and npm run test:browser (Chromium); private full Core: npm test / npm run test:all with local reference/core.json. Serving root on localhost or GitHub Pages is required for full model.
- Existing legacy demo engine remains for regression only. New entrypoint is site/runtime.js + site/worker.js + site/app.js.

## Ghi nhận tác giả CVNSS4.0

Chữ VN song song 4.0 (CVNSS4.0) do Kiều Trường Lâm và Trần Tư Bình đồng sáng tác và được cấp bản quyền tác giả (số 1850/2020/QTG) vào ngày 25/3/2020. Giấy phép MIT của CVNCor chỉ áp dụng cho mã nguồn do dự án phát triển; không thay thế quyền tác giả của CVNSS4.0 hoặc giấy phép của thành phần bên thứ ba.

## Earlier v0.2 documentation (historical; browser implementation superseded)

# CVNCor — Long Ngo · MIT

**Research demo:** https://xulytiengviet.github.io/cvncor/ (GitHub Pages).

Responsive Unicode UI: Google Fonts Be Vietnam Pro and Noto Serif, UTF-8/vi document, NFC output, 44px touch targets, responsive layout and scrollable lattice; font fallback when offline. Vietnamese-inspired UI: immediate live restoration below the input (synchronous committed input events, no debounce; optional lattice drawing deferred to requestAnimationFrame; IME composition respected), with the lattice, CVNSS4.0 code, controls and verifier in a collapsible explanation. Interactive lexical lattice: real first-order Viterbi top-2 decoding with illustrative weights, input, candidate codes, path, round-trip and ambiguity flags. The website uses a limited example vocabulary; optionally load a locally built reference/core.json (not uploaded). The browser demo is syllable-only; the SDK below supports multi-syllable DAG edges. The author-provided example “tiếng Việt” is an explicit demo exception to the proper-name exclusion. Use complete Vietnamese sentences with a subject and predicate; exclude proper names, abbreviations, numbers and special symbols. The output is a suggestion, not a guarantee of intent; sentence grammar is guidance, not an implemented syntactic parser. No 99% benchmark claim. Run npm run test:site for website tests.

Copyright 2026 Long Ngo. MIT covers project software; Viet101k was developed by Long Ngo; the Hoàng Phê paper dictionary was scanned for research reference. No full scan, definitions, or derived full dictionary are published. chukhongdau (Apache-2.0) is referenced for normalization and protection concepts only, no source copied.

# CVNCor v0.2 — Canonical refinement

Strict mode is now the default builder. CVNSS4.0 converter and runtime mapping remain unchanged.

- 31,937 HP OCR records; 28,674 distinct raw headwords; 8,034 flagged records.
- 101,101 Viet101k lines. 997 ambiguity CSV groups are not errors and are not blacklisted.
- 17,730 corroborated lexical entries + 1,912 corroborated constituent syllables = 19,642 reference units.
- 3,524 single-source units isolated; 13,026 HP records retained in review (including 5,388 Viet101k matches); 81,459 Viet101k entries not in the candidate core.
- All 19,642 units passed local packet encode/decode and deaccent checks; existing six runtime tests passed.
- Two-source agreement is not independent linguistic validation. The stricter dictionary can reduce coverage and remove legitimate alternatives. UNIQUE_IN_CORE never proves semantic correctness. The source scope checks are conservative heuristics, not full NER or etymological classification.

Build locally with the five supplied inputs:

    npm run build -- HP.json Viet.txt HP-suspects.csv Viet-suspects.csv local/converter.cjs
    npm test

Generated local files: reference/core.json, audit-v2.json, review-v2.json, viet-unpromoted.json. Raw dictionary and derived word lists must remain local unless redistribution rights are verified. The public repository contains code and aggregate statistics only. Use npm run build:legacy for the old builder; rebuild the packet fingerprint when switching cores. No claim of 99% ASCII restoration accuracy.

## Architecture terminology: 2K syllable core / 20K lexical reference

A reproducible count of the local v0.2 core (see [aggregate audit](reference/audit-syllables-v2.json)):

| Quantity | Count |
|---|---:|
| Corroborated lexical entries | 17,730 |
| Supplemental constituent syllable entries | 1,912 |
| Reference units | 19,642 |
| Syllable occurrences (including repetition) | 36,676 |
| Distinct Unicode syllable forms | 5,129 |
| Distinct tone-neutral orthographic roots | 2,159 |
| ASCII keys | 1,380 |
| CVNSS4.0 syllable keys | 5,129 |
| Ambiguous CVNSS4.0 syllable keys in this subset | 0 |

**2K** is an approximate architecture label: remove only the five Unicode tone marks from NFD and recompose NFC, preserving vowel-quality marks (ă, â, ê, ô, ơ, ư) and đ. The 2,159 observed roots are not the full CVNSS4.0 inventory or a phonemic inventory. The 1,912 supplemental entries are not the root count. **20K** means 19,642 reference units, not 19,642 independent words. A syllable ID such as học / hocr can be reused across compound words. A compact ID-based lexical store and Vcorplus contextual weights are design directions, not implemented or benchmarked claims.

Reproduce locally: `node tools/audit-syllables.cjs reference/core.json`. The audit records the input SHA-256 and source fingerprints. Only aggregate counts are published. The runtime and converter remain unchanged.

## Previous runtime documentation

# CVNCor

CVNSS4.0 + Vietnamese dictionary + weighted acyclic lexical lattice. Strict common Vietnamese only; no named entities, abbreviations, code-mixed content or special symbols. Caller must assert common-text scope; ambiguous lowercase names cannot be recognized reliably from text alone.

## Contract
- Unicode ↔ CVNSS4.0: exact with versioned residual indices; bare ambiguous codes abstain.
- Unicode → ASCII: deterministic in scope. ASCII → Unicode: candidate-constrained DAG search, not mathematically invertible.
- Ambiguous results are suggestions, not verified outputs. No 99% accuracy claim.
- No LLM, external API or runtime dependency.

## Data policy
User-supplied Hoàng Phê OCR JSON, suspects CSV, Viet101k and converter must be placed locally. Exclude flagged entries; Viet101k is corroboration only, not a frequency corpus. Do not publish dictionary derivatives or converter until redistribution rights are confirmed. An ordinary lowercase word can also be a name; pass protected words or do not submit such input.

## Build
Node.js 22+. See tools/build.cjs. Core data is generated locally and not committed. The 99% target requires an independent corpus and calibrated model.
