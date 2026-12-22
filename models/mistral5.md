<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Mistral 5 Nano Preview

[Version française](../fr/models/mistral5.md) · [Back to SilkMTP](../README.md)

**State: supported and measured, with Mistral's own assistant. Our better trained assistant is still to come.**

Another maker, another model, and the method still works: **SilkMTP writes 20% faster than the best setting of the official MTP.**

## Results

64 prompts, one request at a time, AMD Strix Halo. The reference is the official llama.cpp with Mistral's own assistant, guessing 2 words each time, its best setting on this machine.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/results-mistral5-en-dark.svg"><img src="../assets/results-mistral5-en-light.svg" alt="Bar chart, tokens per second. Mistral 5 Nano: 43.1 with its MTP, 51.7 with SilkMTP; 20% faster than with its MTP." width="520"></picture>
</p>

| | tokens/s | against the best official MTP | ms per round |
|---|---|---|---|
| official MTP, 2 words guessed | 43.1 | reference | 48.4 |
| **+ [SilkHead](../docs/silkhead.md) alone** | 50.0 | **+16.0% [+15.7; +16.2]** | 41.6 |
| **SilkMTP, with Mistral's own assistant** | **51.7** | **+20.4% [+17.8; +23.1]** | 45.5 |

**SilkHead alone is pure time saved.** The assistant makes the same guesses, and as many are accepted. At temperature 0, the 21 texts we could compare were identical, 21 out of 21. The return to the full vocabulary was needed only once in 13,449 guesses.

A *round* is one series of guesses and its check. The full version has longer rounds than SilkHead alone because it guesses further when it is worth it.

### Four requests at once

Total speed, two runs each, no error margin:

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/four-mistral5-en-dark.svg"><img src="../assets/four-mistral5-en-light.svg" alt="Bar chart, four requests at once, total tokens per second, two runs each. Without MTP: 58.6 and 55.5. Official MTP: 52.4 and 51.9. SilkMTP: 61.3 and 58.1." width="520"></picture>
</p>

| | total tokens/s |
|---|---|
| without MTP | 58.6 and 55.5 |
| official MTP, 2 words guessed | 52.4 and 51.9 |
| **SilkMTP** | **61.3 and 58.1** |

With four requests, the official MTP slows the model down. SilkMTP is about 5% faster than no MTP at all.

### Against no MTP, one request

We do not give a percentage yet: the two speeds were not measured on the same prompts.

## How we found the best official setting

An earlier benchmark, on 32 other prompts, all on the official llama.cpp:

| | tokens/s | against no MTP | tokens per round | ms per round |
|---|---|---|---|---|
| without MTP | 33.6 | reference | 1.00 | 29.8 |
| 1 word guessed | 41.9 | +25.1% [+22.4; +27.7] | 1.69 | 40.3 |
| **2 words guessed** | **43.0** | **+29.7% [+24.9; +34.7]** | 2.08 | 48.4 |
| 3 words guessed (Mistral's setting) | 39.3 | +20.0% [+13.6; +26.8] | 2.20 | 56.0 |

Do not mix this table with the first one: the prompts are different.

## Why SilkHead helps so much here

| | |
|---|---|
| Model | `NemoChonk-Nano-95B-A7B-Preview`: 95.2 billion numbers, 6.7 billion used for each word |
| Official assistant | one layer, 512 experts of which 10 are used each time |
| Vocabulary | 262,144 tokens |
| Vocabulary table of the assistant | 856 MB |

At each guess, the assistant read its 856 MB table again. That table made up 87% of what it read (computed). SilkHead brings it down to about 35 MB, and loses only 0.01 point of accuracy [0.00; 0.03], on 24 answers.

We built it with the [public tool](../tools/silkhead-build/README.md), from text written by Mistral itself.

## Settings

The same `--silk` switch as for [Qwen4](../docs/install.md); the [install page](../docs/install.md#mistral-5-nano) has the downloads and the sums. Its assistant's file will carry SilkHead, **its own stopping table** and its own cost for one more guessed word, so there will be nothing else to download:

```sh
llama.cpp/build/bin/llama-server \
  -m models/NemoChonk-Nano-95B-A7B-Preview-MXFP4.gguf \
  -md models/Mistral-5-Nano-Preview-SilkMTP-head.gguf \
  --silk -ngl 999 -ngld 999 --port 8080
```

That file is not released yet. These speeds were measured without the last [engine](../docs/engine.md) improvements: `LLAMA_COARSE_LIST`, `LLAMA_MTP_CROP` and `GGML_VK_FIRST_SUBMIT_NODES`.

## Limits

- The speeds come from our working version, on one machine, with answers of 160 tokens at most.
- We checked speed, not the quality of the answers. The check itself stays exact, as explained [here](../docs/sampled-drafts.md).

## Still to come

Train the assistant to imitate the large model, as we did for [Qwen4](../docs/retrained-head.md), then measure again.

## Licence

The assistant's file for this model is under **Mistral's own licence**: a modified MIT licence, with a separate commercial licence for companies that sell the model as a service and for companies above one billion dollars of revenue. Read the original text before any use.

---

[← Qwen4](qwen4.md) · [Home](../README.md) · [Build SilkHead for another model →](../tools/silkhead-build/README.md)
