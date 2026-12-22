<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Un assistant qui hésite comme le modèle

[English version](../../docs/sampled-drafts.md) · [Retour à SilkMTP](../README.md)

**En une phrase.** Quand le grand modèle tire ses mots au sort, l'assistant fait pareil, et la vérification garantit que le texte garde les mêmes chances qu'avant.

## Le problème

Quand plusieurs mots conviennent, le grand modèle ne prend pas toujours son préféré : il en tire un au sort. (C'est ce que règle la *température*.) Si l'assistant propose toujours son propre préféré, il perd chaque fois que le tirage tombe ailleurs, même quand les deux sont parfaitement d'accord sur les chances.

**Un exemple.** Les deux donnent 60 % à « grand » et 40 % à « vaste ».

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/draws-fr-dark.svg"><img src="../../assets/draws-fr-light.svg" alt="Cas idéal, accord parfait. Le grand modèle tire grand 60 % du temps et vaste 40 %. Un assistant qui dit toujours grand est accepté 60 % du temps. Un assistant qui tire au sort pareil est accepté 100 % du temps." width="520"></picture>
</p>

| l'assistant... | accepté |
|---|---|
| propose toujours « grand » | 60 % du temps |
| tire au sort comme le grand modèle, avec la règle ci-dessous | 100 % du temps |

Un vrai assistant n'est jamais parfaitement d'accord : le gain réel est bien plus petit que dans ce tableau.

## L'idée

**La règle.** L'assistant tire un mot ; il lui donnait la chance q. Le grand modèle lui donne la chance p, et l'accepte avec la chance **min(1, p/q)**. Accepté, le mot est gardé et on vérifie le suivant. Refusé, un nouveau mot est tiré dans ce qui reste de p.

## Comment ça marche

Si le grand modèle aime le mot au moins autant que l'assistant, il est toujours accepté. S'il l'aime moins, il est accepté en proportion. Après un refus, le nouveau tirage retire exactement l'excès apporté par l'assistant. Sur beaucoup de tirages, le texte suit **exactement** les chances du grand modèle. C'est un théorème, pas une approximation.

Nous avons aussi contrôlé le programme. Sur un petit modèle dont les chances exactes sont connues, nous n'avons trouvé aucun biais sur 84 000 à 88 000 mots par passage, avec une demande comme avec quatre. Le seuil d'alerte était fixé d'avance.

## Le gain mesuré

| banc | vitesse, contre un assistant qui propose son préféré |
|---|---|
| premier | +1,6 % [+0,1 ; +3,0] |
| second | +1,8 % [−0,3 ; +3,8] |

Le gain est petit. Le premier banc exclut zéro, le second non. À température 0, où rien n'est tiré au sort, il n'y a rien à attendre.

## L'activer

`--silk` l'allume. Pour que l'assistant propose toujours son préféré, le temps d'une demande, ajouter `"spec_draft_sampling": 0` à cette demande.

`--silk` allume aussi trois petites corrections de la vérification (`LLAMA_SPEC_FIXES`), par précaution. Dans certains cas, qui ne concernent pas le réglage utilisé ici, llama.cpp pouvait réutiliser les mêmes tirages après un refus, et le texte en était faussé.

## L'utiliser avec un autre modèle

Il n'y a rien à entraîner : ce mode existe déjà dans llama.cpp. Pour le contrôler chez vous, prenez un petit modèle dont vous pouvez calculer les chances exactes, écrivez beaucoup de mots et comparez les comptes.

## D'où vient l'idée

La règle exacte vient des deux articles fondateurs du domaine : [Leviathan et al., 2022](https://arxiv.org/abs/2211.17192) et [Chen et al., 2023](https://arxiv.org/abs/2302.01318). Le mode fait partie de llama.cpp. Nous l'utilisons, le contrôlons et le mesurons. Pour les tirages réutilisés, quelqu'un d'autre avait déjà proposé une correction : [#33379](https://github.com/ggml-org/llama.cpp/pull/33379).

---

[← Un assistant plus léger](guided-4bit.md) · [Accueil](../README.md) · [Un assistant qui sait s’arrêter →](adaptive-stop.md)
