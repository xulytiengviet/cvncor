# CVNCor — Vietnamese Canonical Reference Core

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
