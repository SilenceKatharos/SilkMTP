<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# La tolérance : garder un mot « prévu dans l'hésitation »

[English version](../../docs/tolerance.md) · [Retour à SilkMTP](../README.md)

> **Cette option change le texte, et elle est coupée par défaut.** Tout le reste de SilkMTP laisse les chances du texte inchangées.

**En une phrase.** Quand la vérification exacte refuse un mot deviné, cette option le garde quand même si le grand modèle l'envisageait sérieusement : +3,6 % de vitesse, sans perte constatée dans l’ensemble sur 3 361 questions ; le français est moins sûr.

## Le problème

La vérification exacte est stricte. Quand le grand modèle hésite entre plusieurs bons mots, une devinette tout à fait acceptable peut être refusée, et les devinettes suivantes sont jetées avec elle.

## L'idée

Garder le mot refusé si le grand modèle lui donnait au moins **un tiers** de la chance de son propre premier choix.

**Un exemple** (inventé). L'assistant a proposé « vaste », et la vérification exacte l'a refusé.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/tolerance-fr-dark.svg"><img src="../../assets/tolerance-fr-light.svg" alt="Exemple inventé. Chance donnée par le grand modèle : grand, son premier choix, 45 % ; vaste 30 % ; violet 2 %. La ligne est à un tiers du premier choix, 15 % : vaste est gardé, violet est refusé." width="520"></picture>
</p>

| l'avis du grand modèle | chance | un tiers du premier choix | décision |
|---|---|---|---|
| « grand » (premier choix) | 45 % | 15 % | |
| « vaste » | 30 % | au-dessus de 15 % | gardé |
| « violet » | 2 % | sous 15 % | refusé |

Sinon, ou si le texte est à un endroit sensible (liste ci-dessous), le grand modèle écrit son propre mot.

## Comment ça marche

La vérification exacte décide toujours d'abord. L'option ne peut que rattraper un refus. Elle ne joue jamais :

- dans un appel d'outil ;
- dans un JSON qui doit suivre une forme donnée ;
- quand le texte pourrait être sur le point de finir, ou qu'une autre marque spéciale est probable.

## Ce que nous avons mesuré

3 521 cas, chacun passé avec et sans l'option, à température 1. La règle pour juger a été écrite avant les chiffres.

| | sans | avec | écart |
|---|---|---|---|
| **réponses justes** (3 361 questions) | 88,4 % | 88,6 % | **+0,21 point [−0,62 ; +1,06]** |
| **vitesse de chaque demande**, 3 à la fois | 51,1 | 52,9 | **+3,6 % [+3,2 ; +4,0]** |
| longueur des réponses | 317 tokens | 315 tokens | −0,5 % [−2,5 ; +1,4] |
| réponses qui ne finissent jamais | 1,4 % | 1,6 % | +0,18 point [−0,1 ; +0,5] |

Environ 2,6 mots sur 100 sont gardés grâce à l'option. L'épreuve est passée : nous demandions une perte de 2 points au plus au bas de la fourchette, et aucun type de question nettement en baisse de plus de 5 points.

**Le français est à surveiller.** C'est le résultat le plus faible de tous : −1,7 point [−3,7 ; +0,3] sur 409 cas, dont −3,0 points [−6,7 ; 0,0] sur 200 questions de maths en français. Les fourchettes atteignent zéro : une perte n'est pas établie, mais elle n'est pas exclue non plus.

**Limites.** Cela compare notre moteur avec et sans l'option, pas avec le moteur d'origine. La vitesse avec une seule demande n'a pas été mesurée.

## L'activer

Demande par demande, avec un seul champ :

```json
{ "messages": [...], "temperature": 1, "spec_tolerance": 0.333 }
```

`0` est la valeur par défaut et veut dire exact. Le champ n'a aucun effet à température 0.

À laisser coupée quand chaque mot compte : citations, résultats de référence, comparaisons entre modèles. Nous conseillons aussi de la laisser coupée en français tant que nous n'en savons pas plus.

## L'utiliser avec un autre modèle

Il n'y a rien à entraîner, mais l'effet sur les réponses dépend de chaque modèle. Avant de l'utiliser :

1. choisir des questions dont la réponse se vérifie automatiquement ;
2. écrire la perte acceptable **avant** de regarder ;
3. comparer avec et sans, sur les mêmes questions, et lire chaque langue et chaque tâche séparément.

## D'où vient l'idée

D'autres assouplissent la vérification exacte de façons différentes : les [cascades spéculatives](https://arxiv.org/abs/2405.19261) (Narasimhan et al., 2024) et [Judge Decoding](https://arxiv.org/abs/2501.19309) (Bachmann et al., 2025).

---

[← Construire SilkHead pour un autre modèle](../tools/silkhead-build.md) · [Accueil](../README.md) · [Les mesures →](benchmarks.md)
