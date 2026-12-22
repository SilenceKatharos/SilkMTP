<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Un assistant qui sait s'arrêter

[English version](../../docs/adaptive-stop.md) · [Retour à SilkMTP](../README.md)

**En une phrase.** L'assistant devine plus loin quand la suite est évidente, et s'arrête dès qu'un mot de plus coûterait plus qu'il ne risque de rapporter.

## Le problème

Deviner n'est pas gratuit. Sur notre machine, un mot deviné de plus coûte environ 3,4 ms, pour le produire et le vérifier. Quand le modèle appelle un outil, cinq devinettes de suite sont souvent justes. En prose libre, la troisième est souvent déjà fausse. Une longueur fixe est toujours trop courte pour l'un et trop longue pour l'autre.

## L'idée

**La règle.** Continuer tant que la chance que toutes les devinettes soient justes vaut au moins la vitesse du moment × le coût d'un mot de plus, jusqu'à 5 mots. Puis s'arrêter, et le grand modèle vérifie.

**Un exemple** (chances inventées). À 95 mots par seconde, soit 0,095 par milliseconde, la barre est à 0,095 × 3,4 = **0,32**.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/stop-stairs-fr-dark.svg"><img src="../../assets/stop-stairs-fr-light.svg" alt="Chances inventées que toutes les devinettes soient justes : 0,90 puis 0,72 puis 0,50 puis 0,30. La barre est à 0,32 : continuer 3 fois, puis s’arrêter." width="520"></picture>
</p>

| devinette | chance de celle-ci | chance de toutes jusqu'ici | décision |
|---|---|---|---|
| 1re | 0,90 | 0,90 | continuer |
| 2e | 0,80 | 0,72 | continuer |
| 3e | 0,70 | 0,50 | continuer |
| 4e | 0,60 | 0,30 | sous 0,32 : s'arrêter |

## Comment ça marche

- **Une confiance qui veut dire quelque chose.** Ce que l'assistant croit de lui-même n'est pas une vraie chance de réussite. Une table, construite sur des textes enregistrés, traduit l'un en l'autre.
- **Une barre qui suit la vitesse.** Le serveur observe sa propre vitesse. Plus il va vite, plus la barre est haute : le temps perdu vaut plus cher.
- **Changer de longueur doit être gratuit.** llama.cpp refaisait tout son plan de travail à chaque changement de longueur, ce qui coûtait plus qu'une devinette. La règle ne paie que parce que [notre moteur garde ses plans](engine.md).

Cette règle joue quand une seule demande est en cours. À plusieurs, la [longueur commune](under-load.md) prend le relais.

## Le gain mesuré

**+4,4 % de vitesse** [+1,8 ; +7,2], contre nos longueurs d'avant (2 ou 3 mots selon le texte).

La longueur s'adapte toute seule. Moyennes d'un seul tableau interne, sans marge d'erreur :

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/stop-lengths-fr-dark.svg"><img src="../../assets/stop-lengths-fr-light.svg" alt="Barres, mots devinés à chaque fois, en moyenne : réflexion 2,2 ; prose, conversation 2,3 ; autres langues 2,3 ; code 3,3 ; mathématiques 3,4 ; JSON, structures 3,4 ; appels d’outil 4,5." width="520"></picture>
</p>

| contenu | mots devinés | mots écrits à chaque fois |
|---|---|---|
| réflexion | 2,2 | 2,3 |
| prose, conversation | 2,3 | 2,5 |
| langues autres que l'anglais | 2,3 | 2,3 |
| code | 3,3 | 3,7 |
| mathématiques | 3,4 | 3,8 |
| JSON, structures | 3,4 | 4,1 |
| appels d'outil | 4,5 | 5,2 |

**Limites.** La décision dépend du temps mesuré. La même question peut donc donner deux textes différents, même avec une graine de hasard fixée. À température 0, 52 % des textes étaient identiques à la référence, contre 79 % avec les longueurs d'avant : vérifier plus ou moins de mots d'un coup change légèrement les arrondis, et une quasi-égalité peut basculer. Le moteur d'origine le fait aussi. Les chances du texte ne changent pas.

## L'activer

`--silk` l'allume. La table et le coût d'un mot de plus sont dans le fichier de l'assistant : il n'y a rien d'autre à télécharger.

**Les 3,4 ms ont été mesurées sur notre machine.** Sur une autre, mesurez le coût et donnez votre valeur avec `LLAMA_DRAFT_STOP_COST_MS`. `LLAMA_DRAFT_STOP=0` coupe la règle. La table appartient à un assistant : un autre a besoin de la sienne.

## Le faire pour un autre modèle

1. Sur des textes enregistrés, noter la confiance de l'assistant à chaque devinette, et si elle était juste.
2. Construire la table : pour chaque niveau de confiance et chaque position, le vrai taux de réussite.
3. Mesurer dans le moteur le coût d'un mot de plus, devinette et vérification comprises.
4. **Mesurer ce que coûte un changement de longueur.** S'il n'est pas proche de zéro, supprimer d'abord ce coût.
5. Choisir la longueur maximale, puis comparer à une bonne longueur fixe sur des questions nouvelles.

## D'où vient l'idée

Le sujet est bien étudié. [SpecDec++](https://arxiv.org/abs/2405.19715) montre qu'une règle à barre est la meilleure dans son cadre. [AdaEDL](https://arxiv.org/abs/2410.18351) utilise l'entropie. [HybridSpec](https://arxiv.org/abs/2611.04055) et [EVICT](https://arxiv.org/abs/2605.00342) pèsent la chance de réussite contre un coût mesuré. La nôtre est un membre simple de cette famille.

---

[← Un assistant qui hésite comme le modèle](sampled-drafts.md) · [Accueil](../README.md) · [Plusieurs demandes à la fois →](under-load.md)
