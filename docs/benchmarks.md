<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Benchmarks: every number, how it was measured, and its limits

[Version française](../fr/docs/benchmarks.md) · [Back to SilkMTP](../README.md)

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/results-en-dark.svg"><img src="../assets/results-en-light.svg" alt="Bar chart, tokens per second. Qwen4-35B-A3B: 54.3 without MTP, 74.4 with its MTP, 98.7 with SilkMTP; 82% faster than without MTP, 33% faster than with its MTP. Mistral 5 Nano: 43.1 with its MTP, 51.7 with SilkMTP; 20% faster than with its MTP." width="520"></picture>
</p>

## How to read them

- **Measured**: timed in the engine, or counted on recorded text. **Computed**: derived from measurements.
- Ranges in square brackets are 95% intervals, obtained by redrawing the prompts or the answers at random.
- **Gains of separate parts do not add up.** They come from different benchmarks with different references. Only the total was measured as a total.
- Two tables never share a scale. Do not compute a ratio between them.

## The main result

Qwen4-35B-A3B, 52 public prompts, one request at a time, 208 answers per line. The first two lines run on the **official, unmodified llama.cpp**.

| | tokens/s | against no MTP | against original MTP | tokens per round | ms per round |
|---|---|---|---|---|---|
| llama.cpp without MTP | 54.3 | reference | | 1.00 | 18.4 |
| llama.cpp with the original MTP | 74.4 | +37.0% [+28.6; +46.6] | reference | 2.64 | 35.5 |
| **SilkMTP** | **98.7** | **+81.8% [+71.6; +94.3]** | **+32.7% [+30.6; +34.8]** | 2.83 | 28.7 |

A *round* is one series of guesses and its check. Against the original MTP, most of the gain comes from shorter rounds, not from better guesses.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/by-text-en-dark.svg"><img src="../assets/by-text-en-light.svg" alt="Bar chart, Qwen4, tokens per second without MTP, then with SilkMTP. English: 54, then 105. Code: 54, then 118. Other languages: 54, then 89. With reasoning: 54, then 98. These types overlap." width="520"></picture>
</p>

| type of text | without MTP → SilkMTP | against no MTP | against original MTP |
|---|---|---|---|
| English | 54 → 105 | +92.5% | +31.9% |
| code (6 prompts) | 54 → 118 | +116.5% | +30.9% |
| other languages | 54 → 89 | +65.1% | +33.8% |
| with reasoning | 54 → 98 | +79.6% | +32.2% |

These rows overlap and some rest on few prompts. They show that none of these types is left behind, not that one gains more than another against the original MTP. At temperature 0 and 1, the gain is +82.5% and +81.1% against no MTP, +31.7% and +33.6% against the original MTP.

**The original MTP** is Qwen's own assistant in 4 bits, with 3 guesses each time and always its first choice, on llama.cpp `3f380df` of 16 December 2026.

**The version measured** is our working version. The published one is that work moved to a newer llama.cpp. It has not been timed with the real models yet.

## On another model: Mistral 5 Nano

64 prompts, one request at a time, Mistral's own assistant. The reference is the official llama.cpp at its best setting, 2 guesses each time.

| | tokens/s | against the best official MTP |
|---|---|---|
| official MTP | 43.1 | reference |
| + SilkHead alone | 50.0 | +16.0% [+15.7; +16.2] |
| **SilkMTP, without our training** | **51.7** | **+20.4% [+17.8; +23.1]** |

Four requests, and the comparison between official settings: [Mistral 5 Nano](../models/mistral5.md).

## Four requests at once, on Qwen4

Two runs per line, no range. These benchmarks come before the last improvements to the engine.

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

- **Likelihood of human text**: +0.0006 nat per token [−0.0025; +0.0036] against the original engine, on 20,160 tokens from 80 texts (English, French, code, JSON, non-Latin scripts). The limit, 0.01 at the top of the range, was written before measuring. The last improvements to the engine came later; with them, 52 texts out of 52 were identical.
- **Four requests, non-Latin scripts**: +0.0064 [−0.0014; +0.0146] on 16 texts, for the change of method alone. The range includes zero but goes beyond the limit: a slight loss is not excluded.
- **Random draws**: no bias found on a small model whose exact odds are known, 84,000 to 88,000 tokens per run.
- **Questions with checkable answers**: so far, only the [tolerance option](tolerance.md) has been tested this way, with and without it on our engine. SilkMTP has not yet been compared with the original engine on such questions.

## Protocol

- **Machine.** One AMD Strix Halo machine: Ryzen AI Max+ 395, integrated Radeon 8060S, 128 GB of unified memory. Fedora 44, kernel 6.19.10, Mesa 26.0.3 (RADV), Vulkan backend, "performance" power profile.
- **Model.** Qwen4-35B-A3B, `UD-IQ4_XS`, 32 GB, not modified.
- **Prompts.** 52 public prompts, drawn from a set of 417: [Spec-Bench](https://arxiv.org/abs/2401.07851) (conversation, translation, summary, questions, mathematics, retrieval), [MGSM](https://arxiv.org/abs/2210.03057), other languages, code, tools, structured output, reasoning, and two long contexts. 37 are in English and 15 in other languages; 9 use reasoning.
- **Main result.** Each prompt was run at temperatures 0 and 1, twice, in mirrored order: 52 × 2 × 2 = 208 answers per line. At temperature 1: top-k 20, top-p 0.95.
- **Leaks.** Prompts sharing more than 10% of their 60-character fragments with a training document were removed. In the full set, 35 of the 417 still share at least one, mostly tool templates.
- **Choices.** Settings are chosen on validation data. Test sets are read once.

## Limits

- **AMD Strix Halo only.** No speed was measured with the real model on other hardware.
- **One level of rounding, 52 prompts, one session** for the main result, on Qwen4; 64 prompts and one session for Mistral 5 Nano.
- **The same prompt can give two different texts.** At temperature 0, the same server can do so even without MTP and with the original engine. This appears only on the AMD chip, and we have not found the cause.
 With a fixed random seed, the text can also change, because the assistant stops according to measured time.
- **Languages.** Hindi and Korean, which SilkHead never saw while it was built, lose about 2 points.
- **Image input was not tested.**
- **The assistant was trained once**, with a single random seed.

---

[← Tolerance](tolerance.md) · [Home](../README.md)
