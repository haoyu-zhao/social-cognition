#!/usr/bin/env python3
"""Reproduce the licensed CoMet paper-figure import; no Python dependencies.

The canonical extracted text is frozen and verified against its recorded hash.
Use --check-pdf to re-extract with locally installed pdftotext (Poppler), and
require exactly the same 100 ordered pair lines per original figure PDF.
Visual grid locations account for the source PDF's internal content ordering.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import unicodedata

ROOT = Path(__file__).resolve().parent


def normalize(word):
    return " ".join(unicodedata.normalize("NFKC", word).casefold().split())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check-pdf", action="store_true")
    args = parser.parse_args()
    locked = json.loads((ROOT / "extraction_manifest.json").read_text())
    pairs, files = {}, []
    for number, figure in [(1, 20), (2, 21)]:
        pdf_path = ROOT / f"raw/latex/words{number}.pdf"
        text_path = ROOT / f"words{number}-raw.txt"
        pdf_data, text_data = pdf_path.read_bytes(), text_path.read_bytes()
        assert hashlib.sha256(pdf_data).hexdigest() == locked[str(number)]["pdf_sha256"]
        assert hashlib.sha256(text_data).hexdigest() == locked[str(number)]["text_sha256"]
        rows = [line.strip() for line in text_data.decode().splitlines() if "," in line]
        assert len(rows) == 100, (number, len(rows))
        if args.check_pdf:
            extracted = subprocess.check_output(["pdftotext", "-raw", str(pdf_path), "-"], text=True)
            assert [line.strip() for line in extracted.splitlines() if "," in line] == rows
        pdf_hash = hashlib.sha256(pdf_data).hexdigest()
        files.append({"path": f"raw/latex/words{number}.pdf", "figure": figure,
                      "sha256": pdf_hash, "extracted_rows": len(rows)})
        for index, line in enumerate(rows):
            words = [word.strip() for word in line.split(",")]
            assert len(words) == 2 and all(words)
            assert normalize(words[0]) != normalize(words[1])
            key = "|".join(sorted(map(normalize, words)))
            band = "top" if index < 50 else "bottom"
            column = index // 10 + 1 if index < 50 else (
                (index - 50) // 10 + 1 if number == 2 else [5, 1, 2, 3, 4][(index - 50) // 10])
            entry = pairs.setdefault(key, {"words": words, "normalized_key": key, "occurrences": []})
            entry["occurrences"].append({
                "figure": figure, "path": f"latex/words{number}.pdf", "row_index": index,
                "visual_locator": f"{band} band, column {column} from left, row {index % 10 + 1} from top",
                "words": words, "sha256": pdf_hash,
                "url": f"https://arxiv.org/html/2505.18218v1#A7.F{figure}",
            })
    result = {
        "source_id": "comet-paper", "source_name": "CoMet arXiv article, Figures 20–21",
        "attribution": "Shuhang Xu and Fangwei Zhong (2025). CoMet: Metaphor-Driven Covert Communication for Multi-Agent Language Games. arXiv:2505.18218v1, Figures 20–21. https://arxiv.org/html/2505.18218v1 . CC BY 4.0: https://creativecommons.org/licenses/by/4.0/ . Changes: extracted and normalized word pairs; new descriptions authored independently.",
        "license": "CC-BY-4.0", "revision": "arXiv:2505.18218v1",
        "source_url": "https://arxiv.org/html/2505.18218v1",
        "license_url": "https://creativecommons.org/licenses/by/4.0/",
        "normalization": "Unicode NFKC, casefold, collapse whitespace, sort unordered pair",
        "input_rows": 200, "unique_pairs": len(pairs), "duplicates_removed": 200 - len(pairs),
        "files": files,
        "validation": {
            "scope": "Source PDF text extraction checked against rendered figure pages; normalized unordered deduplication.",
            "semantic_validation": "Not established by extraction; active subset and newly authored descriptions reviewed separately.",
            "human_participant_validation": False,
        },
        "pairs": [pairs[key] for key in sorted(pairs)],
    }
    (ROOT / "external_pairs.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({key: result[key] for key in ["input_rows", "unique_pairs", "duplicates_removed", "revision"]}))


if __name__ == "__main__":
    main()
