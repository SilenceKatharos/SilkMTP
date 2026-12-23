#!/usr/bin/env python3
"""silkhead_states - let a model make its own output states from prompts, with llama.cpp's llama-server on the CPU.

  gen    MODEL PROMPTS.txt OUT.jsonl : the model answers each prompt (chat template, sampling), several requests in parallel
  embed  MODEL TEXTS.jsonl OUT.npy : teacher-forced pass keeping the last hidden state (the vector the output matrix multiplies)
         of every token except the first (BOS), as a float16 .npy (N x dim, read from the model); also writes OUT.meta.npz (next_id, is_resp, resp_id) used for the net-loss report
  make   = gen + embed (used by silkhead_build.py --self-states)
The servers are started with the GPU hidden (CUDA_VISIBLE_DEVICES empty, --device none): this tool never touches a GPU.
"""
import argparse, json, os, subprocess, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np


def _post(port, path, obj, timeout=3600):
    r = urllib.request.Request("http://127.0.0.1:%d%s" % (port, path), json.dumps(obj).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=timeout) as f: return json.loads(f.read())


class Server:
    def __init__(self, llama_bin, model, port, threads, extra=(), ctx=4096):
        env = dict(os.environ, LD_LIBRARY_PATH=llama_bin + ":" + os.environ.get("LD_LIBRARY_PATH", ""), CUDA_VISIBLE_DEVICES="")
        cmd = [os.path.join(llama_bin, "llama-server"), "-m", model, "--port", str(port), "-t", str(threads), "-ngl", "0", "--device", "none",
               "-c", str(ctx), "--host", "127.0.0.1", "--no-webui"] + list(extra)
        self.log = "silkhead-server-%d.log" % port; self.p = subprocess.Popen(cmd, env=env, stdout=subprocess.DEVNULL, stderr=open(self.log, "w")); self.port = port
        for _ in range(900):
            try:
                if urllib.request.urlopen("http://127.0.0.1:%d/health" % port, timeout=2).status == 200: return
            except Exception: time.sleep(2)
            if self.p.poll() is not None: raise RuntimeError("llama-server exited, see " + self.log)
        raise RuntimeError("llama-server did not start")
    def close(self): self.p.terminate(); self.p.wait(30)


def gen(llama_bin, model, prompts, out, new_tokens=200, parallel=12, threads=3, port=8391, budget=10**9, temp=0.8):
    """Appends {prompt, text, n} lines to `out` (already-answered prompts are skipped, so a run can be resumed)."""
    done = sum(1 for _ in open(out)) if os.path.exists(out) else 0
    prompts = prompts[done:]; total = 0; srv = Server(llama_bin, model, port, threads, ["--parallel", str(parallel), "-cb"], ctx=parallel * 1536)
    try:
        def one(p):
            t = _post(port, "/apply-template", {"messages": [{"role": "user", "content": p}]})["prompt"]
            r = _post(port, "/completion", {"prompt": t, "n_predict": new_tokens, "temperature": temp, "top_p": 0.95, "cache_prompt": False})
            return dict(prompt=t, text=r["content"], n=r.get("tokens_predicted", 0) + r.get("tokens_evaluated", 0))
        with ThreadPoolExecutor(parallel) as ex, open(out, "a") as f:
            for a in range(0, len(prompts), parallel * 2):
                for r in ex.map(one, prompts[a:a + parallel * 2]): f.write(json.dumps(r, ensure_ascii=False) + "\n"); f.flush(); total += r["n"]
                if total >= budget: break
    finally: srv.close()
    return total


def embed(llama_bin, model, texts_jsonl, out_npy, budget, threads=3, port=8392, max_chars=6000):
    """Writes OUT.npy (float16, N x dim) and OUT.meta.npz (next to it). Returns N."""
    if not out_npy.endswith(".npy"): out_npy += ".npy"
    srv = Server(llama_bin, model, port, threads, ["--embeddings", "--pooling", "none", "-b", "2048", "-ub", "2048"], ctx=2048)
    n = 0; rows, nxt, isr, rid = [], [], [], []
    try:
        for k, line in enumerate(open(texts_jsonl, encoding="utf8")):
            if n >= budget: break
            r = json.loads(line); txt = (r["prompt"] + r["text"])[:max_chars]
            e = np.asarray(_post(port, "/embedding", {"content": txt})[0]["embedding"], dtype=np.float32)
            tok = _post(port, "/tokenize", {"content": txt, "add_special": True, "parse_special": True})["tokens"]
            plen = len(_post(port, "/tokenize", {"content": r["prompt"], "add_special": True, "parse_special": True})["tokens"])
            if len(tok) != len(e): continue                      # tokenisation mismatch: skip this text
            m = min(len(e) - 1, budget - n)                      # states of tokens 1..m (token 0 = BOS dropped)
            rows.append(e[1:1 + m].astype(np.float16))
            i = np.arange(1, 1 + m); nxt.append(np.array([tok[j + 1] if j + 1 < len(tok) else -1 for j in i], np.int32))
            isr.append(i >= plen - 1); rid.append(np.full(m, k, np.int32)); n += m
    finally: srv.close()
    if not rows: raise RuntimeError("no usable text: nothing was recorded")
    np.save(out_npy, np.concatenate(rows))
    np.savez(out_npy[:-4] + ".meta.npz", next_id=np.concatenate(nxt), is_resp=np.concatenate(isr), resp_id=np.concatenate(rid))
    return n


def make(model, prompts_file, n_states, llama_bin, base):
    if prompts_file: prompts = [l.strip() for l in open(prompts_file, encoding="utf8") if l.strip()]
    else:
        import silkhead_prompts; prompts = silkhead_prompts.build()
    gen(llama_bin, model, prompts, base + ".jsonl", budget=int(n_states * 1.15))
    embed(llama_bin, model, base + ".jsonl", base + ".npy", n_states)
    return np.load(base + ".npy", mmap_mode="r")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="cmd", required=True)
    g = sp.add_parser("gen"); g.add_argument("model"); g.add_argument("prompts"); g.add_argument("out"); g.add_argument("--llama-bin", required=True)
    g.add_argument("--new-tokens", type=int, default=200); g.add_argument("--budget", type=int, default=10**9); g.add_argument("--parallel", type=int, default=12); g.add_argument("--threads", type=int, default=3)
    e = sp.add_parser("embed"); e.add_argument("model"); e.add_argument("texts"); e.add_argument("out", help="OUT.npy"); e.add_argument("--llama-bin", required=True); e.add_argument("--budget", type=int, default=10**9); e.add_argument("--threads", type=int, default=3)
    a = ap.parse_args()
    if a.cmd == "gen": print(gen(a.llama_bin, a.model, [l.strip() for l in open(a.prompts, encoding="utf8") if l.strip()], a.out, a.new_tokens, a.parallel, a.threads, budget=a.budget))
    else: print(embed(a.llama_bin, a.model, a.texts, a.out, a.budget, a.threads))
