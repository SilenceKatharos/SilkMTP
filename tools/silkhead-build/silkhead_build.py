#!/usr/bin/env python3
"""silkhead-build - build the SilkHead "canvas" of any model with one command.

The canvas is a cheap first-pass scorer of the output matrix W (vocab x dim):
    coarse score(t) = (h P) . Q[t] + b[t]        rank r, Q kept in 4 bits (one fp16 scale per row)
The vocabulary is cut into packets (token t belongs to packet t % G, 1024 tokens per packet). The best `keep`
tokens of every packet are candidates; only those are rescored exactly by the real output matrix.

P is a weighted SVD: it minimises the error of W h over the states h the model really produces
(covariance S of the states), optionally blended with a prior taken from the matrix alone.

State sources:
  none                matrix only (weak: expect >10 % of first choices lost)
  --states S.npy      recorded states, N x dim
  --self-states N     the model makes N states itself from a built-in set of varied prompts (needs llama.cpp)

Examples:
  silkhead_build.py model.gguf --self-states 30000 --llama-bin /path/to/llama.cpp/bin --out build/
  silkhead_build.py head.gguf --states states.npy --write-gguf head-silk.gguf --out build/
"""
import argparse, json, os, sys, time, warnings
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import torch

warnings.filterwarnings("ignore", message="The given NumPy array is not writable")  # read-only memmaps are only read

PACKET = 1024


# ------------------------------------------------------------------ matrix
def load_matrix(path, tensor=None):
    """Output matrix as float32 (vocab x dim) from a .npy or a GGUF (output.weight, else token_embd.weight when tied)."""
    if path.endswith(".npy"):
        return torch.from_numpy(np.array(np.load(path, mmap_mode="r"), dtype=np.float32))
    import gguf
    rd = gguf.GGUFReader(path); names = {t.name: t for t in rd.tensors}
    t = names[tensor or ("output.weight" if "output.weight" in names else "token_embd.weight")]
    d, V = int(t.shape[0]), int(t.shape[1]); raw = np.asarray(t.data).reshape(V, -1); out = torch.empty(V, d)
    plain = (gguf.GGMLQuantizationType.F32, gguf.GGMLQuantizationType.F16)
    for a in range(0, V, 8192):
        c = raw[a:a + 8192]
        x = c.astype(np.float32) if t.tensor_type in plain else gguf.quants.dequantize(c, t.tensor_type)
        out[a:a + len(c)] = torch.from_numpy(np.asarray(x, dtype=np.float32).reshape(len(c), d))
    return out


# ------------------------------------------------------------------ exact reference
@torch.no_grad()
def exact_top(W, H, k=256, chunk=256):
    """Exact top-k ids / logits and log-sum-exp of the full softmax for each state."""
    ids, lg, lse = [], [], []
    for a in range(0, len(H), chunk):
        s = torch.as_tensor(np.asarray(H[a:a + chunk]), dtype=torch.float32) @ W.T
        v, i = torch.topk(s, k, 1); ids.append(i.int()); lg.append(v); lse.append(torch.logsumexp(s, 1))
    return torch.cat(ids), torch.cat(lg), torch.cat(lse)


# ------------------------------------------------------------------ projection
def covariance(H, chunk=20000):
    d = H.shape[1]; S = torch.zeros(d, d, dtype=torch.float64); m = torch.zeros(d, dtype=torch.float64)
    for a in range(0, len(H), chunk):
        x = torch.as_tensor(np.asarray(H[a:a + chunk]), dtype=torch.float32); S += (x.T @ x).double(); m += x.sum(0).double()
    m /= len(H); return S / len(H) - m[:, None] * m[None], m


def matrix_stats(W):
    wm = W.mean(0); G = torch.zeros(W.shape[1], W.shape[1], dtype=torch.float64)
    for a in range(0, len(W), 32768):
        x = W[a:a + 32768] - wm; G += (x.T @ x).double()
    return G / len(W), wm


def project(W, wm, G, S, m, prior, rank):
    """Weighted SVD. prior=1: matrix only; prior=0: states only. Returns P (d x r), Q (V x r), b (V)."""
    d = W.shape[1]
    A = G / G.trace() if S is None else (1 - prior) * S / S.trace() + prior * G / G.trace()
    A = A + 1e-7 * A.trace() / d * torch.eye(d, dtype=torch.float64)
    l, U = torch.linalg.eigh(A); R = (U * l.sqrt()) @ U.T; Ri = (U / l.sqrt()) @ U.T
    _, Vv = torch.linalg.eigh(R @ G @ R); Vv = Vv.flip(1)[:, :rank]
    P = (Ri @ Vv).float(); RV = (R @ Vv).float(); mf = m.float() if m is not None else torch.zeros(d)
    Q = torch.cat([(W[a:a + 32768] - wm) @ RV for a in range(0, len(W), 32768)])
    b = torch.cat([(W[a:a + 32768] - wm) @ mf for a in range(0, len(W), 32768)])
    return P, Q, b - Q @ (P.T @ mf)


def quantize(P, Q, b, bits=4):
    """Balance the columns, then per-row symmetric rounding. Returns what the engine reads."""
    c = Q.std(0) ** 0.75; c = c / torch.exp(torch.log(c).mean()) * (0.02 / P.abs().mean()); P2, Q2 = P * c, Q / c
    m = 7 if bits == 4 else 127; sc = (Q2.abs().amax(1) / m).half().float()[:, None]
    f = torch.clamp(Q2 / sc.clamp_min(1e-12), -m, m); codes = (torch.sign(f) * torch.floor(f.abs() + 0.5)).to(torch.int8)
    return dict(P=P2.half(), codes=codes, scales=sc[:, 0].half(), bias=b.half())


def dequant(M):
    return M["P"].float(), (M["codes"].float() * M["scales"].float()[:, None]).T.contiguous(), M["bias"].float()


# ------------------------------------------------------------------ packets
@torch.no_grad()
def kept_mask(h, M, G, keep, chunk=256):
    """bool (n x V): the token is among the `keep` best coarse scores of its packet."""
    P, QT, b = dequant(M); V = QT.shape[1]; out = []
    for a in range(0, len(h), chunk):
        s = (torch.as_tensor(np.asarray(h[a:a + chunk]), dtype=torch.float32) @ P) @ QT + b
        n = len(s); pad = torch.full((n, G * PACKET), -1e30); pad[:, :V] = s
        thr = torch.topk(pad.view(n, PACKET, G), keep, 1).values[:, keep - 1, :]
        out.append(s >= thr[:, torch.arange(V) % G])
    return torch.cat(out)


@torch.no_grad()
def learn_bias(M, G, keep, H, top1, q=90):
    """Raise the bias of tokens the sorter loses when the model picks them (training states only)."""
    P, QT, b = dequant(M); V = QT.shape[1]; mt, md = [], []
    for a in range(0, len(H), 256):
        t = torch.as_tensor(top1[a:a + 256]).long(); n = len(t)
        s = (torch.as_tensor(np.asarray(H[a:a + 256]), dtype=torch.float32) @ P) @ QT + b
        pad = torch.full((n, G * PACKET), -1e30); pad[:, :V] = s
        col = pad.view(n, PACKET, G)[torch.arange(n), :, t % G]
        d = torch.topk(col, keep, 1).values[:, keep - 1] - s[torch.arange(n), t]; bad = d > 0
        mt.append(t[bad].numpy()); md.append(d[bad].numpy())
    T, D = np.concatenate(mt), np.concatenate(md); nb = b.clone()
    if len(T):
        sd = float(D.std())
        for tk in np.unique(T): nb[tk] += float(np.percentile(D[T == tk], q)) + 0.05 * sd
    M = dict(M); M["bias"] = nb.half(); return M, int(len(T)), int(len(np.unique(T)))


# ------------------------------------------------------------------ loss report
def per_state(M, G, keep, H, ref, ntop=20):
    """Per-state losses: first choice not kept, top-20 not all kept, probability mass lost (exact top-256 only)."""
    ids, lg, lse = ref; a1, an, ls = [], [], []
    for a in range(0, len(H), 512):
        k = torch.gather(kept_mask(H[a:a + 512], M, G, keep), 1, ids[a:a + 512].long())
        a1.append(~k[:, 0]); an.append(~k[:, :ntop].all(1)); ls.append((torch.exp(lg[a:a + 512] - lse[a:a + 512, None]) * (~k)).sum(1))
    return torch.cat(a1).numpy(), torch.cat(an).numpy(), torch.cat(ls).numpy()


def boot(num, den, grp, n=2000, seed=0):
    """Percent (num.sum / den.sum) with a 95 % interval from resampling whole responses."""
    _, g = np.unique(grp, return_inverse=True); m = g.max() + 1
    e = np.bincount(g, num.astype(float), m); t = np.bincount(g, den.astype(float), m)
    W = np.random.default_rng(seed).multinomial(m, np.ones(m) / m, n)
    lo, hi = np.percentile(100 * (W @ e) / np.maximum(W @ t, 1), [2.5, 97.5])
    return round(float(100 * e.sum() / max(t.sum(), 1)), 3), round(float(lo), 3), round(float(hi), 3)


def evaluate(M, G, keep, H, ref, meta=None):
    """Loss report. meta (optional, from silkhead_states): next_id, is_resp, resp_id -> adds the 'net' loss and 95 % intervals by response.
    gross = exact first choice is not among the candidates.
    net   = the exact first choice is lost AND it is the token the model actually wrote next (a draft that would have been accepted)."""
    l1, ln, ms = per_state(M, G, keep, H, ref); res = dict(n=len(H))
    res.update(first_choice_lost_pct=float(100 * l1.mean()), top20_not_all_kept_pct=float(100 * ln.mean()), mass_lost_pct=float(100 * ms.mean()))
    if meta is not None:
        nk = "ref_id" if "ref_id" in meta else "next_id"; nid = meta[nk][:len(H)]; ok = meta["is_resp"][:len(H)] & (nid >= 0); top1 = ref[0][:, 0].numpy()
        net = l1 & (top1 == nid); g = meta["resp_id"][:len(H)]
        res["n_responses"] = int(len(np.unique(g[ok]))); res["n_positions"] = int(ok.sum())
        res["gross_pct_ci"] = boot(l1[ok], ok[ok], g[ok]); res["net_pct_ci"] = boot(net[ok], ok[ok], g[ok])
        res["mass_lost_pct_ci"] = boot(ms[ok] * 1000, ok[ok] * 1000, g[ok])
        res["draft_right_pct"] = round(100 * float((top1 == nid)[ok].mean()), 2)
    return res


# ------------------------------------------------------------------ build
def build(W, states=None, rank=256, keep=8, bits=4, prior="auto", holdout=0.2, bias_states=20000, seed=0, log=print):
    t0 = time.time(); V, d = W.shape; G = (V + PACKET - 1) // PACKET; Gm, wm = matrix_stats(W)
    info = dict(vocab=V, dim=d, rank=rank, packets=G, keep=keep, candidates=G * keep, bits=bits); H_tr = S = m = None; rng = np.random.default_rng(seed)
    if states is None or len(states) < 2:
        prior_w = 1.0
    else:
        N = len(states); perm = rng.permutation(N); nho = min(int(holdout * N), 3000)
        ho, tr = np.sort(perm[:nho]), np.sort(perm[nho:]); H_tr = np.asarray(states[tr], dtype=np.float16); S, m = covariance(H_tr)
        if prior == "auto" and nho >= 200:
            Hh = np.asarray(states[ho], dtype=np.float32); ref = exact_top(W, Hh); best = None
            for pw in (0.0, 0.02, 0.1, 0.3, 0.6):
                r = evaluate(quantize(*project(W, wm, Gm, S, m, pw, rank), bits), G, keep, Hh, ref)
                log("  prior %.2f: hold-out first choice lost %.2f %%, top-20 incomplete %.2f %%" % (pw, r["first_choice_lost_pct"], r["top20_not_all_kept_pct"]))
                if best is None or r["top20_not_all_kept_pct"] < best[0]: best = (r["top20_not_all_kept_pct"], pw)
            prior_w = best[1]
        else:
            prior_w = float(prior) if prior != "auto" else 0.1
    info.update(prior_weight=prior_w, n_states=0 if H_tr is None else int(len(H_tr)))
    M = quantize(*project(W, wm, Gm, S, m, prior_w, rank), bits)
    if H_tr is not None and bias_states > 0:
        Hb = np.asarray(H_tr[np.sort(rng.choice(len(H_tr), min(bias_states, len(H_tr)), replace=False))], dtype=np.float32)
        M, nm, nt = learn_bias(M, G, keep, Hb, exact_top(W, Hb, k=1)[0][:, 0]); info.update(bias_misses=nm, bias_tokens=nt)
    info.update(build_seconds=round(time.time() - t0, 1), bytes_read_per_step=int(V * rank * bits / 8 + V * 4), bytes_full_matrix_fp16=int(V * d * 2))
    return M, G, info


# ------------------------------------------------------------------ GGUF insertion
def write_gguf(src, dst, M, G):
    """Copy a GGUF and add the three optional tensors read by the SilkHead engine:
    output_coarse.weight (4-bit codes, packed by packet), output_coarse_down.weight (P^T, fp16), output_coarse_scale.weight (scale, bias per row)."""
    import gguf
    codes, scales, bias, P = M["codes"].numpy(), M["scales"].numpy(), M["bias"].numpy(), M["P"].float().numpy()
    V, r = codes.shape; assert r % 64 == 0 and r <= 256, "rank must be a multiple of 64, at most 256"
    q = ((codes[:, 0::2] & 15) | ((codes[:, 1::2] & 15) << 4)).astype(np.int8); nb = q.shape[1]
    t = np.arange(V); row = (t % G) * PACKET + t // G
    full = np.zeros((G * PACKET, nb), np.int8); full[row] = q; sb = np.zeros((G * PACKET, 2), np.float16); sb[row, 0] = scales; sb[row, 1] = bias
    pack = full.reshape(G, PACKET, nb // 16, 16).transpose(0, 2, 1, 3).reshape(G * PACKET, nb).copy()
    R = gguf.GGUFReader(src); arch = R.get_field("general.architecture").contents(); Wr = gguf.GGUFWriter(dst, arch=arch, use_temp_file=False)
    for k, fd in R.fields.items():
        if k == "general.architecture" or k.startswith("GGUF."): continue
        vt = fd.types[0]; Wr.add_key_value(k, fd.contents(), vt, sub_type=fd.types[-1] if vt == gguf.GGUFValueType.ARRAY else None)
    names = [x.name for x in R.tensors]; assert not any(n.startswith("output_coarse") for n in names), "canvas already present"
    for x in R.tensors: Wr.add_tensor_info(x.name, x.data.shape, x.data.dtype, x.data.nbytes, x.tensor_type)
    new = [("output_coarse.weight", pack), ("output_coarse_down.weight", P.T.astype(np.float16).copy()), ("output_coarse_scale.weight", sb)]
    for n, a in new: Wr.add_tensor_info(n, a.shape, a.dtype, a.nbytes)
    Wr.write_header_to_file(); Wr.write_kv_data_to_file(); Wr.write_ti_data_to_file()
    for x in R.tensors: Wr.write_tensor_data(x.data)
    for n, a in new: Wr.write_tensor_data(a)
    Wr.close(); return round(sum(a.nbytes for _, a in new) / 1e6, 1)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("model", nargs="?", help="GGUF file (output.weight, or token_embd.weight if tied)")
    ap.add_argument("--matrix", help=".npy output matrix instead of a GGUF"); ap.add_argument("--tensor", help="tensor name override")
    ap.add_argument("--states", help=".npy of recorded states (N x dim)")
    ap.add_argument("--self-states", type=int, default=0, help="let the model make N states itself (llama.cpp, CPU)")
    ap.add_argument("--prompts", help="text file, one prompt per line (default: the built-in varied set)")
    ap.add_argument("--llama-bin", help="directory holding llama-server")
    ap.add_argument("--eval-states", help=".npy of held-out states for the loss report")
    ap.add_argument("--eval-meta", help=".npz written by silkhead_states (next_id, is_resp, resp_id) for net loss and intervals")
    ap.add_argument("--rank", type=int, default=256); ap.add_argument("--keep", type=int, default=8)
    ap.add_argument("--prior", default="auto", help="'auto' or a weight in [0,1] given to the matrix-only prior")
    ap.add_argument("--write-gguf", help="also write a copy of MODEL with the canvas tensors added")
    ap.add_argument("--out", required=True)
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True); torch.set_num_threads(int(os.environ.get("OMP_NUM_THREADS", "3")))
    W = load_matrix(a.matrix or a.model, a.tensor); states = np.load(a.states, mmap_mode="r") if a.states else None
    if a.self_states:
        import silkhead_states
        states = silkhead_states.make(a.model, a.prompts, a.self_states, a.llama_bin, os.path.join(a.out, "self"))
    M, G, info = build(W, states, a.rank, a.keep, 4, a.prior, log=lambda s: print(s, file=sys.stderr)); rep = dict(info=info)
    if a.eval_states:
        He = np.load(a.eval_states, mmap_mode="r"); meta = dict(np.load(a.eval_meta)) if a.eval_meta else None
        rep["loss"] = evaluate(M, G, a.keep, He, exact_top(W, He), meta)
    np.savez(os.path.join(a.out, "canvas.npz"), **{k: v.numpy() for k, v in M.items()})
    if a.write_gguf: rep["gguf_added_mb"] = write_gguf(a.model, a.write_gguf, M, G)
    json.dump(rep, open(os.path.join(a.out, "report.json"), "w"), indent=1); print(json.dumps(rep, indent=1))


if __name__ == "__main__":
    main()
