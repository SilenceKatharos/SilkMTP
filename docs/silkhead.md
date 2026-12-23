<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# SilkHead: a light net over the whole vocabulary

[Version française](../fr/docs/silkhead.md) · [Back to SilkMTP](../README.md)

**In one sentence.** To guess a word, the assistant quickly sorts all 248,320 words it knows, then examines only the best 1,944: on Qwen4, it writes 6% faster [+3.4; +8.4] and loses only 0.10 point of accuracy.

> **It works on another model too: +16.0% speed [+15.7; +16.2] on Mistral 5 Nano, from SilkHead alone.** Another maker, another assistant, and a small table built with our [public tool](../tools/silkhead-build/README.md). The reference is the best setting of the official MTP. At temperature 0, the texts were identical, 21 out of 21. [Details](#on-another-model-mistral-5-nano)

*The name comes from the silk of a spider's web: a light net thrown over everything, that holds only what matters.*

## The problem

The assistant is the small layer that guesses the next words. To choose one, it compares what it has in mind, a list of 2,048 numbers, with one row of a large table for **each** word it knows. That table weighs 286 MB, and it is read again for every guess.

On a machine where the processor and the graphics chip share the same memory, reading is what takes time. And almost all of this reading is for nothing: only a handful of words ever had a chance.

*(We say "word" to keep it simple. The model really works with tokens: words or pieces of words.)*

## The idea

Find a book by going to the right shelf first, then look at the titles.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/silkhead-sort-en-dark.svg"><img src="../assets/silkhead-sort-en-light.svg" alt="1. Quick sort of all 248,320 words: 32 MB read. 2. Close look at the 1,944 candidates left: 2 MB read. 3. One guessed word: after The cat sat on the, mat." width="520"></picture>
</p>

The quick sort works on a summary: 256 numbers instead of 2,048. It reads 32 MB, and the close look 2 MB. The large model then checks the guess with its full vocabulary.

**An example** (invented). The text says "The cat sat on the". The quick sort sees at once that *photosynthesis* has no chance, and that *mat*, *sofa* and *floor* have one. It does not need to know which of the three is best. It only has to keep them among about 2,000. The close look decides.

**What if the right word is dropped?** The guess fails, and the large model writes its own word, as after any wrong guess. SilkHead never forbids a word and does not change the odds of the text. It can only cost a little time.

## How it works

- **A summary computed, not trained.** The small table is worked out directly from the large one and from what this assistant really has in mind while it works, recorded on a few dozen to a few hundred answers. There is no training. (For specialists: a singular value decomposition weighted by the covariance of the head's final states, at rank 256, in 4 bits.)
- **All writing systems count.** In a plain average, rare scripts weigh almost nothing and get crushed. We give them a fixed share. [Measured below](#why-the-balance-matters).
- **Made for a graphics chip.** The vocabulary is dealt into 243 packs of up to 1,024 words, and each pack keeps its best 8: 243 × 8 = 1,944.
- **A safety net.** If more than 16 of the last 64 checked words were outside the candidates, the assistant goes back to its full vocabulary for 128 words. There is no fixed word list and no language detection.

## The measured gain

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/silkhead-read-en-dark.svg"><img src="../assets/silkhead-read-en-light.svg" alt="Bar chart, read in the word table for each guess. Qwen4-35B-A3B: 286 MB with the full vocabulary, 34.5 MB with SilkHead. Mistral 5 Nano: 856 MB with the full vocabulary, about 35 MB with SilkHead." width="520"></picture>
</p>

### On Qwen4

| | full vocabulary | SilkHead |
|---|---|---|
| words examined closely per guess | 248,320 | 1,944 (128 times fewer) |
| read per guess (computed) | 286 MB | 34.5 MB (about 8 times less) |
| time to choose, isolated test | 1.82 ms | 0.49 ms |

In the engine, one request at a time, against the full vocabulary:

- **+6.0% speed [+3.4; +8.4]** when the assistant proposes its first choice;
- **+6.5% [+4.8; +8.4]** when it [draws at random](sampled-drafts.md).

These two speeds were measured with the previous version of the sort. The final one reads exactly as much and drops fewer good words.

### On another model: Mistral 5 Nano

SilkHead was designed on Qwen4. We then built it for Mistral's own assistant, without training it, and changed nothing else. One request at a time, 64 prompts, in a session of its own (other prompts than on the [Mistral page](../models/mistral5.md), so these speeds do not compare with those there):

| | official MTP, best setting | with SilkHead alone |
|---|---|---|
| speed | 43.1 tokens/s | **50.0 tokens/s: +16.0% [+15.7; +16.2]** |
| one round of guesses and its check | 48.4 ms | 41.6 ms |
| read per guess in the vocabulary table | 856 MB | about 35 MB |

The guesses were the same, and as many were accepted: this is pure time saved. The gain is larger than on Qwen4 because this table is much heavier. With the other parts of SilkMTP, on the prompts and in the session of the [Mistral page](../models/mistral5.md), the gain against the best official MTP reaches +22.9%.

**Limits.** On Qwen4, with four requests at once, a single run showed no measurable effect. Hindi and Korean, which the sort never saw while it was built, lose about 2 points.

## Compared with other methods

Same assistant, same recorded text (177,446 positions, 521 answers, read once). The loss is the share of good first guesses that the sort drops, in points. **Lower is better.**

| Method | Read per guess | Loss |
|---|---|---|
| **SilkHead** | **34.5 MB** | **0.10 [0.08; 0.13]** |
| groups of words, after DynaSpec, simplified | 33 to 42 MB | 2.8 to 2.2 |
| two-step sort learned by training, after SpecVocab, **far too little trained** | 26 MB | 2.7 |
| fixed list of frequent words, after VocabTrim and FR-Spec | 38 MB | 4.6 to 7.9 |
| sort built from the large table alone | 34.5 MB | 7.2 |
| table alone + fixed list of 32,768 words, after llama.cpp #30380 | 121 MB | 0.25 [0.21; 0.30] |
| the same, with a list of frequent words chosen by us | 104 to 121 MB | 0.14 to 0.03 |

**How to read this table.**

- **We rebuilt the other methods ourselves.** These are not their authors' programs or their authors' figures.
- **It shows accuracy, not speed.** Nothing was timed here, and fewer megabytes do not always mean fewer milliseconds.
- **We do not claim to beat SpecVocab.** Our copy had a few thousand training steps, against 800,000 in the article. What we can say: SilkHead gets there without any training.
- **Reading about three times more, a fixed list plus a sort does as well as SilkHead, or better.**
- Only the first guessed word was measured, with no Hindi or Korean.

### Why the balance matters

The same sort, with and without the share kept for rare scripts. Good guesses lost, in points:

| script | without the share | with it |
|---|---|---|
| Latin | 0.11 | 0.12 |
| Cyrillic | 4.78 | **0.90** |
| Japanese kana (5 answers only) | 14.66 | **1.31** |

Rare scripts gain a lot, and Latin loses nothing that counts. Over all text, leaving out the share costs 0.10 point more [0.04; 0.16]. This was measured with the previous version of the sort.

## Turn it on

`--silk` turns it on, with everything else. The assistant's file that we provide already contains the small table. To turn off SilkHead only:

```sh
LLAMA_COARSE=0 llama-server ... --silk
```

In each answer, `timings.coarse_steps` counts the guesses made with SilkHead. The number of candidates and the safety net can be adjusted: see [install](install.md#turn-a-part-off-or-adjust-it).

## Build it for another model

One command does everything, including making the text it learns from:

```sh
pip install numpy torch gguf
python tools/silkhead-build/silkhead_build.py MODEL.gguf --self-states 30000 \
  --llama-bin /path/to/llama.cpp/bin --write-gguf MODEL-silk.gguf --out build/
```

What we have tried so far:

| Family | Result | Speed |
|---|---|---|
| Qwen4-35B-A3B | 0.10 point lost | measured: +6.0% |
| Mistral 5 Nano | 0.01 point lost [0.00; 0.03], on 24 answers; reads 35 MB instead of 856 | **measured: +16.0%** |
| Gemma 4 E2B | first choice dropped 0.47% of the time [0.36; 0.61] with the built-in prompts, 0.24% with our own | not measured |
| LFM2.5 1.2B | built from start to finish in 2 minutes on a processor; loss not measured | not measured |

These losses are not all counted the same way: do not rank the models with them.

What we learned:

1. **Check first that it is worth it.** If the large table is a small part of what the assistant reads, there is little to gain.
2. **Variety matters more than quantity.** Beyond about 10,000 recorded positions, a few dozen answers, more text brings nothing clear. Code, JSON, mathematics and several languages do.
3. **Never use the large table alone.** Without recorded text, the sort drops 13 to 16% of first choices.
4. **Use text written by the model itself**, and read the loss by language, never as a single average.

The engine still has to know how to use the small table. Our version of llama.cpp does so for Qwen4 and Mistral 5 Nano. Details: [silkhead-build](../tools/silkhead-build/README.md).

## Where the idea comes from

- **[SVD-Softmax](https://papers.nips.cc/paper_files/paper/2017/hash/4e2a6330465c8ffcaa696a5a16639176-Abstract.html)** (Shim et al., 2017) already used a small approximation of the output table to find the most likely words.
- **[SpecVocab](https://arxiv.org/abs/2602.13836)** (Williams et al., 2026) brought the two-step sort to assistants that guess ahead. Its sort is trained. We used none of its code.
- **[llama.cpp #30380](https://github.com/ggml-org/llama.cpp/pull/30380)** and **[vLLM #67220](https://github.com/vllm-project/vllm/issues/67220)** build theirs from the table alone, and add a fixed list of 32,768 words.
- **[FR-Spec](https://arxiv.org/abs/2502.14856)** and **[VocabTrim](https://arxiv.org/abs/2506.22694)** keep a fixed list. **[DynaSpec](https://arxiv.org/abs/2510.13847)** and **[CSV-Decode](https://arxiv.org/abs/2511.21702)** work with groups of words. **[SlimSpec](https://arxiv.org/abs/2605.10453)** makes the table itself smaller.

To our knowledge, what is specific to SilkHead is the combination: no fixed list, a sort fitted to what the assistant really has in mind, balanced between writing systems, and a return to the full vocabulary. We searched by keywords; the search was not exhaustive.

---

[Home](../README.md) · [A better trained assistant →](retrained-head.md)
