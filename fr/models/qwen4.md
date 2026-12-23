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

Une demande à la fois, 52 questions publiques, AMD Strix Halo : **88 % plus vite que sans MTP**, 40 % plus vite que le MTP d'origine.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/results-qwen4-fr-dark.svg"><img src="../../assets/results-qwen4-fr-light.svg" alt="Barres, tokens par seconde. Qwen4-35B-A3B : 58,3 sans MTP, 78,0 avec son MTP, 109,4 avec SilkMTP ; 88 % plus vite que sans MTP, 40 % plus vite qu’avec son MTP." width="520"></picture>
</p>

| | tokens/s | contre sans MTP | contre MTP d'origine |
|---|---|---|---|
| llama.cpp officiel, sans MTP | 58,3 | référence | |
| llama.cpp officiel, MTP d'origine | 78,0 | +33,8 % [+26,6 ; +42,4] | référence |
| **SilkMTP** (la version publiée, `--silk`) | **109,4** | **+87,7 % [+77,8 ; +100,1]** | **+40,3 % [+37,2 ; +43,5]** |

Une séance le 23 décembre 2026, températures 0 et 1, 208 réponses par ligne. Le second fichier, le « plain », tourne sur le llama.cpp officiel sans rien compiler : +14,2 % [+11,9 ; +16,2] contre le MTP d'origine (89,0 tokens/s, autre séance de la même nuit). Tous les détails : [les mesures](../docs/benchmarks.md).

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
