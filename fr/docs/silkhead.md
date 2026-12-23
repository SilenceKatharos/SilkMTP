<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# SilkHead : un filet léger sur tout le dictionnaire

[English version](../../docs/silkhead.md) · [Retour à SilkMTP](../README.md)

**En une phrase.** Pour deviner un mot, l'assistant trie très vite les 248 320 mots qu'il connaît, puis n'examine de près que les 1 944 meilleurs : sur Qwen4, il écrit 6 % plus vite [+3,4 ; +8,4] et ne perd que 0,10 point de justesse.

> **Il marche aussi sur un autre modèle : +16,0 % de vitesse [+15,7 ; +16,2] sur Mistral 5 Nano, avec SilkHead seul.** Un autre fabricant, un autre assistant, et un petit tableau construit avec notre [outil public](../tools/silkhead-build.md). La référence est le meilleur réglage du MTP officiel. À température 0, les textes étaient identiques, 21 sur 21. [Détails](#sur-un-autre-modèle--mistral-5-nano)

*Le nom vient de la soie d'une toile d'araignée : un filet léger jeté sur tout, qui ne retient que ce qui compte. En français, nous l'appelons aussi « la toile ».*

## Le problème

L'assistant est la petite couche qui devine les prochains mots. Pour en choisir un, il compare ce qu'il a en tête, une liste de 2 048 nombres, à une ligne d'un grand tableau pour **chacun** des mots qu'il connaît. Ce tableau pèse 286 Mo, et il est relu à chaque devinette.

Sur une machine où le processeur et la carte graphique partagent la même mémoire, c'est la lecture qui prend du temps. Et presque toute cette lecture ne sert à rien : seule une poignée de mots avait une chance.

*(Nous disons « mot » pour faire simple. Le modèle travaille en réalité avec des tokens : des mots ou des morceaux de mots.)*

## L'idée

Chercher un livre en allant d'abord au bon rayon, puis regarder les titres.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/silkhead-sort-fr-dark.svg"><img src="../../assets/silkhead-sort-fr-light.svg" alt="1. Tri éclair des 248 320 mots : 32 Mo lus. 2. Examen de près des 1 944 candidats restants : 2 Mo lus. 3. Un mot deviné : après Le chat dort sur le, canapé." width="520"></picture>
</p>

Le tri éclair travaille sur un résumé : 256 nombres au lieu de 2 048. Il lit 32 Mo, et l'examen de près 2 Mo. Le grand modèle vérifie ensuite la devinette avec tout son dictionnaire.

**Un exemple** (inventé). Le texte dit « Le chat dort sur le ». Le tri éclair voit tout de suite que *photosynthèse* n'a aucune chance, et que *canapé*, *lit* et *tapis* en ont une. Il n'a pas besoin de savoir lequel des trois est le meilleur. Il doit seulement les garder parmi environ 2 000. L'examen de près décide.

**Et si le bon mot est écarté ?** La devinette échoue, et le grand modèle écrit son propre mot, comme après toute devinette fausse. SilkHead n'interdit jamais un mot et ne change pas les chances du texte. Il ne peut coûter qu'un peu de temps.

## Comment ça marche

- **Un résumé calculé, pas entraîné.** Le petit tableau se calcule directement à partir du grand et de ce que cet assistant a vraiment en tête quand il travaille, relevé sur quelques dizaines à quelques centaines de réponses. Il n'y a aucun entraînement. (Pour les spécialistes : une décomposition en valeurs singulières pondérée par la covariance des états finaux de la tête, au rang 256, en 4 bits.)
- **Toutes les écritures comptent.** Dans une moyenne simple, les écritures rares ne pèsent presque rien et se font écraser. Nous leur donnons une part fixe. [Mesuré plus bas](#pourquoi-léquilibre-compte).
- **Fait pour une carte graphique.** Le dictionnaire est distribué en 243 paquets de 1 024 mots au plus, et chaque paquet garde ses 8 meilleurs : 243 × 8 = 1 944.
- **Un filet de sécurité.** Si plus de 16 des 64 derniers mots vérifiés étaient hors des candidats, l'assistant revient à son dictionnaire complet pendant 128 mots. Il n'y a ni liste fixe de mots, ni détection de langue.

## Le gain mesuré

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/silkhead-read-fr-dark.svg"><img src="../../assets/silkhead-read-fr-light.svg" alt="Barres, lecture dans le tableau des mots à chaque devinette. Qwen4-35B-A3B : 286 Mo avec le dictionnaire complet, 34,5 Mo avec SilkHead. Mistral 5 Nano : 856 Mo avec le dictionnaire complet, environ 35 Mo avec SilkHead." width="520"></picture>
</p>

### Sur Qwen4

| | dictionnaire complet | SilkHead |
|---|---|---|
| mots examinés de près par devinette | 248 320 | 1 944 (128 fois moins) |
| lecture par devinette (calculé) | 286 Mo | 34,5 Mo (environ 8 fois moins) |
| temps pour choisir, essai isolé | 1,82 ms | 0,49 ms |

Dans le moteur, une demande à la fois, contre le dictionnaire complet :

- **+6,0 % de vitesse [+3,4 ; +8,4]** quand l'assistant propose son premier choix ;
- **+6,5 % [+4,8 ; +8,4]** quand il [tire au sort](sampled-drafts.md).

Ces deux vitesses ont été mesurées avec la version précédente du tri. La version finale lit exactement autant et écarte moins de bons mots.

### Sur un autre modèle : Mistral 5 Nano

SilkHead a été conçu sur Qwen4. Nous l'avons ensuite construit pour l'assistant de Mistral, sans l'entraîner, et sans rien changer d'autre. Une demande à la fois, 64 questions, dans une séance à part (d'autres questions que sur la [page de Mistral](../models/mistral5.md) : ces vitesses ne se comparent pas à celles de cette page) :

| | MTP officiel, meilleur réglage | avec SilkHead seul |
|---|---|---|
| vitesse | 43,1 tokens/s | **50,0 tokens/s : +16,0 % [+15,7 ; +16,2]** |
| un tour de devinettes et sa vérification | 48,4 ms | 41,6 ms |
| lecture par devinette dans le tableau du dictionnaire | 856 Mo | environ 35 Mo |

Les devinettes étaient les mêmes, et autant ont été acceptées : c'est du temps gagné pur. Le gain est plus grand que sur Qwen4 parce que ce tableau est bien plus lourd. Avec les autres parties de SilkMTP, sur les questions et dans la séance de la [page de Mistral](../models/mistral5.md), le gain contre le meilleur MTP officiel atteint +22,9 %.

**Limites.** Sur Qwen4, avec quatre demandes en même temps, un passage unique n'a montré aucun effet mesurable. Le hindi et le coréen, que le tri n'a jamais vus pendant sa construction, perdent environ 2 points.

## Face aux autres méthodes

Même assistant, mêmes textes enregistrés (177 446 positions, 521 réponses, lus une fois). La perte est la part des bonnes premières devinettes que le tri écarte, en points. **Plus c'est bas, mieux c'est.**

| Méthode | Lu par devinette | Perte |
|---|---|---|
| **SilkHead** | **34,5 Mo** | **0,10 [0,08 ; 0,13]** |
| groupes de mots, d'après DynaSpec, simplifié | 33 à 42 Mo | 2,8 à 2,2 |
| tri en deux temps appris par entraînement, d'après SpecVocab, **beaucoup trop peu entraîné** | 26 Mo | 2,7 |
| liste fixe de mots fréquents, d'après VocabTrim et FR-Spec | 38 Mo | 4,6 à 7,9 |
| tri construit à partir du grand tableau seul | 34,5 Mo | 7,2 |
| tableau seul + liste fixe de 32 768 mots, d'après llama.cpp #30380 | 121 Mo | 0,25 [0,21 ; 0,30] |
| la même, avec une liste de mots fréquents choisie par nous | 104 à 121 Mo | 0,14 à 0,03 |

**Comment lire ce tableau.**

- **Nous avons refait les autres méthodes nous-mêmes.** Ce ne sont ni les programmes de leurs auteurs, ni leurs chiffres.
- **Il montre de la justesse, pas de la vitesse.** Rien n'a été chronométré ici, et moins de mégaoctets ne veut pas toujours dire moins de millisecondes.
- **Nous n'affirmons pas battre SpecVocab.** Notre copie a eu quelques milliers de pas d'entraînement, contre 800 000 dans l'article. Ce que nous pouvons dire : SilkHead y arrive sans aucun entraînement.
- **En lisant environ trois fois plus, une liste fixe plus un tri fait aussi bien que SilkHead, ou mieux.**
- Seul le premier mot deviné a été mesuré, sans hindi ni coréen.

### Pourquoi l'équilibre compte

Le même tri, avec et sans la part gardée pour les écritures rares. Bonnes devinettes perdues, en points :

| écriture | sans la part | avec |
|---|---|---|
| latine | 0,11 | 0,12 |
| cyrillique | 4,78 | **0,90** |
| kana japonais (5 réponses seulement) | 14,66 | **1,31** |

Les écritures rares gagnent beaucoup, et l'écriture latine ne perd rien qui compte. Sur tous les textes, se passer de cette part coûte 0,10 point de plus [0,04 ; 0,16]. Mesuré avec la version précédente du tri.

## L'activer

`--silk` l'allume, avec tout le reste. Le fichier de l'assistant que nous fournissons contient déjà le petit tableau. Pour couper seulement SilkHead :

```sh
LLAMA_COARSE=0 llama-server ... --silk
```

Dans chaque réponse, `timings.coarse_steps` compte les devinettes faites avec SilkHead. Le nombre de candidats et le filet de sécurité se règlent : voir l'[installation](install.md#couper-une-partie-ou-la-régler).

## Le construire pour un autre modèle

Une seule commande fait tout, y compris les textes dont elle a besoin :

```sh
pip install numpy torch gguf
python tools/silkhead-build/silkhead_build.py MODELE.gguf --self-states 30000 \
  --llama-bin /chemin/vers/llama.cpp/bin --write-gguf MODELE-silk.gguf --out build/
```

Ce que nous avons essayé :

| Famille | Résultat | Vitesse |
|---|---|---|
| Qwen4-35B-A3B | 0,10 point perdu | mesurée : +6,0 % |
| Mistral 5 Nano | 0,01 point perdu [0,00 ; 0,03], sur 24 réponses ; lit 35 Mo au lieu de 856 | **mesurée : +16,0 %** |
| Gemma 4 E2B | premier choix écarté 0,47 % du temps [0,36 ; 0,61] avec les questions fournies, 0,24 % avec les nôtres | pas mesurée |
| LFM2.5 1.2B | construit de bout en bout en 2 minutes au processeur ; perte non mesurée | pas mesurée |

Ces pertes ne sont pas toutes comptées de la même façon : ne classez pas les modèles avec.

Ce que nous avons appris :

1. **Vérifier d'abord que cela vaut la peine.** Si le grand tableau est une petite partie de ce que lit l'assistant, il y a peu à gagner.
2. **La variété compte plus que la quantité.** Au-delà d'environ 10 000 positions enregistrées, soit quelques dizaines de réponses, davantage de texte n'apporte rien de net. Du code, du JSON, des maths et plusieurs langues, si.
3. **Ne jamais utiliser le grand tableau seul.** Sans textes enregistrés, le tri écarte 13 à 16 % des premiers choix.
4. **Utiliser des textes écrits par le modèle lui-même**, et lire la perte langue par langue, jamais en une seule moyenne.

Le moteur doit encore savoir se servir du petit tableau. Notre version de llama.cpp le fait pour Qwen4 et Mistral 5 Nano. Détails : [silkhead-build](../tools/silkhead-build.md).

## D'où vient l'idée

- **[SVD-Softmax](https://papers.nips.cc/paper_files/paper/2017/hash/4e2a6330465c8ffcaa696a5a16639176-Abstract.html)** (Shim et al., 2017) se servait déjà d'une petite approximation du tableau de sortie pour trouver les mots les plus probables.
- **[SpecVocab](https://arxiv.org/abs/2602.13836)** (Williams et al., 2026) a apporté le tri en deux temps aux assistants qui devinent à l'avance. Son tri est entraîné. Nous n'avons rien repris de son code.
- **[llama.cpp #30380](https://github.com/ggml-org/llama.cpp/pull/30380)** et **[vLLM #67220](https://github.com/vllm-project/vllm/issues/67220)** construisent le leur à partir du tableau seul, et ajoutent une liste fixe de 32 768 mots.
- **[FR-Spec](https://arxiv.org/abs/2502.14856)** et **[VocabTrim](https://arxiv.org/abs/2506.22694)** gardent une liste fixe. **[DynaSpec](https://arxiv.org/abs/2510.13847)** et **[CSV-Decode](https://arxiv.org/abs/2511.21702)** travaillent par groupes de mots. **[SlimSpec](https://arxiv.org/abs/2605.10453)** réduit le tableau lui-même.

À notre connaissance, ce qui est propre à SilkHead est la combinaison : aucune liste fixe, un tri ajusté à ce que l'assistant a vraiment en tête, équilibré entre écritures, et le retour au dictionnaire complet. Nous avons cherché par mots clés ; la recherche n'est pas exhaustive.

---

[Accueil](../README.md) · [Un assistant mieux formé →](retrained-head.md)
