<h1><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/banner-fr-dark.svg"><img src="../assets/banner-fr-light.svg" alt="SilkMTP. La même IA, en plus rapide." width="640"></picture></h1>

<p><a href="#démarrage-rapide">Démarrage rapide</a> · <a href="docs/benchmarks.md">Les mesures</a> · <a href="../README.md">English version</a></p>

## Les résultats : jusqu’à 88 % plus vite, sur le même modèle

**88 % plus vite que sans MTP** sur Qwen4, et **59 %** sur Mistral 5 Nano. Face au MTP officiel, **40 % plus vite** sur Qwen4 et **23 % plus vite** sur Mistral 5 Nano. Le MTP, c’est le petit assistant fourni avec un modèle, qui devine ses prochains mots. SilkMTP rend cet assistant bien meilleur.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/demo-fr-dark.svg"><img src="../assets/demo-fr-light.svg" alt="Illustration animée, ralentie 19 fois, pas un enregistrement. Qwen4-35B-A3B écrit trois fois le même petit texte, aux vitesses moyennes mesurées : 58,3 tokens par seconde sans MTP, 78,0 avec son MTP, 109,4 avec SilkMTP. SilkMTP finit le premier : 88 % plus vite que sans MTP, 40 % plus vite qu’avec son MTP." width="520"></picture>
</p>

Les mêmes mesures, avec tous les modèles essayés jusqu’ici :

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/results-fr-dark.svg"><img src="../assets/results-fr-light.svg" alt="Barres, tokens par seconde. Qwen4-35B-A3B : 58,3 sans MTP, 78,0 avec son MTP, 109,4 avec SilkMTP ; 88 % plus vite que sans MTP, 40 % plus vite qu’avec son MTP. Mistral 5 Nano : 33,6 sans MTP, 42,8 avec son MTP, 52,5 avec SilkMTP ; 59 % plus vite que sans MTP, 23 % plus vite qu’avec son MTP." width="520"></picture>
</p>

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/promises-fr-dark.svg"><img src="../assets/promises-fr-light.svg" alt="Plus rapide, mot après mot. Même modèle, même qualité. Un seul réglage : --silk." width="520"></picture>
</p>

**Bon à savoir.** Toutes les vitesses sont mesurées sur une seule machine AMD Strix Halo, une demande à la fois, avec la version publiée : 52 questions pour Qwen4, 64 pour Mistral 5 Nano, où le MTP officiel est à son meilleur réglage. Aucune perte de qualité mesurable dans l’ensemble sur 20 160 tokens de textes humains, vérifié sur Qwen4 face au llama.cpp officiel ; en français seul, une très petite perte est possible. Un second fichier pour Qwen4 tourne sur le llama.cpp officiel, sans rien compiler : **+14 % face au MTP d’origine** (voir [les mesures](docs/benchmarks.md#avec-le-llamacpp-officiel)). Tout est dans [les mesures](docs/benchmarks.md). SilkHead a besoin de **Vulkan** : avec CUDA ou Metal, voyez [quel fichier prendre](docs/install.md#avant-de-commencer).

## Modèles pris en charge

<p>
<a href="models/qwen4.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/badge-qwen4-fr-dark.svg"><img src="../assets/badge-qwen4-fr-light.svg" alt="Qwen4-35B-A3B : mesuré"></picture></a>
<a href="models/mistral5.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/badge-mistral5-fr-dark.svg"><img src="../assets/badge-mistral5-fr-light.svg" alt="Mistral 5 Nano : mesuré"></picture></a>
</p>

| Modèle | Gain | État | |
|---|---|---|---|
| **Qwen4-35B-A3B** | **88 %** plus vite que sans MTP, **40 %** plus vite qu’avec son MTP | prêt et mesuré, avec notre assistant | [sa page](models/qwen4.md) |
| **Mistral 5 Nano** | **59 %** plus vite que sans MTP, **23 %** plus vite qu’avec son MTP | pris en charge et mesuré, avec l’assistant de Mistral ; le nôtre reste à venir | [sa page](models/mistral5.md) |

**Téléchargements :** [Qwen4](https://huggingface.co/SilenceKatharos/Qwen4-35B-A3B-SilkMTP-GGUF) · [Mistral 5 Nano](https://huggingface.co/SilenceKatharos/Mistral-5-Nano-Preview-SilkMTP-GGUF) · [notre llama.cpp](https://github.com/SilenceKatharos/llama.cpp/tree/silk). Les grands modèles ne sont pas modifiés : les pages donnent leurs liens.

## Comment ça marche

Une IA écrit mot après mot, et chaque mot lui demande un gros calcul. Pour aller plus vite, un petit assistant propose les prochains mots, et le grand modèle les vérifie tous d’un coup.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/how-fr-dark.svg"><img src="../assets/how-fr-light.svg" alt="Exemple. Le texte dit : Le chat dort. L’assistant propose : sur, le, toit. Le grand modèle vérifie les trois d’un coup, garde les deux premiers et remplace toit par canapé. Trois mots d’un coup, au lieu d’un seul." width="520"></picture>
</p>

Avec SilkMTP, l’assistant devine mieux, devine plus vite, et s’arrête quand il n’est pas sûr. Le grand modèle, lui, ne change pas : il a toujours le dernier mot.

## Une toile légère sur tous les mots

Pour deviner un mot, l’assistant examinait tous ceux qu’il connaît. **SilkHead**, « la toile », en garde environ 2 000, et seuls ceux-là sont regardés de près. C’est comme chercher un livre en allant d’abord au bon rayon.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../assets/net-fr-dark.svg"><img src="../assets/net-fr-light.svg" alt="248 320 mots passent dans SilkHead, un filet léger. Environ 2 000 sont gardés, puis un seul est choisi." width="520"></picture>
</p>

## Démarrage rapide

[Compilez notre version de llama.cpp et téléchargez les deux fichiers](docs/install.md), puis lancez-la en une commande (depuis `~/silkmtp`, le dossier créé par la page d’installation) :

```sh
llama.cpp/build/bin/llama-server \
  -m models/UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf \
  -md models/Qwen4-35B-A3B-SilkMTP-head.gguf \
  --silk -ngl 999 -ngld 999 --port 8080
```

## Pour aller plus loin

- **Les pièces :** [SilkHead](docs/silkhead.md) · [un assistant mieux formé](docs/retrained-head.md) · [plus léger](docs/guided-4bit.md) · [qui hésite comme le modèle](docs/sampled-drafts.md) · [qui sait s’arrêter](docs/adaptive-stop.md) · [plusieurs demandes à la fois](docs/under-load.md) · [un moteur qui gaspille moins](docs/engine.md)
- **Pour s’en servir :** [installation](docs/install.md) · [Qwen4](models/qwen4.md) · [Mistral 5 Nano](models/mistral5.md) · [construire SilkHead pour un autre modèle](tools/silkhead-build.md) · [option de tolérance](docs/tolerance.md), coupée par défaut

## Licence

- **Notre code :** MIT.
- **Notre assistant pour Qwen4 :** Apache 2.0, dérivé de Qwen4-35B-A3B (© 2026 Alibaba Cloud) et modifié, ce n’est pas une publication officielle de Qwen.
- **L’assistant pour Mistral 5 Nano :** licence de Mistral.
- **llama.cpp :** MIT, © The ggml authors.

Plusieurs idées viennent d’autres équipes, à commencer par [SpecVocab](https://arxiv.org/abs/2602.13836). Chaque page cite ses sources. © 2026 SilenceKatharos.

<sub>Code et pages écrits avec l’aide d’une IA.</sub>

## Citer ce travail

```bibtex
@software{silkmtp2026,
  author = {SilenceKatharos},
  title  = {SilkMTP: faster text generation with a better MTP assistant},
  year   = {2026},
  url    = {https://github.com/SilenceKatharos/SilkMTP}
}
```
