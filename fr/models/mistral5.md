<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Mistral 5 Nano Preview

[English version](../../models/mistral5.md) · [Retour à SilkMTP](../README.md)

**État : pris en charge et mesuré, avec l'assistant de Mistral. Notre assistant mieux formé reste à venir.**

Un autre fabricant, un autre modèle, et la méthode marche encore : **SilkMTP écrit 59 % plus vite que sans MTP, et 23 % plus vite que le meilleur réglage du MTP officiel.**

## Résultats

64 questions jamais vues, une demande à la fois, une seule séance, AMD Strix Halo, la version publiée avec `--silk`. L'assistant est celui de Mistral, non réentraîné. La référence est le llama.cpp officiel (`de66854b3`) avec cet assistant, qui devine 2 mots à chaque fois, son meilleur réglage sur cette machine.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/results-mistral5-fr-dark.svg"><img src="../../assets/results-mistral5-fr-light.svg" alt="Barres, tokens par seconde. Mistral 5 Nano : 33,6 sans MTP, 42,8 avec son MTP, 52,5 avec SilkMTP ; 59 % plus vite que sans MTP, 23 % plus vite qu’avec son MTP." width="520"></picture>
</p>

| | tokens/s | contre sans MTP | contre le meilleur MTP officiel |
|---|---|---|---|
| sans MTP | 33,6 | référence | |
| MTP officiel, 2 mots devinés | 42,8 | +29,0 % [+25,5 ; +32,6] | référence |
| **SilkMTP, avec l'assistant de Mistral** | **52,5** | **+58,5 % [+53,2 ; +63,8]** | **+22,9 % [+20,4 ; +25,3]** |

52,5 est la moyenne de deux mesures de SilkMTP, 52,9 et 52,2. Réglages coupés, 7 textes sur 8 étaient identiques à ceux de l'officiel ; sur le 8e, le llama.cpp officiel donne lui-même deux textes différents selon les passages.

**[SilkHead](../docs/silkhead.md) seul, c'est du temps gagné pur.** L'assistant fait les mêmes devinettes, et autant sont acceptées. Dans cette séance plus ancienne, les 21 textes que nous pouvions comparer à température 0 étaient identiques, 21 sur 21. Le retour au dictionnaire complet n'a servi qu'une fois en 13 449 devinettes. Son gain propre a été mesuré dans une autre séance, sur d'autres questions : il est donné sur la [page de SilkHead](../docs/silkhead.md).

### Quatre demandes en même temps

Vitesse totale, version publiée, deux passages chacun, sans marge d'erreur :

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/four-mistral5-fr-dark.svg"><img src="../../assets/four-mistral5-fr-light.svg" alt="Barres, quatre demandes en même temps, tokens par seconde au total, deux passages chacun. Sans MTP : 63,6 et 63,1. MTP officiel : 59,6 et 56,3. SilkMTP : 69,5 et 67,1." width="520"></picture>
</p>

| | total, tokens/s |
|---|---|
| sans MTP | 63,6 et 63,1 |
| MTP officiel, 2 mots devinés | 59,6 et 56,3 |
| **SilkMTP** | **69,5 et 67,1** |

Avec quatre demandes, le MTP officiel ralentit le modèle. SilkMTP est plus rapide que l'absence de MTP, dans les deux passages.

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

Le même interrupteur `--silk` que pour [Qwen4](../docs/install.md) ; la [page d’installation](../docs/install.md#mistral-5-nano) donne les téléchargements et les sommes. Le fichier de son assistant contient SilkHead, **sa propre table d'arrêt** et son propre coût pour un mot deviné de plus : il n'y a rien d'autre à télécharger.

```sh
llama.cpp/build/bin/llama-server \
  -m models/NemoChonk-Nano-95B-A7B-Preview-MXFP4.gguf \
  -md models/Mistral-5-Nano-Preview-SilkMTP-head.gguf \
  --silk -ngl 999 -ngld 999 --port 8080
```

Le fichier de l'assistant est sur [Hugging Face](https://huggingface.co/SilenceKatharos/Mistral-5-Nano-Preview-SilkMTP-GGUF) ; la table d'arrêt et son coût sont dedans.

## Limites

- Les vitesses viennent de la version publiée, sur une seule machine, en une seule séance, avec des réponses de 160 tokens au plus.
- Nous avons contrôlé la vitesse, et que le texte est le même réglages coupés (7 textes sur 8), pas la qualité des réponses. La vérification elle-même reste exacte, comme expliqué [ici](../docs/sampled-drafts.md).

## Ce qui reste à venir

Nous avons réentraîné l'assistant de Mistral à imiter le grand modèle, comme pour [Qwen4](../docs/retrained-head.md). Il devine mieux sur du texte enregistré (longueur acceptée +6 %), mais dans le moteur le gain est de +3,1 % [+1,2 ; +5,1], alors que la même tête mesurée deux fois s'écarte d'elle-même de 1,4 %. C'est sous la limite fixée d'avance : cette tête n'est **pas retenue**.

## Licence

Le fichier de l'assistant pour ce modèle est sous **la licence de Mistral** : une licence MIT modifiée, avec une licence commerciale à part pour les entreprises qui vendent le modèle comme un service et pour celles de plus d'un milliard de dollars de revenus. Lire le texte d'origine avant tout usage.

---

[← Qwen4](qwen4.md) · [Accueil](../README.md) · [Construire SilkHead pour un autre modèle →](../tools/silkhead-build.md)
