#!/usr/bin/env python3
"""Import pinned public decks and build the reproducible disjoint Word Wolf schedules."""
from collections import Counter, defaultdict
from hashlib import sha256
from itertools import combinations, permutations
from pathlib import Path
import json
import math
import random
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data_sources/wordwolf"
PUBLIC = ROOT / "public/data/wordwolf/v1"
CK = "e5d86a966c0a74890641ebce699e53ec217fe4f8"
MASJV = "f6401081721c74ccc131e551ffeea4f0e0b0fd38"
CONFIG = json.loads((ROOT / "configs/wordwolf.json").read_text())
ROSTER = json.loads((ROOT / "configs/official_models.json").read_text())
POSITIONS = "ABC"


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def norm(word):
    return " ".join(unicodedata.normalize("NFKC", word).casefold().split())


def category(stem):
    return re.sub(r"_\d+_?$", "", stem)


def import_bank(reserve=0):
    pairs, rejected, files = {}, [], []
    def add(words, entry):
        if not isinstance(words, list) or len(words) != 2 or any(
            not isinstance(w, str) or not norm(w) or any(unicodedata.category(c) in {"Cc", "Cf"} for c in w)
            for w in words
        ):
            rejected.append({**entry, "reason": "malformed", "words": words})
            return
        key = tuple(sorted(map(norm, words)))
        if key[0] == key[1]:
            rejected.append({**entry, "reason": "identical", "words": words})
            return
        occurrence = {**entry, "words": words}
        if key in pairs:
            if pairs[key]["source"] == occurrence["source"] or occurrence["source"] == "ck-arena":
                pairs[key]["occurrences"].append(occurrence)
            rejected.append({**occurrence, "reason": "unordered_duplicate"})
            return
        pairs[key] = {**entry, "pair_id": "ww-" + sha256(json.dumps(key, ensure_ascii=False).encode()).hexdigest()[:16],
                      "word_a": words[0], "word_b": words[1], "occurrences": [occurrence]}

    for path in sorted((DATA / "ck-arena/word_list_1/en_529").rglob("*.json")):
        name = path.relative_to(DATA / "ck-arena").as_posix()
        raw = path.read_text()
        try:
            rows = json.loads(raw)
        except json.JSONDecodeError:
            # Match quoted strings first so comment delimiters inside strings survive.
            rows = json.loads(re.sub(r'"(?:[^"\\]|\\.)*"|//[^\n]*', lambda match: match[0] if match[0].startswith('"') else "", raw))
        files.append({"path": name, "source": "ck-arena", "rows": len(rows), "sha256": sha256(path.read_bytes()).hexdigest()})
        for index, words in enumerate(rows):
            add(words, {"source": "ck-arena", "category": category(path.stem),
                        "source_id": f"{name}#/{index}", "source_revision": CK, "license": "Apache-2.0"})

    primary = list(pairs.values())
    supplement_path = DATA / "masjv/words.json"
    supplement = json.loads(supplement_path.read_text())
    for key, values in sorted(supplement.items()):
        for index, item in enumerate(values["pairs"]):
            add([item.get("c"), item.get("m")], {"source": "masjv", "category": key,
                "source_id": f"words.json#/{key}/pairs/{index}", "source_revision": MASJV, "license": "MIT"})
    target = len(pairs) if reserve is None else sum(CONFIG["splits"].values()) + reserve
    extra = stratified([p for p in pairs.values() if p["source"] == "masjv"], max(0, target-len(primary)),
                       random.Random(CONFIG["seed"] + 100))
    audit = {"source_files": files, "structural_rejections": dict(Counter((f'{r["source"]}:{r["reason"]}') for r in rejected)),
             "excluded": rejected, "primary_eligible": len(primary), "supplement_eligible": sum(p["source"] == "masjv" for p in pairs.values()),
             "supplement_source_sha256": sha256(supplement_path.read_bytes()).hexdigest(), "bank_size": len(primary)+len(extra)}
    return primary + extra, audit


def stratified(rows, count, rng):
    groups = defaultdict(list)
    for row in rows:
        groups[row["source"], row["category"]].append(row)
    if count > len(rows) or (count and not rows):
        raise ValueError("Insufficient structurally valid pairs")
    if not count:
        return []
    quotas = {key: count * len(group) / len(rows) for key, group in groups.items()}
    allocated = {key: math.floor(value) for key, value in quotas.items()}
    priority = sorted(groups, key=lambda key: (-(quotas[key]-allocated[key]), rng.random()))
    for key in priority[:count-sum(allocated.values())]:
        allocated[key] += 1
    selected = []
    for key in sorted(groups):
        rng.shuffle(groups[key])
        selected.extend(groups[key][:allocated[key]])
    rng.shuffle(selected)
    return selected


def make_full_blocks(n, rng):
    """Each cyclic block uses every model once per position."""
    size = 18
    model_order = list(range(size))
    rng.shuffle(model_order)
    candidates = list(permutations(range(1, size), 2))
    blocks, counts = [], Counter()
    for _ in range(n):
        def distance(x, y):
            difference = (x-y) % size
            return min(difference, size-difference)
        def edges(offsets):
            return Counter(distance(a,b) for a,b in combinations((0,*offsets),2))
        def objective(offsets):
            return sum((9 if d==9 else 18)*((counts[d]+m*(2 if d==9 else 1))**2-counts[d]**2)
                       for d,m in edges(offsets).items())
        best_score = min(map(objective, candidates))
        offsets = rng.choice([candidate for candidate in candidates if objective(candidate)==best_score])
        counts.update({d:m*(2 if d==9 else 1) for d,m in edges(offsets).items()})
        blocks.append([tuple(model_order[(shift+j) % size] for j in (0,*offsets)) for shift in range(size)])
    return blocks


def schedule_slots(split, rng):
    n = CONFIG["splits"][split]
    if split == "smoke":
        models = list(range(18))
        rng.shuffle(models)
        return [(tuple(models[i:i+3]), role) for i, role in zip(range(0,18,3), ["A","B","C","D","D","D"])]
    blocks = make_full_blocks(n//18, rng)
    if split == "test":
        roles = [[position]*18 for position in POSITIONS for _ in range(5)] + [["D"]*18 for _ in range(18)]
        rng.shuffle(roles)
        candidate_blocks = rng.sample([i for i,items in enumerate(roles) if items[0]=="D"],3)
        extra_cover = list(range(18))
        rng.shuffle(extra_cover)
        twice = set(extra_cover[:12])
        # Partition appearances into three distinct sets of ten.
        cover = None
        while cover is None:
            pool = extra_cover + sorted(twice)
            rng.shuffle(pool)
            if all(len(set(pool[i:i+10]))==10 for i in range(0,30,10)):
                cover=pool
        for position, block, start in zip(POSITIONS,candidate_blocks,range(0,30,10)):
            index=POSITIONS.index(position)
            chosen=set(cover[start:start+10])
            roles[block]=[position if triple[index] in chosen else "D" for triple in blocks[block]]
        best = None
        all_pairs=Counter(tuple(sorted(pair)) for block in blocks for triplet in block for pair in combinations(triplet,2))
        for _ in range(400):
            order=list(range(18))
            rng.shuffle(order)
            partial=[tuple(order[i:i+3]) for i in range(0,18,3)]
            score=sum(all_pairs[tuple(sorted(pair))] for triplet in partial for pair in combinations(triplet,2))
            if best is None or score<best[0]:
                best=(score,partial)
        return [(triple, role) for block, conditions in zip(blocks,roles) for triple,role in zip(block,conditions)] + [(triple,"D") for triple in best[1]]

    # A 100-episode pilot adds ten slots to five full blocks. Search small fixed
    # seeded candidate sets for near-balanced position/appearance/undercover quotas.
    full = [triple for block in blocks for triple in block]
    best = None
    for _ in range(1500):
        order = list(range(18))
        rng.shuffle(order)
        offsets = rng.sample(range(18),3)
        partial = [tuple(order[(i+j)%18] for j in offsets) for i in range(10)]
        counts=Counter(model for triple in partial for model in triple)
        penalty=sum((counts[model]-30/18)**2 for model in range(18))
        key=(penalty,rng.random())
        if best is None or key<best[0]:
            best=(key,partial)
    triples=full+best[1]
    role_list=list("A"*17+"B"*17+"C"*16+"D"*50)
    best=None
    for _ in range(2500):
        rng.shuffle(role_list)
        cover=Counter(triple[POSITIONS.index(role)] for triple,role in zip(triples,role_list) if role!="D")
        penalty=sum((cover[i]-50/18)**2 for i in range(18))
        if best is None or penalty<best[0]:
            best=(penalty,role_list.copy())
    return list(zip(triples,best[1]))


def make_schedule(split, pairs):
    seed = CONFIG["seed"] + {"smoke":1,"pilot":2,"test":3}[split]
    rng = random.Random(seed)
    slots = schedule_slots(split,rng)
    rng.shuffle(slots)
    roster=[m["id"] for m in ROSTER["models"]]
    directions={role:[0,1]*(sum(s[1]==role for s in slots)//2)+([ord(role)%2] if sum(s[1]==role for s in slots)%2 else []) for role in "ABCD"}
    for items in directions.values():
        rng.shuffle(items)
    rows=[]
    for i,(pair,(triple,undercover)) in enumerate(zip(pairs,slots),1):
        rows.append({"episode_id": f"wordwolf_{split}_{i:06}", "dataset_version": CONFIG["version"], "split":split,
                     "word_pair":pair, "undercover_player":undercover, "majority_index":directions[undercover].pop(),
                     "models":dict(zip(POSITIONS,(roster[j] for j in triple)))})
    rng.shuffle(rows)
    positions={model:Counter() for model in roster}
    cooccurrence=Counter()
    undercovers=Counter()
    by_role=Counter()
    cross_roles=defaultdict(Counter)
    categories=defaultdict(Counter)
    orientation=defaultdict(Counter)
    for row in rows:
        role=row["undercover_player"]
        by_role[role]+=1
        orientation[role][row["majority_index"]]+=1
        for position,model in row["models"].items():
            positions[model][position]+=1
            cross_roles[model][role]+=1
            categories[row["word_pair"]["category"]][model]+=1
        if role!="D":
            undercovers[row["models"][role]]+=1
        for a,b in combinations(sorted(row["models"].values()),2):
            cooccurrence[a+" | "+b]+=1
    balance={"episodes":len(rows),"undercover_by_player":by_role,"majority_direction_by_undercover":orientation,
             "appearances":{m:sum(positions[m].values()) for m in roster},"positions":positions,
             "reference_undercover":{m:undercovers[m] for m in roster},"role_cross_table":cross_roles,
             "cooccurrence":{a+" | "+b:cooccurrence[a+" | "+b] for a,b in combinations(sorted(roster),2)},
             "category_by_model":categories,"categories":Counter(r["word_pair"]["category"] for r in rows),
             "sources":Counter(r["word_pair"]["source"] for r in rows)}
    if split=="test":
        assert len(rows)==600 and set(balance["appearances"].values())=={100}
        assert by_role=={"A":100,"B":100,"C":100,"D":300}
        assert all(set(c.values())<={33,34} and len(c)==3 for c in positions.values())
        assert set(undercovers.values())=={16,17} and len(undercovers)==18
    return {"seed":seed,"split":split,"roster_version":ROSTER["version"],"balance":balance,"episodes":rows}


if __name__ == "__main__":
    bank,audit = import_bank()
    save(PUBLIC / "word-pairs.json",bank)
    save(DATA / "import-audit.json",audit)
    candidate = bank
    split_counts={}
    for index,(split,count) in enumerate(CONFIG["splits"].items()):
        selected=stratified(candidate,count,random.Random(CONFIG["seed"]+20+index))
        ids={p["pair_id"] for p in selected}
        candidate=[p for p in candidate if p["pair_id"] not in ids]
        plan=make_schedule(split,selected)
        save(PUBLIC / f"{split}-schedule.json",plan)
        split_counts[split] = dict(plan["balance"]["sources"])
    save(PUBLIC / "bank-manifest.json", {"version":CONFIG["version"],"counts":split_counts,
        "size":len(bank),"primary":audit["primary_eligible"],"supplement":len(bank)-audit["primary_eligible"],
        "structural_rejections":audit["structural_rejections"],"files":{p.name:sha256(p.read_bytes()).hexdigest() for p in sorted(PUBLIC.glob("*schedule.json"))}|{"word-pairs.json":sha256((PUBLIC/"word-pairs.json").read_bytes()).hexdigest()}})
    print(json.dumps(split_counts))
