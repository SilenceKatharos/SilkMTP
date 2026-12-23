<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Tolerance: keep a word the model was hesitating over

[Version française](../fr/docs/tolerance.md) · [Back to SilkMTP](../README.md)

> **This option changes the text, and it is off by default.** Everything else in SilkMTP leaves the odds of the text unchanged.

**In one sentence.** When the exact check refuses a guessed word, this option keeps it anyway if the large model was seriously considering it: +3.6% speed, with no loss overall on 3,361 questions; French is less certain.

## The problem

The exact check is strict. When the large model hesitates between several good words, a perfectly acceptable guess can be refused, and the guesses that follow are thrown away with it.

## The idea

Keep the refused word if the large model gave it at least **one third** of the chance of its own first choice.

**An example** (invented). The assistant proposed "large", and the exact check refused it.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/tolerance-en-dark.svg"><img src="../assets/tolerance-en-light.svg" alt="Invented example. Chance given by the large model: big, its first choice, 45%; large 30%; purple 2%. The line is at a third of the first choice, 15%: large is kept, purple is refused." width="520"></picture>
</p>

| the large model's view | chance | a third of the first choice | decision |
|---|---|---|---|
| "big" (first choice) | 45% | 15% | |
| "large" | 30% | above 15% | kept |
| "purple" | 2% | below 15% | refused |

Otherwise, or if the text is at a sensitive point (listed below), the large model writes its own word.

## How it works

The exact check always decides first. The option can only rescue a refusal. It never applies:

- inside a tool call;
- inside JSON that must follow a given form;
- when the text could be about to end, or another special mark is likely.

## What we measured

3,521 cases, each run with and without the option, at temperature 1. The rule for judging was written before the figures.

| | without | with | difference |
|---|---|---|---|
| **right answers** (3,361 questions) | 88.4% | 88.6% | **+0.21 point [−0.62; +1.06]** |
| **speed of each request**, 3 at once | 51.1 | 52.9 | **+3.6% [+3.2; +4.0]** |
| length of the answers | 317 tokens | 315 tokens | −0.5% [−2.5; +1.4] |
| answers that never end | 1.4% | 1.6% | +0.18 point [−0.1; +0.5] |

About 2.6 words out of 100 are kept thanks to the option. The test was passed: we had asked for a loss of no more than 2 points at the lower end of the range, and no type of question clearly down by more than 5 points.

**Watch French.** It is the weakest result of all: −1.7 points [−3.7; +0.3] on 409 cases, including −3.0 points [−6.7; 0.0] on 200 mathematics questions in French. The ranges reach zero, so a loss is not established, but it is not excluded either.

**Limits.** This compares our engine with and without the option, not with the original engine. The speed with a single request has not been measured.

## Turn it on

Request by request, with one field:

```json
{ "messages": [...], "temperature": 1, "spec_tolerance": 0.333 }
```

`0` is the default and means exact. The field has no effect at temperature 0.

Leave it off when each word matters: quotations, reference results, comparisons between models. We also advise leaving it off in French until we know more.

## Use it with another model

There is nothing to train, but the effect on answers belongs to each model. Before using it:

1. choose questions whose answers can be checked automatically;
2. write down the loss you would accept, **before** looking;
3. compare with and without on the same questions, and read each language and each task separately.

## Where the idea comes from

Others relax the exact check in different ways: [speculative cascades](https://arxiv.org/abs/2405.19261) (Narasimhan et al., 2024) and [Judge Decoding](https://arxiv.org/abs/2501.19309) (Bachmann et al., 2025).

---

[← Build SilkHead for another model](../tools/silkhead-build/README.md) · [Home](../README.md) · [Benchmarks →](benchmarks.md)
