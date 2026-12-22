<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Mistral 5 Nano Preview

[English version](../../models/mistral5.md) · [Retour à SilkMTP](../README.md)

**État : pris en charge et mesuré, avec l'assistant de Mistral. Notre assistant mieux formé reste à venir.**

Un autre fabricant, un autre modèle, et la méthode marche encore : **SilkMTP écrit 20 % plus vite que le meilleur réglage du MTP officiel.**

## Résultats

64 questions, une demande à la fois, AMD Strix Halo. La référence est le llama.cpp officiel avec l'assistant de Mistral, qui devine 2 mots à chaque fois, son meilleur réglage sur cette machine.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/results-mistral5-fr-dark.svg"><img src="../../assets/results-mistral5-fr-light.svg" alt="Barres, tokens par seconde. Mistral 5 Nano : 43,1 avec son MTP, 51,7 avec SilkMTP ; 20 % plus vite qu’avec son MTP." width="520"></picture>
</p>

| | tokens/s | contre le meilleur MTP officiel | ms par tour |
|---|---|---|---|
| MTP officiel, 2 mots devinés | 43,1 | référence | 48,4 |
| **+ [SilkHead](../docs/silkhead.md) seul** | 50,0 | **+16,0 % [+15,7 ; +16,2]** | 41,6 |
| **SilkMTP, avec l'assistant de Mistral** | **51,7** | **+20,4 % [+17,8 ; +23,1]** | 45,5 |

**SilkHead seul, c'est du temps gagné pur.** L'assistant fait les mêmes devinettes, et autant sont acceptées. À température 0, les 21 textes que nous pouvions comparer étaient identiques, 21 sur 21. Le retour au dictionnaire complet n'a servi qu'une fois en 13 449 devinettes.

Un *tour*, c'est une série de devinettes et sa vérification. La version complète a des tours plus longs que SilkHead seul, car elle devine plus loin quand cela vaut la peine.

### Quatre demandes en même temps

Vitesse totale, deux passages chacun, sans marge d'erreur :

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/four-mistral5-fr-dark.svg"><img src="../../assets/four-mistral5-fr-light.svg" alt="Barres, quatre demandes en même temps, tokens par seconde au total, deux passages chacun. Sans MTP : 58,6 et 55,5. MTP officiel : 52,4 et 51,9. SilkMTP : 61,3 et 58,1." width="520"></picture>
</p>

| | total, tokens/s |
|---|---|
| sans MTP | 58,6 et 55,5 |
| MTP officiel, 2 mots devinés | 52,4 et 51,9 |
| **SilkMTP** | **61,3 et 58,1** |

Avec quatre demandes, le MTP officiel ralentit le modèle. SilkMTP est environ 5 % plus rapide que l'absence de MTP.

### Contre l'absence de MTP, une demande

Nous ne donnons pas encore de pourcentage : les deux vitesses n'ont pas été mesurées sur les mêmes questions.

## Comment nous avons trouvé le meilleur réglage officiel

Un banc plus ancien, sur 32 autres questions, entièrement sur le llama.cpp officiel :

| | tokens/s | contre sans MTP | tokens par tour | ms par tour |
|---|---|---|---|---|
| sans MTP | 33,6 | référence | 1,00 | 29,8 |
| 1 mot deviné | 41,9 | +25,1 % [+22,4 ; +27,7] | 1,69 | 40,3 |
| **2 mots devinés** | **43,0** | **+29,7 % [+24,9 ; +34,7]** | 2,08 | 48,4 |
| 3 mots devinés (réglage de Mistral) | 39,3 | +20,0 % [+13,6 ; +26,8] | 2,20 | 56,0 |

Ne mélangez pas ce tableau avec le premier : les questions sont différentes.

## Pourquoi SilkHead aide autant ici

| | |
|---|---|
| Modèle | `NemoChonk-Nano-95B-A7B-Preview` : 95,2 milliards de nombres, 6,7 milliards utilisés pour chaque mot |
| Assistant officiel | une couche, 512 experts dont 10 utilisés à chaque fois |
| Dictionnaire | 262 144 tokens |
| Tableau du dictionnaire de l'assistant | 856 Mo |

À chaque devinette, l'assistant relisait son tableau de 856 Mo. Ce tableau représentait 87 % de ce qu'il lisait (calculé). SilkHead le ramène à environ 35 Mo, et ne perd que 0,01 point de justesse [0,00 ; 0,03], sur 24 réponses.

Nous l'avons construit avec l'[outil public](../tools/silkhead-build.md), à partir de textes écrits par Mistral lui-même.

## Réglages

Le même interrupteur `--silk` que pour [Qwen4](../docs/install.md) ; la [page d’installation](../docs/install.md#mistral-5-nano) donne les téléchargements et les sommes. Le fichier de son assistant portera SilkHead, **sa propre table d'arrêt** et son propre coût pour un mot deviné de plus : il n'y aura rien d'autre à télécharger.

```sh
llama.cpp/build/bin/llama-server \
  -m models/NemoChonk-Nano-95B-A7B-Preview-MXFP4.gguf \
  -md models/Mistral-5-Nano-Preview-SilkMTP-head.gguf \
  --silk -ngl 999 -ngld 999 --port 8080
```

Ce fichier n'est pas encore publié. Ces vitesses ont été mesurées sans les dernières améliorations du [moteur](../docs/engine.md) : `LLAMA_COARSE_LIST`, `LLAMA_MTP_CROP` et `GGML_VK_FIRST_SUBMIT_NODES`.

## Limites

- Les vitesses viennent de notre version de travail, sur une seule machine, avec des réponses de 160 tokens au plus.
- Nous avons contrôlé la vitesse, pas la qualité des réponses. La vérification elle-même reste exacte, comme expliqué [ici](../docs/sampled-drafts.md).

## Ce qui reste à venir

Entraîner l'assistant à imiter le grand modèle, comme nous l'avons fait pour [Qwen4](../docs/retrained-head.md), puis mesurer de nouveau.

## Licence

Le fichier de l'assistant pour ce modèle est sous **la licence de Mistral** : une licence MIT modifiée, avec une licence commerciale à part pour les entreprises qui vendent le modèle comme un service et pour celles de plus d'un milliard de dollars de revenus. Lire le texte d'origine avant tout usage.

---

[← Qwen4](qwen4.md) · [Accueil](../README.md) · [Construire SilkHead pour un autre modèle →](../tools/silkhead-build.md)
