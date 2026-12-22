<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# silkhead-build : construire SilkHead pour un autre modèle

[English version](../../tools/silkhead-build/README.md) · [Retour à SilkMTP](../README.md)

**En une phrase.** Une seule commande construit, pour n'importe quel modèle, le petit tableau dont [SilkHead](../docs/silkhead.md) a besoin, et il fait lire environ 8 fois moins d'octets que le grand.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/builder-fr-dark.svg"><img src="../../assets/builder-fr-light.svg" alt="1. Votre modèle, avec son grand tableau de mots. 2. Il écrit des textes : code, maths, plusieurs langues. 3. Ils donnent un petit tableau, environ 8 fois moins d’octets à lire. 4. Deux résultats : un rapport et un nouveau fichier de modèle." width="520"></picture>
</p>

## Le problème

Pour choisir un mot, un modèle compare ce qu'il a en tête à une ligne d'un grand tableau pour chacun des mots qu'il connaît. Lire tout ce tableau prend du temps, et presque toute cette lecture ne sert à rien.

Le petit tableau fait un premier tri éclair. Il garde les 8 meilleurs mots de chaque paquet de 1024, et seuls ceux-là sont ensuite examinés exactement, avec le vrai tableau. (Pour les spécialistes : un trieur de la matrice de sortie, au rang 256, en 4 bits. « Mot » veut dire token, et « ce que le modèle a en tête » désigne l'état, le vecteur que multiplie la matrice de sortie.)

## Comment s'en servir

```
pip install numpy torch gguf
python silkhead_build.py MODELE.gguf --self-states 30000 --llama-bin /chemin/vers/llama.cpp/bin --write-gguf MODELE-silk.gguf --out build/
```

Elle se lance depuis le dossier [tools/silkhead-build](../../tools/silkhead-build/). Le modèle écrit des textes variés, l'outil relève ce qu'il a en tête pendant ce temps, construit le petit tableau et l'ajoute à une copie du modèle.

### D'où viennent les relevés

Le petit tableau doit coller à ce que le modèle a vraiment en tête. Trois façons de le lui dire :

| Source | Option | À quoi s'attendre |
|---|---|---|
| rien, le grand tableau seul | aucune | perd 13 à 16 % des premiers choix : **à ne pas utiliser seul** |
| le modèle lui-même | `--self-states N` | demande llama.cpp (`llama-server`) ; tourne sur le processeur seulement, la carte graphique est cachée ; environ 13 tokens/s sur 3 cœurs pour un modèle à 2 milliards de paramètres actifs |
| vos propres relevés | `--states S.npy` | le mieux. N lignes × la dimension du modèle, float16 ou float32. Donner les vecteurs que multiplie la matrice de sortie, après la norme finale |

**La variété compte plus que la quantité.** Au-delà d'environ 10 000 relevés, en ajouter apporte peu. Du code, du JSON, des maths, des appels d'outil et plusieurs langues, si.

### Mesurer ce qui est perdu

Donner des relevés venant d'**autres réponses** que celles qui ont servi à construire :

- `--eval-states E.npy` ajoute les pertes au rapport : premiers choix écartés, 20 meilleurs choix pas tous gardés, et part de probabilité perdue.
- `--eval-meta E.meta.npz` ajoute des fourchettes à 95 %, calculées en retirant au sort des réponses entières, et deux façons de compter un premier choix écarté. *Brute* : le premier choix exact n'est pas parmi les candidats. *Nette* : c'est en plus le mot que le modèle a vraiment écrit ensuite.

`silkhead_states.py` fabrique ces deux fichiers à partir des textes de votre choix :

```
python silkhead_states.py gen MODELE.gguf QUESTIONS.txt textes.jsonl --llama-bin /chemin/vers/llama.cpp/bin
python silkhead_states.py embed MODELE.gguf textes.jsonl eval.f16 --llama-bin /chemin/vers/llama.cpp/bin
```

La seconde commande écrit `eval.meta.npz`, et `eval.f16`, qui contient des nombres float16 bruts : les enregistrer en `.npy`, N lignes × la dimension du modèle, avant de les donner à `--eval-states`.

### Toutes les options

| Option | Par défaut | À quoi elle sert |
|---|---|---|
| `MODELE` | | le fichier GGUF. Son tableau est `output.weight`, ou `token_embd.weight` quand les deux sont partagés |
| `--out DOSSIER` | obligatoire | dossier des résultats |
| `--write-gguf FICHIER` | non | écrit aussi une copie du modèle avec le petit tableau dedans |
| `--self-states N` | 0 | le modèle fait lui-même N relevés |
| `--llama-bin DOSSIER` | | dossier qui contient `llama-server` |
| `--prompts FICHIER` | jeu fourni | vos propres questions, une par ligne |
| `--states FICHIER` | | vos propres relevés, `.npy` |
| `--eval-states FICHIER` | | relevés mis de côté, pour mesurer la perte |
| `--eval-meta FICHIER` | | le `.npz` qui les accompagne, pour la perte nette et les fourchettes |
| `--matrix FICHIER` | | le grand tableau en `.npy`, à la place d'un GGUF |
| `--tensor NOM` | | nom du grand tableau, s'il n'est pas le nom habituel |
| `--rank N` | 256 | taille du résumé. Pour écrire un GGUF : un multiple de 64, 256 au plus |
| `--keep N` | 8 | mots gardés dans chaque paquet |
| `--prior X` | auto | poids donné au grand tableau seul, de 0 à 1. `auto` en essaie plusieurs et garde le meilleur |

Le programme utilise 3 fils de processeur. `OMP_NUM_THREADS` change ce nombre.

## Ce qu'on obtient

| Fichier | Ce qu'il contient |
|---|---|
| `build/report.json` | le rapport : tailles, réglages, et les pertes si vous avez donné `--eval-states` |
| `build/canvas.npz` | le petit tableau seul : matrice du résumé (P), codes en 4 bits, échelles, biais |
| `MODELE-silk.gguf` | avec `--write-gguf` : le modèle plus trois tenseurs, `output_coarse.weight`, `output_coarse_down.weight` et `output_coarse_scale.weight` |

## Limites

- **Le moteur doit savoir se servir du petit tableau.** Notre version de llama.cpp le fait pour Qwen4 et Mistral 5 Nano.
- **Vérifier d'abord que cela vaut la peine.** Si le grand tableau est une petite partie de ce que lit l'assistant, il y a peu à gagner.
- **Ne jamais construire à partir du grand tableau seul**, et toujours lire la perte sur des réponses qui n'ont pas servi à construire.

Ce que nous avons mesuré sur plusieurs modèles est sur [la page de SilkHead](../docs/silkhead.md#le-construire-pour-un-autre-modèle).

## Licence

MIT. Trois fichiers : `silkhead_build.py` (petit tableau, rapport, GGUF), `silkhead_states.py` (textes et relevés), `silkhead_prompts.py` (questions fournies, faites à partir de nos propres gabarits).

---

[← Mistral 5 Nano](../models/mistral5.md) · [Accueil](../README.md) · [La tolérance →](../docs/tolerance.md)
