<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# A better trained assistant: guess what the large model would say

[Version française](../fr/docs/retrained-head.md) · [Back to SilkMTP](../README.md)

**In one sentence.** We trained the assistant to imitate the large model, and its first guess is right 82.4% of the time instead of 79.9%.

## The problem

A guess is useful only if the large model would have written the same thing. So the assistant does not have to write *well*. It has to predict *this* model, with its habits and its favourite turns of phrase.

**An example** (invented). After "In order to", many words are correct. If the large model nearly always goes on with "understand", an assistant that proposes "see" has lost, even though "see" is perfectly good English.

## The idea

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/retrained-steps-en-dark.svg"><img src="../assets/retrained-steps-en-light.svg" alt="Invented example. 1. The large model answers: In order to understand. 2. We note its 32 best choices at each word: understand far ahead of see. 3. The assistant, which said see, learns to say understand. Same size, same cost." width="520"></picture>
</p>

## How it works

- **The lessons.** The large model answered questions about prose, code, mathematics, translation, tools and reasoning: 5,114 answers. Other answers were set aside to check the result, whole, with an automatic search for shared questions.
- **A light correction.** We do not rebuild the assistant. We adjust about 2.7 million of its numbers, and the correction is then merged. The assistant is no bigger and no slower. (For specialists: a LoRA on the joint projection, attention, shared expert and mixing matrices; the 256 experts and the output table do not move.)
- **What it aims at.** Half of the effort goes to the large model's first choice, half to the shape of its 32 best choices. Places where the large model is sure count more than places where it hesitates.
- **The hardware.** One consumer graphics card with 8 GB.

## The measured gain

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/retrained-score-en-dark.svg"><img src="../assets/retrained-score-en-light.svg" alt="First guess right, on the 501 test answers: 79.9% for the original assistant, 82.4% once retrained, +2.48 points." width="520"></picture>
</p>

How often the first guess is the large model's first choice:

| | original assistant | retrained | difference |
|---|---|---|---|
| validation (397 answers) | 79.24% | 81.97% | +2.73 points [+2.52; +2.94] |
| test (501 answers, read once) | 79.90% | 82.38% | +2.48 points |
| outside set (730 answers, read once) | 78.32% | 81.60% | +3.28 points |

These figures come from recorded text, not from the engine. In the engine, an earlier version of this assistant, trained on less varied text, gave +5.0% speed [+3.6; +6.7] when it was the only change. The final one was not timed alone.

**Limits.** It depends on the language: 84.7% in English, 80.3% in Chinese, 75.5% in French, 66.5% in Dutch, with only 6 to 47 answers per language. The lessons were mostly in English and French, and we wrote part of the questions ourselves.

## Turn it on

Give our file to the server with `-md`:

```sh
llama-server -m TARGET.gguf -md HEAD.gguf --silk ...
```

The large model's file is not touched. To go back, give the original assistant instead.

## Do it for another model

1. Collect questions that look like your real use, in all the languages you need.
2. Let the large model answer. Record what it had in mind and its best choices, with their probabilities.
3. Split by **whole answers**, never word by word, and look for questions shared between the parts.
4. Train a light correction of the official assistant.
5. Choose your settings on the validation part. Read the test part once.
6. Merge, then [round to 4 bits](guided-4bit.md).
7. Rebuild the [stopping table](adaptive-stop.md) and [SilkHead](silkhead.md), then measure again.

An assistant belongs to one model. This one works only with Qwen4-35B-A3B.

## Where the idea comes from

[FastMTP](https://arxiv.org/abs/2509.18362) (Cai et al., 2025) trains a shared assistant on text written by the model. [MTP-D](https://arxiv.org/abs/2603.23911) (Zhao et al., 2026) passes on the main head's knowledge to the MTP heads. We follow this line and make no claim on the idea. The light correction is [LoRA](https://arxiv.org/abs/2106.09685) (Hu et al., 2021). Multi-token prediction itself comes from [Gloeckle et al., 2024](https://arxiv.org/abs/2404.19737) and was popularised by [DeepSeek-V3](https://arxiv.org/abs/2412.19437).

---

[← SilkHead](silkhead.md) · [Home](../README.md) · [A lighter assistant →](guided-4bit.md)
