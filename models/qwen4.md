<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Qwen4-35B-A3B

[Version française](../fr/models/qwen4.md) · [Back to SilkMTP](../README.md)

**State: ready and measured.**

| | |
|---|---|
| Large model | Qwen4-35B-A3B, `UD-IQ4_XS`, 32 GB, not modified |
| Structure | mixture of experts: 40 layers, each picks 8 experts out of 256 |
| Vocabulary | 248,320 tokens |
| Original assistant | one layer |
| Our assistant | same structure, better trained, rounded with care, SilkHead included: 1.36 GB |

## Results

One request at a time, 52 public prompts, AMD Strix Halo:

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/results-qwen4-en-dark.svg"><img src="../assets/results-qwen4-en-light.svg" alt="Bar chart, tokens per second. Qwen4-35B-A3B: 54.3 without MTP, 74.4 with its MTP, 98.7 with SilkMTP; 82% faster than without MTP, 33% faster than with its MTP." width="520"></picture>
</p>

| | tokens/s | against no MTP | against original MTP |
|---|---|---|---|
| official llama.cpp, without MTP | 54.3 | reference | |
| official llama.cpp, original MTP | 74.4 | +37% [+29; +47] | reference |
| **SilkMTP** | **98.7** | **+82% [+72; +94]** | **+33% [+31; +35]** |

All details: [benchmarks](../docs/benchmarks.md).

## Settings we use

| Setting | Value |
|---|---|
| most words guessed at once | 5 |
| guesses | drawn at random, checked exactly |
| SilkHead | 1,944 candidates; full vocabulary for 128 words after more than 16 misses out of 64 |
| cost of one more guess | 3.4 ms, to be measured again on your machine |
| common length with several requests | 0 to 3 words |
| tolerance | off |

The commands are on the [install](../docs/install.md) page.

## How often the first guess is right

By language: English 84.7%, Chinese 80.3%, French 75.5%, Arabic 73.9%, Dutch 66.5%. There are only 6 to 47 answers per language, so these values are rough. A wrong guess costs time; it does not change what the large model writes.

Hindi and Korean, which SilkHead never saw while it was built, lose about 2 points more. Image input was not tested.

## Licence

Our assistant is under **Apache 2.0**, like Qwen4-35B-A3B (© 2026 Alibaba Cloud), from which it is **derived and modified**. It is not an official Qwen release.

---

[← Install](../docs/install.md) · [Home](../README.md) · [Mistral 5 Nano →](mistral5.md)
