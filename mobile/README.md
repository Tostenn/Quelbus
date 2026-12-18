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
| Ligne | Carte du tracé (montée/descente en avant), sens, horaires, arrêts | `GET /api/lines/{slug}` |
| Arrêt | Lignes qui y passent, arrêts à côté | `GET /api/stops/{slug}` |
| **Près de moi** | Prochains passages estimés aux arrêts proches | `GET /api/arrivals`, `GET /api/nearest-stop` |
| **Lignes** | Toutes les lignes d'une ville, avec filtre | `GET /api/lines` |

La carte est native (MapLibre) avec le fond libre [OpenFreeMap](https://openfreemap.org) (données OpenStreetMap, sans clé d'API).

## Partage du bus en direct

`src/lib/trips.ts` envoie la position par lots (`POST /api/trips/{id}/positions`) tant que l'usager est dans le bus.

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

La CI (`.github/workflows/ci.yml`, job *Mobile*) lance tout cela et vérifie que l'app compile pour Android.

## Tester sur un téléphone, sans Android Studio

L'app contient du code natif (carte MapLibre) : elle ne tourne pas dans Expo Go, il faut une version compilée.
Tout se fait dans le cloud avec **EAS Build** :

1. Créer un compte sur [expo.dev](https://expo.dev), puis un projet nommé `quelbus`. Reporter son identifiant
   dans `app.json` : `expo.extra.eas.projectId` (et `expo.owner` = votre nom d'utilisateur Expo).
2. Créer un jeton : expo.dev > Account settings > Access tokens. L'ajouter dans GitHub :
   Settings > Secrets and variables > Actions > `EXPO_TOKEN`.
3. GitHub > Actions > **Mobile build (EAS)** > Run workflow, profil `preview`, plateforme `android`.
4. Quand la compilation est finie (sur expo.dev), ouvrir le lien sur le téléphone et installer l'APK.

## Distribuer l'APK sur le site

En attendant le Play Store, la page [quelbus.ci/application](https://quelbus.ci/application) propose l'APK joint à la
**dernière release GitHub**. Il se compile sur un PC, sans EAS :

1. Prérequis : JDK 17 (`JAVA_HOME`), SDK Android (`ANDROID_HOME` ; versions dans
   `node_modules/react-native/gradle/libs.versions.toml`) et la clé de signature dans `~/.quelbus`.
   Sous Windows, remplacer aussi `cmake/3.22.1/bin/ninja.exe` du SDK par [ninja](https://github.com/ninja-build/ninja/releases)
   1.12 ou plus récent : celui du SDK échoue sur les chemins longs (« ninja: error: mkdir »).
2. Nouvelle version : augmenter `expo.version` **et** `expo.android.versionCode` dans `app.json`.
3. `npm ci` puis `npm run apk` : le fichier signé est `mobile/dist/quelbus.apk`.
4. GitHub > Releases > *Draft a new release* : tag `mobile-v0.1.0`, joindre le fichier **sous le nom `quelbus.apk`**,
   laisser « Set as the latest release » coché. Toute release « latest » du dépôt doit contenir ce fichier.
5. Mettre à jour `APK_VERSION` et `APK_SIZE` dans `front/src/lib/config.ts`.

**La clé de signature** (`quelbus-release.jks` et `signing.json`) n'est pas dans le dépôt et ne doit jamais y être.
Sans elle, plus aucune mise à jour n'est possible : gardez-en une copie en lieu sûr.

**Passage au Play Store** : lors de la création de l'app dans la Play Console, choisir cette même clé comme clé de
signature d'application, et la donner à EAS (`eas credentials`). Sinon, ceux qui ont installé l'APK du site devront le
désinstaller avant de passer à la version du Play Store. Le `versionCode` doit aussi être supérieur à celui du site
(`eas build:version:set`, car EAS gère ce numéro à distance).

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
