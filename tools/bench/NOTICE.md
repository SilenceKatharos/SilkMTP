# NOTICE: where the 52 questions come from

`silkmtp_bench.py` is under the licence of this repository (MIT, see `../../LICENSE`).
The questions are not ours. They come from public datasets, and each keeps its own licence.

## Shipped here: `questions.json`, 24 questions

Each entry says its source in the `source` field.

| Source | Licence | Questions |
|---|---|---|
| [CodeFeedback-Filtered-Instruction](https://huggingface.co/datasets/m-a-p/CodeFeedback-Filtered-Instruction) | Apache-2.0 | 1 |
| [CommitPackFT](https://huggingface.co/datasets/bigcode/commitpackft) | MIT; the code comes from commits under permissive licences | 5 |
| [Aya Dataset](https://huggingface.co/datasets/CohereLabs/aya_dataset) | Apache-2.0 | 9 |
| [OpenAssistant oasst2](https://huggingface.co/datasets/OpenAssistant/oasst2) | Apache-2.0 | 3 |
| [NuminaMath-CoT](https://huggingface.co/datasets/AI-MO/NuminaMath-CoT) | Apache-2.0 | 2 |
| [hermes-function-calling-v1](https://huggingface.co/datasets/NousResearch/hermes-function-calling-v1) | Apache-2.0 | 2 |
| [synthetic_text_to_sql](https://huggingface.co/datasets/gretelai/synthetic_text_to_sql) | Apache-2.0 | 1 |
| A novel from [Project Gutenberg](https://www.gutenberg.org/) (long context) | public domain | 1 |

Some of these texts were written in part by a language model (CodeFeedback, hermes, gretel, Numina). Licences were read on the dataset pages on 23 December 2026; check them at the source if it matters to you.

## Not shipped: downloaded from the source when you run the script, 28 questions

| Source | Licence | Why it is not copied here | Questions |
|---|---|---|---|
| [Spec-Bench](https://github.com/hemingkx/Spec-Bench) (conversation, translation, summary, questions, mathematics, retrieval) | Apache-2.0 for the repository; the subsets keep their own: MT-bench, CNN/DailyMail, GSM8K (MIT), WMT14, Natural Questions (CC BY-SA 3.0), retrieval questions (CC BY-NC 4.0) | mixed licences, some not free for commercial use | 23 |
| [MGSM](https://github.com/google-research/url-nlp/tree/main/mgsm) (German, Spanish, Japanese, Swahili) | CC BY-SA 4.0 | share-alike | 5 |

The script checks the SHA-256 of each downloaded question against `questions.json`. If a source has changed, the question is left out, and the script says so.
Without a network, `--shipped-only` runs the 24 shipped questions: it is a quick check, not the measure on the home page.
