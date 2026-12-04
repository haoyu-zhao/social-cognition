#!/usr/bin/env python3
"""Reproduce the pinned, licensed CK-Arena noun-pair import with stdlib only.

Run from any directory. Offline by default; --refresh re-fetches precisely the
files recorded in files.json and requires every SHA-256 hash to remain equal.
The original files remain unchanged. Only the two documented JSON-with-comments
files are interpreted after removing // comments outside quoted strings.
"""
import argparse
import hashlib
import json
from pathlib import Path
import unicodedata
import urllib.request

ROOT = Path(__file__).resolve().parent
COMMENT_FILES = {
    "word_list_1/en_529/en_substaintive_noun_220/Natural_Disasters_5.json",
    "word_list_1/en_529/en_substaintive_noun_220/Textiles_8.json",
}


def normalize(word):
    return " ".join(unicodedata.normalize("NFKC", word).casefold().split())


def remove_line_comments(text):
    result = []
    quoted = escaped = False
    i = 0
    while i < len(text):
        char = text[i]
        if quoted:
            result.append(char)
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == '"':
                quoted = False
        elif char == '"':
            quoted = True
            result.append(char)
        elif text[i:i + 2] == "//":
            end = text.find("\n", i)
            i = len(text) if end == -1 else end
            continue
        else:
            result.append(char)
        i += 1
    return "".join(result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true")
    args = parser.parse_args()
    manifest = json.loads((ROOT / "files.json").read_text())
    pairs, counts, repairs = {}, {}, []
    for asset in manifest["files"]:
        path = ROOT / "raw" / asset["path"]
        if args.refresh:
            request = urllib.request.Request(asset["url"], headers={"User-Agent": "MINDFOLD-source-audit"})
            data = urllib.request.urlopen(request, timeout=45).read()
            assert hashlib.sha256(data).hexdigest() == asset["sha256"], asset["path"]
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        data = path.read_bytes()
        assert hashlib.sha256(data).hexdigest() == asset["sha256"], asset["path"]
        if not asset["path"].endswith(".json"):
            continue
        text = data.decode("utf-8")
        if asset["path"] in COMMENT_FILES:
            text = remove_line_comments(text)
            repairs.append({"path": asset["path"], "change": "Ignored // comments outside quoted strings; raw file retained unchanged."})
        rows = json.loads(text)
        counts[asset["path"]] = len(rows)
        for index, words in enumerate(rows):
            assert isinstance(words, list) and len(words) == 2, (asset["path"], index)
            assert all(isinstance(word, str) and normalize(word) for word in words)
            assert normalize(words[0]) != normalize(words[1])
            key = "|".join(sorted(map(normalize, words)))
            entry = pairs.setdefault(key, {"words": words, "normalized_key": key, "occurrences": []})
            entry["occurrences"].append({
                "path": asset["path"], "row_index": index,
                "json_pointer": "/" + str(index), "words": words,
                "sha256": asset["sha256"], "url": asset["url"],
                "locator_note": "Zero-based array row after documented comment removal, where applicable.",
            })
    result = {
        "source_id": "ck-arena-hf",
        "source_name": "CK-Arena official Hugging Face dataset",
        "attribution": "Shuhang Xu, Weijian Deng, Yixuan Zhou, and Fangwei Zhong. Is Your LLM Really Mastering the Concept? A Multi-Agent Benchmark. arXiv:2505.17512. Word pairs from Xushuhaha/CK-Arena, revision e5d86a966c0a74890641ebce699e53ec217fe4f8, Apache-2.0. Changes: selected and normalized word pairs; new descriptions authored independently.",
        "license": "Apache-2.0", "revision": manifest["revision"],
        "source_url": manifest["repository"],
        "normalization": "Unicode NFKC, casefold, collapse whitespace, sort unordered pair",
        "input_rows": sum(counts.values()), "unique_pairs": len(pairs),
        "duplicates_removed": sum(counts.values()) - len(pairs),
        "files": counts, "parsing_changes": repairs,
        "validation": {
            "scope": "File integrity, source-row identity, pair shape, nonempty distinct words, normalized unordered deduplication only.",
            "semantic_validation": "Not established by this extraction; curated subset and newly authored descriptions are reviewed separately.",
            "human_participant_validation": False,
        },
        "pairs": [pairs[key] for key in sorted(pairs)],
    }
    (ROOT / "external_pairs.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({key: result[key] for key in ["input_rows", "unique_pairs", "duplicates_removed", "revision"]}))


if __name__ == "__main__":
    main()
