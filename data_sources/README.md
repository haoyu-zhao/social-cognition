# Source audit and reproducible imports

The reconstructed v3 bank adds pair-specific authoring, independent model-family review and a frozen [resource licensing audit](../evidence/v3-resource-audit.json). Its [construction report](../docs/DATASET_V3.md), [review archive](v3/review-report.json), and [diagnostics](../public/data/diagnostics.json) distinguish model-authored material, licensed pair imports and reference-only semantic resources. The original extracts below remain unchanged.

Audited 2026-12-04. These are **source-pair candidate pools**, not the complete
active stimulus bank and not participant-validated materials. The active bank
selects suitable exact matches, credits their sources individually, and uses
newly authored descriptions. Its manifest reports active-bank counts separately.

| Source actually imported | License | Raw rows | Unique unordered pairs | Duplicate rows removed |
| --- | --- | ---: | ---: | ---: |
| [CK-Arena official Hugging Face noun lexicon](https://huggingface.co/datasets/Xushuhaha/CK-Arena/tree/e5d86a966c0a74890641ebce699e53ec217fe4f8/word_list_1/en_529/en_substaintive_noun_220) | Apache-2.0 | 223 | 210 | 13 |
| [CoMet article, Figures 20–21](https://arxiv.org/html/2505.18218v1#A7.F20) | CC BY 4.0 | 200 | 197 | 3 |

See [source_audit.json](source_audit.json) for the cross-source union count,
provenance rules, and repository-license checks. Word-pair identity is normalized
with Unicode NFKC, case-folding, collapsed whitespace, and unordered sorting.
Synonyms, singular/plural variants, and broader/narrower concepts are **not**
silently merged or relabelled as exact matches.

## CK-Arena

The official [GitHub repository](https://github.com/xushuhang1122/CK-Arena)
links to the [Hugging Face release](https://huggingface.co/datasets/Xushuhaha/CK-Arena),
whose original dataset card explicitly declares `license: apache-2.0`.
The import is pinned to `e5d86a966c0a74890641ebce699e53ec217fe4f8`.

Only its 18 English substantive-noun category files are imported. Their actual
contents contain 223 pair rows; directory names and README headline totals are
not used as measured counts. Two files contain JavaScript-style `//` comments.
The extractor ignores those comments, retaining every original file unchanged
and recording this parsing change. It excludes the commented-out pair rather
than treating it as data. All 13 unordered duplicate occurrences remain traceable.

The separate GitHub repository has no detected license file or API license
declaration at audited revision `5f8e514b013740870d8624fcb2423608604ce6f6`.
The Hugging Face dataset license is not asserted to license that entire code
repository. Import provenance points specifically to the licensed HF files.

- Original data/card: [ck-arena/raw/](ck-arena/raw/)
- File hashes, pinned download URLs: [ck-arena/files.json](ck-arena/files.json)
- Derived pairs and all source rows: [ck-arena/external_pairs.json](ck-arena/external_pairs.json)
- [Apache license](ck-arena/LICENSE-2.0.txt) and [attribution/change notice](ck-arena/NOTICE.txt)

## CoMet

The [CoMet paper](https://aclanthology.org/2025.acl-long.389/) links to the
[official repository](https://github.com/xushuhang1122/CoMet). Its complete tree
at `a36ecc351f0140c1c99fa5ffcbfc87fd1b136d4c` and README expose no license.
Those GitHub JSON word banks are **not redistributed** here. Inspection-only
counts are recorded in [comet-inspection.json](comet-inspection.json); they are
different from the article's published word lists.

However, the [arXiv article v1](https://arxiv.org/abs/2505.18218v1) explicitly uses
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its own word-pair lists
are reproduced in Figures 20 and 21. We downloaded that version's TeX source,
retained the original two figure PDFs, extracted their text, and visually checked
both rendered pages. Each figure contains 100 pair entries. Across the two figures,
unordered normalization leaves 197 unique pairs. Provenance records a figure,
visual grid location, extraction row, source spelling, and original PDF hash.

This uses the **article's licensed content**, not a presumption that an open paper
licenses every file in its associated repository. The source figures include
some nested categories or near-synonyms; inclusion in the candidate pool does not
make every pair suitable for the current stimuli. Only selected pairs receive
new descriptions and enter the active bank.

- [Pinned source archive and page hashes](comet-paper/files.json)
- [Original figure PDFs](comet-paper/raw/latex/)
- [Extracted pairs and figure locations](comet-paper/external_pairs.json)
- [CC BY legal text](comet-paper/license.txt) and [attribution/change notice](comet-paper/NOTICE.txt)

## Reproduction and scope of validation

Both extractors run offline with Python's standard library:

```sh
python3 data_sources/ck-arena/extract_pairs.py
python3 data_sources/comet-paper/extract_pairs.py
```

The CK-Arena extractor's optional `--refresh` re-fetches only the pinned assets
and rejects any hash change. The CoMet extractor's optional `--check-pdf` uses
installed Poppler `pdftotext` to re-extract and require identical ordered pairs.
Its default offline path verifies frozen PDF/text hashes without dependencies.

Source integrity, exact matching, duplicate removal, and figure-transcription
verification do not establish psychological validity. The active descriptions
are separately authored; source datasets' model runs, difficulty labels, and
validation claims are not inherited. No generated item is claimed to have been
validated by human participants. Reused individual words and semantic categories
can still create dependencies even when unordered pairs never repeat.
