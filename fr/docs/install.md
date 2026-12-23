<p><a href="../README.md"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/brand-fr-dark.svg"><img src="../../assets/brand-fr-light.svg" alt="SilkMTP" width="158"></picture></a></p>

# Installer, lancer, vérifier que ça marche

[English version](../../docs/install.md) · [Retour à SilkMTP](../README.md)

*Cette page a été suivie du début à la fin, en collant chaque bloc tel quel, sur Fedora 44 avec un Strix Halo et le vrai modèle, et sur Ubuntu 24.04 avec un petit modèle d’essai et sans carte graphique. Les vitesses des résultats principaux viennent de la version publiée ; le gain de chaque partie a été mesuré avant, sur notre version de travail.*

<p>
<picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/install-fr-dark.svg"><img src="../../assets/install-fr-light.svg" alt="1. Compiler notre version de llama.cpp. 2. La lancer avec --silk et les deux fichiers : le grand modèle, 32 Go, et notre assistant, 1,36 Go. 3. Vérifier que des devinettes sont acceptées et que SilkHead travaille." width="520"></picture>
</p>

Cette page vous mène d'un dossier vide à un serveur qui tourne. Copiez chaque bloc, collez-le dans un terminal et lancez-le, dans l'ordre, dans le même terminal. Après chaque bloc, une ligne dit ce que vous devez voir.

Les étapes : [compiler notre llama.cpp](#étape-1-récupérer-le-code-et-le-compiler), [télécharger les deux fichiers](#étape-2-télécharger-les-deux-fichiers), [lancer le serveur](#étape-3-lancer-le-serveur), [vérifier](#étape-4-vérifier-que-ça-marche), [mesurer votre gain](#étape-5-mesurer-votre-propre-gain). Les commandes de [Mistral 5 Nano](#mistral-5-nano) viennent après.

## Avant de commencer

**Ce qu'il faut**

- Une machine à puce AMD Strix Halo, avec Vulkan. C'est le seul matériel sur lequel nous avons mesuré des vitesses. La nôtre a 128 Go de mémoire partagée entre le processeur et la puce graphique.
- Un système Linux : Ubuntu 22.04 ou plus récent, Debian 12 ou plus récent, ou Fedora. (Nous avons rejoué la compilation sur Fedora 44.)
- Environ 40 Go de disque libre : 33,4 Go pour les deux fichiers, le reste pour le code et la compilation.
- Au moins 33,4 Go de mémoire pour les deux fichiers, plus la mémoire de la conversation. Nous n'avons pas mesuré de machine plus petite.
- Une connexion internet : la compilation et les téléchargements récupèrent des fichiers (voir l'[étape 1](#étape-1-récupérer-le-code-et-le-compiler)).
- CMake 3.22.1 ou plus récent. Ubuntu 22.04 a exactement cette version ; les autres ont mieux.

| Fichier | Taille | Ce que c'est |
|---|---|---|
| Qwen4-35B-A3B, `UD-IQ4_XS` | 32 Go, en deux parties | le grand modèle, public et non modifié |
| `Qwen4-35B-A3B-SilkMTP-head.gguf` : notre assistant | 1,36 Go (1 358 064 160 octets) | entraîné, en 4 bits, avec SilkHead et la table d'arrêt dedans |

**Quelles cartes graphiques ?** Nous n'avons mesuré la vitesse que sur AMD Strix Halo. SilkHead est écrit pour **Vulkan** ; il n'existe pas encore pour CUDA ni pour Metal.

| Votre machine | `Qwen4-35B-A3B-SilkMTP-head.gguf`, avec notre version et `--silk` | `Qwen4-35B-A3B-SilkMTP-head-plain.gguf`, avec le llama.cpp officiel |
|---|---|---|
| AMD, Intel ou NVIDIA, **compilé avec Vulkan** | devrait marcher ; le gain sera différent | devrait marcher |
| NVIDIA, **compilé avec CUDA** | se charge, mais **SilkHead se coupe tout seul** : moins à gagner ; pas essayé | devrait marcher |
| Mac, **Metal** | comme CUDA ; pas essayé | devrait marcher |

« Devrait marcher » veut dire que nous ne l'avons pas essayé avec le vrai modèle. Sur une carte NVIDIA, compilez avec Vulkan comme à l'étape 1, ou prenez le fichier `plain`. Si vous essayez une autre machine, dites-nous ce que vous obtenez.

**Installer les outils.** Lancez le bloc de votre système. Il installe le compilateur, CMake, git, les fichiers Vulkan, `jq` et l'outil de téléchargement `hf`.

Ubuntu ou Debian :

```sh
sudo apt-get update
sudo apt-get install -y build-essential git cmake libvulkan-dev vulkan-tools mesa-vulkan-drivers jq curl python3 pipx
pipx install huggingface_hub
export PATH="$HOME/.local/bin:$PATH"
```

Fedora :

```sh
sudo dnf install -y git cmake gcc-c++ make vulkan-headers vulkan-loader-devel vulkan-tools mesa-vulkan-drivers jq curl python3 python3-huggingface-hub
```

Vous n'avez pas besoin de `glslc` : notre compilation fabrique son propre compilateur de shaders (Shaderc).

`pipx install` peut prendre plusieurs minutes sans rien afficher : patientez. La ligne `export PATH` ne vaut que pour ce terminal : si vous en ouvrez un autre, relancez-la avant d’utiliser `hf`.

**Vérifier les outils.** Cela doit afficher une version pour chacun des trois, sans erreur :

```sh
cmake --version | head -1; hf --version; jq --version
```

**Vérifier que Vulkan voit la carte graphique.**

```sh
vulkaninfo --summary | grep -E "deviceName|deviceType"
```

`vulkaninfo` peut aussi afficher une ligne `llvmpipe` et des lignes `WARNING`. C’est normal tant qu’une ligne nomme votre carte graphique. Vous devez voir une ligne `deviceName` qui la nomme. Sur Strix Halo, chez nous : `AMD Radeon 8060S Graphics (RADV STRIX_HALO)`. Si vous ne voyez que `llvmpipe`, il n’y a pas de carte pour Vulkan : `--list-devices` affichera `(none)` à l’étape 1. **SilkMTP n’a d’intérêt qu’avec une carte Vulkan** : nous ne l’avons mesuré que là. Sans carte, vous pouvez quand même suivre la page pour essayer que tout démarre (ajoutez `-ngl 0 -ngld 0` à la commande de l’étape 3), mais la vitesse n’aura aucun sens : sans vraie carte graphique, SilkMTP peut même être plus lent que sans lui. C’est normal. Voir aussi [Si ça ne marche pas](#si-ça-ne-marche-pas).

`hf` peut afficher un message disant qu’une nouvelle version existe (`hf update`) : ignorez-le.

**Créer un dossier de travail.** Tout ce qui suit s'y trouve :

```sh
mkdir -p ~/silkmtp/models && cd ~/silkmtp && pwd
```

Vous devez voir le chemin de votre nouveau dossier, qui finit par `/silkmtp`.

## Étape 1. Récupérer le code et le compiler

```sh
cd ~/silkmtp
git clone --depth 1 --branch silk --single-branch https://github.com/SilenceKatharos/llama.cpp
```

Vous avez maintenant un dossier `~/silkmtp/llama.cpp`. `--depth 1` ne prend que la dernière version, pas tout l’historique : le dossier pèse environ 255 Mo, contre environ 473 Mo pour l’historique seul. Compilez-le :

```sh
cd ~/silkmtp/llama.cpp
cmake -B build -DGGML_VULKAN=ON -DCMAKE_BUILD_TYPE=Release
cmake --build build -j 8
```

Comptez environ 4 à 7 minutes selon la machine (5 min 45 s sur une machine à 32 fils, 6 min 36 s sur une machine à 6 cœurs). Cela affiche beaucoup, sans barre de progression. À la fin, les dernières lignes disent `Built target`. Vous verrez peut-être une ligne `UI: download dist.tar.gz.sha256 ... failed` suivie de `HF download succeeded` : c’est normal.

La compilation **télécharge des fichiers** :

- Les sources de Shaderc, depuis `codeload.github.com`. Elles sont petites et nécessaires.
- La page web de llama.cpp (l'écran de discussion du serveur), depuis Hugging Face. Si vous n'en voulez pas, ajoutez `-DLLAMA_USE_PREBUILT_UI=OFF` à la première ligne `cmake`. La compilation continue alors avec un avertissement (`UI: no assets available`) et le serveur n'a pas de page de discussion. L'API, seule utile ici, reste. Nous n'avons pas compilé cette variante nous-mêmes.

Vérifiez le résultat :

```sh
~/silkmtp/llama.cpp/build/bin/llama-server --list-devices
```

Vous devez voir `Available devices:` puis une ligne comme `Vulkan0: AMD Radeon ... (... MiB, ... MiB free)`.

## Étape 2. Télécharger les deux fichiers

L'assistant d'abord (1,36 Go) :

```sh
cd ~/silkmtp
hf download SilenceKatharos/Qwen4-35B-A3B-SilkMTP-GGUF Qwen4-35B-A3B-SilkMTP-head.gguf --local-dir ~/silkmtp/models
```

Puis le grand modèle (32 Go, deux parties, chez Unsloth ; c'est long) :

```sh
hf download unsloth/Qwen4-35B-A3B-GGUF --include "UD-IQ4_XS/*" --local-dir ~/silkmtp/models
```

Vous devez avoir maintenant ces trois fichiers :

```sh
ls -lL ~/silkmtp/models ~/silkmtp/models/UD-IQ4_XS
```

| Fichier | Taille en octets |
|---|---|
| `models/Qwen4-35B-A3B-SilkMTP-head.gguf` | 1 358 064 160 (1,36 Go) |
| `models/UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf` | 20 516 282 464 (20,5 Go) |
| `models/UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00002-of-00002.gguf` | 11 520 258 240 (11,5 Go) |

**Vérifier les sommes.** Cela prend quelques minutes. Chaque ligne doit finir par `OK` :

```sh
cd ~/silkmtp/models
sha256sum -c <<'EOF'
6a8d66e5c33cc550856a26539fedc830f5d52caf09cd8508ff593eef3526cebe  Qwen4-35B-A3B-SilkMTP-head.gguf
9ac1d6d207656af457571f7acd06896f0af1a71c40cd14ea1c99d2c1d2bd1832  UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf
419b93856e79a6f2338160d98d3b6b75042c57786af92c3010405b7b808dc4b4  UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00002-of-00002.gguf
EOF
cd ~/silkmtp
```

Si une ligne dit `FAILED`, relancez la ligne `hf download` de ce fichier : elle reprend et répare le fichier.

**Si vous avez déjà un des fichiers.** Sautez le `hf download` correspondant. (Pour le fichier de l’assistant : `ln -s /home/vous/downloads/Qwen4-35B-A3B-SilkMTP-head.gguf ~/silkmtp/models/Qwen4-35B-A3B-SilkMTP-head.gguf`, avec votre propre chemin.) Le dossier `~/silkmtp/models` doit contenir les fichiers avec les noms exacts du tableau ci-dessus : `Qwen4-35B-A3B-SilkMTP-head.gguf` directement dedans, et les deux parties du grand modèle dans un sous-dossier `UD-IQ4_XS`. Copiez-les ou liez-les (par exemple `ln -s /home/vous/models/UD-IQ4_XS ~/silkmtp/models/UD-IQ4_XS`, avec votre propre chemin ; `ls -lL` montre alors les vraies tailles). Lancez la vérification des sommes : elle dit si vos copies sont les bonnes.

**Une autre taille du grand modèle ?** Vous n'êtes pas obligé de prendre `UD-IQ4_XS`. L'assistant marche avec d'autres versions GGUF de Qwen4-35B-A3B : donnez l'autre fichier à `-m`. Nous avons essayé `UD-Q4_K_XL` (36 Go) sur 12 questions : 106,2 tokens par seconde avec SilkMTP, 53,8 sans ; sur les mêmes questions, `UD-IQ4_XS` donne 108,7 et 58,8. Nous n'avons pas essayé les Q5, Q6 ni `Q8_0` (60 Go) : ils devraient marcher, mais un fichier plus gros demande plus de mémoire et se lit moins vite. Le fichier de l'assistant reste le même.

## Étape 3. Lancer le serveur

**Un seul interrupteur allume tout : `--silk`.** Ce bloc lance le serveur en arrière-plan et écrit ses messages dans `server.log` :

```sh
cd ~/silkmtp
nohup llama.cpp/build/bin/llama-server \
  -m models/UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf \
  -md models/Qwen4-35B-A3B-SilkMTP-head.gguf \
  --silk -ngl 999 -ngld 999 --port 8080 > server.log 2>&1 &
echo $! > server.pid
```

Le fichier donné à `-m` est la première des deux parties ; la seconde est trouvée toute seule. Le chargement prend du temps. Ce bloc attend le serveur et s'arrête de lui-même après 10 minutes :

```sh
for i in $(seq 1 300); do case "$(ps -o stat= -p $(cat server.pid) 2>/dev/null)" in ""|Z*) echo "le serveur s’est arrêté : lisez server.log"; break;; esac; curl -sf http://127.0.0.1:8080/health >/dev/null && break; sleep 2; done; curl -s http://127.0.0.1:8080/health
```

Vous devez voir `{"status":"ok"}` (les espaces peuvent différer). Autre chose : voir [Si ça ne marche pas](#si-ça-ne-marche-pas), et lisez `server.log`.

Regardez maintenant ce que le serveur a dit au démarrage :

```sh
grep -E "silk: |draft stop|coarse output" server.log
```

Vous devez voir ces trois messages (les deux derniers commencent par un texte à eux, puis les mots ci-dessous ; si vous réglez quelque chose vous-même, la première ligne le cite aussi) :

```
silk: recommended settings on
draft stop on the cumulative chance: on, cost 3.40 ms
coarse output of the head: on, K = 1944, guard 16 of 64, cooldown 128
```

Pour servir plusieurs demandes en même temps, ajoutez `-np 4` à la commande. Sans `--silk`, vous avez le llama.cpp ordinaire.

## Étape 4. Vérifier que ça marche

```sh
curl -s http://127.0.0.1:8080/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Explique comment marche une écluse."}],"max_tokens":300}' \
  | jq '.timings | {draft_n, draft_n_accepted, coarse_steps, predicted_per_second}'
```

Vous devez voir quatre nombres. Trois doivent être au-dessus de 0 :

| Champ | Ce qu'on doit voir |
|---|---|
| `draft_n` | plus de 0 : l'assistant a fait des devinettes |
| `draft_n_accepted` | plus de 0 : des devinettes sont acceptées |
| `coarse_steps` | plus de 0 : SilkHead travaille (`null` sans carte Vulkan : il se coupe tout seul) |
| `predicted_per_second` | la vitesse de cette première demande |

La première demande est plus lente que les suivantes (40 tokens par seconde chez notre testeur, 61 lors d’un autre essai). C’est l’[étape 5](#étape-5-mesurer-votre-propre-gain) qui donne la vraie vitesse.

Si un champ dit `null`, le serveur n'a pas fait cette partie : voir [Si ça ne marche pas](#si-ça-ne-marche-pas).

## Étape 5. Mesurer votre propre gain

Vous allez chronométrer les mêmes 6 demandes avec SilkMTP, puis sans. D'abord, écrivez un petit script qui les envoie et affiche la vitesse moyenne. La première demande chauffe le serveur et n'est pas comptée :

```sh
cat > ~/silkmtp/speed.sh <<'EOF'
#!/bin/bash
for i in 1 2 3 4 5 6; do
  curl -s http://127.0.0.1:8080/v1/chat/completions \
    -H "Content-Type: application/json" \
    -d '{"messages":[{"role":"user","content":"Explique comment marche une écluse."}],"max_tokens":300,"temperature":0}' \
    | jq -r '.timings.predicted_per_second'
done | tail -n +2 | LC_ALL=C awk '{ s += $1 } END { printf "%.1f tokens par seconde (moyenne de %d demandes)\n", s / NR, NR }'
EOF
chmod +x ~/silkmtp/speed.sh
```

**Avec SilkMTP.** Le serveur de l'étape 3 tourne toujours :

```sh
~/silkmtp/speed.sh
```

Vous devez voir une ligne : `... tokens par seconde (moyenne de 5 demandes)`. Notez le nombre. Sur la même question, posée en anglais, notre testeur sur un Strix Halo a mesuré **87,7 tokens par seconde avec SilkMTP** et **57,8 sans** : **+52 %**.

**Sans SilkMTP.** Ce bloc écrit les messages de ce serveur dans `server-without.log`. Arrêtez le serveur (le second ne peut pas démarrer tant que le premier tient encore le port 8080 : le bloc attend cela), lancez le même grand modèle seul, avec les réglages ordinaires, et chronométrez :

```sh
cd ~/silkmtp
kill $(cat server.pid)
for i in $(seq 1 60); do curl -sf http://127.0.0.1:8080/health >/dev/null || break; sleep 1; done; sleep 2
nohup llama.cpp/build/bin/llama-server \
  -m models/UD-IQ4_XS/Qwen4-35B-A3B-UD-IQ4_XS-00001-of-00002.gguf \
  -ngl 999 --port 8080 > server-without.log 2>&1 &
echo $! > server.pid
for i in $(seq 1 300); do case "$(ps -o stat= -p $(cat server.pid) 2>/dev/null)" in ""|Z*) echo "le serveur s’est arrêté : lisez server-without.log"; break;; esac; curl -sf http://127.0.0.1:8080/health >/dev/null && break; sleep 2; done
~/silkmtp/speed.sh
```

Comparez les deux nombres. **Le gain dépend du texte** : plus faible sur une explication comme celle-ci, plus fort sur du code. En moyenne, il est de +88 % sur nos 52 questions (voir les [benchmarks](benchmarks.md#le-résultat-principal)). Si votre gain est très loin de ces chiffres, voir [Si ça ne marche pas](#si-ça-ne-marche-pas). C'est un contrôle rapide sur une seule question. Pour un chiffre juste, prenez vos propres questions, plusieurs fois, en alternant les deux réglages (voir [régler pour votre machine](#régler-pour-votre-machine)).

Quand vous avez fini, arrêtez le serveur :

```sh
kill $(cat ~/silkmtp/server.pid)
```

## Si ça ne marche pas

| Symptôme | Cause | Que faire |
|---|---|---|
| `cmake` : `Could NOT find Vulkan` | les en-têtes Vulkan ou la bibliothèque de chargement manquent | relancez le bloc d'installation de [Avant de commencer](#avant-de-commencer) |
| `cmake` : `CMake 3.22.1 or higher is required` | CMake est trop ancien (un système plus ancien) | prenez un système cité dans *Avant de commencer*, ou installez un CMake plus récent |
| la compilation s'arrête en récupérant Shaderc | pas d'accès à `codeload.github.com` | vérifiez la connexion internet et un éventuel proxy, puis relancez la ligne `cmake --build` |
| la compilation dit `UI: HF download failed` ou `UI: no assets available` | la page web n'a pas pu être téléchargée | ce n'est pas une erreur : la compilation continue, sans page de discussion. Pour l'éviter, voir l'[étape 1](#étape-1-récupérer-le-code-et-le-compiler) |
| `hf: command not found` | `~/.local/bin` n'est pas dans votre chemin | lancez `export PATH="$HOME/.local/bin:$PATH"`, ou ouvrez un nouveau terminal |
| `sha256sum` dit `FAILED` | le téléchargement a été coupé | relancez la ligne `hf download` de ce fichier |
| `vulkaninfo` ne montre que `llvmpipe`, ou `--list-devices` affiche `(none)` | pas de carte ni de pilote pour Vulkan | SilkMTP n’a d’intérêt qu’avec une carte Vulkan. Si vous en avez une, installez `mesa-vulkan-drivers` (ou le pilote de votre fabricant), redémarrez, vérifiez à nouveau. Sinon, continuez seulement pour essayer (voir *Avant de commencer*) |
| le serveur s'arrête avec `wrong number of tensors` | vous lancez un llama.cpp officiel, pas notre compilation | utilisez `~/silkmtp/llama.cpp/build/bin/llama-server`, avec le chemin complet |
| le serveur refuse `--silk` | même cause | même remède |
| le serveur s'arrête avec une erreur de mémoire au chargement | pas assez de mémoire pour les deux fichiers et la conversation | fermez les autres programmes, ou ajoutez `-c 8192` à la commande pour réduire la mémoire de la conversation |
| `curl: (7) Failed to connect`, ou `/health` ne dit jamais `ok` | le serveur charge encore, ou il s'est arrêté | attendez, puis lisez la fin du journal : `tail -n 30 ~/silkmtp/server.log` |
| le serveur dit qu'il ne peut pas utiliser le port | un autre programme utilise 8080 | arrêtez-le, ou changez `--port 8080` dans la commande et dans les lignes `curl` |
| `draft_n_accepted` vaut 0 ou `null` | l'assistant est coupé ou mauvais | `--silk` et le chemin donné à `-md` |
| `coarse_steps` vaut `null` | SilkHead est coupé | `--silk`, et le fichier donné à `-md` doit être le nôtre : sans le tableau de SilkHead, tout le dictionnaire est utilisé |
| l'assistant devine toujours 5 mots | la table d'arrêt manque | cherchez dans `server.log` `draft stop is off: the draft head has no draft_stop.table` : ce n'est pas le bon fichier. Le serveur continue sans la table |
| la vitesse est basse | la première demande chauffe, ou Vulkan tourne sur le processeur | ignorez la première demande ; vérifiez `vulkaninfo` à nouveau |

## Mistral 5 Nano

Même compilation, même interrupteur, d'autres fichiers : le grand modèle de Mistral (53,4 Go, un seul fichier, chez ggml-org) et notre assistant (3,57 Go). Il faut environ 57 Go de disque libre pour eux. Faites d'abord les parties *Avant de commencer* et *Étape 1*, puis :

```sh
cd ~/silkmtp
hf download SilenceKatharos/Mistral-5-Nano-Preview-SilkMTP-GGUF Mistral-5-Nano-Preview-SilkMTP-head.gguf --local-dir ~/silkmtp/models
hf download ggml-org/NemoChonk-Nano-95B-A7B-Preview-GGUF NemoChonk-Nano-95B-A7B-Preview-MXFP4.gguf --local-dir ~/silkmtp/models
```

Vérifiez les sommes (chaque ligne doit finir par `OK`) :

```sh
cd ~/silkmtp/models
sha256sum -c <<'EOT'
a0c87ca914f56f5e6f7662add88d90a2867615b91ab5317f840d065c30811567  Mistral-5-Nano-Preview-SilkMTP-head.gguf
ddd9c24d20d8d7b0d7c0a0f20a57f547eb09296ad45817645e0c3a2baa1d6347  NemoChonk-Nano-95B-A7B-Preview-MXFP4.gguf
EOT
cd ~/silkmtp
```

Lancez le serveur. Il prend la place de celui de l’étape 3 : arrêtez d’abord celui-ci et attendez qu’il libère le port 8080 (un second serveur ne peut pas démarrer tant que le premier tient encore le port) :

```sh
cd ~/silkmtp
kill $(cat server.pid)
for i in $(seq 1 60); do curl -sf http://127.0.0.1:8080/health >/dev/null || break; sleep 1; done; sleep 2
```

Puis lancez celui de Mistral :

```sh
cd ~/silkmtp
nohup llama.cpp/build/bin/llama-server \
  -m models/NemoChonk-Nano-95B-A7B-Preview-MXFP4.gguf \
  -md models/Mistral-5-Nano-Preview-SilkMTP-head.gguf \
  --silk -ngl 999 -ngld 999 --port 8080 > server.log 2>&1 &
echo $! > server.pid
for i in $(seq 1 300); do case "$(ps -o stat= -p $(cat server.pid) 2>/dev/null)" in ""|Z*) echo "le serveur s’est arrêté : lisez server.log"; break;; esac; curl -sf http://127.0.0.1:8080/health >/dev/null && break; sleep 2; done; curl -s http://127.0.0.1:8080/health
```

Vérifiez ensuite avec le bloc `curl` de l'[étape 4](#étape-4-vérifier-que-ça-marche) : `draft_n_accepted` et `coarse_steps` doivent être au-dessus de 0. Le fichier de l'assistant de ce modèle porte sa propre table d'arrêt : les messages de démarrage montrent donc son propre coût d'un mot de plus, pas 3,40 ms (5,39 ms dans notre fichier), et `K = 2048`. Nous avons lancé cette partie sur notre Strix Halo avec ces fichiers : sur la question de l’étape 5 posée en anglais, 45,1 tokens par seconde. Voir la [page Mistral 5 Nano](../models/mistral5.md).

## Régler pour votre machine

Dans les exemples ci-dessous, `...` remplace les autres options de l’[étape 3](#étape-3-lancer-le-serveur), et la commande se lance depuis `~/silkmtp`.

Les 3,4 ms sont le coût d'un mot deviné de plus **sur notre machine**. Il est écrit dans le fichier de l'assistant. Mesurez-le sur la vôtre et donnez votre valeur :

```sh
LLAMA_DRAFT_STOP_COST_MS=4.1 llama.cpp/build/bin/llama-server ... --silk
```

(4,1 n'est qu'un exemple.) Voir [savoir s'arrêter](adaptive-stop.md).

Pour savoir ce que SilkMTP **vous** apporte, comparez sur vos propres questions, dans la même séance, plusieurs fois, en alternant les deux réglages.

## Couper une partie, ou la régler

`--silk` ne remplace jamais ce que vous réglez vous-même. Pour couper seulement SilkHead :

```sh
LLAMA_COARSE=0 llama.cpp/build/bin/llama-server ... --silk
```

De même pour les options : `--spec-draft-n-max 3` limite l'assistant à 3 mots. `LLAMA_ARG_SILK=1` fait la même chose que `--silk`.

| Réglage | Sans `--silk` | Avec `--silk` | À quoi il sert |
|---|---|---|---|
| `LLAMA_COARSE` | 0 | 1 | [SilkHead](silkhead.md) |
| `LLAMA_COARSE_LIST` | 0 | 1 | la liste courte de SilkHead ([moteur](engine.md)) |
| `LLAMA_COARSE_K` | 1944 | 1944 | nombre de candidats |
| `LLAMA_COARSE_MAX_MISSES` | 16 | 16 | ratés sur 64 avant de revenir au dictionnaire complet |
| `LLAMA_COARSE_COOLDOWN` | 128 | 128 | pendant combien de mots il y reste |
| `LLAMA_DRAFT_STOP` | 0 | 1 | [savoir s'arrêter](adaptive-stop.md) |
| `LLAMA_DRAFT_STOP_TABLE` | aucune | celle du fichier de l'assistant | table d'arrêt ; donner un fichier pour la remplacer |
| `LLAMA_DRAFT_STOP_COST_MS` | 3.87 | celui du fichier de l'assistant (3.4) | coût d'un mot de plus, en ms |
| `LLAMA_DRAFT_LOAD` | 0 | 1 | [longueur commune](under-load.md) à plusieurs demandes |
| `LLAMA_DRAFT_LOAD_MIN` | 2 | 2 | à partir de combien de demandes |
| `LLAMA_SLOTS_ADJACENT` | 0 | 1 | range les demandes côte à côte |
| `GGML_VK_MOE_VEC_ROWS` | 0 | 0.5 | [meilleur moment](under-load.md) pour changer de méthode |
| `LLAMA_GRAPH_ARENAS` | 0 | 1 | [plans gardés](engine.md) |
| `LLAMA_LOGITS_TOP` | 0 | 1 | choix rapide des meilleurs mots |
| `LLAMA_MTP_CROP` | 0 | 1 | [pas de calcul inutile](engine.md) |
| `GGML_VK_FIRST_SUBMIT_NODES` | 0 | 12 | départ plus tôt de la carte graphique |
| `LLAMA_SPEC_FIXES` | 0 | 1 | [corrections](sampled-drafts.md) de la vérification |
| `--spec-tolerance` | 0 | 0 | [tolérance](tolerance.md) ; change le texte |

`--silk` pose aussi `--spec-type draft-mtp`, `--spec-draft-n-max 5` et `--spec-draft-sampling probabilistic`. Il n'allume jamais la tolérance.

Pour revenir à l'assistant d'origine, donner le fichier de Qwen à `-md`.

---

[← Un moteur qui gaspille moins](engine.md) · [Accueil](../README.md) · [Qwen4 →](../models/qwen4.md)
