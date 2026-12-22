<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Plusieurs demandes à la fois

[English version](../../docs/under-load.md) · [Retour à SilkMTP](../README.md)

**En une phrase.** Quand plusieurs demandes arrivent ensemble, on devine le même nombre de mots pour toutes, et le grand modèle les vérifie d'un seul coup : +30 % de vitesse totale avec 4 demandes.

## Le problème

Deviner devrait aussi aider un serveur occupé. Pourtant, avec quatre demandes, notre moteur allait moins vite avec un assistant (80 mots par seconde au total) que sans (environ 93). Nous avons compté, et trouvé deux causes.

1. **Des devinettes de longueurs différentes découpent le travail.** Pour un modèle comme Qwen4, llama.cpp ne peut regrouper que des demandes qui ont le même nombre de mots à vérifier. Des devinettes de 2, 3, 3 et 1 mots partent en plusieurs voyages au lieu d'un.
2. **Une méthode plus lente au-delà de 8 mots.** Au-delà de 8 mots d'un coup, le moteur change de façon de calculer, ce qui est trop tôt ici.

## L'idée

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/trips-fr-dark.svg"><img src="../../assets/trips-fr-light.svg" alt="Quatre demandes, A à D. Avant, des devinettes de 2, 3, 3, 1 mots partent en trois voyages : 3,06 voyages en moyenne. Maintenant toutes ont la même longueur et partent en un seul : 1,08 en moyenne." width="520"></picture>
</p>

Nous avons compté 3,06 voyages en moyenne avant, et 1,08 maintenant.

C'est comme un ascenseur : quatre personnes qui vont au même étage font un seul voyage.

## Comment ça marche

- **Une longueur commune, de 0 à 3 mots.** Le serveur se chronomètre et choisit la longueur qui écrit le plus de mots par seconde. Zéro est permis : si deviner ne paie pas, il cesse de deviner.
- **Un meilleur moment pour changer de méthode.** Le changement dépend maintenant de la vraie répartition du travail, et non d'un nombre fixe de mots. Vérifier 9 à 16 mots prend 24 à 27 % de temps en moins.

Il faut les deux. Avec le second seul, nous avons mesuré 83,2 tokens par seconde.

## Le gain mesuré

Quatre demandes en même temps, deux passages chacun. Deux passages ne permettent pas de donner une marge d'erreur.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/four-qwen4-fr-dark.svg"><img src="../../assets/four-qwen4-fr-light.svg" alt="Barres, quatre demandes en même temps, tokens par seconde au total, deux passages chacun. Sans assistant : 91,1 et 94,3. Avant : 80,1 et 79,9. Après : 103,1 et 104,6." width="520"></picture>
</p>

| | total, tokens par seconde |
|---|---|
| sans assistant | 91,1 et 94,3 |
| notre moteur avant ces deux changements | 80,1 et 79,9 |
| **notre moteur avec les deux** | **103,1 et 104,6** |

Les +30 % comparent les deux dernières lignes : même assistant, avant et après. Contre l'absence d'assistant, le gain est d'environ 12 %.

Sur les 52 questions publiques, cette fois lecture des longues questions comprise, SilkMTP atteint 80,0 et 79,4 tokens par seconde, contre 73,3 et 72,1 sans assistant : environ 10 % de mieux. Ces valeurs ne se comparent pas à celles du tableau. Les deux bancs datent d'avant les dernières améliorations du [moteur](engine.md). Le MTP d'origine de Qwen4 n'a pas été mesuré avec quatre demandes sur ces questions.

**Limites.** Le changement de méthode modifie légèrement les arrondis. Avec quatre demandes, sur 16 textes en écritures non latines, la vraisemblance du texte a bougé de +0,0064 nat par token [−0,0014 ; +0,0146]. La fourchette contient zéro, mais elle dépasse aussi la limite que nous avions fixée, 0,01 : une légère perte n'y est pas exclue.

## L'activer

`--silk` allume les deux. Il suffit que le serveur accepte plusieurs demandes à la fois :

```sh
llama-server ... --silk -np 4
```

`LLAMA_DRAFT_LOAD=0` coupe la longueur commune, `GGML_VK_MOE_VEC_ROWS=0` le meilleur moment pour changer de méthode.

## Le faire pour un autre modèle ou un autre moteur

1. **Compter les voyages** avec 2 et 4 demandes. S'il y en a plus d'un, chercher ce qui les découpe.
2. Chronométrer chaque taille, de 1 à 16 mots. Une marche brusque trahit un changement de méthode.
3. Imposer une longueur commune, et laisser le serveur la choisir d'après ses propres temps.
4. Comparer à **l'absence d'assistant**, pas seulement à la version d'avant.

Un moteur qui regroupe déjà des devinettes de longueurs différentes n'a pas besoin de la longueur commune.

## D'où vient l'idée

Le meilleur moment pour changer de méthode n'est pas de nous : [llama.cpp #27332](https://github.com/ggml-org/llama.cpp/pull/27332) propose une règle très semblable. [DSpark](https://arxiv.org/abs/2607.05147) (Cheng et al., 2026) adapte déjà la longueur de chaque demande à la charge. Notre point est plus étroit : des longueurs **égales**, parce que le moteur découpe les inégales. Par recherche de mots clés, nous n'avons rien trouvé d'équivalent dans les tickets et demandes de llama.cpp.

---

[← Un assistant qui sait s’arrêter](adaptive-stop.md) · [Accueil](../README.md) · [Un moteur qui gaspille moins →](engine.md)
