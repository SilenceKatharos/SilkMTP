<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Un assistant plus léger : arrondi avec soin

[English version](../../docs/guided-4bit.md) · [Retour à SilkMTP](../README.md)

**En une phrase.** Les nombres de l'assistant sont arrondis pour prendre moins de place, et chaque erreur d'arrondi est rattrapée par les nombres suivants : 0,61 point de justesse retrouvé à taille égale.

## Le problème

L'assistant est relu à chaque devinette, il doit donc être petit. Nous rangeons chacun de ses nombres en 4 bits, ce qui ne laisse que 16 valeurs possibles. Déplacer chaque nombre vers la valeur la plus proche est rapide, mais cela efface une partie de ce que l'[entraînement](retrained-head.md) a appris, car ces corrections sont très fines. Sur la validation, l'arrondi simple faisait perdre 0,76 point [0,65 ; 0,88].

## L'idée

Ne pas arrondir chaque nombre dans son coin. En arrondir un, regarder l'erreur, et laisser les suivants la rattraper.

**Un exemple jouet.** Deux nombres, 0,4 et 0,4, doivent être additionnés. Le bon résultat est 0,8. Seuls les nombres entiers sont permis.

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/rounding-fr-dark.svg"><img src="../../assets/rounding-fr-light.svg" alt="Exemple jouet : 0,4 + 0,4 = 0,8, seuls les entiers sont permis. Arrondi simple : résultat 0, erreur 0,8. L’arrondi guidé transmet la première erreur au second nombre : résultat 1, erreur 0,2." width="520"></picture>
</p>

L'arrondi simple donne 0, soit une erreur de 0,8. L'arrondi guidé transmet la première erreur au second nombre et donne 1, soit une erreur de 0,2.

Pris un par un, les nombres ne sont pas mieux placés. Le *résultat*, si.

## Comment ça marche

1. Relever ce qui passe vraiment dans l'assistant, sur 300 réponses de ses leçons.
2. Arrondir colonne après colonne.
3. Après chaque colonne, répartir son erreur sur les colonnes qui restent. Ce qui sert le plus est protégé d'abord.
4. Écrire le fichier dans le format 4 bits habituel.

Cela concerne les 14 matrices touchées par l'entraînement. Le grand tableau du dictionnaire est aussi en 4 bits, avec un arrondi simple. Le format du fichier et la quantité lue ne changent pas : le moteur n'a pas besoin d'être modifié.

## Le gain mesuré

Justesse de la première devinette, sur des textes enregistrés :

| | résultat |
|---|---|
| guidé contre arrondi simple, test | **+0,61 point** [+0,51 ; +0,72] |
| perte restante sur les 14 matrices, validation | 0,015 point [−0,034 ; +0,065], ne se distingue pas de zéro |
| assistant 4 bits entier contre la version non arrondie, test | −0,18 point [−0,25 ; −0,12] |

Le fichier fini pèse 1,36 Go, SilkHead compris. L'effet sur la vitesse n'a pas été chronométré à part.

## L'activer

Rien à faire : le fichier que nous fournissons est déjà arrondi ainsi.

## Le faire pour un autre modèle

1. Partir de l'assistant entraîné, avant tout arrondi.
2. Relever ce qui y passe sur quelques centaines de réponses des **leçons**, jamais du test.
3. Arrondir, puis comparer trois versions sur des textes nouveaux : non arrondie, 4 bits simple, 4 bits guidé.
4. Regarder chaque langue et chaque type de texte, pas seulement la moyenne.

La chaîne complète tourne en environ 21 minutes sur 4 fils de processeur.

## D'où vient l'idée

C'est le principe de [GPTQ](https://arxiv.org/abs/2210.17323) (Frantar et al., 2022), appliqué ici à une tête MTP.

---

[← Un assistant mieux formé](retrained-head.md) · [Accueil](../README.md) · [Un assistant qui hésite comme le modèle →](sampled-drafts.md)
