<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/brand-en-dark.svg"><img src="../assets/brand-en-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Install, run, and check that it works

[Version française](../fr/docs/install.md) · [Back to SilkMTP](../README.md)

*This page was followed from start to finish, by pasting each block as it is, on Fedora 44 with a Strix Halo and the real model, and on Ubuntu 24.04 with a small test model and no graphics card. The speeds of the main results come from the published version; the gain of each part was measured earlier, on our working version.*

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/install-en-dark.svg"><img src="../assets/install-en-light.svg" alt="1. Build our version of llama.cpp. 2. Run it with --silk and the two files: the large model, 32 GB, and our assistant, 1.36 GB. 3. Check that guesses are accepted and that SilkHead is at work." width="520"></picture>
</p>

This page takes you from an empty folder to a running server. Copy each block, paste it in a terminal, and run it in order, in the same terminal. After each block, a line says what you should see.

The steps: [build our llama.cpp](#step-1-get-the-code-and-build-it), [download the two files](#step-2-download-the-two-files), [start the server](#step-3-start-the-server), [check it](#step-4-check-that-it-works), [measure your own gain](#step-5-measure-your-own-gain). The [Mistral 5 Nano](#mistral-5-nano) commands come after.

## Before you start

**What you need**

- A machine with an AMD Strix Halo chip and Vulkan. This is the only hardware on which we measured speed. Ours has 128 GB of memory shared between the processor and the graphics chip.
- A Linux system: Ubuntu 22.04 or newer, Debian 12 or newer, or Fedora. (We replayed the build on Fedora 44.)
- About 40 GB of free disk: 33.4 GB for the two files, the rest for the code and the build.
- At least 33.4 GB of memory for the two files, plus memory for the conversation. We did not measure a smaller machine.
- An internet connection: the build and the downloads fetch files (see [step 1](#step-1-get-the-code-and-build-it)).
- CMake 3.22.1 or newer. Ubuntu 22.04 has exactly this; the others have more.

| File | Size | What it is |
|---|---|---|
| Qwen4-35B-A3B, `UD-IQ4_XS` | 32 GB, in two parts | the large model, public and unmodified |
| `Qwen4-35B-A3B-SilkMTP-head.gguf`: our assistant | 1.36 GB (1,358,064,160 bytes) | trained, in 4 bits, with SilkHead and the stopping table inside |

**Which graphics chips?** We measured speed on AMD Strix Halo only. SilkHead is written for **Vulkan**; there is no CUDA or Metal version yet.

| Your machine | `Qwen4-35B-A3B-SilkMTP-head.gguf`, with our build and `--silk` | `Qwen4-35B-A3B-SilkMTP-head-plain.gguf`, with the official llama.cpp |
|---|---|---|
| AMD, Intel or NVIDIA, **built with Vulkan** | should work; the gain will differ | should work |
| NVIDIA, **built with CUDA** | loads, but **SilkHead turns itself off**: less to gain; not tried | should work |
| Mac, **Metal** | same as CUDA; not tried | should work |

"Should work" means that we have not tried it with the real model. On an NVIDIA card, build with Vulkan as in [step 1](#step-1-get-the-code-and-build-it), or take the `plain` file. If you try another machine, tell us what you get.

**Install the tools.** Run the block for your system. It installs the compiler, CMake, git, the Vulkan files, `jq`, and the `hf` download tool.

Ubuntu or Debian:

```sh
sudo apt-get update
sudo apt-get install -y build-essential git cmake libvulkan-dev vulkan-tools mesa-vulkan-drivers jq curl python3 pipx
pipx install huggingface_hub
export PATH="$HOME/.local/bin:$PATH"
```

Fedora:

```sh
sudo dnf install -y git cmake gcc-c++ make vulkan-headers vulkan-loader-devel vulkan-tools mesa-vulkan-drivers jq curl python3 python3-huggingface-hub
```

You do not need `glslc`: our build compiles its own shader compiler (Shaderc).

`pipx install` can take several minutes and print nothing: wait for it. The `export PATH` line only holds for this terminal: if you open another one, run it again before you use `hf`.

**Check the tools.** This must print a version for each of the three, and no error:

```sh
cmake --version | head -1; hf --version; jq --version
```

**Check that Vulkan sees the graphics chip.**

```sh
vulkaninfo --summary | grep -E "deviceName|deviceType"
```

`vulkaninfo` may also print a line with `llvmpipe` and some `WARNING` lines. This is normal as long as one line names your graphics chip. You should see a line with `deviceName` that names it. On Strix Halo, ours reads `AMD Radeon 8060S Graphics (RADV STRIX_HALO)`. If you see only `llvmpipe`, there is no graphics card for Vulkan: `--list-devices` will print `(none)` in step 1. **SilkMTP is only worth it with a Vulkan graphics card**: we measured it only there. Without one, you can still follow this page to try that everything starts (add `-ngl 0 -ngld 0` to the command of step 3), but the speed will mean nothing: without a real graphics card, SilkMTP can even be slower than without it. This is normal. See also [If it does not work](#if-it-does-not-work).

`hf` may print a message that a new version exists (`hf update`): ignore it.

**Make a working folder.** Everything below lives in it:

```sh
mkdir -p ~/silkmtp/models && cd ~/silkmtp && pwd
```

You should see the path of your new folder, ending in `/silkmtp`.

## Step 1. Get the code and build it

```sh
cd ~/silkmtp
git clone --depth 1 --branch silk --single-branch https://github.com/SilenceKatharos/llama.cpp
```

You should now have a folder `~/silkmtp/llama.cpp`. `--depth 1` takes only the latest version, not the whole history: the folder weighs about 255 MB, against about 473 MB of history alone. Build it:

```sh
cd ~/silkmtp/llama.cpp
cmake -B build -DGGML_VULKAN=ON -DCMAKE_BUILD_TYPE=Release
cmake --build build -j 8
```

Expect about 4 to 7 minutes, depending on the machine (5 min 45 s on a 32-thread one, 6 min 36 s on a 6-core one). It prints a lot, with no progress bar. When it is done, the last lines say `Built target`. You may see a line `UI: download dist.tar.gz.sha256 ... failed` followed by `HF download succeeded`: this is normal.

The build **downloads files**:

- Shaderc's source files, from `codeload.github.com`. They are small and needed.
- llama.cpp's web page (the chat screen of the server), from Hugging Face. If you do not want it, add `-DLLAMA_USE_PREBUILT_UI=OFF` to the first `cmake` line. The build then goes on with a warning (`UI: no assets available`) and the server has no chat page. The API, which is all you need here, stays. We have not built this variant ourselves.

Check the result:

```sh
~/silkmtp/llama.cpp/build/bin/llama-server --list-devices
```

You should see `Available devices:` then a line like `Vulkan0: AMD Radeon ... (... MiB, ... MiB free)`.

## Step 2. Download the two files

The assistant first (1.36 GB):

```sh
cd ~/silkmtp
hf download SilenceKatharos/Qwen4-35B-A3B-SilkMTP-GGUF Qwen4-35B-A3B-SilkMTP-head.gguf --local-dir ~/silkmtp/models
```

Then the large model (32 GB, two parts, from Unsloth; this takes a while):

```sh
hf download unsloth/Qwen4-35B-A3B-GGUF --include "UD-IQ4_XS/*" --local-dir ~/silkmtp/models
```

You should now have these three files:

```sh
ls -lL ~/silkmtp/models ~/silkmtp/models/UD-IQ4_XS
```

| File | Size in bytes |
|---|---|
| `models/Qwen4-35B-A3B-SilkMTP-head.gguf` | 1,358,064,160 (1.36 GB) |
| `models/UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf` | 20,516,282,464 (20.5 GB) |
| `models/UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00002-of-00002.gguf` | 11,520,258,240 (11.5 GB) |

**Check the sums.** This takes a few minutes. Each line must end with `OK`:

```sh
cd ~/silkmtp/models
sha256sum -c <<'EOF'
6a8d66e5c33cc550856a26539fedc830f5d52caf09cd8508ff593eef3526cebe  Qwen4-35B-A3B-SilkMTP-head.gguf
9ac1d6d207656af457571f7acd06896f0af1a71c40cd14ea1c99d2c1d2bd1832  UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf
419b93856e79a6f2338160d98d3b6b75042c57786af92c3010405b7b808dc4b4  UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00002-of-00002.gguf
EOF
cd ~/silkmtp
```

If a line says `FAILED`, run the `hf download` line of that file again: it resumes and repairs the file.

**If you already have one of the files.** Skip the matching `hf download`. (For the assistant's file: `ln -s /home/you/downloads/Qwen4-35B-A3B-SilkMTP-head.gguf ~/silkmtp/models/Qwen4-35B-A3B-SilkMTP-head.gguf`, with your own path.) The folder `~/silkmtp/models` must hold the files with the exact names of the table above: `Qwen4-35B-A3B-SilkMTP-head.gguf` straight in it, and the two parts of the large model in a sub-folder `UD-IQ4_XS`. Copy or link them (for example `ln -s /home/you/models/UD-IQ4_XS ~/silkmtp/models/UD-IQ4_XS`, with your own path; `ls -lL` then shows the real sizes). Run the sum check: it tells you if your copies are the right ones.

**Another size of the large model?** You are not tied to `UD-IQ4_XS`. The assistant works with other GGUF versions of Qwen4-35B-A3B: give the other file to `-m`. We tried `UD-Q4_K_XL` (36 GB) on 12 questions: 106.2 tokens per second with SilkMTP, 53.8 without; on the same questions, `UD-IQ4_XS` gave 108.7 and 58.8. We have not tried Q5, Q6 or `Q8_0` (60 GB): they should work, but a bigger file needs more memory and is slower to read. The assistant's file stays the same.

## Step 3. Start the server

**One switch turns everything on: `--silk`.** This block starts the server in the background and writes its messages to `server.log`:

```sh
cd ~/silkmtp
nohup llama.cpp/build/bin/llama-server \
  -m models/UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf \
  -md models/Qwen4-35B-A3B-SilkMTP-head.gguf \
  --silk -ngl 999 -ngld 999 --port 8080 > server.log 2>&1 &
echo $! > server.pid
```

The `-m` file is the first of the two parts; the second is found on its own. Loading takes a while. This block waits for the server and stops by itself after 10 minutes:

```sh
for i in $(seq 1 300); do case "$(ps -o stat= -p $(cat server.pid) 2>/dev/null)" in ""|Z*) echo "the server stopped: read server.log"; break;; esac; curl -sf http://127.0.0.1:8080/health >/dev/null && break; sleep 2; done; curl -s http://127.0.0.1:8080/health
```

You should see `{"status":"ok"}` (spaces may differ). Anything else: see [If it does not work](#if-it-does-not-work), and read `server.log`.

Now look at what the server said at start-up:

```sh
grep -E "silk: |draft stop|coarse output" server.log
```

You should see these three messages (each of the last two starts with some text of its own, then the words below; if you set something yourself, the first line also lists it):

```
silk: recommended settings on
draft stop on the cumulative chance: on, cost 3.40 ms
coarse output of the head: on, K = 1944, guard 16 of 64, cooldown 128
```

To serve several requests at once, add `-np 4` to the command. Without `--silk`, you get the ordinary llama.cpp.

## Step 4. Check that it works

```sh
curl -s http://127.0.0.1:8080/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Explain how a lock on a canal works."}],"max_tokens":300}' \
  | jq '.timings | {draft_n, draft_n_accepted, coarse_steps, predicted_per_second}'
```

You should see four numbers. Three of them must be above 0:

| Field | What you should see |
|---|---|
| `draft_n` | above 0: the assistant made guesses |
| `draft_n_accepted` | above 0: guesses are accepted |
| `coarse_steps` | above 0: SilkHead is at work (`null` without a Vulkan card: it turns itself off) |
| `predicted_per_second` | the speed of this first request |

The first request is slower than the next ones (40 tokens per second for our tester, 61 in another try). [Step 5](#step-5-measure-your-own-gain) gives the real speed.

If a field says `null`, the server did not do that part: see [If it does not work](#if-it-does-not-work).

## Step 5. Measure your own gain

You will time the same 6 requests with SilkMTP, then without it. First write a small script that sends them and prints the mean speed. The first request warms up and is not counted:

```sh
cat > ~/silkmtp/speed.sh <<'EOF'
#!/bin/bash
for i in 1 2 3 4 5 6; do
  curl -s http://127.0.0.1:8080/v1/chat/completions \
    -H "Content-Type: application/json" \
    -d '{"messages":[{"role":"user","content":"Explain how a lock on a canal works."}],"max_tokens":300,"temperature":0}' \
    | jq -r '.timings.predicted_per_second'
done | tail -n +2 | LC_ALL=C awk '{ s += $1 } END { printf "%.1f tokens per second (mean of %d requests)\n", s / NR, NR }'
EOF
chmod +x ~/silkmtp/speed.sh
```

**With SilkMTP.** The server of step 3 is still running:

```sh
~/silkmtp/speed.sh
```

You should see one line: `... tokens per second (mean of 5 requests)`. Write the number down. On this same question, our tester on a Strix Halo measured **87.7 tokens per second with SilkMTP** and **57.8 without**: **+52%**.

**Without SilkMTP.** This block writes the messages of this server to `server-without.log`. Stop the server (the second one cannot start while the first still holds port 8080: the block waits for that), start the same large model alone, with the ordinary settings, and time it:

```sh
cd ~/silkmtp
kill $(cat server.pid)
for i in $(seq 1 60); do curl -sf http://127.0.0.1:8080/health >/dev/null || break; sleep 1; done; sleep 2
nohup llama.cpp/build/bin/llama-server \
  -m models/UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf \
  -ngl 999 --port 8080 > server-without.log 2>&1 &
echo $! > server.pid
for i in $(seq 1 300); do case "$(ps -o stat= -p $(cat server.pid) 2>/dev/null)" in ""|Z*) echo "the server stopped: read server-without.log"; break;; esac; curl -sf http://127.0.0.1:8080/health >/dev/null && break; sleep 2; done
~/silkmtp/speed.sh
```

Compare the two numbers. **The gain depends on the text**: smaller on an explanation like this one, larger on code. On average, it is +88% on our 52 questions (see the [benchmarks](benchmarks.md#the-main-result)). If your gain is very far from these figures, see [If it does not work](#if-it-does-not-work). This is a quick check on one prompt. For a fair figure, use your own prompts, several times, alternating the two setups (see [tune for your machine](#tune-for-your-machine)).

When you are done, stop the server:

```sh
kill $(cat ~/silkmtp/server.pid)
```

## If it does not work

| Symptom | Cause | What to do |
|---|---|---|
| `cmake`: `Could NOT find Vulkan` | the Vulkan headers or the loader are missing | run the install block of [Before you start](#before-you-start) again |
| `cmake`: `CMake 3.22.1 or higher is required` | CMake is too old (an older system) | use a system listed in *Before you start*, or install a newer CMake |
| the build stops while fetching Shaderc | no access to `codeload.github.com` | check the internet connection and any proxy, then run the `cmake --build` line again |
| the build says `UI: HF download failed` or `UI: no assets available` | the web page could not be downloaded | not an error: the build goes on, without the chat page. To avoid it, see [step 1](#step-1-get-the-code-and-build-it) |
| `hf: command not found` | `~/.local/bin` is not in your path | run `export PATH="$HOME/.local/bin:$PATH"`, or open a new terminal |
| `sha256sum` says `FAILED` | the download was cut | run the `hf download` line of that file again |
| `vulkaninfo` shows only `llvmpipe`, or `--list-devices` prints `(none)` | no card and no driver for Vulkan | SilkMTP is only worth it with a Vulkan graphics card. If you have one, install `mesa-vulkan-drivers` (or your maker's driver), restart, check again. If not, go on only to try it (see *Before you start*) |
| the server stops with `wrong number of tensors` | you run an official llama.cpp, not our build | use `~/silkmtp/llama.cpp/build/bin/llama-server`, with the full path |
| the server refuses `--silk` | same cause | same fix |
| the server stops with a memory error while loading | not enough memory for the two files and the conversation | close other programs, or add `-c 8192` to the command to shrink the conversation memory |
| `curl: (7) Failed to connect`, or `/health` never says `ok` | the server is still loading, or it stopped | wait, then read the end of the log: `tail -n 30 ~/silkmtp/server.log` |
| the server says it cannot use the port | another program uses 8080 | stop it, or change `--port 8080` in the command and in the `curl` lines |
| `draft_n_accepted` is 0 or `null` | the assistant is off or wrong | `--silk` and the path given to `-md` |
| `coarse_steps` is `null` | SilkHead is off | `--silk`, and the file given to `-md` must be ours: without SilkHead's table, the whole vocabulary is used |
| the assistant always guesses 5 words | the stopping table is missing | look in `server.log` for `draft stop is off: the draft head has no draft_stop.table`: the file is not the right one. The server goes on without the table |
| the speed is low | the first request warms up, or Vulkan runs on the processor | ignore the first request; check `vulkaninfo` again |

## Mistral 5 Nano

Same build, same switch, other files: Mistral's own large model (53.4 GB, one file, from ggml-org) and our assistant (3.57 GB). You need about 57 GB of free disk for them. Do the *Before you start* and *Step 1* parts first, then:

```sh
cd ~/silkmtp
hf download SilenceKatharos/Mistral-5-Nano-Preview-SilkMTP-GGUF Mistral-5-Nano-Preview-SilkMTP-head.gguf --local-dir ~/silkmtp/models
hf download ggml-org/NemoChonk-Nano-95B-A7B-Preview-GGUF NemoChonk-Nano-95B-A7B-Preview-MXFP4.gguf --local-dir ~/silkmtp/models
```

Check the sums (each line must end with `OK`):

```sh
cd ~/silkmtp/models
sha256sum -c <<'EOT'
a0c87ca914f56f5e6f7662add88d90a2867615b91ab5317f840d065c30811567  Mistral-5-Nano-Preview-SilkMTP-head.gguf
ddd9c24d20d8d7b0d7c0a0f20a57f547eb09296ad45817645e0c3a2baa1d6347  NemoChonk-Nano-95B-A7B-Preview-MXFP4.gguf
EOT
cd ~/silkmtp
```

Start the server. It takes the place of the one of step 3, so stop that one first and wait until it lets go of port 8080 (a second server cannot start while the first one still holds the port):

```sh
cd ~/silkmtp
kill $(cat server.pid)
for i in $(seq 1 60); do curl -sf http://127.0.0.1:8080/health >/dev/null || break; sleep 1; done; sleep 2
```

Then start Mistral's:

```sh
cd ~/silkmtp
nohup llama.cpp/build/bin/llama-server \
  -m models/NemoChonk-Nano-95B-A7B-Preview-MXFP4.gguf \
  -md models/Mistral-5-Nano-Preview-SilkMTP-head.gguf \
  --silk -ngl 999 -ngld 999 --port 8080 > server.log 2>&1 &
echo $! > server.pid
for i in $(seq 1 300); do case "$(ps -o stat= -p $(cat server.pid) 2>/dev/null)" in ""|Z*) echo "the server stopped: read server.log"; break;; esac; curl -sf http://127.0.0.1:8080/health >/dev/null && break; sleep 2; done; curl -s http://127.0.0.1:8080/health
```

Then check with the `curl` block of [step 4](#step-4-check-that-it-works): `draft_n_accepted` and `coarse_steps` must be above 0. The assistant's file for this model carries its own stopping table, so the start-up messages show its own cost for one more word, not 3.40 ms (5.39 ms in our file), and `K = 2048`. We ran this part on our Strix Halo with these files: on the question of step 5, 45.1 tokens per second. See the [Mistral 5 Nano page](../models/mistral5.md).

## Tune for your machine

In the examples below, `...` stands for the other options of [step 3](#step-3-start-the-server), and the command runs from `~/silkmtp`.

The 3.4 ms is the cost of one more guessed word **on our machine**. It is written in the assistant's file. Measure it on yours and give your own value:

```sh
LLAMA_DRAFT_STOP_COST_MS=4.1 llama.cpp/build/bin/llama-server ... --silk
```

(4.1 is only an example.) See [knowing when to stop](adaptive-stop.md).

To know what SilkMTP brings **you**, compare on your own prompts, in the same session, several times, alternating the two setups.

## Turn a part off, or adjust it

`--silk` never overrides what you set yourself. So, to turn off SilkHead only:

```sh
LLAMA_COARSE=0 llama.cpp/build/bin/llama-server ... --silk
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
