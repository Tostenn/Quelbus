# QuelBus mobile

L'app QuelBus pour Android et iPhone, en **React Native + Expo** (rendu natif, une seule base de code).
Elle utilise la même API que le site : `https://api.quelbus.ci`.

## Écrans

| Onglet / écran | Ce qu'il fait | API |
|---|---|---|
| **Trajet** | Départ (ou « Ma position »), destination, types de transport, ville | — |
| Choisir un lieu | Autocomplétion, lieux récents, position GPS | `GET /api/suggest` |
| Vos bus | Lignes directes et trajets avec changement | `GET /api/search` |
| Bienvenue | Première ouverture : à quoi sert la position, puis demande d'autorisation | — |
| Dans quel bus êtes-vous ? | Choix de la ligne (celles autour de soi d'abord), puis partage du bus en direct | `GET /api/nearest-stop`, `GET /api/stops/{slug}`, `POST /api/trips` |
| Ligne | Carte plein écran du tracé (montée/descente en avant), sens, horaires, arrêts | `GET /api/lines/{slug}` |
| Arrêt | Lignes qui y passent, arrêts à côté | `GET /api/stops/{slug}` |
| **En direct** | Carte plein écran des bus en ce moment, recherche, détail d'un bus | `GET /api/live` |
| **Près de moi** | Prochains passages estimés aux arrêts proches | `GET /api/arrivals`, `GET /api/nearest-stop` |
| **Lignes** | Toutes les lignes d'une ville, avec filtre | `GET /api/lines` |

La carte est native (MapLibre) avec le fond libre [OpenFreeMap](https://openfreemap.org) (données OpenStreetMap, sans clé d'API).

## Partage du bus en direct

`src/lib/trips.ts` envoie la position par lots (`POST /api/trips/{id}/positions`) tant que l'usager est dans le bus.

Proposé pour les bus seulement, pas pour les gbakas ni les wôrô-wôrôs (`canShareLive`).

- **Android** : service de premier plan avec notification, lancé par l'usager. Le partage continue écran éteint, **sans**
  l'autorisation de position « toujours » (`ACCESS_BACKGROUND_LOCATION` reste bloquée). La Play Console demandera
  de justifier ce service (`FOREGROUND_SERVICE_LOCATION`).
- **iPhone** : le partage marche tant que l'app est à l'écran.

## Organisation

```
src/app/          écrans (Expo Router : un fichier = un écran)
src/components/   composants (cartes de résultat, carte, badges…)
src/lib/          logique sans interface : API, horaires, tarifs, état, GPS (testée)
```

`src/lib/api.ts`, `fares.ts`, `search.ts` reprennent la logique du front web (`front/src/lib`) : gardez-les alignés.

## Commandes

```bash
npm ci              # installer
npm run lint        # lint
npm run typecheck   # TypeScript
npm test            # tests unitaires (src/lib)
```

À lancer avant de pousser. Le workflow de publication refait le typecheck et les tests avant de compiler l'APK.

## Tester sur un téléphone, sans Android Studio

L'app contient du code natif (carte MapLibre) : elle ne tourne pas dans Expo Go, il faut une version compilée.
Tout se fait dans le cloud avec **EAS Build** :

1. Créer un compte sur [expo.dev](https://expo.dev), puis un projet nommé `quelbus`. Reporter son identifiant
   dans `app.json` : `expo.extra.eas.projectId` (et `expo.owner` = votre nom d'utilisateur Expo).
2. Créer un jeton : expo.dev > Account settings > Access tokens. L'ajouter dans GitHub :
   Settings > Secrets and variables > Actions > `EXPO_TOKEN`.
3. GitHub > Actions > **Mobile build (EAS)** > Run workflow, profil `preview`, plateforme `android`.
4. Quand la compilation est finie (sur expo.dev), ouvrir le lien sur le téléphone et installer l'APK.

## Publier l'app sur le site

En attendant le Play Store, la page [quelbus.ci/application](https://quelbus.ci/application) propose l'APK joint à la
**dernière release GitHub**. Le workflow **Publier l'app Android sur le site** compile l'APK, le signe, crée le tag
`mobile-vX.Y.Z` et la release.

### Une seule fois : donner la clé de signature à GitHub

Sur le PC qui a la clé (dossier `~/.quelbus`), dans PowerShell. Chaque commande met la valeur dans le presse-papiers :

```powershell
# 1. à coller dans le secret ANDROID_KEYSTORE_BASE64
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\.quelbus\quelbus-release.jks")) | Set-Clipboard
# 2. à coller dans le secret ANDROID_KEYSTORE_PASSWORD
(Get-Content "$HOME\.quelbus\signing.json" | ConvertFrom-Json).password | Set-Clipboard
```

Les secrets se créent dans GitHub > Settings > Secrets and variables > Actions > *New repository secret*.

> **Gardez une copie du dossier `~/.quelbus` en lieu sûr**, hors du dépôt : GitHub ne permet pas de relire un secret.
> Sans cette clé, plus aucune mise à jour n'est possible chez ceux qui ont installé l'app.

### À chaque version

1. **Changer la version** (pas pour la toute première, déjà prête en 0.1.0) :
   - `mobile/app.json` : `expo.version` (ex. `0.1.1`) **et** `expo.android.versionCode` (+1 à chaque fois) ;
   - `front/src/lib/config.ts` : `APK_VERSION`, la même version.
2. **Pousser sur `main`.**
3. **Tester** : GitHub > Actions > *Publier l'app Android sur le site* > Run workflow, en **décochant** « Créer le tag et
   la release ». L'APK est en bas de la page du lancement (*Artifacts*) : l'installer sur un téléphone.
4. **Publier** : relancer le workflow avec la case cochée. Le bouton du site télécharge aussitôt la nouvelle version.
5. **Mettre le site à jour** sur le serveur : `./deploy/deploy.sh front` (version et taille affichées).
   Si le workflow signale une autre taille, corriger `APK_SIZE` dans `front/src/lib/config.ts` avant.

Première fois : publier la release **avant** de déployer le site, sinon le bouton de téléchargement mène à une erreur.

Le workflow s'arrête avant de compiler si la version est déjà publiée, si `versionCode` n'a pas augmenté ou si le site
annonce une autre version. La page télécharge la release marquée « latest » : si vous créez une release à la main pour
autre chose, décochez « Set as the latest release ».

### Compiler sur son PC

Utile pour tester sans GitHub : `npm ci` puis `npm run apk` donne `mobile/dist/quelbus.apk`, signé. Il faut :

- JDK 17 (`JAVA_HOME`) et le SDK Android (`ANDROID_HOME` ; versions dans
  `node_modules/react-native/gradle/libs.versions.toml`) ;
- la clé de signature dans `~/.quelbus` ;
- sous Windows, remplacer `cmake/3.22.1/bin/ninja.exe` du SDK par [ninja](https://github.com/ninja-build/ninja/releases)
  1.12 ou plus récent : celui du SDK échoue sur les chemins longs (« ninja: error: mkdir »).

### Passage au Play Store

À la création de l'app dans la Play Console, choisir cette même clé comme clé de signature d'application, et la donner à
EAS (`eas credentials`). Sinon, ceux qui ont installé l'APK du site devront le désinstaller avant de passer à la version
du Play Store. Le `versionCode` doit aussi être supérieur à celui du site (`eas build:version:set`, car EAS gère ce
numéro à distance).

## Publier sur les stores

- **Play Store** : profil `production` (fichier `.aab`). Le premier envoi se fait à la main dans la Play Console ;
  ensuite, cocher « submit » dans le workflow envoie automatiquement sur la piste de test interne.
- **App Store** : profil `production`, plateforme `ios`. EAS compile sur ses Mac et gère les certificats
  avec votre compte Apple Developer.

Identifiant de l'app : `ci.quelbus.app` (Android et iOS).

## Pointer vers une autre API

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.10:8000 npx expo start
```
