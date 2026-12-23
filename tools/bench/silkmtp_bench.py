#!/usr/bin/env python3
"""silkmtp_bench - redo the main SilkMTP comparison on your own machine.

It starts llama-server one arm at a time and sends the same 52 questions, each at temperature 0 and at temperature 1, one request at a time:
  plain : official llama.cpp, no draft                       (always)
  mtp   : official llama.cpp with the model's own MTP file   (if you give --mtp)
  silk  : the SilkMTP branch with the SilkMTP head, --silk   (if you give --head and --bin-silk)
The arms run in mirror order (plain, mtp, silk, silk, mtp, plain) so that a slow drift of the machine hits every arm the same way.
It prints a table: tokens per second, and the gain of each arm over the others with a 95 % interval
(drawn again 3000 times by whole questions, so it counts what a different set of questions could change).

Only the Python standard library is needed. Needs a network connection the first time, for the questions that are not shipped here (see NOTICE.md).
Example:
  python3 silkmtp_bench.py --model Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf \\
      --bin-official /path/to/official/llama.cpp/build/bin --bin-silk /path/to/silk/llama.cpp/build/bin \\
      --head Qwen4-35B-A3B-SilkMTP-head.gguf --mtp mtp-Qwen4-35B-A3B-Q4_K.gguf --out results/
"""
import argparse, hashlib, http.client, json, os, random, subprocess, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SPEC_BENCH = "https://raw.githubusercontent.com/hemingkx/Spec-Bench/main/data/spec_bench/question.jsonl"
MGSM = "https://raw.githubusercontent.com/google-research/url-nlp/main/mgsm/mgsm_%s.tsv"
BAD_LOG = ("wrong number of tensors", "failed to load")
LABEL = {"plain": "llama.cpp without MTP", "mtp": "llama.cpp with its own MTP", "silk": "SilkMTP"}


def log(*a): print("== %s" % time.strftime("%H:%M:%S"), *a, file=sys.stderr, flush=True)


# ---------------------------------------------------------------- questions
def download(url, cache):
    path = os.path.join(cache, url.rsplit("/", 1)[1])
    if not os.path.exists(path):
        os.makedirs(cache, exist_ok=True)
        with urllib.request.urlopen(url, timeout=60) as r, open(path + ".part", "wb") as f: f.write(r.read())
        os.replace(path + ".part", path)
    return path


def digest(messages): return hashlib.sha256(json.dumps(messages, ensure_ascii=False, separators=(",", ":")).encode("utf8")).hexdigest()


def load_questions(cache, shipped_only, limit):
    doc = json.load(open(os.path.join(HERE, "questions.json"), encoding="utf8")); out = []; skipped = []; sb = None; mg = {}
    for e in doc["questions"]:
        msgs = e.get("messages")
        if msgs is None:
            if shipped_only: continue
            try:
                f = e["fetch"]
                if f["from"] == "spec-bench":
                    if sb is None: sb = {j["question_id"]: j for j in map(json.loads, open(download(SPEC_BENCH, cache), encoding="utf8"))}
                    msgs = [{"role": "user", "content": sb[f["question_id"]]["turns"][0]}]
                else:
                    if f["lang"] not in mg: mg[f["lang"]] = open(download(MGSM % f["lang"], cache), encoding="utf8").read().split("\n")
                    msgs = [{"role": "user", "content": mg[f["lang"]][f["row"]].split("\t")[0] + doc["mgsm_suffix"]}]
            except Exception as z:
                skipped.append((e["id"], "download failed: %s" % str(z)[:60])); continue
            if digest(msgs) != e["sha256"]: skipped.append((e["id"], "the source text has changed")); continue
        out.append(dict(e, messages=msgs))
    return out[:limit] if limit else out, skipped


# ---------------------------------------------------------------- server
def post(port, path, body, timeout=900):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=timeout)
    c.request("POST" if body is not None else "GET", path, json.dumps(body) if body is not None else None, {"Content-Type": "application/json"})
    r = c.getresponse(); data = r.read()
    try: return r.status, json.loads(data)
    except ValueError: return r.status, {}


def run_arm(arm, passno, a, reqs, out):
    """One server, the requests one after the other. Returns (rows, problems)."""
    bindir = a.bin_silk if arm == "silk" else a.bin_official
    cmd = [os.path.join(bindir, "llama-server"), "-m", a.model, "-ngl", a.ngl, "-fa", "on", "-ub", "2048", "-b", "2048", "-c", str(a.ctx), "-np", "4",
           "--jinja", "--host", "127.0.0.1", "--port", str(a.port)]
    if arm == "mtp": cmd += ["--spec-type", "draft-mtp", "-md", a.mtp, "-ngld", a.ngl, "--spec-draft-n-max", "3"]
    if arm == "silk": cmd += ["-md", a.head, "--silk", "-ngld", a.ngl]
    cmd += a.extra
    env = {k: v for k, v in os.environ.items() if not k.startswith(("LLAMA_", "GGML_")) or k == "GGML_VK_VISIBLE_DEVICES"}   # no hidden tuning knob
    env["LD_LIBRARY_PATH"] = bindir + (":" + os.environ["LD_LIBRARY_PATH"] if os.environ.get("LD_LIBRARY_PATH") else "")
    logf = os.path.join(out, "server-%s-%s.log" % (passno, arm)); rows = []; problems = []
    p = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=open(logf, "w"), env=env)
    try:
        for _ in range(a.wait):
            time.sleep(1)
            if p.poll() is not None: raise RuntimeError("the server stopped while loading, see " + logf)
            try:
                if post(a.port, "/health", None, 3)[0] == 200: break
            except Exception: pass
        else: raise RuntimeError("the server was not ready after %d s, see %s" % (a.wait, logf))
        post(a.port, "/v1/chat/completions", {"messages": [{"role": "user", "content": "Hello"}], "max_tokens": 32, "seed": 1, "temperature": 0, "cache_prompt": False})
        for q, t in reqs:
            body = {"messages": q["messages"], "max_tokens": a.tokens, "temperature": t, "top_k": 20, "top_p": 0.95, "min_p": 0.0, "seed": 1000 + q["n"], "stream": False,
                    "cache_prompt": False, "chat_template_kwargs": {"enable_thinking": bool(q["thinking"])}}
            try: st, d = post(a.port, "/v1/chat/completions", body)
            except Exception as z: st, d = 0, {}; problems.append("a request failed: %s" % str(z)[:60])
            g = d.get("timings", {}); msg = (d.get("choices") or [{}])[0].get("message", {})
            rows.append(dict(arm=arm, n=q["n"], T=t, ok=st == 200 and bool(g.get("predicted_n")), tokens=g.get("predicted_n") or 0, ms=g.get("predicted_ms") or 0,
                             draft=g.get("draft_n") or 0, acc=g.get("draft_n_accepted") or 0, text=msg.get("content") or ""))
    finally:
        if p.poll() is None: p.send_signal(2)
        try: p.wait(60)
        except subprocess.TimeoutExpired: p.kill(); p.wait()
        time.sleep(2)
    text = open(logf, errors="replace").read()
    for k in BAD_LOG:
        if k in text: problems.append("the log says '%s'" % k)
    if arm == "silk" and "silk: recommended settings on" not in text: problems.append("the log does not say 'silk: recommended settings on': is this the silk branch?")
    if rows and arm == "plain" and sum(r["draft"] for r in rows): problems.append("drafts were made without MTP")
    if rows and arm != "plain" and not sum(r["draft"] for r in rows): problems.append("no draft was proposed")
    if any(not r["ok"] for r in rows): problems.append("%d answers are missing" % sum(not r["ok"] for r in rows))
    return rows, problems


# ---------------------------------------------------------------- statistics
def speed(rows): return 1000 * sum(r["tokens"] for r in rows) / max(1e-9, sum(r["ms"] for r in rows))


def table(rows, arms, out, n_questions):
    by = {}   # (question, T) -> arm -> rows
    for r in rows: by.setdefault((r["n"], r["T"]), {}).setdefault(r["arm"], []).append(r)
    keys = [k for k in by if all(a in by[k] for a in arms)]
    def tps(ks, arm): return speed([r for k in ks for r in by[k][arm]])
    def gain(ks, a, b): return 100 * (tps(ks, a) / tps(ks, b) - 1)
    def interval(ks, a, b):
        ids = sorted({k[0] for k in ks}); per = {i: [k for k in ks if k[0] == i] for i in ids}; rnd = random.Random(1); bo = []
        for _ in range(3000): bo.append(gain([k for i in [rnd.choice(ids) for _ in ids] for k in per[i]], a, b))
        bo.sort(); return gain(ks, a, b), bo[75], bo[2924]
    def cyc(ks, arm):
        z = [r for k in ks for r in by[k][arm]]; N, MS, A = sum(r["tokens"] for r in z), sum(r["ms"] for r in z), sum(r["acc"] for r in z); c = max(1, N - A - len(z)); return N / c, MS / c
    fmt = lambda t: "%+.1f %% [%+.1f ; %+.1f]" % t
    o = ["# SilkMTP bench", "", "%d questions x 2 temperatures, %d answers per arm and pass, one request at a time. Intervals: 95 %%, drawn again by whole question." % (n_questions, len(keys)), "",
         "| | tokens/s | tokens per cycle | ms per cycle | vs without MTP | vs its own MTP |", "|---|---|---|---|---|---|"]
    for arm in arms:
        t, ms = cyc(keys, arm)
        a1 = fmt(interval(keys, arm, "plain")) if arm != "plain" else "reference"
        a2 = fmt(interval(keys, arm, "mtp")) if arm == "silk" and "mtp" in arms else ("reference" if arm == "mtp" else "")
        o.append("| %s | %.1f | %.2f | %.1f | %s | %s |" % (LABEL[arm], tps(keys, arm), t, ms, a1, a2))
    for T in (0.0, 1.0):
        ks = [k for k in keys if k[1] == T]; o += ["", "Temperature %g (%d questions): " % (T, len(ks)) + ", ".join("%s %.1f tok/s" % (LABEL[a], tps(ks, a)) for a in arms)]
    acc = lambda arm: 100 * sum(r["acc"] for k in keys for r in by[k][arm]) / max(1, sum(r["draft"] for k in keys for r in by[k][arm]))
    if len(arms) > 1: o += ["", "Accepted drafts: " + ", ".join("%s %.1f %%" % (LABEL[a], acc(a)) for a in arms if a != "plain")]
    t0 = [k for k in keys if k[1] == 0.0]; same = lambda a, b: sum(1 for k in t0 if by[k][a][0]["text"] == by[k][b][0]["text"])
    for a, b in (("mtp", "plain"), ("silk", "plain")):
        if a in arms: o.append("Identical texts at T = 0, %s against %s: %d of %d" % (LABEL[a], LABEL[b], same(a, b), len(t0)))
    passes = {}
    for r in rows: passes.setdefault((r["arm"], r["pass"]), []).append(r)
    drift = []
    for arm in arms:
        ps = sorted(k[1] for k in passes if k[0] == arm)
        if len(ps) >= 2: drift.append("%s %+.2f %%" % (LABEL[arm], 100 * (speed(passes[(arm, ps[-1])]) / speed(passes[(arm, ps[0])]) - 1)))
    if drift: o += ["", "Drift between the first and last pass of each arm (if one is beyond 1 %, the machine was not steady, run again): " + ", ".join(drift)]
    open(os.path.join(out, "table.md"), "w", encoding="utf8").write("\n".join(o) + "\n"); return "\n".join(o)


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--model", required=True, help="the main model GGUF (first file if it is split)")
    ap.add_argument("--bin-official", required=True, help="folder with llama-server built from the official llama.cpp")
    ap.add_argument("--bin-silk", help="folder with llama-server built from the silk branch")
    ap.add_argument("--head", help="SilkMTP head GGUF (needs --bin-silk)")
    ap.add_argument("--mtp", help="the model's own MTP GGUF (adds the 'mtp' arm)")
    ap.add_argument("--out", default="bench-out", help="folder for logs, answers and the table")
    ap.add_argument("--port", type=int, default=8099); ap.add_argument("--ngl", default="999", help="layers on the GPU (-ngl and -ngld)")
    ap.add_argument("--ctx", type=int, default=65536, help="-c, shared by the 4 slots")
    ap.add_argument("--tokens", type=int, default=192, help="longest answer")
    ap.add_argument("--wait", type=int, default=300, help="seconds to wait for a server to load")
    ap.add_argument("--questions", type=int, default=0, help="only the first N questions (a quick check, not a measure)")
    ap.add_argument("--shipped-only", action="store_true", help="no download: only the questions that are shipped here")
    ap.add_argument("--extra", default="", help="more llama-server options for every arm, in one quoted string")
    a = ap.parse_args(); a.extra = a.extra.split(); os.makedirs(a.out, exist_ok=True)
    if bool(a.head) != bool(a.bin_silk): ap.error("--head and --bin-silk go together")
    arms = ["plain"] + (["mtp"] if a.mtp else []) + (["silk"] if a.head else [])
    qs, skipped = load_questions(os.path.join(a.out, "cache"), a.shipped_only, a.questions)
    for i, why in skipped: log("question left out:", i, why)
    if not qs: sys.exit("no question available")
    reqs = [(q, t) for q in qs for t in (0.0, 1.0)]
    log("%d questions, %d requests per pass, arms: %s" % (len(qs), len(reqs), ", ".join(arms)))
    plan = [("w", arms[-1])] + [("%d" % (i + 1), x) for i, x in enumerate(arms + arms[::-1])]    # a warm-up first, then the mirror order
    rows = []; bad = []
    for no, arm in plan:
        t0 = time.time(); r, pb = run_arm(arm, no, a, reqs[:8] if no == "w" else reqs, a.out)
        log("pass %s %-5s %s %.0f s %s" % (no, arm, "%.1f tok/s" % speed(r) if r else "no answer", time.time() - t0, "PROBLEM: " + "; ".join(pb) if pb else "ok"))
        if no == "w": continue
        for x in r: x["pass"] = int(no)
        rows += r
        if pb: bad.append((no, arm, pb))
    with open(os.path.join(a.out, "answers.jsonl"), "w", encoding="utf8") as f:
        for r in rows: f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print(table(rows, arms, a.out, len(qs)))
    if bad: print("\nPROBLEMS, do not trust the table: " + "; ".join("pass %s %s: %s" % (n, x, " / ".join(p)) for n, x, p in bad)); return 1
    if skipped: print("\nNote: %d question(s) left out (%s): the numbers are not those of the home page." % (len(skipped), ", ".join(i for i, _ in skipped)))
    elif a.questions or a.shipped_only: print("\nNote: fewer than 52 questions: a quick check, not the measure.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
