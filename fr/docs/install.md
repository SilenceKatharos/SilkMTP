<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Installer, lancer, vérifier que ça marche

[English version](../../docs/install.md) · [Retour à SilkMTP](../README.md)

*Ces commandes n'ont pas encore été rejouées depuis une copie propre, et la version publiée n'a pas encore fait tourner le vrai modèle sur Strix Halo. Les vitesses de ces pages viennent de notre version de travail.*

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/install-fr-dark.svg"><img src="../../assets/install-fr-light.svg" alt="1. Compiler notre version de llama.cpp. 2. La lancer avec --silk et les deux fichiers : le grand modèle, 32 Go, et notre assistant, 1,36 Go. 3. Vérifier que des devinettes sont acceptées et que SilkHead travaille." width="520"></picture>
</p>

## Ce qu'il faut

- Une machine à puce AMD Strix Halo, avec Vulkan. C'est le seul matériel sur lequel nous avons mesuré des vitesses.
- Environ 33 Go de disque et de mémoire pour les deux fichiers de modèle, plus la mémoire de la conversation.
- Les outils habituels pour compiler llama.cpp avec Vulkan : un compilateur C++, CMake, les en-têtes Vulkan et `glslc`.

| Fichier | Taille | Ce que c'est |
|---|---|---|
| `CIBLE.gguf` : Qwen4-35B-A3B, `UD-IQ4_XS` | 32 Go, en deux parties | le grand modèle, public et non modifié |
| `TETE.gguf` : notre assistant | 1,36 Go | entraîné, en 4 bits, avec SilkHead et la table d'arrêt dedans |

Les liens et les sommes de contrôle seront listés ici à la publication.

## 1. Compiler

Depuis le dossier de notre version de llama.cpp :

```sh
cmake -B build -DGGML_VULKAN=ON -DCMAKE_BUILD_TYPE=Release
cmake --build build -j 8
```

Chez nous, cela a pris 5 min 45 s. La compilation télécharge aussi la page web de llama.cpp depuis Hugging Face.

## 2. Lancer

**Un seul interrupteur allume tout : `--silk`.**

```sh
build/bin/llama-server -m CIBLE.gguf -md TETE.gguf --silk -ngl 999 -ngld 999
```

Pour servir plusieurs demandes en même temps, ajouter `-np 4`. `CIBLE.gguf` est la première des deux parties ; la seconde devrait être trouvée toute seule. Sans `--silk`, vous avez le llama.cpp ordinaire.

Au démarrage, le serveur doit dire (si vous réglez quelque chose vous-même, la première ligne le cite aussi) :

```
silk: recommended settings on
draft stop on the cumulative chance: on, cost 3.40 ms
coarse output of the head: on, K = 1944
```

## 3. Vérifier

```sh
curl -s http://localhost:8080/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Explique comment marche une écluse."}],"max_tokens":300}' \
  | jq .timings
```

| Champ | Ce qu'on doit voir |
|---|---|
| `draft_n_accepted` | plus de 0 : des devinettes sont acceptées |
| `coarse_steps` | plus de 0 : SilkHead travaille |
| `predicted_per_second` | votre vitesse |

| Si... | Regarder... |
|---|---|
| `draft_n_accepted` vaut 0 ou manque | `--silk` et le chemin donné à `-md` |
| `coarse_steps` manque | `--silk`, et que le fichier donné à `-md` est bien le nôtre : sans le tableau de SilkHead, tout le dictionnaire est utilisé |
| l'assistant devine toujours 5 mots | les messages de démarrage : `draft stop is off: the draft head has no draft_stop.table` veut dire que ce n'est pas le bon fichier. Le serveur continue sans la table |

## 4. Régler pour votre machine

Les 3,4 ms sont le coût d'un mot deviné de plus **sur notre machine**. Il est écrit dans le fichier de l'assistant. Mesurez-le sur la vôtre et donnez votre valeur :

```sh
LLAMA_DRAFT_STOP_COST_MS=4.1 build/bin/llama-server ... --silk
```

(4,1 n'est qu'un exemple.) Voir [savoir s'arrêter](adaptive-stop.md).

Pour savoir ce que SilkMTP **vous** apporte, comparez sur vos propres questions, dans la même séance, plusieurs fois, en alternant les deux réglages.

## 5. Couper une partie, ou la régler

`--silk` ne remplace jamais ce que vous réglez vous-même. Pour couper seulement SilkHead :

```sh
LLAMA_COARSE=0 build/bin/llama-server ... --silk
```

De même pour les options : `--spec-draft-n-max 3` limite l'assistant à 3 mots. `LLAMA_ARG_SILK=1` fait la même chose que `--silk`.

| Réglage | Sans `--silk` | Avec `--silk` | À quoi il sert |
|---|---|---|---|
| `LLAMA_COARSE` | 0 | 1 | [SilkHead](silkhead.md) |
| `LLAMA_COARSE_LIST` | 0 | 1 | la liste courte de SilkHead ([moteur](engine.md)) |
| `LLAMA_COARSE_K` | 1944 | 1944 | nombre de candidats |
| `LLAMA_COARSE_MAX_MISSES` | 16 | 16 | ratés sur 64 avant de revenir au dictionnaire complet |
| `LLAMA_COARSE_COOLDOWN` | 128 | 128 | pendant combien de mots il y reste |
| `LLAMA_DRAFT_STOP` | 0 | 1 | [savoir s'arrêter](adaptive-stop.md) |
| `LLAMA_DRAFT_STOP_TABLE` | aucune | celle du fichier de l'assistant | table d'arrêt ; donner un fichier pour la remplacer |
| `LLAMA_DRAFT_STOP_COST_MS` | 3.87 | celui du fichier de l'assistant (3.4) | coût d'un mot de plus, en ms |
| `LLAMA_DRAFT_LOAD` | 0 | 1 | [longueur commune](under-load.md) à plusieurs demandes |
| `LLAMA_DRAFT_LOAD_MIN` | 2 | 2 | à partir de combien de demandes |
| `LLAMA_SLOTS_ADJACENT` | 0 | 1 | range les demandes côte à côte |
| `GGML_VK_MOE_VEC_ROWS` | 0 | 0.5 | [meilleur moment](under-load.md) pour changer de méthode |
| `LLAMA_GRAPH_ARENAS` | 0 | 1 | [plans gardés](engine.md) |
| `LLAMA_LOGITS_TOP` | 0 | 1 | choix rapide des meilleurs mots |
| `LLAMA_MTP_CROP` | 0 | 1 | [pas de calcul inutile](engine.md) |
| `GGML_VK_FIRST_SUBMIT_NODES` | 0 | 12 | départ plus tôt de la carte graphique |
| `LLAMA_SPEC_FIXES` | 0 | 1 | [corrections](sampled-drafts.md) de la vérification |
| `--spec-tolerance` | 0 | 0 | [tolérance](tolerance.md) ; change le texte |

`--silk` pose aussi `--spec-type draft-mtp`, `--spec-draft-n-max 5` et `--spec-draft-sampling probabilistic`. Il n'allume jamais la tolérance.

Pour revenir à l'assistant d'origine, donner le fichier de Qwen à `-md`.

---

[← Un moteur qui gaspille moins](engine.md) · [Accueil](../README.md) · [Qwen4 →](../models/qwen4.md)
