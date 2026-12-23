<h1><picture><source media="(prefers-color-scheme: dark)" srcset="assets/banner-en-dark.svg"><img src="assets/banner-en-light.svg" alt="SilkMTP. The same AI, writing faster." width="640"></picture></h1>

<p><a href="#quick-start">Quick start</a> · <a href="docs/benchmarks.md">Benchmarks</a> · <a href="fr/README.md">Version française</a></p>

## Results: up to 88% faster, on the same model

**88% faster than without MTP** on Qwen4, and **59%** on Mistral 5 Nano. Against the official MTP, **40% faster** on Qwen4 and **23% faster** on Mistral 5 Nano. MTP is the small assistant that comes with a model and guesses its next words. SilkMTP makes that assistant much better.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="assets/demo-en-dark.svg"><img src="assets/demo-en-light.svg" alt="Animated illustration, slowed down 19 times, not a recording. Qwen4-35B-A3B writes the same short text three times, at the average speeds we measured: 58.3 tokens per second without MTP, 78.0 with its MTP, 109.4 with SilkMTP. SilkMTP finishes first: 88% faster than without MTP, 40% faster than with its MTP." width="520"></picture>
</p>

The same measurements, with every model tested so far:

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="assets/results-en-dark.svg"><img src="assets/results-en-light.svg" alt="Bar chart, tokens per second. Qwen4-35B-A3B: 58.3 without MTP, 78.0 with its MTP, 109.4 with SilkMTP; 88% faster than without MTP, 40% faster than with its MTP. Mistral 5 Nano: 33.6 without MTP, 42.8 with its MTP, 52.5 with SilkMTP; 59% faster than without MTP, 23% faster than with its MTP." width="520"></picture>
</p>

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="assets/promises-en-dark.svg"><img src="assets/promises-en-light.svg" alt="Faster, word after word. Same model, same quality. One setting: --silk." width="520"></picture>
</p>

**Good to know.** Every speed was measured on one AMD Strix Halo machine, one request at a time, with the published version: 52 prompts for Qwen4, 64 for Mistral 5 Nano, where the official MTP runs at its best setting. No measurable loss of quality overall on 20,160 tokens of human text, checked on Qwen4 against the official llama.cpp; in French alone, a very small loss is possible. A second file for Qwen4 runs on the official llama.cpp with nothing to build: **+14% against the original MTP** (see the [benchmarks](docs/benchmarks.md#with-the-official-llamacpp)). Everything is in the [benchmarks](docs/benchmarks.md). SilkHead needs **Vulkan**: with CUDA or Metal, see [which file to take](docs/install.md#before-you-start).

## Supported models

<p>
<a href="models/qwen4.md"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/badge-qwen4-en-dark.svg"><img src="assets/badge-qwen4-en-light.svg" alt="Qwen4-35B-A3B: measured"></picture></a>
<a href="models/mistral5.md"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/badge-mistral5-en-dark.svg"><img src="assets/badge-mistral5-en-light.svg" alt="Mistral 5 Nano: measured"></picture></a>
</p>

| Model | Gain | State | |
|---|---|---|---|
| **Qwen4-35B-A3B** | **88%** faster than without MTP, **40%** faster than with its MTP | ready and measured, with our assistant | [its page](models/qwen4.md) |
| **Mistral 5 Nano** | **59%** faster than without MTP, **23%** faster than with its MTP | supported and measured, with Mistral's own assistant; ours is still to come | [its page](models/mistral5.md) |

**Downloads:** [Qwen4](https://huggingface.co/SilenceKatharos/Qwen4-35B-A3B-SilkMTP-GGUF) · [Mistral 5 Nano](https://huggingface.co/SilenceKatharos/Mistral-5-Nano-Preview-SilkMTP-GGUF) · [our llama.cpp](https://github.com/SilenceKatharos/llama.cpp/tree/silk). The large models are not modified: the pages link to them.

## How it works

An AI writes one word at a time, and each word takes a big computation. To go faster, a small assistant guesses the next words, and the large model checks them all at once.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="assets/how-en-dark.svg"><img src="assets/how-en-light.svg" alt="Example. The text says: The cat sleeps. The assistant guesses: on, the, roof. The large model checks all three at once, keeps the first two and replaces roof with sofa. Three words in one go, instead of one." width="520"></picture>
</p>

With SilkMTP, the assistant guesses better, guesses faster, and stops when it is not sure. The large model does not change: it always has the last word.

## A light net over every word

To guess one word, the assistant used to examine all the words it knows. **SilkHead** keeps about 2,000 of them, and only those are examined closely. It is like finding a book by going to the right shelf first.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="assets/net-en-dark.svg"><img src="assets/net-en-light.svg" alt="248,320 words go through SilkHead, a light net. About 2,000 are kept, then one is chosen." width="520"></picture>
</p>

## Quick start

[Build our version of llama.cpp and download the two files](docs/install.md), then start it with one command (run it from `~/silkmtp`, the folder made by the install page):

```sh
llama.cpp/build/bin/llama-server \
  -m models/UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf \
  -md models/Qwen4-35B-A3B-SilkMTP-head.gguf \
  --silk -ngl 999 -ngld 999 --port 8080
```

## Go further

- **The parts:** [SilkHead](docs/silkhead.md) · [a better trained assistant](docs/retrained-head.md) · [a lighter one](docs/guided-4bit.md) · [one that hesitates like the model](docs/sampled-drafts.md) · [one that knows when to stop](docs/adaptive-stop.md) · [several requests at once](docs/under-load.md) · [an engine that wastes less](docs/engine.md)
- **To use it:** [install](docs/install.md) · [Qwen4](models/qwen4.md) · [Mistral 5 Nano](models/mistral5.md) · [build SilkHead for another model](tools/silkhead-build/README.md) · [tolerance option](docs/tolerance.md), off by default

## Licence

- **Our code:** MIT.
- **Our assistant for Qwen4:** Apache 2.0, derived from Qwen4-35B-A3B (© 2026 Alibaba Cloud) and modified, not an official Qwen release.
- **The assistant for Mistral 5 Nano:** Mistral's licence.
- **llama.cpp:** MIT, © The ggml authors.

Several ideas come from other teams, starting with [SpecVocab](https://arxiv.org/abs/2602.13836). Each page names its sources. © 2026 SilenceKatharos.

<sub>Code and pages written with the help of an AI assistant.</sub>

## Cite this work

```bibtex
@software{silkmtp2026,
  author = {SilenceKatharos},
  title  = {SilkMTP: faster text generation with a better MTP assistant},
  year   = {2026},
  url    = {https://github.com/SilenceKatharos/SilkMTP}
}
```
