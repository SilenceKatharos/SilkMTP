<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Un assistant mieux formé : deviner ce que dirait le grand modèle

[English version](../../docs/retrained-head.md) · [Retour à SilkMTP](../README.md)

**En une phrase.** Nous avons entraîné l'assistant à imiter le grand modèle, et sa première devinette est juste 82,4 % du temps au lieu de 79,9 %.

## Le problème

Une devinette ne sert que si le grand modèle aurait écrit la même chose. L'assistant n'a donc pas à *bien* écrire. Il doit prédire *ce* modèle-là, avec ses habitudes et ses tournures préférées.

**Un exemple** (inventé). Après « Afin de mieux », beaucoup de mots sont corrects. Si le grand modèle continue presque toujours par « comprendre », un assistant qui propose « saisir » a perdu, même si « saisir » est du très bon français.

## L'idée

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/retrained-steps-fr-dark.svg"><img src="../../assets/retrained-steps-fr-light.svg" alt="Exemple inventé. 1. Le grand modèle répond : Afin de mieux comprendre. 2. On note ses 32 meilleurs choix à chaque mot : comprendre loin devant saisir. 3. L’assistant, qui disait saisir, apprend à dire comprendre. Même taille, même coût." width="520"></picture>
</p>

## Comment ça marche

- **Les leçons.** Le grand modèle a répondu à des questions de prose, code, mathématiques, traduction, outils et raisonnement : 5 114 réponses. D'autres réponses ont été mises de côté pour vérifier le résultat, entières, avec une recherche automatique des questions communes.
- **Une correction légère.** Nous ne refaisons pas l'assistant. Nous ajustons environ 2,7 millions de ses nombres, puis la correction est fondue dedans. Il n'est ni plus gros, ni plus lent. (Pour les spécialistes : un LoRA sur la projection de jonction, l'attention, l'expert partagé et les matrices de mélange ; les 256 experts et le tableau de sortie ne bougent pas.)
- **Ce qu'il vise.** La moitié de l'effort va au premier choix du grand modèle, l'autre moitié à la forme de ses 32 meilleurs choix. Les endroits où le grand modèle est sûr comptent plus que ceux où il hésite.
- **Le matériel.** Une carte graphique grand public de 8 Go.

## Le gain mesuré

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/retrained-score-fr-dark.svg"><img src="../../assets/retrained-score-fr-light.svg" alt="Première devinette juste, sur les 501 réponses du test : 79,9 % pour l’assistant d’origine, 82,4 % une fois mieux formé, +2,48 points." width="520"></picture>
</p>

À quelle fréquence la première devinette est le premier choix du grand modèle :

| | assistant d'origine | mieux formé | écart |
|---|---|---|---|
| validation (397 réponses) | 79,24 % | 81,97 % | +2,73 points [+2,52 ; +2,94] |
| test (501 réponses, lu une fois) | 79,90 % | 82,38 % | +2,48 points |
| jeu extérieur (730 réponses, lu une fois) | 78,32 % | 81,60 % | +3,28 points |

Ces chiffres viennent de textes enregistrés, pas du moteur. Dans le moteur, une version antérieure de cet assistant, formée sur des textes moins variés, a donné +5,0 % de vitesse [+3,6 ; +6,7] quand elle était le seul changement. La version finale n'a pas été chronométrée seule.

**Limites.** Cela dépend de la langue : 84,7 % en anglais, 80,3 % en chinois, 75,5 % en français, 66,5 % en néerlandais, avec seulement 6 à 47 réponses par langue. Les leçons étaient surtout en anglais et en français, et nous avons écrit une partie des questions nous-mêmes.

## L'activer

Donner notre fichier au serveur avec `-md` :

```sh
llama-server -m CIBLE.gguf -md TETE.gguf --silk ...
```

Le fichier du grand modèle n'est pas touché. Pour revenir en arrière, donner l'assistant d'origine à la place.

## Le faire pour un autre modèle

1. Réunir des questions qui ressemblent à l'usage réel, dans toutes les langues utiles.
2. Laisser répondre le grand modèle. Relever ce qu'il avait en tête et ses meilleurs choix, avec leurs chances.
3. Partager par **réponses entières**, jamais mot par mot, et chercher les questions communes entre les parts.
4. Entraîner une correction légère de l'assistant officiel.
5. Choisir les réglages sur la part de validation. Lire la part de test une seule fois.
6. Fondre la correction, puis [arrondir à 4 bits](guided-4bit.md).
7. Refaire la [table d'arrêt](adaptive-stop.md) et [SilkHead](silkhead.md), puis mesurer de nouveau.

Un assistant appartient à un modèle. Celui-ci ne marche qu'avec Qwen4-35B-A3B.

## D'où vient l'idée

[FastMTP](https://arxiv.org/abs/2509.18362) (Cai et al., 2025) entraîne un assistant partagé sur des textes écrits par le modèle. [MTP-D](https://arxiv.org/abs/2603.23911) (Zhao et al., 2026) transmet le savoir de la tête principale aux têtes MTP. Nous suivons cette lignée et ne revendiquons pas l'idée. La correction légère est [LoRA](https://arxiv.org/abs/2106.09685) (Hu et al., 2021). La prédiction multi-tokens elle-même vient de [Gloeckle et al., 2024](https://arxiv.org/abs/2404.19737), et [DeepSeek-V3](https://arxiv.org/abs/2412.19437) l'a répandue.

---

[← SilkHead](silkhead.md) · [Accueil](../README.md) · [Un assistant plus léger →](guided-4bit.md)
