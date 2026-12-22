<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Un moteur qui gaspille moins

[English version](../../docs/engine.md) · [Retour à SilkMTP](../README.md)

**En une phrase.** Entre deux devinettes, le moteur refaisait des plans qu'il avait déjà et calculait des choses qu'il jetait ensuite ; il ne le fait plus, et le texte reste le même.

## Le problème

Un tour, devinettes et vérification, dure environ 30 millièmes de seconde. À cette échelle, les petits gaspillages comptent. Nous en avons trouvé trois.

1. **Le même plan, encore et encore.** Avant de calculer, llama.cpp dresse un plan de toutes les opérations. Il devait le refaire chaque fois que le nombre de mots changeait : 4,27 ms, plus que le prix d'une devinette.
2. **Du travail jeté.** Après chaque vérification, l'assistant relit les mots acceptés pour mettre sa mémoire à jour. Il allait jusqu'au bout de son calcul, alors que seule la mémoire servait.
3. **Une liste changée en page entière.** SilkHead choisit 1 944 mots. Le moteur les recopiait dans un tableau de 248 320 cases, presque toutes vides, puis fouillait de nouveau ce tableau.

## L'idée

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/engine-fr-dark.svg"><img src="../../assets/engine-fr-light.svg" alt="Avant : le plan est refait à chaque fois, l’assistant se met à jour par un calcul entier, 248 320 cases sont fouillées. Maintenant : le plan est gardé, seule la mémoire est calculée, 1 944 mots sont lus." width="520"></picture>
</p>

C'est comme un cuisinier qui laisse la recette sur la table, arrête d'éplucher quand il y en a assez, et ne vide pas tout le placard pour trouver le sel.

## Comment ça marche

- **Des plans gardés.** Le moteur garde un plan par nombre de mots et le ressort quand il faut. Changer de longueur ne coûte plus que 0,03 ms.
- **Pas de calcul inutile.** Pendant qu'il se met à jour, l'assistant s'arrête dès que sa mémoire est prête. Le premier morceau de travail part aussi plus tôt vers la carte graphique, pour qu'elle n'attende pas.
- **Une liste courte.** Les 1 944 mots sont lus directement.

## Le gain mesuré

Une demande à la fois :

| | vitesse |
|---|---|
| plans gardés, avec deux petits nettoyages activés en même temps | **+3,1 %** [+2,5 ; +3,6] |
| pas de calcul inutile, et départ plus tôt | **+2,9 %** [+2,7 ; +3,0] |
| liste courte | **+1,0 %** [+0,8 ; +1,1] |
| **les deux dernières ensemble** | **+3,9 %** [+3,7 ; +4,1] |

La première ligne vient d'un banc plus ancien : ne l'ajoutez pas aux autres. Les trois dernières ont été mesurées sur 52 questions, et les 52 textes étaient identiques avec et sans les changements.

**Limites.** Avec quatre demandes, les deux dernières ensemble ont donné +2,0 % [−1,2 ; +4,4] : ce n'est pas établi. La liste courte a été mesurée en même temps qu'un autre petit changement du tri. Nous avons laissé ce dernier de côté, car il ne gagnait rien avec une seule demande.

## L'activer

`--silk` allume tout. Pour couper une seule partie, mettre sa ligne devant la commande :

| Partie | Pour la couper |
|---|---|
| plans gardés | `LLAMA_GRAPH_ARENAS=0` |
| pas de calcul inutile | `LLAMA_MTP_CROP=0` |
| départ plus tôt | `GGML_VK_FIRST_SUBMIT_NODES=0` |
| liste courte de SilkHead | `LLAMA_COARSE_LIST=0` |

## Le faire pour un autre modèle

1. Chronométrer chaque phase d'un tour, pas seulement le total.
2. Changer le nombre de mots d'un tour à l'autre. Si un tour ralentit, quelque chose est refait.
3. Se demander pour chaque résultat : quelqu'un le lit-il ?
4. Après chaque changement, comparer les textes **avec le moteur d'origine**, pas seulement avec le même programme, option coupée.

`LLAMA_MTP_CROP` marche pour Qwen4 et Mistral 5 Nano. Les plans gardés et le départ plus tôt ne dépendent pas du modèle.

## D'où vient l'idée

Les plans gardés sont le portage d'une proposition ouverte de llama.cpp, [#31156](https://github.com/ggml-org/llama.cpp/pull/31156). Nous ne revendiquons aucune nouveauté pour les autres changements : ce sont de petites réparations.

---

[← Plusieurs demandes à la fois](under-load.md) · [Accueil](../README.md) · [Installation →](install.md)
