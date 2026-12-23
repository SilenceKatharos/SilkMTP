<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Benchmarks: every number, how it was measured, and its limits

[Version française](../fr/docs/benchmarks.md) · [Back to SilkMTP](../README.md)

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/results-en-dark.svg"><img src="../assets/results-en-light.svg" alt="Bar chart, tokens per second. Qwen4-35B-A3B: 58.3 without MTP, 78.0 with its MTP, 109.4 with SilkMTP; 88% faster than without MTP, 40% faster than with its MTP. Mistral 5 Nano: 33.6 without MTP, 42.8 with its MTP, 52.5 with SilkMTP; 59% faster than without MTP, 23% faster than with its MTP." width="520"></picture>
</p>

## How to read them

- **Measured**: timed in the engine, or counted on recorded text. **Computed**: derived from measurements.
- Ranges in square brackets are 95% intervals, obtained by redrawing the prompts or the answers at random.
- **Gains of separate parts do not add up.** They come from different benchmarks with different references. Only the total was measured as a total.
- Two tables never share a scale. Do not compute a ratio between them.

## The main result

Qwen4-35B-A3B, 52 public prompts at temperatures 0 and 1, two mirrored passes, 208 answers per line, one request at a time, all in a single session on 23 December 2026. The first two lines run on the **official, unmodified llama.cpp** (`de66854b3`). The last line is **the published version**, with `--silk` alone and the published file.

| | tokens/s | against no MTP | against original MTP | tokens per round | ms per round |
|---|---|---|---|---|---|
| llama.cpp without MTP | 58.3 | reference | | 1.00 | 17.3 |
| llama.cpp with the original MTP | 78.0 | +33.8% [+26.6; +42.4] | reference | 2.67 | 34.2 |
| **SilkMTP** | **109.4** | **+87.7% [+77.8; +100.1]** | **+40.3% [+37.2; +43.5]** | 2.94 | 26.9 |

A *round* is one series of guesses and its check. Against the original MTP, most of the gain comes from shorter rounds, not from better guesses.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/by-text-en-dark.svg"><img src="../assets/by-text-en-light.svg" alt="Bar chart, Qwen4, tokens per second without MTP, then with SilkMTP. English: 58, then 112. Code: 58, then 129. Other languages: 59, then 104. With reasoning: 58, then 111. These types overlap." width="520"></picture>
</p>

| type of text | without MTP → SilkMTP | against no MTP | against original MTP |
|---|---|---|---|
| English | 58 → 112 | +93.1% | +39.1% |
| code (6 prompts) | 58 → 129 | +121.7% | +35.2% |
| other languages | 59 → 104 | +77.9% | +42.3% |
| with reasoning | 58 → 111 | +90.2% | +39.3% |

These rows overlap and some rest on few prompts. They show that none of these types is left behind, not that one gains more than another against the original MTP. At temperature 0 and 1, the gain is +87.5% and +87.9% against no MTP, +37.3% and +43.3% against the original MTP.

**The original MTP** is Qwen's own assistant in 4 bits (Q4_K), with 3 guesses each time and always its first choice.

**The version measured** is the published one. The gains of each part, further down, were measured earlier on our working version, before it was moved to a newer llama.cpp.

## With the official llama.cpp

The second file for Qwen4 (the "plain" one) runs on the official llama.cpp, without our version. Another session of the same night, the same questions and the same official llama.cpp (`de66854b3`):

| | tokens/s | against no MTP | against original MTP |
|---|---|---|---|
| without MTP | 58.3 | reference | |
| original MTP | 78.0 | | reference |
| **plain file** | **89.0** | **+52.7% [+45.2; +61.8]** | **+14.2% [+11.9; +16.2]** |

That is about +14% against the original MTP, without compiling anything.

## On another model: Mistral 5 Nano

64 unseen prompts, one request at a time, one session, the published version with `--silk`, Mistral's own assistant (not retrained). The reference is the official llama.cpp (`de66854b3`); its best setting is 2 guesses each time.

| | tokens/s | against no MTP | against the best official MTP |
|---|---|---|---|
| without MTP | 33.6 | reference | |
| best official MTP (2 guesses) | 42.8 | +29.0% [+25.5; +32.6] | reference |
| **SilkMTP, without our training** | **52.5** | **+58.5% [+53.2; +63.8]** | **+22.9% [+20.4; +25.3]** |

52.5 is the average of two measurements of SilkMTP, 52.9 and 52.2. With the settings switched off, 7 texts out of 8 were identical to the official ones; on the 8th, the official llama.cpp itself gives two different texts depending on the pass.

Four requests, SilkHead alone, and the comparison between official settings: [Mistral 5 Nano](../models/mistral5.md).

## Four requests at once, on Qwen4

Two runs per line, no range. These benchmarks on Qwen4 come before the last improvements to the engine.

| generated text only
 | total tokens/s |
|---|---|
| without assistant | 91.1 and 94.3 |
| our engine before the two changes of [this page](under-load.md) | 80.1 and 79.9 |
| **our engine with both** | **103.1 and 104.6** |

| 52 public prompts, reading of prompts included
 | total tokens/s |
|---|---|
| without assistant | 73.3 and 72.1 |
| **SilkMTP** | **80.0 and 79.4** |

The original MTP was not measured in the second benchmark.

## Part by part, on Qwen4

| Part | Effect | Against | Kind |
|---|---|---|---|
| [SilkHead](silkhead.md) | +6.0% [+3.4; +8.4] speed | full vocabulary, first choice | measured in the engine |
| SilkHead, with random draws | +6.5% [+4.8; +8.4] speed | full vocabulary, random draws | measured in the engine |
| [Better trained](retrained-head.md) | +2.48 points (test), +3.28 (outside set) | original assistant, first guess | measured on recorded text |
| [Lighter](guided-4bit.md) | +0.61 point [+0.51; +0.72] | plain rounding, first guess | measured on recorded text |
| [Random draws](sampled-drafts.md) | +1.6% [+0.1; +3.0], then +1.8% [−0.3; +3.8] speed | first choice, two benchmarks | measured in the engine |
| [Knowing when to stop](adaptive-stop.md) | +4.4% [+1.8; +7.2] speed | our previous lengths (2 or 3 words) | measured in the engine |
| [Kept plans](engine.md) | +3.1% [+2.5; +3.6] speed | plans redone; two small clean-ups included | measured in the engine |
| [Less waste](engine.md) | +3.9% [+3.7; +4.1] speed | same engine before | measured in the engine |
| [Several requests](under-load.md) | +30% total with 4 requests | same engine before | measured, two runs, no range |
| [Tolerance](tolerance.md) (off) | +3.6% [+3.2; +4.0] speed, 3 requests at once | exact check | measured in the engine |

SilkHead is compared with other methods, for the same amount of reading, on [its own page](silkhead.md#compared-with-other-methods).

## Quality

- **The published version against the official llama.cpp of the same base** (Qwen4): with our settings switched off, 20 texts out of 20 identical. With them on, the likelihood of human text changes by −0.0011 nat per token [−0.0033; +0.0012], on 20,160 tokens (English, French, code, JSON, non-Latin scripts). The limit, 0.01, was written before measuring. In French alone: +0.0062 [+0.0025; +0.0101], a small loss, whose upper end just passes the limit. The other groups show none.
- **A check that did not settle anything.** We also read again, at temperature 0, the texts written by SilkMTP, to see whether the official engine would have written the same. It cannot tell: the official engine, read again by the same tool, already differs from itself on 3.9% of the tokens (original MTP 3.4%, SilkMTP 3.3%).
- **Four requests, non-Latin scripts** (working version): +0.0064 [−0.0014; +0.0146] on 16 texts, for the change of method alone. The range includes zero but goes beyond the limit: a slight loss is not excluded.
- **Random draws**: no bias found on a small model whose exact odds are known, 84,000 to 88,000 tokens per run.
- **Questions with checkable answers**: so far, only the [tolerance option](tolerance.md) has been tested this way, with and without it on our engine. SilkMTP has not yet been compared with the original engine on such questions.

## Protocol

- **Machine.** One AMD Strix Halo machine: Ryzen AI Max+ 395, integrated Radeon 8060S, 128 GB of unified memory. Fedora 44, kernel 6.19.10, Mesa 26.0.3 (RADV), Vulkan backend, "performance" power profile.
- **Version.** Official llama.cpp `de66854b3` for the lines without our version, and for the plain file. The published version for SilkMTP. Session of 23 December 2026.
- **Model.** Qwen4-35B-A3B, `UD-IQ4_XS`, 32 GB, not modified.
- **Prompts.** 52 public prompts, drawn from a set of 417: [Spec-Bench](https://arxiv.org/abs/2401.07851) (conversation, translation, summary, questions, mathematics, retrieval), [MGSM](https://arxiv.org/abs/2210.03057), other languages, code, tools, structured output, reasoning, and two long contexts. 37 are in English and 15 in other languages; 9 use reasoning.
- **Main result.** Each prompt was run at temperatures 0 and 1, twice, in mirrored order: 52 × 2 × 2 = 208 answers per line. At temperature 1: top-k 20, top-p 0.95.
- **Leaks.** Prompts sharing more than 10% of their 60-character fragments with a training document were removed. In the full set, 35 of the 417 still share at least one, mostly tool templates.
- **Choices.** Settings are chosen on validation data. Test sets are read once.

## Run it yourself

One script, [`tools/bench/silkmtp_bench.py`](../tools/bench/README.md), redoes the comparison of the home page on your machine. It needs only Python, two builds of `llama-server` (the official one and [our branch](install.md)), the model and our head file:

```sh
python3 silkmtp_bench.py --model Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf \
  --bin-official /path/to/official/build/bin --bin-silk /path/to/silk/build/bin \
  --head Qwen4-35B-A3B-SilkMTP-head.gguf --mtp mtp-Qwen4-35B-A3B-Q4_K.gguf --out results/
```

With this script, on our machine and in another session (27 minutes), we got 58.6, 78.2 and 108.1 tokens/s: **+84.6% [+74.7; +97.0]** against no MTP and **+38.2% [+34.7; +41.6]** against the original MTP. That is a little less than the main result, and within its range.

It runs the 52 questions at temperatures 0 and 1, one request at a time, without MTP, with the model's own MTP (if you give `--mtp`) and with SilkMTP, in mirror order, then prints the table with 95 % ranges. 28 of the questions are downloaded from their source ([licences](../tools/bench/NOTICE.md)). Expect other speeds on other hardware: compare the gains and their ranges, not the raw numbers.

## Limits

- **AMD Strix Halo only.** No speed was measured with the real model on other hardware.
- **One level of rounding, 52 prompts, one session** for the main result, on Qwen4; 64 prompts and one session for Mistral 5 Nano. The gains of each part were measured on the working version, in other sessions.
- **The same prompt can give two different texts.** At temperature 0, the same server can do so even without MTP and with the original engine. This appears only on the AMD chip, and we have not found the cause.
 With a fixed random seed, the text can also change, because the assistant stops according to measured time.
- **Languages.** Hindi and Korean, which SilkHead never saw while it was built, lose about 2 points.
- **Image input was not tested.**
- **The assistant was trained once**, with a single random seed.

---

[← Tolerance](tolerance.md) · [Home](../README.md)
