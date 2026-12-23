<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# bench : refaire soi-même la mesure principale

[English version](../../tools/bench/README.md) · [Retour à SilkMTP](../README.md)

**En une phrase.** Un seul script lance le serveur avec et sans SilkMTP, lui envoie les mêmes 52 questions, et affiche le tableau des [mesures](../docs/benchmarks.md#le-faire-soi-même) avec ses fourchettes à 95 %.

## Ce qu'il faut

- Python 3.8 ou plus. Rien à installer : le script n'utilise que la bibliothèque standard.
- Deux compilations de `llama-server` : le llama.cpp officiel, et [notre branche](../docs/install.md) (voir la page d'installation).
- Le modèle, notre fichier de tête, et, pour la troisième ligne du tableau, le fichier MTP d'origine du modèle.
- Une connexion au réseau la première fois : 28 des 52 questions sont téléchargées à leur source, pas recopiées ici (voir [NOTICE.md](../../tools/bench/NOTICE.md)).
- Du temps : 7 démarrages de serveur de 104 questions chacun. Prévoir environ une heure pour Qwen4.

## Le lancer

```
python3 silkmtp_bench.py \
  --model /chemin/vers/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf \
  --bin-official /chemin/vers/llama.cpp-officiel/build/bin \
  --bin-silk /chemin/vers/llama.cpp-silk/build/bin \
  --head /chemin/vers/Qwen4-35B-A3B-SilkMTP-head.gguf \
  --mtp /chemin/vers/mtp-Qwen4-35B-A3B-Q4_K.gguf \
  --out resultats/
```

Le script est dans le dossier [tools/bench](../../tools/bench/). Arrêtez d'abord tout autre programme qui utilise la carte graphique : une mesure prise à côté d'un autre travail ne veut rien dire.

| Option | À quoi elle sert |
|---|---|
| `--model` | le modèle principal, premier fichier s'il est découpé |
| `--bin-official` | dossier de `llama-server` compilé depuis le llama.cpp officiel |
| `--bin-silk`, `--head` | notre compilation et notre fichier de tête. Les deux ou aucun |
| `--mtp` | le fichier MTP d'origine du modèle. Sans lui, la ligne « avec MTP » disparaît |
| `--out` | dossier des journaux, de toutes les réponses (`answers.jsonl`) et de `table.md` |
| `--ngl` | couches sur la carte graphique, pour le modèle et la tête (999 par défaut) |
| `--ctx` | contexte partagé par les 4 emplacements (65536 par défaut) |
| `--tokens` | réponse la plus longue (192 par défaut) |
| `--questions N` | seulement les N premières questions : un coup d'œil, pas une mesure |
| `--shipped-only` | pas de téléchargement, seulement les 24 questions fournies ici |
| `--extra "..."` | d'autres options de `llama-server`, données à chaque ligne |

## Ce qu'il fait

1. **Six passages, en ordre miroir** : sans MTP, avec MTP, SilkMTP, SilkMTP, avec MTP, sans MTP, après un passage de chauffe jeté. Une lente dérive de la machine (chaleur, autre travail) touche alors chaque ligne de la même façon.
2. **Chaque passage** démarre un serveur, envoie les 52 questions une par une, chacune à température 0 et à température 1 (top-k 20, top-p 0,95, 192 tokens au plus, graine fixe), puis l'arrête. Aucune variable `LLAMA_` ni `GGML_` n'est transmise.
3. **Le tableau** : tokens par seconde (tous les tokens divisés par tout le temps de génération), tokens et millisecondes par cycle, et le gain de chaque ligne sur les autres. Les fourchettes sont à 95 %, tirées 3 000 fois au sort par question entière.
4. **Contrôles** : le script le dit, et le tableau n'est pas à croire, si un journal contient `wrong number of tensors` ou `failed to load`, si un serveur meurt, si une réponse manque, si le journal de SilkMTP n'a pas `silk: recommended settings on`, ou si une ligne avec MTP n'a proposé aucun brouillon. Il montre aussi l'écart entre le premier et le dernier passage de chaque ligne : au-dessus de 1 %, recommencer.

## Lire le résultat

Les chiffres de l'accueil viennent d'une machine AMD Strix Halo avec Vulkan. Sur une autre carte, attendez-vous à d'autres vitesses, et notez ce que vous trouvez : c'est le gain qui compte, et la fourchette dit jusqu'où le croire. Avec le `--ctx` par défaut, la machine doit avoir de la place pour le modèle, la tête et 4 emplacements de 16 000 tokens.

Si un téléchargement échoue ou si une source a changé, le script écarte la question, dit laquelle, et précise que les chiffres ne sont pas ceux de l'accueil.

---

[← silkhead-build](silkhead-build.md) · [Accueil](../README.md) · [Les mesures →](../docs/benchmarks.md)
