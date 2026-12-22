<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Les mesures : chaque chiffre, comment il a été obtenu, et ses limites

[English version](../../docs/benchmarks.md) · [Retour à SilkMTP](../README.md)

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/results-fr-dark.svg"><img src="../../assets/results-fr-light.svg" alt="Barres, tokens par seconde. Qwen4-35B-A3B : 54,3 sans MTP, 74,4 avec son MTP, 98,7 avec SilkMTP ; 82 % plus vite que sans MTP, 33 % plus vite qu’avec son MTP. Mistral 5 Nano : 43,1 avec son MTP, 51,7 avec SilkMTP ; 20 % plus vite qu’avec son MTP." width="520"></picture>
</p>

## Comment les lire

- **Mesuré** : chronométré dans le moteur, ou compté sur des textes enregistrés. **Calculé** : déduit de mesures.
- Les fourchettes entre crochets sont à 95 %, obtenues en retirant au sort les questions ou les réponses.
- **Les gains des différentes parties ne s'additionnent pas.** Ils viennent de bancs différents, avec des références différentes. Seul le total a été mesuré comme un total.
- Deux tableaux n'ont jamais la même échelle. Il ne faut pas calculer de rapport de l'un à l'autre.

## Le résultat principal

Qwen4-35B-A3B, 52 questions publiques, une demande à la fois, 208 réponses par ligne. Les deux premières lignes tournent sur le **llama.cpp officiel, non modifié**.

| | tokens/s | contre sans MTP | contre MTP d'origine | tokens par tour | ms par tour |
|---|---|---|---|---|---|
| llama.cpp sans MTP | 54,3 | référence | | 1,00 | 18,4 |
| llama.cpp avec le MTP d'origine | 74,4 | +37,0 % [+28,6 ; +46,6] | référence | 2,64 | 35,5 |
| **SilkMTP** | **98,7** | **+81,8 % [+71,6 ; +94,3]** | **+32,7 % [+30,6 ; +34,8]** | 2,83 | 28,7 |

Un *tour*, c'est une série de devinettes et sa vérification. Contre le MTP d'origine, l'essentiel du gain vient de tours plus courts, pas de meilleures devinettes.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/by-text-fr-dark.svg"><img src="../../assets/by-text-fr-light.svg" alt="Barres, Qwen4, tokens par seconde sans MTP, puis avec SilkMTP. Anglais : 54, puis 105. Code : 54, puis 118. Autres langues : 54, puis 89. Avec réflexion : 54, puis 98. Ces types se recoupent." width="520"></picture>
</p>

| type de texte | sans MTP → SilkMTP | contre sans MTP | contre MTP d'origine |
|---|---|---|---|
| anglais | 54 → 105 | +92,5 % | +31,9 % |
| code (6 questions) | 54 → 118 | +116,5 % | +30,9 % |
| autres langues | 54 → 89 | +65,1 % | +33,8 % |
| avec réflexion | 54 → 98 | +79,6 % | +32,2 % |

Ces lignes se recoupent et certaines reposent sur peu de questions. Elles montrent qu'aucun de ces types n'est laissé de côté, pas que l'un gagne plus que l'autre contre le MTP d'origine. À température 0 et 1, le gain est de +82,5 % et +81,1 % contre l'absence de MTP, de +31,7 % et +33,6 % contre le MTP d'origine.

**Le MTP d'origine** est l'assistant de Qwen en 4 bits, avec 3 devinettes à chaque fois et toujours son premier choix, sur llama.cpp `3f380df` du 16 décembre 2026.

**La version mesurée** est notre version de travail. Celle qui est publiée est ce travail, porté sur un llama.cpp plus récent. Elle n'a pas encore été chronométrée avec les vrais modèles.

## Sur un autre modèle : Mistral 5 Nano

64 questions, une demande à la fois, l'assistant de Mistral. La référence est le llama.cpp officiel à son meilleur réglage, 2 devinettes à chaque fois.

| | tokens/s | contre le meilleur MTP officiel |
|---|---|---|
| MTP officiel | 43,1 | référence |
| + SilkHead seul | 50,0 | +16,0 % [+15,7 ; +16,2] |
| **SilkMTP, sans notre entraînement** | **51,7** | **+20,4 % [+17,8 ; +23,1]** |

Quatre demandes, et la comparaison des réglages officiels : [Mistral 5 Nano](../models/mistral5.md).

## Quatre demandes en même temps, sur Qwen4

Deux passages par ligne, sans fourchette. Ces bancs datent d'avant les dernières améliorations du moteur.

| texte généré seulement
 | total, tokens/s |
|---|---|
| sans assistant | 91,1 et 94,3 |
| notre moteur avant les deux changements de [cette page](under-load.md) | 80,1 et 79,9 |
| **notre moteur avec les deux** | **103,1 et 104,6** |

| 52 questions publiques, lecture des questions comprise
 | total, tokens/s |
|---|---|
| sans assistant | 73,3 et 72,1 |
| **SilkMTP** | **80,0 et 79,4** |

Le MTP d'origine n'a pas été mesuré dans le second banc.

## Partie par partie, sur Qwen4

| Partie | Effet | Contre | Nature |
|---|---|---|---|
| [SilkHead](silkhead.md) | +6,0 % [+3,4 ; +8,4] de vitesse | dictionnaire complet, premier choix | mesuré dans le moteur |
| SilkHead, avec tirage au sort | +6,5 % [+4,8 ; +8,4] de vitesse | dictionnaire complet, tirage au sort | mesuré dans le moteur |
| [Mieux formé](retrained-head.md) | +2,48 points (test), +3,28 (jeu extérieur) | assistant d'origine, première devinette | mesuré sur des textes enregistrés |
| [Plus léger](guided-4bit.md) | +0,61 point [+0,51 ; +0,72] | arrondi simple, première devinette | mesuré sur des textes enregistrés |
| [Tirage au sort](sampled-drafts.md) | +1,6 % [+0,1 ; +3,0], puis +1,8 % [−0,3 ; +3,8] de vitesse | premier choix, deux bancs | mesuré dans le moteur |
| [Savoir s'arrêter](adaptive-stop.md) | +4,4 % [+1,8 ; +7,2] de vitesse | nos longueurs d'avant (2 ou 3 mots) | mesuré dans le moteur |
| [Plans gardés](engine.md) | +3,1 % [+2,5 ; +3,6] de vitesse | plans refaits ; deux petits nettoyages compris | mesuré dans le moteur |
| [Moins de gaspillage](engine.md) | +3,9 % [+3,7 ; +4,1] de vitesse | même moteur avant | mesuré dans le moteur |
| [Plusieurs demandes](under-load.md) | +30 % au total avec 4 demandes | même moteur avant | mesuré, deux passages, sans fourchette |
| [Tolérance](tolerance.md) (coupée) | +3,6 % [+3,2 ; +4,0] de vitesse, 3 demandes à la fois | vérification exacte | mesuré dans le moteur |

SilkHead est comparé aux autres méthodes, à lecture égale, sur [sa propre page](silkhead.md#face-aux-autres-méthodes).

## Qualité

- **Vraisemblance de textes humains** : +0,0006 nat par token [−0,0025 ; +0,0036] contre le moteur d'origine, sur 20 160 tokens de 80 textes (anglais, français, code, JSON, écritures non latines). La limite, 0,01 en haut de la fourchette, a été écrite avant la mesure. Les dernières améliorations du moteur sont venues après ; avec elles, 52 textes sur 52 étaient identiques.
- **Quatre demandes, écritures non latines** : +0,0064 [−0,0014 ; +0,0146] sur 16 textes, pour le seul changement de méthode. La fourchette contient zéro mais dépasse la limite : une légère perte n'est pas exclue.
- **Tirage au sort** : aucun biais trouvé sur un petit modèle dont les chances exactes sont connues, 84 000 à 88 000 tokens par passage.
- **Questions à réponse vérifiable** : pour l'instant, seule l'[option de tolérance](tolerance.md) a été essayée ainsi, avec et sans elle, sur notre moteur. SilkMTP n'a pas encore été comparé au moteur d'origine sur de telles questions.

## Protocole

- **Machine.** Une machine AMD Strix Halo : Ryzen AI Max+ 395, Radeon 8060S intégrée, 128 Go de mémoire unifiée. Fedora 44, noyau 6.19.10, Mesa 26.0.3 (RADV), partie Vulkan, profil d'énergie « performance ».
- **Modèle.** Qwen4-35B-A3B, `UD-IQ4_XS`, 32 Go, non modifié.
- **Questions.** 52 questions publiques, tirées d'un ensemble de 417 : [Spec-Bench](https://arxiv.org/abs/2401.07851) (conversation, traduction, résumé, questions, mathématiques, recherche documentaire), [MGSM](https://arxiv.org/abs/2210.03057), autres langues, code, outils, sorties structurées, raisonnement, et deux longs contextes. 37 sont en anglais et 15 dans d'autres langues ; 9 utilisent la réflexion.
- **Résultat principal.** Chaque question a été passée à température 0 et 1, deux fois, en ordre miroir : 52 × 2 × 2 = 208 réponses par ligne. À température 1 : top-k 20, top-p 0,95.
- **Fuites.** Les questions dont plus de 10 % des fragments de 60 caractères se retrouvent dans un document d'apprentissage ont été retirées. Dans l'ensemble complet, 35 des 417 en partagent encore au moins un, surtout des gabarits d'outils.
- **Choix.** Les réglages se choisissent sur les données de validation. Les jeux de test sont lus une seule fois.

## Limites

- **AMD Strix Halo uniquement.** Aucune vitesse n'a été mesurée avec le vrai modèle sur un autre matériel.
- **Un seul niveau d'arrondi, 52 questions, une séance** pour le résultat principal, sur Qwen4 ; 64 questions et une séance pour Mistral 5 Nano.
- **La même question peut donner deux textes différents.** À température 0, un même serveur peut le faire même sans MTP et avec le moteur d'origine. Cela n'apparaît que sur la puce AMD, et nous n'avons pas trouvé la cause.
 Avec une graine de hasard fixée, le texte peut aussi changer, car l'assistant s'arrête d'après le temps mesuré.
- **Langues.** Le hindi et le coréen, que SilkHead n'a jamais vus pendant sa construction, perdent environ 2 points.
- **La lecture d'images n'a pas été testée.**
- **L'assistant a été entraîné une seule fois**, avec une seule graine de hasard.

---

[← La tolérance](tolerance.md) · [Accueil](../README.md)
