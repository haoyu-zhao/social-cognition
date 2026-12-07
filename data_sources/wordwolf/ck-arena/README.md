---
pretty_name: "CK-Arena"
language:
- en
tags:
- benchmark
- evaluation
- multi-agent
- llm
- concept-knowledge
- social-deduction
- word-pairs
- elo-rating
license: apache-2.0
task_categories:
- text-generation
- question-answering
size_categories:
- n<1K
---

# CK-Arena Dataset

<p align="center">
  <a href="https://arxiv.org/abs/2505.17512"><img src="https://img.shields.io/badge/Paper-arXiv%3A2505.17512-b31b1b" alt="Paper"></a>
  <a href="https://ck-arena.site"><img src="https://img.shields.io/badge/Homepage-ck--arena.site-blue" alt="Homepage"></a>
  <a href="https://github.com/YOUR_REPO/CK-Arena"><img src="https://img.shields.io/badge/GitHub-CK--Arena-black?logo=github" alt="GitHub"></a>
</p>

---

## Overview

This is the official dataset for **CK-Arena**, a multi-agent benchmark designed to evaluate whether large language models (LLMs) truly master **concept-level knowledge**.

CK-Arena operationalises concept understanding through a language-based social deduction game (*Undercover*): LLM players receive closely related word concepts and must describe their assigned concept naturally, while LLM judges score each statement. By running many games over carefully curated near-synonym pairs, the benchmark reveals subtle differences in how well models understand and articulate concepts — going beyond surface-level pattern matching.

> 📄 **Paper:** [Is Your LLM Really Mastering the Concept? A Multi-Agent Benchmark](https://arxiv.org/abs/2505.17512)  
> 🌐 **Project Homepage:** [ck-arena.site](https://ck-arena.site)

---

## Dataset Summary

| Property | Value |
|---|---|
| Total word pairs | **628** |
| Parts of speech | Adjective, Adverb, Verb, Noun |
| Noun categories | Animals, Food, Tools, and more |
| Format | JSON — list of `[word_A, word_B]` pairs |

---

## Data Structure

Word pairs are organised by part of speech and semantic category:

```
en_628/
├── adjective_100.json          # 100 adjective pairs
├── adverb_109.json             # 109 adverb pairs
├── verb_100.json               # 100 verb pairs
└── en_substaintive_noun_220/   # 220 substantive noun pairs
    ├── Animals_16.json
    ├── Food_33_.json
    ├── Tools_19.json
    └── ...
```

Each file is a plain JSON array of two-element arrays:

```json
[
  ["happy", "joyful"],
  ["angry", "furious"],
  ["sad", "melancholic"]
]
```

Each pair consists of two semantically close but distinct concepts. The near-synonym relationship is intentional: the small conceptual gap is exactly what makes them challenging for LLMs to distinguish during gameplay.

---

## How CK-Arena Uses This Dataset

In a CK-Arena game:

1. A word pair (e.g., `["happy", "joyful"]`) is sampled from this dataset.
2. LLM players are each secretly assigned one of the two words.
3. Players take turns describing their word without revealing it directly.
4. LLM judges score each statement based on accuracy and naturalness.
5. Players vote to identify the "undercover" player (the one with the different word).

After many games, an ELO rating is computed per model, reflecting concept-level knowledge performance.

For full game code and leaderboard results, see the [GitHub repository](https://github.com/YOUR_REPO/CK-Arena).

---

## Citation

If you use this dataset in your research, please cite:

```bibtex
@article{xu2025CKarena,
  title={Is Your LLM Really Mastering the Concept? A Multi-Agent Benchmark},
  author={Shuhang Xu and Weijian Deng and Yixuan Zhou and Fangwei Zhong},
  journal={arXiv preprint arXiv:2505.17512},
  year={2026}
}
```
