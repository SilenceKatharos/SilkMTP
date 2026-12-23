<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Les mesures : chaque chiffre, comment il a été obtenu, et ses limites

[English version](../../docs/benchmarks.md) · [Retour à SilkMTP](../README.md)

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/results-fr-dark.svg"><img src="../../assets/results-fr-light.svg" alt="Barres, tokens par seconde. Qwen4-35B-A3B : 58,3 sans MTP, 78,0 avec son MTP, 109,4 avec SilkMTP ; 88 % plus vite que sans MTP, 40 % plus vite qu’avec son MTP. Mistral 5 Nano : 33,6 sans MTP, 42,8 avec son MTP, 52,5 avec SilkMTP ; 59 % plus vite que sans MTP, 23 % plus vite qu’avec son MTP." width="520"></picture>
</p>

## Comment les lire

- **Mesuré** : chronométré dans le moteur, ou compté sur des textes enregistrés. **Calculé** : déduit de mesures.
- Les fourchettes entre crochets sont à 95 %, obtenues en retirant au sort les questions ou les réponses.
- **Les gains des différentes parties ne s'additionnent pas.** Ils viennent de bancs différents, avec des références différentes. Seul le total a été mesuré comme un total.
- Deux tableaux n'ont jamais la même échelle. Il ne faut pas calculer de rapport de l'un à l'autre.

## Le résultat principal

Qwen4-35B-A3B, 52 questions publiques à température 0 et 1, deux passages en miroir, 208 réponses par ligne, une demande à la fois, le tout en une seule séance le 23 décembre 2026. Les deux premières lignes tournent sur le **llama.cpp officiel, non modifié** (`de66854b3`). La dernière ligne est **la version publiée**, avec `--silk` seul et le fichier publié.

| | tokens/s | contre sans MTP | contre MTP d'origine | tokens par tour | ms par tour |
|---|---|---|---|---|---|
| llama.cpp sans MTP | 58,3 | référence | | 1,00 | 17,3 |
| llama.cpp avec le MTP d'origine | 78,0 | +33,8 % [+26,6 ; +42,4] | référence | 2,67 | 34,2 |
| **SilkMTP** | **109,4** | **+87,7 % [+77,8 ; +100,1]** | **+40,3 % [+37,2 ; +43,5]** | 2,94 | 26,9 |

Un *tour*, c'est une série de devinettes et sa vérification. Contre le MTP d'origine, l'essentiel du gain vient de tours plus courts, pas de meilleures devinettes.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/by-text-fr-dark.svg"><img src="../../assets/by-text-fr-light.svg" alt="Barres, Qwen4, tokens par seconde sans MTP, puis avec SilkMTP. Anglais : 58, puis 112. Code : 58, puis 129. Autres langues : 59, puis 104. Avec réflexion : 58, puis 111. Ces types se recoupent." width="520"></picture>
</p>

| type de texte | sans MTP → SilkMTP | contre sans MTP | contre MTP d'origine |
|---|---|---|---|
| anglais | 58 → 112 | +93,1 % | +39,1 % |
| code (6 questions) | 58 → 129 | +121,7 % | +35,2 % |
| autres langues | 59 → 104 | +77,9 % | +42,3 % |
| avec réflexion | 58 → 111 | +90,2 % | +39,3 % |

Ces lignes se recoupent et certaines reposent sur peu de questions. Elles montrent qu'aucun de ces types n'est laissé de côté, pas que l'un gagne plus que l'autre contre le MTP d'origine. À température 0 et 1, le gain est de +87,5 % et +87,9 % contre l'absence de MTP, de +37,3 % et +43,3 % contre le MTP d'origine.

**Le MTP d'origine** est l'assistant de Qwen en 4 bits (Q4_K), avec 3 devinettes à chaque fois et toujours son premier choix.

**La version mesurée** est celle qui est publiée. Les gains de chaque partie, plus bas, ont été mesurés avant, sur notre version de travail, avant son passage sur un llama.cpp plus récent.

## Avec le llama.cpp officiel

Le second fichier pour Qwen4 (le « plain ») tourne sur le llama.cpp officiel, sans notre version. Autre séance de la même nuit, les mêmes questions et le même llama.cpp officiel (`de66854b3`) :

| | tokens/s | contre sans MTP | contre MTP d'origine |
|---|---|---|---|
| sans MTP | 58,3 | référence | |
| MTP d'origine | 78,0 | | référence |
| **fichier plain** | **89,0** | **+52,7 % [+45,2 ; +61,8]** | **+14,2 % [+11,9 ; +16,2]** |

Cela fait environ +14 % contre le MTP d'origine, sans rien compiler.

## Sur un autre modèle : Mistral 5 Nano

64 questions jamais vues, une demande à la fois, une seule séance, la version publiée avec `--silk`, l'assistant de Mistral (non réentraîné). La référence est le llama.cpp officiel (`de66854b3`) ; son meilleur réglage est de 2 devinettes à chaque fois.

| | tokens/s | contre sans MTP | contre le meilleur MTP officiel |
|---|---|---|---|
| sans MTP | 33,6 | référence | |
| meilleur MTP officiel (2 devinettes) | 42,8 | +29,0 % [+25,5 ; +32,6] | référence |
| **SilkMTP, sans notre entraînement** | **52,5** | **+58,5 % [+53,2 ; +63,8]** | **+22,9 % [+20,4 ; +25,3]** |

52,5 est la moyenne de deux mesures de SilkMTP, 52,9 et 52,2. Réglages coupés, 7 textes sur 8 étaient identiques à ceux de l'officiel ; sur le 8e, le llama.cpp officiel donne lui-même deux textes différents selon les passages.

Quatre demandes, SilkHead seul, et la comparaison des réglages officiels : [Mistral 5 Nano](../models/mistral5.md).

## Quatre demandes en même temps, sur Qwen4

Deux passages par ligne, sans fourchette. Ces bancs sur Qwen4 datent d'avant les dernières améliorations du moteur.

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

- **La version publiée contre le llama.cpp officiel de même base** (Qwen4) : réglages coupés, 20 textes sur 20 identiques. Réglages allumés, la vraisemblance de textes humains change de −0,0011 nat par token [−0,0033 ; +0,0012], sur 20 160 tokens (anglais, français, code, JSON, écritures non latines). La limite, 0,01, a été écrite avant la mesure. Sur le français seul : +0,0062 [+0,0025 ; +0,0101], une petite perte, dont le haut dépasse tout juste la limite. Les autres groupes n’en montrent pas.
- **Un contrôle qui n'a rien tranché.** Nous avons aussi relu, à température 0, les textes écrits par SilkMTP, pour voir si le moteur officiel aurait écrit la même chose. Cela ne permet pas de conclure : le moteur officiel, relu par le même outil, s'écarte déjà de lui-même sur 3,9 % des tokens (MTP d'origine 3,4 %, SilkMTP 3,3 %).
- **Quatre demandes, écritures non latines** (version de travail) : +0,0064 [−0,0014 ; +0,0146] sur 16 textes, pour le seul changement de méthode. La fourchette contient zéro mais dépasse la limite : une légère perte n'est pas exclue.
- **Tirage au sort** : aucun biais trouvé sur un petit modèle dont les chances exactes sont connues, 84 000 à 88 000 tokens par passage.
- **Questions à réponse vérifiable** : pour l'instant, seule l'[option de tolérance](tolerance.md) a été essayée ainsi, avec et sans elle, sur notre moteur. SilkMTP n'a pas encore été comparé au moteur d'origine sur de telles questions.

## Protocole

- **Machine.** Une machine AMD Strix Halo : Ryzen AI Max+ 395, Radeon 8060S intégrée, 128 Go de mémoire unifiée. Fedora 44, noyau 6.19.10, Mesa 26.0.3 (RADV), partie Vulkan, profil d'énergie « performance ».
- **Version.** llama.cpp officiel `de66854b3` pour les lignes sans notre version, et pour le fichier plain. La version publiée pour SilkMTP. Séance du 23 décembre 2026.
- **Modèle.** Qwen4-35B-A3B, `UD-IQ4_XS`, 32 Go, non modifié.
- **Questions.** 52 questions publiques, tirées d'un ensemble de 417 : [Spec-Bench](https://arxiv.org/abs/2401.07851) (conversation, traduction, résumé, questions, mathématiques, recherche documentaire), [MGSM](https://arxiv.org/abs/2210.03057), autres langues, code, outils, sorties structurées, raisonnement, et deux longs contextes. 37 sont en anglais et 15 dans d'autres langues ; 9 utilisent la réflexion.
- **Résultat principal.** Chaque question a été passée à température 0 et 1, deux fois, en ordre miroir : 52 × 2 × 2 = 208 réponses par ligne. À température 1 : top-k 20, top-p 0,95.
- **Fuites.** Les questions dont plus de 10 % des fragments de 60 caractères se retrouvent dans un document d'apprentissage ont été retirées. Dans l'ensemble complet, 35 des 417 en partagent encore au moins un, surtout des gabarits d'outils.
- **Choix.** Les réglages se choisissent sur les données de validation. Les jeux de test sont lus une seule fois.

## Le faire soi-même

Un seul script, [`tools/bench/silkmtp_bench.py`](../tools/bench.md), refait chez vous la comparaison de l'accueil. Il ne demande que Python, deux compilations de `llama-server` (l'officielle et [notre branche](install.md)), le modèle et notre fichier de tête :

```sh
python3 silkmtp_bench.py --model Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf \
  --bin-official /chemin/officiel/build/bin --bin-silk /chemin/silk/build/bin \
  --head Qwen4-35B-A3B-SilkMTP-head.gguf --mtp mtp-Qwen4-35B-A3B-Q4_K.gguf --out resultats/
```

Avec ce script, sur notre machine et dans une autre séance (27 minutes), nous avons obtenu 58,6, 78,2 et 108,1 tokens/s : **+84,6 % [+74,7 ; +97,0]** contre sans MTP et **+38,2 % [+34,7 ; +41,6]** contre le MTP d'origine. C'est un peu moins que le résultat principal, et dans sa fourchette.

Il passe les 52 questions à température 0 et 1, une demande à la fois, sans MTP, avec le MTP d'origine du modèle (si vous donnez `--mtp`) et avec SilkMTP, en ordre miroir, puis affiche le tableau avec ses fourchettes à 95 %. 28 des questions sont téléchargées à leur source ([licences](../../tools/bench/NOTICE.md)). Sur un autre matériel, attendez-vous à d'autres vitesses : comparez les gains et leurs fourchettes, pas les chiffres bruts.

## Limites

- **AMD Strix Halo uniquement.** Aucune vitesse n'a été mesurée avec le vrai modèle sur un autre matériel.
- **Un seul niveau d'arrondi, 52 questions, une séance** pour le résultat principal, sur Qwen4 ; 64 questions et une séance pour Mistral 5 Nano. Les gains de chaque partie ont été mesurés sur la version de travail, dans d'autres séances.
- **La même question peut donner deux textes différents.** À température 0, un même serveur peut le faire même sans MTP et avec le moteur d'origine. Cela n'apparaît que sur la puce AMD, et nous n'avons pas trouvé la cause.
 Avec une graine de hasard fixée, le texte peut aussi changer, car l'assistant s'arrête d'après le temps mesuré.
- **Langues.** Le hindi et le coréen, que SilkHead n'a jamais vus pendant sa construction, perdent environ 2 points.
- **La lecture d'images n'a pas été testée.**
- **L'assistant a été entraîné une seule fois**, avec une seule graine de hasard.

---

[← La tolérance](tolerance.md) · [Accueil](../README.md)
