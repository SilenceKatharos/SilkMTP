<p><a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-en-dark.svg"><img src="../../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# bench: redo the main measurement yourself

[Version française](../../fr/tools/bench.md) · [Back to SilkMTP](../../README.md)

**In one sentence.** One script starts the server with and without SilkMTP, sends it the same 52 questions, and prints the table of the [benchmarks](../../docs/benchmarks.md#run-it-yourself) with its 95 % ranges.

## What you need

- Python 3.8 or later. Nothing to install: the script uses only the standard library.
- Two builds of `llama-server`: the official llama.cpp, and [our branch](../../docs/install.md#step-1-get-the-code-and-build-it) (see the install page).
- The model, our head file, and, if you want the third line of the table, the model's own MTP file.
- A network connection the first time: 28 of the 52 questions are downloaded from their source, not copied here (see [NOTICE.md](NOTICE.md)).
- Time: 7 server starts of 104 questions each. Plan about an hour for Qwen4.

## Run it

```
python3 silkmtp_bench.py \
  --model /path/to/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf \
  --bin-official /path/to/official/llama.cpp/build/bin \
  --bin-silk /path/to/silk/llama.cpp/build/bin \
  --head /path/to/Qwen4-35B-A3B-SilkMTP-head.gguf \
  --mtp /path/to/mtp-Qwen4-35B-A3B-Q4_K.gguf \
  --out results/
```

Stop any other program that uses the graphics card first: a measure taken next to another job means nothing.

| Option | What it does |
|---|---|
| `--model` | the main model, first file if it is split |
| `--bin-official` | folder with `llama-server` built from the official llama.cpp |
| `--bin-silk`, `--head` | our build and our head file. Both or neither |
| `--mtp` | the model's own MTP file. Without it, the "with MTP" line is left out |
| `--out` | folder for the logs, every answer (`answers.jsonl`) and `table.md` |
| `--ngl` | layers on the graphics card, for the model and the head (default 999) |
| `--ctx` | context shared by the 4 slots (default 65536) |
| `--tokens` | longest answer (default 192) |
| `--questions N` | only the first N questions: a quick check, not a measure |
| `--shipped-only` | no download, only the 24 questions shipped here |
| `--extra "..."` | more `llama-server` options, given to every arm |

## What it does

1. **Six runs, in mirror order**: without MTP, with MTP, SilkMTP, SilkMTP, with MTP, without MTP, after a warm-up run that is thrown away. A slow drift of the machine (heat, other jobs) then hits every line the same way.
2. **Each run** starts a server, sends the 52 questions one at a time, each at temperature 0 and temperature 1 (top-k 20, top-p 0.95, 192 tokens at most, a fixed seed), then stops it. No `LLAMA_` or `GGML_` variable is passed on.
3. **The table**: tokens per second (all tokens divided by all generation time), tokens and milliseconds per cycle, and the gain of each line over the others. The ranges are 95 %, drawn again 3,000 times by whole question.
4. **Checks**: it says so, and the table is not to be trusted, if a log contains `wrong number of tensors` or `failed to load`, if a server dies, if an answer is missing, if the SilkMTP log lacks `silk: recommended settings on`, or if a line with MTP proposed no draft. It also shows the drift between the first and last run of each line: above 1 %, run again.

## Read the result

The numbers on the home page come from one AMD Strix Halo machine with Vulkan. On another card, expect other speeds, and write what you find: the gain is what matters, and the range tells you how far to trust it. With the default `--ctx`, the machine needs room for the model, the head and 4 slots of 16,000 tokens.

If a download fails or a source has changed, the script leaves the question out, says which, and states that the numbers are not those of the home page.

---

[← silkhead-build](../silkhead-build/README.md) · [Home](../../README.md) · [Benchmarks →](../../docs/benchmarks.md)
