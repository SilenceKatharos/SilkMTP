<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Qwen4-35B-A3B

[English version](../../models/qwen4.md) · [Retour à SilkMTP](../README.md)

**État : prêt et mesuré.**

| | |
|---|---|
| Grand modèle | Qwen4-35B-A3B, `UD-IQ4_XS`, 32 Go, non modifié |
| Structure | mélange d'experts : 40 couches, chacune choisit 8 experts sur 256 |
| Dictionnaire | 248 320 tokens |
| Assistant d'origine | une couche |
| Notre assistant | même structure, mieux formé, arrondi avec soin, SilkHead compris : 1,36 Go |

## Résultats

Une demande à la fois, 52 questions publiques, AMD Strix Halo :

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/results-qwen4-fr-dark.svg"><img src="../../assets/results-qwen4-fr-light.svg" alt="Barres, tokens par seconde. Qwen4-35B-A3B : 54,3 sans MTP, 74,4 avec son MTP, 98,7 avec SilkMTP ; 82 % plus vite que sans MTP, 33 % plus vite qu’avec son MTP." width="520"></picture>
</p>

| | tokens/s | contre sans MTP | contre MTP d'origine |
|---|---|---|---|
| llama.cpp officiel, sans MTP | 54,3 | référence | |
| llama.cpp officiel, MTP d'origine | 74,4 | +37 % [+29 ; +47] | référence |
| **SilkMTP** | **98,7** | **+82 % [+72 ; +94]** | **+33 % [+31 ; +35]** |

Tous les détails : [les mesures](../docs/benchmarks.md).

## Nos réglages

| Réglage | Valeur |
|---|---|
| nombre maximal de mots devinés d'un coup | 5 |
| devinettes | tirées au sort, vérifiées exactement |
| SilkHead | 1 944 candidats ; dictionnaire complet pendant 128 mots après plus de 16 ratés sur 64 |
| coût d'une devinette de plus | 3,4 ms, à remesurer sur votre machine |
| longueur commune à plusieurs demandes | 0 à 3 mots |
| tolérance | coupée |

Les commandes sont sur la page [installation](../docs/install.md).

## La première devinette est-elle juste ?

Par langue : anglais 84,7 %, chinois 80,3 %, français 75,5 %, arabe 73,9 %, néerlandais 66,5 %. Il n'y a que 6 à 47 réponses par langue : ces valeurs sont grossières. Une devinette fausse coûte du temps ; elle ne change pas ce qu'écrit le grand modèle.

Le hindi et le coréen, que SilkHead n'a jamais vus pendant sa construction, perdent environ 2 points de plus. La lecture d'images n'a pas été testée.

## Licence

Notre assistant est sous **Apache 2.0**, comme Qwen4-35B-A3B (© 2026 Alibaba Cloud), dont il est **dérivé et modifié**. Ce n'est pas une publication officielle de Qwen.

---

[← Installation](../docs/install.md) · [Accueil](../README.md) · [Mistral 5 Nano →](mistral5.md)
