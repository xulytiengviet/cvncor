# CVNCor v0.3 browser model provenance

CVNCor software (Long Ngo) is MIT. The bundled model is not MIT: Copyright 2017 UndertheseaNLP, Apache-2.0, full license in vendor/UNDERTHESEA-LICENSE.txt.

- Source: https://github.com/xulytiengviet/chukhongdau/blob/2fdc5fd331fe533cb835e7d793a94faf1ee5c21b/site/SOURCES.md
- Upstream Underthesea commit: 0d3cf4dfd6f8ac6df3fda74332187d7c49d8bdde; original rd_model_2026_08_19.bin SHA-256: 2ca76de256c0efbbd460dfb0e541acb7a95feecb0342f75392620d6931b0579d.
- Bundled underthesea-bigram-v1.json.gz is byte-identical to chukhongdau Git blob 5319404bdf3603e87d49493187351a66e047603e; SHA-256 c00688e86f93c9db54db55e209c51f5318543f0692d4e46b73ec9a0e5898eecc. 956,688 bytes, 13,563 unigrams, 224,993 bigrams. See source provenance for training sources; no training corpus redistributed.
- cvnss-map-v1.json is a derived candidate mapping: each eligible lowercase NFC Vietnamese-alphabet single syllable in the model was encoded using converter 5.0.0-audit-safe, kept only if inspectWord(code,'cvss').sources was nonempty and candidates contained the original spelling. Converter Git blob 1d9d336bf19d8aa59807761cf02f99f35718748e, SHA-256 8137cdf0949444f5e7cec215befc9391d768701c9dafc5f93adcf3d0e58ba708, self-test 23/23. 6,427 forms, 1,518 ASCII keys, 67 ambiguous code groups. Mapping Git blob 608698f2b1b98fdb135cd0ad4314776e9ce8a800. Rows are [model ID, Unicode, CVNSS4.0]. This is not proof of common-word status; the converter itself and Hoàng Phê derivatives are not redistributed here. Derived model vocabulary is subject to Apache-2.0.
- The small embedded seed is a subset of this mapping (Apache-2.0 data; original MIT code); heuristic scoring only if statistical model unavailable.
- Core 20K remains private/local, verified against SHA-256 5caf183a298c4137c881e39d1e0f33a255edee3a133557b2cc38ce16eec65e51. No upload of typed text or local files. Browser syllable Viterbi does not implement SDK multi-syllable DAG. No semantic or 99% benchmark claim. No guarantee of identification of lowercase names.
- Scoring: independently implemented first-order DP with backpointers, 0.8 bigram / 0.2 smoothed unigram; optional lambda and context bonuses are illustrative. Model probabilities are not calibrated correctness. Unknown or protected tokens remain unchanged; no full CVNSS code emitted for partial results. Full code still needs disambiguation metadata for collisions.
- Runtime architecture inspired by chukhongdau (Worker, revision guard, explicit failures); no Apache source code copied into MIT runtime. Worker model files are served from the same origin. Chrome/Edge/Firefox/Safari modern support required for Worker, crypto.subtle and DecompressionStream. On unsupported devices, use the labeled fallback.

## Ghi nhận tác giả CVNSS4.0

Chữ VN song song 4.0 (CVNSS4.0) do Kiều Trường Lâm và Trần Tư Bình đồng sáng tác và được cấp bản quyền tác giả (số 1850/2020/QTG) vào ngày 25/3/2020. Thông tin ghi nhận do chủ dự án cung cấp. Đây không phải giấy phép tái phân phối converter; trạng thái quyền phân phối không thay đổi.
