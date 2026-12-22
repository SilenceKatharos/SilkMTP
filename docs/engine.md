<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# An engine that wastes less

[Version française](../fr/docs/engine.md) · [Back to SilkMTP](../README.md)

**In one sentence.** Between two guesses, the engine was redoing plans it already had and computing things it then threw away; it no longer does, and the text stays the same.

## The problem

One round of guessing and checking takes about 30 thousandths of a second. At that scale, small wastes count. We found three.

1. **The same plan, again and again.** Before computing, llama.cpp draws up a plan of all operations. It had to redo it each time the number of words changed: 4.27 ms, more than the price of one guess.
2. **Work thrown away.** After each check, the assistant reads the accepted words to update its memory. It went all the way to the end of its computation, although only the memory was needed.
3. **A list turned into a full page.** SilkHead chooses 1,944 words. The engine copied them back into a table of 248,320 boxes, almost all empty, then searched that table again.

## The idea

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/engine-en-dark.svg"><img src="../assets/engine-en-light.svg" alt="Before: the plan is redone each time, the assistant catches up with a full computation, 248,320 boxes are searched. Now: the plan is kept, only the memory is computed, 1,944 words are read." width="520"></picture>
</p>

It is like a cook who keeps the recipe on the table, stops chopping when there is enough, and does not empty the whole cupboard to find the salt.

## How it works

- **Kept plans.** The engine keeps one plan for each number of words and takes it out again when needed. Changing length now costs 0.03 ms.
- **No wasted computation.** While it catches up, the assistant stops as soon as its memory is up to date. The first piece of work is also sent to the graphics chip earlier, so that the chip does not wait.
- **A short list.** The 1,944 words are read directly.

## The measured gain

One request at a time:

| | speed |
|---|---|
| kept plans, with two small clean-ups switched on together | **+3.1%** [+2.5; +3.6] |
| no wasted computation, and earlier start | **+2.9%** [+2.7; +3.0] |
| short list | **+1.0%** [+0.8; +1.1] |
| **the last two together** | **+3.9%** [+3.7; +4.1] |

The first line comes from an earlier benchmark: do not add it to the others. The last three were measured on 52 prompts, and the 52 texts were identical with and without the changes.

**Limits.** With four requests, the last two together gave +2.0% [−1.2; +4.4]: not established. The short list was measured together with another small change to the sort. We left that change out, because it gained nothing with one request.

## Turn it on

`--silk` turns everything on. To turn off one part only, put its line in front of the command:

| Part | To turn it off |
|---|---|
| kept plans | `LLAMA_GRAPH_ARENAS=0` |
| no wasted computation | `LLAMA_MTP_CROP=0` |
| earlier start | `GGML_VK_FIRST_SUBMIT_NODES=0` |
| SilkHead's short list | `LLAMA_COARSE_LIST=0` |

## Do it for another model

1. Time each phase of a round, not only the total.
2. Change the number of words from one round to the next. If a round gets slower, something is being rebuilt.
3. Ask of each result: does anyone read it?
4. After each change, compare the texts **with the original engine**, not only with the same program with the option off.

`LLAMA_MTP_CROP` works for Qwen4 and Mistral 5 Nano. The kept plans and the earlier start do not depend on the model.

## Where the idea comes from

Kept plans are a port of an open llama.cpp proposal, [#31156](https://github.com/ggml-org/llama.cpp/pull/31156). We make no claim of novelty on the other changes: they are small repairs.

---

[← Several requests at once](under-load.md) · [Home](../README.md) · [Install →](install.md)
