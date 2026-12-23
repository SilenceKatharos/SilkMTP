<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Mistral 5 Nano Preview

[Version française](../fr/models/mistral5.md) · [Back to SilkMTP](../README.md)

**State: supported and measured, with Mistral's own assistant. Our better trained assistant is still to come.**

Another maker, another model, and the method still works: **SilkMTP writes 59% faster than without MTP, and 23% faster than the best setting of the official MTP.**

## Results

64 prompts never seen before, one request at a time, one session, AMD Strix Halo, the published version with `--silk`. The assistant is Mistral's own, not retrained. The reference is the official llama.cpp (`de66854b3`) with that assistant, guessing 2 words each time, its best setting on this machine.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/results-mistral5-en-dark.svg"><img src="../assets/results-mistral5-en-light.svg" alt="Bar chart, tokens per second. Mistral 5 Nano: 33.6 without MTP, 42.8 with its MTP, 52.5 with SilkMTP; 59% faster than without MTP, 23% faster than with its MTP." width="520"></picture>
</p>

| | tokens/s | against no MTP | against the best official MTP |
|---|---|---|---|
| without MTP | 33.6 | reference | |
| official MTP, 2 words guessed | 42.8 | +29.0% [+25.5; +32.6] | reference |
| **SilkMTP, with Mistral's own assistant** | **52.5** | **+58.5% [+53.2; +63.8]** | **+22.9% [+20.4; +25.3]** |

52.5 is the average of two measurements of SilkMTP, 52.9 and 52.2. With the settings switched off, 7 texts out of 8 were identical to the official ones; on the 8th, the official llama.cpp itself gives two different texts depending on the pass.

**[SilkHead](../docs/silkhead.md) alone is pure time saved.** The assistant makes the same guesses, and as many are accepted. In that earlier session, the 21 texts we could compare at temperature 0 were identical, 21 out of 21. The return to the full vocabulary was needed only once in 13,449 guesses. Its own gain was measured in another session, on other prompts: it is given on the [SilkHead page](../docs/silkhead.md).

### Four requests at once

Total speed, the published version, two runs each, no error margin:

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/four-mistral5-en-dark.svg"><img src="../assets/four-mistral5-en-light.svg" alt="Bar chart, four requests at once, total tokens per second, two runs each. Without MTP: 63.6 and 63.1. Official MTP: 59.6 and 56.3. SilkMTP: 69.5 and 67.1." width="520"></picture>
</p>

| | total tokens/s |
|---|---|
| without MTP | 63.6 and 63.1 |
| official MTP, 2 words guessed | 59.6 and 56.3 |
| **SilkMTP** | **69.5 and 67.1** |

With four requests, the official MTP slows the model down. SilkMTP is faster than no MTP at all, in both runs.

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

The same `--silk` switch as for [Qwen4](../docs/install.md); the [install page](../docs/install.md#mistral-5-nano) has the downloads and the sums. Its assistant's file carries SilkHead, **its own stopping table** and its own cost for one more guessed word, so there is nothing else to download:

```sh
llama.cpp/build/bin/llama-server \
  -m models/NemoChonk-Nano-95B-A7B-Preview-MXFP4.gguf \
  -md models/Mistral-5-Nano-Preview-SilkMTP-head.gguf \
  --silk -ngl 999 -ngld 999 --port 8080
```

The assistant's file is on [Hugging Face](https://huggingface.co/SilenceKatharos/Mistral-5-Nano-Preview-SilkMTP-GGUF); the stopping table and its cost are inside.

## Limits

- The speeds come from the published version, on one machine, in one session, with answers of 160 tokens at most.
- We checked speed, and that the text is the same with our settings switched off (7 texts out of 8), not the quality of the answers. The check itself stays exact, as explained [here](../docs/sampled-drafts.md).

## Still to come

We retrained Mistral's assistant to imitate the large model, as we did for [Qwen4](../docs/retrained-head.md). It guesses better on recorded text (accepted length +6%), but in the engine the gain is +3.1% [+1.2; +5.1], while the same head measured twice differs from itself by 1.4%. That is under the limit we had set in advance, so this head is **not kept**.

## Licence

The assistant's file for this model is under **Mistral's own licence**: a modified MIT licence, with a separate commercial licence for companies that sell the model as a service and for companies above one billion dollars of revenue. Read the original text before any use.

---

[← Qwen4](qwen4.md) · [Home](../README.md) · [Build SilkHead for another model →](../tools/silkhead-build/README.md)
