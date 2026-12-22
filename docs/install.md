<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Install, run, and check that it works

[Version française](../fr/docs/install.md) · [Back to SilkMTP](../README.md)

*These commands have not yet been replayed from a clean copy, and the published version has not yet run the real model on Strix Halo. The speeds in these pages come from our working version.*

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/install-en-dark.svg"><img src="../assets/install-en-light.svg" alt="1. Build our version of llama.cpp. 2. Run it with --silk and the two files: the large model, 32 GB, and our assistant, 1.36 GB. 3. Check that guesses are accepted and that SilkHead is at work." width="520"></picture>
</p>

## What you need

- A machine with an AMD Strix Halo chip and Vulkan. This is the only hardware on which we measured speed.
- About 33 GB of disk and memory for the two model files, plus memory for the conversation.
- The usual tools to build llama.cpp with Vulkan: a C++ compiler, CMake, the Vulkan headers and `glslc`.

| File | Size | What it is |
|---|---|---|
| `TARGET.gguf`: Qwen4-35B-A3B, `UD-IQ4_XS` | 32 GB, in two parts | the large model, public and unmodified |
| `HEAD.gguf`: our assistant | 1.36 GB | trained, in 4 bits, with SilkHead and the stopping table inside |

Links and checksums will be listed here at release.

## 1. Build

From the folder of our version of llama.cpp:

```sh
cmake -B build -DGGML_VULKAN=ON -DCMAKE_BUILD_TYPE=Release
cmake --build build -j 8
```

This took us 5 min 45 s. The build also downloads llama.cpp's web page from Hugging Face.

## 2. Run

**One switch turns everything on: `--silk`.**

```sh
build/bin/llama-server -m TARGET.gguf -md HEAD.gguf --silk -ngl 999 -ngld 999
```

To serve several requests at once, add `-np 4`. `TARGET.gguf` is the first of the two parts; the second should be found on its own. Without `--silk`, you get the ordinary llama.cpp.

When it starts, the server should say (if you set something yourself, the first line also lists it):

```
silk: recommended settings on
draft stop on the cumulative chance: on, cost 3.40 ms
coarse output of the head: on, K = 1944
```

## 3. Check

```sh
curl -s http://localhost:8080/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Explain how a lock on a canal works."}],"max_tokens":300}' \
  | jq .timings
```

| Field | What you should see |
|---|---|
| `draft_n_accepted` | above 0: guesses are accepted |
| `coarse_steps` | above 0: SilkHead is at work |
| `predicted_per_second` | your speed |

| If... | Look at... |
|---|---|
| `draft_n_accepted` is 0 or absent | `--silk` and the path given to `-md` |
| `coarse_steps` is absent | `--silk`, and that the file given to `-md` is ours: without SilkHead's table, the whole vocabulary is used |
| the assistant always guesses 5 words | the start-up messages: `draft stop is off: the draft head has no draft_stop.table` means that the file is not the right one. The server goes on without the table |

## 4. Tune for your machine

The 3.4 ms is the cost of one more guessed word **on our machine**. It is written in the assistant's file. Measure it on yours and give your own value:

```sh
LLAMA_DRAFT_STOP_COST_MS=4.1 build/bin/llama-server ... --silk
```

(4.1 is only an example.) See [knowing when to stop](adaptive-stop.md).

To know what SilkMTP brings **you**, compare on your own prompts, in the same session, several times, alternating the two setups.

## 5. Turn a part off, or adjust it

`--silk` never overrides what you set yourself. So, to turn off SilkHead only:

```sh
LLAMA_COARSE=0 build/bin/llama-server ... --silk
```

The same goes for options: `--spec-draft-n-max 3` limits the assistant to 3 words. `LLAMA_ARG_SILK=1` does the same thing as `--silk`.

| Setting | Without `--silk` | With `--silk` | What it does |
|---|---|---|---|
| `LLAMA_COARSE` | 0 | 1 | [SilkHead](silkhead.md) |
| `LLAMA_COARSE_LIST` | 0 | 1 | SilkHead's short list ([engine](engine.md)) |
| `LLAMA_COARSE_K` | 1944 | 1944 | number of candidates |
| `LLAMA_COARSE_MAX_MISSES` | 16 | 16 | misses out of 64 before going back to the full vocabulary |
| `LLAMA_COARSE_COOLDOWN` | 128 | 128 | how many words it then stays there |
| `LLAMA_DRAFT_STOP` | 0 | 1 | [knowing when to stop](adaptive-stop.md) |
| `LLAMA_DRAFT_STOP_TABLE` | none | from the assistant's file | stopping table; give a file to replace it |
| `LLAMA_DRAFT_STOP_COST_MS` | 3.87 | from the assistant's file (3.4) | cost of one more word, in ms |
| `LLAMA_DRAFT_LOAD` | 0 | 1 | [common length](under-load.md) for several requests |
| `LLAMA_DRAFT_LOAD_MIN` | 2 | 2 | from how many requests |
| `LLAMA_SLOTS_ADJACENT` | 0 | 1 | puts requests side by side |
| `GGML_VK_MOE_VEC_ROWS` | 0 | 0.5 | [better moment](under-load.md) to change method |
| `LLAMA_GRAPH_ARENAS` | 0 | 1 | [kept plans](engine.md) |
| `LLAMA_LOGITS_TOP` | 0 | 1 | quick choice of the best words |
| `LLAMA_MTP_CROP` | 0 | 1 | [no wasted computation](engine.md) |
| `GGML_VK_FIRST_SUBMIT_NODES` | 0 | 12 | earlier start of the graphics chip |
| `LLAMA_SPEC_FIXES` | 0 | 1 | [corrections](sampled-drafts.md) to the check |
| `--spec-tolerance` | 0 | 0 | [tolerance](tolerance.md); changes the text |

`--silk` also sets `--spec-type draft-mtp`, `--spec-draft-n-max 5` and `--spec-draft-sampling probabilistic`. It never turns the tolerance on.

To go back to the original assistant, give Qwen's file to `-md`.

---

[← An engine that wastes less](engine.md) · [Home](../README.md) · [Qwen4 →](../models/qwen4.md)
