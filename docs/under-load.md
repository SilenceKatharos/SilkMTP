<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Several requests at once

[Version française](../fr/docs/under-load.md) · [Back to SilkMTP](../README.md)

**In one sentence.** When several requests run together, they all guess the same number of words, so the large model checks them in one go: +30% total speed with 4 requests.

## The problem

Guessing should help a busy server too. Yet with four requests, our engine was slower with an assistant (80 words per second in total) than without (about 93). We counted, and found two causes.

1. **Guesses of different lengths split the work.** For a model like Qwen4, llama.cpp can only group requests that have the same number of words to check. Guesses of 2, 3, 3 and 1 words leave in several trips instead of one.
2. **A slower method above 8 words.** Beyond 8 words at once, the engine changes its way of computing, which is too early here.

## The idea

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/trips-en-dark.svg"><img src="../assets/trips-en-light.svg" alt="Four requests, A to D. Before, guesses of 2, 3, 3, 1 words leave in three trips: 3.06 trips on average. Now all have the same length and leave in one: 1.08 on average." width="520"></picture>
</p>

We counted 3.06 trips on average before, and 1.08 now.

It is like a lift: four people going to the same floor take one trip.

## How it works

- **One common length, from 0 to 3 words.** The server times itself and picks the length that writes the most words per second. Zero is allowed: if guessing does not pay, it stops guessing.
- **A better moment to change method.** The switch now depends on how the work is really spread, not on a fixed number of words. Checking 9 to 16 words takes 24 to 27% less time.

Both are needed. With the second alone, we measured 83.2 tokens per second.

## The measured gain

Four requests at once, two runs each. No error margin can be given with two runs.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/four-qwen4-en-dark.svg"><img src="../assets/four-qwen4-en-light.svg" alt="Bar chart, four requests at once, total tokens per second, two runs each. No assistant: 91.1 and 94.3. Before: 80.1 and 79.9. After: 103.1 and 104.6." width="520"></picture>
</p>

| | total tokens per second |
|---|---|
| without assistant | 91.1 and 94.3 |
| our engine before these two changes | 80.1 and 79.9 |
| **our engine with both** | **103.1 and 104.6** |

The +30% compares the last two lines: same assistant, before and after. Against no assistant at all, the gain is about 12%.

On the 52 public prompts, this time including the reading of long prompts, SilkMTP reached 80.0 and 79.4 tokens per second, against 73.3 and 72.1 without assistant: about 10% better. These values cannot be compared with those of the table. Both benchmarks come before the last improvements to the [engine](engine.md). Qwen4's original MTP was not measured with four requests on these prompts.

**Limits.** The change of method alters rounding slightly. With four requests, on 16 texts in non-Latin scripts, the likelihood of the text moved by +0.0064 nat per token [−0.0014; +0.0146]. The range includes zero, but it also goes beyond the limit we had set, 0.01: a slight loss is not excluded there.

## Turn it on

`--silk` turns both on. The server only has to accept several requests at once:

```sh
llama-server ... --silk -np 4
```

`LLAMA_DRAFT_LOAD=0` turns off the common length, `GGML_VK_MOE_VEC_ROWS=0` the better moment to change method.

## Do it for another model or engine

1. **Count the trips** with 2 and 4 requests. If there is more than one, look for what splits them.
2. Time each size, from 1 to 16 words. A sudden step reveals a change of method.
3. Impose one common length, and let the server choose it from its own times.
4. Compare with **no assistant at all**, not only with the previous version.

An engine that already groups guesses of different lengths does not need the common length.

## Where the idea comes from

The better moment to change method is not ours: [llama.cpp #27332](https://github.com/ggml-org/llama.cpp/pull/27332) proposes a very similar rule. [DSpark](https://arxiv.org/abs/2607.05147) (Cheng et al., 2026) already adapts the length of each request to the load. Our point is narrower: **equal** lengths, because the engine splits unequal ones. By keyword search, we found nothing equivalent in llama.cpp's issues and pull requests.

---

[← An assistant that knows when to stop](adaptive-stop.md) · [Home](../README.md) · [An engine that wastes less →](engine.md)
