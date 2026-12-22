<p><a href="../../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-en-dark.svg"><img src="../../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# silkhead-build: build SilkHead for another model

[Version française](../../fr/tools/silkhead-build.md) · [Back to SilkMTP](../../README.md)

**In one sentence.** One command builds, for any model, the small table that [SilkHead](../../docs/silkhead.md) needs, and it reads about 8x fewer bytes than the large one.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/builder-en-dark.svg"><img src="../../assets/builder-en-light.svg" alt="1. Your model, with its large word table. 2. It writes texts: code, maths, several languages. 3. They give a small table, about 8x fewer bytes read. 4. Two results: a report and a new model file." width="520"></picture>
</p>

## The problem

To choose a word, a model compares what it has in mind with one row of a large table for each word it knows. Reading that whole table takes time, and almost all of it is for nothing.

The small table does a first quick sort. It keeps the 8 best words of each packet of 1024, and only those are then examined exactly, with the real table. (For specialists: a rank-256, 4-bit sorter of the output matrix. "Word" stands for token, and "what the model has in mind" for the state, the vector that the output matrix multiplies.)

## How to use it

```
pip install numpy torch gguf
python silkhead_build.py MODEL.gguf --self-states 30000 --llama-bin /path/to/llama.cpp/bin --write-gguf MODEL-silk.gguf --out build/
```

This makes the model write varied texts, records what it has in mind while it writes, builds the small table and adds it to a copy of the model.

### Where the recordings come from

The small table must fit what the model really has in mind. There are three ways to tell it:

| Source | Option | What to expect |
|---|---|---|
| nothing, the large table alone | none | loses 13-16 % of first choices: **do not use alone** |
| the model itself | `--self-states N` | needs llama.cpp (`llama-server`); runs on the processor only, the graphics card is hidden; about 13 tokens/s on 3 cores for a model with 2B active parameters |
| your own recordings | `--states S.npy` | the best. N rows × the model's dimension, float16 or float32. Give the vectors the output matrix multiplies, after the final norm |

**Variety matters more than quantity.** Beyond about 10,000 recordings, more brings little. Code, JSON, maths, tool calls and several languages do.

### Measure what is lost

Give recordings from **other answers** than those used to build:

- `--eval-states E.npy` adds the losses to the report: first choices dropped, 20 best choices not all kept, and share of the probability lost.
- `--eval-meta E.meta.npz` adds 95 % intervals, computed by redrawing whole answers, and two ways of counting a dropped first choice. *Gross*: the exact first choice is not among the candidates. *Net*: it is also the word the model really wrote next.

`silkhead_states.py` makes both files from texts of your choice:

```
python silkhead_states.py gen MODEL.gguf PROMPTS.txt texts.jsonl --llama-bin /path/to/llama.cpp/bin
python silkhead_states.py embed MODEL.gguf texts.jsonl eval.f16 --llama-bin /path/to/llama.cpp/bin
```

The second command writes `eval.meta.npz`, and `eval.f16`, which holds raw float16 numbers: save them as `.npy`, N rows × the model's dimension, before giving them to `--eval-states`.

### All the options

| Option | Default | What it does |
|---|---|---|
| `MODEL` | | the GGUF file. Its table is `output.weight`, or `token_embd.weight` when the two are shared |
| `--out DIR` | required | folder for the results |
| `--write-gguf FILE` | off | also writes a copy of the model with the small table inside |
| `--self-states N` | 0 | the model makes N recordings itself |
| `--llama-bin DIR` | | folder that holds `llama-server` |
| `--prompts FILE` | built-in set | your own questions, one per line |
| `--states FILE` | | your own recordings, `.npy` |
| `--eval-states FILE` | | recordings kept aside, to measure the loss |
| `--eval-meta FILE` | | the `.npz` that goes with them, for the net loss and the intervals |
| `--matrix FILE` | | the large table as `.npy`, instead of a GGUF |
| `--tensor NAME` | | name of the large table, if it is not the usual one |
| `--rank N` | 256 | size of the summary. To write a GGUF: a multiple of 64, at most 256 |
| `--keep N` | 8 | words kept in each packet |
| `--prior X` | auto | weight given to the large table alone, from 0 to 1. `auto` tries several and keeps the best |

The program uses 3 processor threads. `OMP_NUM_THREADS` changes that.

## What you get

| File | What it holds |
|---|---|
| `build/report.json` | the report: sizes, settings, and the losses if you gave `--eval-states` |
| `build/canvas.npz` | the small table on its own: summary matrix (P), 4-bit codes, scales, bias |
| `MODEL-silk.gguf` | with `--write-gguf`: the model plus three tensors, `output_coarse.weight`, `output_coarse_down.weight` and `output_coarse_scale.weight` |

## Limits

- **The engine must know how to use the small table.** Our version of llama.cpp does so for Qwen4 and Mistral 5 Nano.
- **Check first that it is worth it.** If the large table is a small part of what the assistant reads, there is little to gain.
- **Never build from the large table alone**, and always read the loss on answers that were not used to build.

What we measured on several models is on [SilkHead's page](../../docs/silkhead.md#build-it-for-another-model).

## Licence

MIT. Three files: `silkhead_build.py` (small table, report, GGUF), `silkhead_states.py` (texts and recordings), `silkhead_prompts.py` (built-in questions, made from our own templates).

---

[← Mistral 5 Nano](../../models/mistral5.md) · [Home](../../README.md) · [Tolerance →](../../docs/tolerance.md)
