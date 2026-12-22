<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# An assistant that knows when to stop

[Version française](../fr/docs/adaptive-stop.md) · [Back to SilkMTP](../README.md)

**In one sentence.** The assistant guesses further when what comes next is obvious, and stops as soon as one more word would cost more than it is likely to bring.

## The problem

Guessing is not free. On our machine, one more guessed word costs about 3.4 ms, to produce it and to check it. When the model calls a tool, five guesses in a row are often right. In free prose, the third is often wrong already. A fixed length is always too short for one and too long for the other.

## The idea

**The rule.** Go on while the chance that all the guesses so far are right is at least the current speed × the cost of one more word, up to 5 words. Then stop, and the large model checks.

**An example** (invented chances). At 95 words per second, that is 0.095 per millisecond, the bar is 0.095 × 3.4 = **0.32**.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/stop-stairs-en-dark.svg"><img src="../assets/stop-stairs-en-light.svg" alt="Invented chances that all guesses so far are right: 0.90, 0.72, 0.50, 0.30. The bar is at 0.32: go on 3 times, then stop." width="520"></picture>
</p>

| guess | chance of this one | chance of all so far | decision |
|---|---|---|---|
| 1st | 0.90 | 0.90 | go on |
| 2nd | 0.80 | 0.72 | go on |
| 3rd | 0.70 | 0.50 | go on |
| 4th | 0.60 | 0.30 | below 0.32: stop |

## How it works

- **A confidence that means something.** What the assistant believes about itself is not a real chance of success. A table, built from recorded text, translates one into the other.
- **A bar that follows the speed.** The server watches its own speed. The faster it goes, the higher the bar: lost time is worth more.
- **Changing length must be free.** llama.cpp used to redo its whole plan of work at each change of length, which cost more than one guess. The rule only pays because [our engine keeps its plans](engine.md).

This rule applies when a single request is running. With several, the [common length](under-load.md) takes over.

## The measured gain

**+4.4% speed** [+1.8; +7.2], against our previous lengths (2 or 3 words depending on the text).

The length adapts by itself. Averages from one internal table, without error margins:

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/stop-lengths-en-dark.svg"><img src="../assets/stop-lengths-en-light.svg" alt="Bar chart, words guessed each time, on average: reasoning 2.2; prose, conversation 2.3; other languages 2.3; code 3.3; mathematics 3.4; JSON, structures 3.4; tool calls 4.5." width="520"></picture>
</p>

| content | words guessed | words written each time |
|---|---|---|
| reasoning | 2.2 | 2.3 |
| prose, conversation | 2.3 | 2.5 |
| languages other than English | 2.3 | 2.3 |
| code | 3.3 | 3.7 |
| mathematics | 3.4 | 3.8 |
| JSON, structures | 3.4 | 4.1 |
| tool calls | 4.5 | 5.2 |

**Limits.** The decision depends on measured time. So the same prompt can give two different texts, even with a fixed random seed. At temperature 0, 52% of texts were identical to the reference, against 79% with the previous lengths: checking more or fewer words at once changes rounding slightly, and a near tie can flip. The original engine does this too. The odds of the text do not change.

## Turn it on

`--silk` turns it on. The table and the cost of one more word are inside the assistant's file: there is nothing else to download.

**The 3.4 ms were measured on our machine.** On another one, measure the cost and give your own value with `LLAMA_DRAFT_STOP_COST_MS`. `LLAMA_DRAFT_STOP=0` turns the rule off. The table belongs to one assistant: another one needs its own.

## Do it for another model

1. On recorded text, note the assistant's confidence at each guess, and whether the guess was right.
2. Build the table: for each level of confidence and each position, the real rate of success.
3. Measure in the engine the cost of one more word, guess and check included.
4. **Measure what a change of length costs.** Remove that cost first if it is not close to zero.
5. Choose the longest length allowed, then compare with a good fixed length on new prompts.

## Where the idea comes from

This is a well studied subject. [SpecDec++](https://arxiv.org/abs/2405.19715) shows that a rule with a bar is the best one in its setting. [AdaEDL](https://arxiv.org/abs/2410.18351) uses entropy. [HybridSpec](https://arxiv.org/abs/2611.04055) and [EVICT](https://arxiv.org/abs/2605.00342) weigh the chance of success against measured cost. Ours is a simple member of this family.

---

[← An assistant that hesitates like the model](sampled-drafts.md) · [Home](../README.md) · [Several requests at once →](under-load.md)
