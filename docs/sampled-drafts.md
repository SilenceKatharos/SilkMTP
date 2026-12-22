<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# An assistant that hesitates like the model

[Version française](../fr/docs/sampled-drafts.md) · [Back to SilkMTP](../README.md)

**In one sentence.** When the large model draws its words at random, the assistant does the same, and the check guarantees that the text keeps the same odds as before.

## The problem

When several words fit, the large model does not always take its favourite: it draws one at random. (This is what the *temperature* setting controls.) If the assistant always proposes its own favourite, it loses each time the draw falls elsewhere, even when both agree perfectly on the odds.

**An example.** Both give 60% to "big" and 40% to "large".

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/draws-en-dark.svg"><img src="../assets/draws-en-light.svg" alt="Ideal case, both agree perfectly. The large model draws big 60% of the time and large 40%. An assistant that always says big is accepted 60% of the time. An assistant that draws the same way is accepted 100% of the time." width="520"></picture>
</p>

| the assistant... | accepted |
|---|---|
| always proposes "big" | 60% of the time |
| draws like the large model, with the rule below | 100% of the time |

A real assistant never agrees perfectly, so the real gain is far smaller than in this table.

## The idea

**The rule.** The assistant draws a word; it gave it the chance q. The large model gives it the chance p, and accepts it with the chance **min(1, p/q)**. Accepted, the word is kept and the next one is checked. Refused, a new word is drawn from what is left of p.

## How it works

If the large model likes the word at least as much as the assistant did, it is always accepted. If it likes it less, it is accepted in proportion. After a refusal, the new draw removes exactly the excess the assistant had brought. Over many draws, the text follows the large model's own odds **exactly**. This is a theorem, not an approximation.

We checked the program too. On a small model whose exact odds are known, we found no bias over 84,000 to 88,000 words per run, with one request and with four. The alarm threshold was set beforehand.

## The measured gain

| benchmark | speed, against an assistant that proposes its favourite |
|---|---|
| first | +1.6% [+0.1; +3.0] |
| second | +1.8% [−0.3; +3.8] |

The gain is small. The first benchmark excludes zero, the second does not. At temperature 0, where nothing is drawn, there is nothing to expect.

## Turn it on

`--silk` turns it on. To make the assistant always propose its favourite for one request, add `"spec_draft_sampling": 0` to that request.

`--silk` also turns on three small corrections to the check (`LLAMA_SPEC_FIXES`), as a precaution. In some cases, which do not concern the setting used here, llama.cpp could use the same random draws twice after a refusal, and the text was skewed.

## Use it with another model

There is nothing to train: this mode already exists in llama.cpp. To check it on your side, take a small model whose exact odds you can compute, write many words, and compare the counts.

## Where the idea comes from

The exact rule comes from the two founding papers of this field: [Leviathan et al., 2022](https://arxiv.org/abs/2211.17192) and [Chen et al., 2023](https://arxiv.org/abs/2302.01318). The mode is part of llama.cpp. We use it, test it and measure it. For the repeated draws, someone else had already proposed a correction: [#33379](https://github.com/ggml-org/llama.cpp/pull/33379).

---

[← A lighter assistant](guided-4bit.md) · [Home](../README.md) · [An assistant that knows when to stop →](adaptive-stop.md)
