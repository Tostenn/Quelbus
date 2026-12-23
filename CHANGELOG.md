# Journal des modifications

Toutes les évolutions notables du projet sont consignées ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le projet adhère au [versionnage sémantique](https://semver.org/lang/fr/).

## [Non publié]

### Ajouté

- Arrivée des bus en direct : quand un bus suivi en direct n'a pas encore passé votre arrêt, QuelBus dit dans combien de minutes il y arrive, d'après sa position et le temps habituel de chaque tronçon (vitesse moyenne de bus en ville là où rien n'est encore relevé). Sur « Bientôt près de vous », la fiche d'une ligne et l'onglet « Près de moi » de l'app.
- Pendant les fêtes (1er décembre au 6 janvier), un bonnet de Noël se balance sur le « Q » de « Quel bus prendre ? » et coiffe le premier cercle du logo.

### Retiré

- Dons par Paystack mis de côté pour le moment : page `/soutenir`, page de remerciement, encart de l'accueil, onglet « Dons » du tableau de bord, routes `/api/donations` et webhook Paystack, réglages `PAYSTACK_*` et `VITE_DONATIONS`. La table `donations` reste en base, intacte.

### Modifié

- « Je suis dans ce bus » n'est plus proposé pour les gbakas et les wôrô-wôrôs, sur le site et dans l'app.
- App mobile : « Ma position » est mesurée avec le GPS au moment de chercher (elle pouvait être ancienne ou fausse de 200 m, et faire perdre des lignes), une position trop floue est signalée, et le filtre de transport ne reste plus d'une ouverture à l'autre.
- Changements de bus plus lisibles : quand les deux arrêts portent le même nom (un de chaque côté de la route), QuelBus écrit « Changement à Station Mobile · l’arrêt du 90 est à 47 m » au lieu de « de Station Mobile à Station Mobile ». Même logique au départ et à l’arrivée, et élision des noms (« d’Adjamé »).
- Email d'inscription réécrit : les contributeurs sont invités sur le groupe WhatsApp et à vérifier une ligne ; les utilisateurs apprennent qu'ils seront prévenus des nouveautés par email et qu'un groupe WhatsApp existe pour échanger.
- La vidéo de présentation de l'accueil est maintenant celle de YouTube (lecteur chargé au clic, sans cookies) ; les fichiers vidéo locaux sont retirés.
- Bandeau de chiffres : sur ordinateur, les quatre chiffres tiennent sur une ligne (le bloc « 3 transports » n'est plus affiché que sur mobile).
- Le site passe à l'adresse https://quelbus.ci : adresse canonique, balises de partage, image d'aperçu, `robots.txt`, `sitemap.xml`, URL de retour Paystack. L'ancienne adresse quelbus.monradar.ci reste autorisée par l'API.
- La vidéo de présentation « QuelBus en 30 secondes » revient sur la page d'accueil.
- Signalement d'erreur : le formulaire s'ouvre dans une fenêtre (par le bas sur mobile, au centre sur grand écran), avec les types d'erreur en options cliquables et un écran de confirmation « Merci ! On corrige. ».
- Les textes d'inscription, de partage et l'email de confirmation parlent d'une application déjà en ligne : on s'inscrit pour les nouveautés, pour contribuer ou pour soutenir.
- La base de données passe de MySQL à PostgreSQL ; les tests utilisent une base PostgreSQL dédiée.

### Ajouté

- Page `/parcours` : les grandes étapes du projet et leurs dates, puis ce qui arrive. Elle remplace le bloc « Ce que fait QuelBus » de l'accueil. Étapes à compléter dans `front/src/lib/milestones.ts`.
- Parcours : arrivée de Boubacar Sow dans le projet (1er novembre 2026), avec sa photo et son profil LinkedIn.
- Les caps de visites et de trajets recherchés (1 000, 5 000, 10 000, 25 000…) s'ajoutent seuls au parcours, à la date où ils sont franchis (`GET /api/stats/milestones`, calculé depuis `daily_stats`). `php artisan stats:milestones` les affiche.
- Accueil et page parcours : présentation de l'application Android, avec un accès à l'installation.
- App mobile : onglet « En direct », avec les bus en ce moment sur une carte plein écran. La fiche d'une ligne a aussi sa carte en plein écran, avec un panneau à glisser et les bus en direct.
- Après « Rejoins-moi ici », QuelBus demande « Vous êtes dans un bus ? » : l'usager choisit sa ligne (celles qui passent autour de lui d'abord) et sa position continue d'être partagée en direct, jusqu'à ce qu'il arrête.
- App mobile : « Je suis dans ce bus » montre le bus en direct depuis la fiche d'une ligne ou l'accueil. Sur Android, le partage continue écran éteint, avec une notification, et se coupe seul après 3 heures.
- App mobile : à la première ouverture, un écran explique à quoi sert la position et propose de la partager.
- Page `/application` : téléchargement de l’application Android (APK) avec les étapes d’installation, en attendant le Play Store. Le fichier est joint aux releases GitHub ; le workflow « Publier l’app Android sur le site » le compile, le signe et crée le tag et la release (`npm run apk` fait la compilation sur un PC).
- Sitemap mis à jour chaque heure par le planificateur Laravel (`sitemap:generate`), dans le fichier servi (`SITEMAP_PATH`), réécrit seulement s'il change. Le déploiement du front le régénère aussi.
- Index des recherches : chaque recherche est enregistrée en file d'attente et rattachée à un arrêt de départ et un arrêt d'arrivée (position GPS comprise), avec les lignes proposées. Aucune IP ni position exacte n'est gardée.
- Pages trajet `/trajets/depart--arrivee` : « Quel bus pour aller de A à B ? », avec la réponse, les autres trajets vers la même destination et depuis le même départ. Dans le sitemap à partir de 3 recherches.
- Tableau de bord, « Usage de l'appli » sur 7, 30 ou 90 jours : trajets, départs et destinations les plus recherchés, lignes les plus proposées et les plus consultées, combinaisons, trajets sans réponse, heures et jours de recherche, taux de réponse, croissance.

- Page « trajet » pour les combinaisons : tout le trajet sur une seule carte (une couleur par transport, la marche en pointillés, les changements marqués) et une frise montée → bus → changement → bus → arrivée, avec suivi de position sur l'ensemble du trajet. Plus besoin d'ouvrir chaque ligne.
- Skill de design « Impeccable » dans `.claude/skills/` pour garder une interface soignée lors des prochaines évolutions.
- Combinaisons de lignes : sans ligne directe à moins de 500 m à pied, QuelBus propose où changer de bus (un changement, deux en dernier recours). Les propositions imitent un habitué : bus SOTRA d'abord, changement dans les grandes gares, peu de marche, pas de détour ni de bus pour quelques centaines de mètres.
- Commande `php artisan transit:route "départ" "arrivée"` pour vérifier les propositions sur les vraies données.
- Newsletter dans le tableau de bord : rédaction en Markdown avec aperçu en direct, `{prenom}` remplacé par le prénom, email de test à soi-même, choix du public (tous, utilisateurs, contributeurs), historique des envois.
- Lien de désinscription dans chaque email (page de confirmation et désinscription « en un clic » de Gmail / Outlook). Une personne désinscrite qui se réinscrit est réactivée.
- Bouton « Rejoins-moi ici » (accueil et recherche) : partage sa position sur WhatsApp sans définir de trajet, avec l'arrêt le plus proche comme repère. La personne qui reçoit le lien voit quel bus prendre pour venir.
- API `GET /api/nearest-stop?lat=&lng=` : arrêt le plus proche d'une position (500 m au plus).
- Page d'accueil de présentation du projet (`front/`) : le problème, le fonctionnement, ce que QuelBus fait et ne fait pas, l'appel aux contributeurs et la feuille de route.
- Page contact `/contact` pour s'inscrire au lancement : prénom, nom, email, profil (utilisateur, contributeur, les deux) et message facultatif.
- API Laravel `POST /api/subscribers` (`back/`) : validation en français, email unique, limite de 6 requêtes par minute, champ piège contre les robots.
- Commande `php artisan subscribers:export` pour exporter les inscriptions en CSV.
- Animation du logo à l'arrivée et à chaque changement de page (désactivée si l'appareil limite les animations).
- Référencement et partage pour https://quelbus.monradar.ci : image d'aperçu 1200×630, balises Open Graph et Twitter, adresse canonique et titre par page, `robots.txt` et `sitemap.xml`.
- Email de confirmation après inscription, adapté au profil (utilisateur, contributeur, les deux), aux couleurs du site et envoyé en file d'attente.
- Boutons de partage après l'inscription (WhatsApp, Facebook, X, LinkedIn, Telegram, copier le lien, partage natif sur mobile), avec un texte et un message pré-rempli adaptés au profil.
- Icônes [Phosphor](https://phosphoricons.com) sur les boutons, les étapes, les cartes contributeurs et le formulaire.
- Scraper des lignes de bus d'Abidjan (`scraper/`) : 1234 sens de circulation SOTRA, gbaka et woro-woro, 6423 arrêts avec coordonnées et tracés.
- Base de données PostgreSQL : tables `lines`, `line_directions`, `stops`, `direction_stops`, et commande `php artisan transit:import` (relançable, transactionnelle, rapport d'anomalies, option `--prune`).
- Moteur de recherche « quel bus prendre » : lignes directes à moins de 300 m du départ et de l'arrivée, dans le bon sens, avec arrêts de montée et de descente ; élargissement automatique à 500 puis 800 m ; boucles gérées.
- Écran de recherche (`/recherche`) : départ par géolocalisation ou saisie, destination avec autocomplétion au clavier, résultats avec arrêts de montée et de descente, choix du rayon de marche et du type de transport, recherche partageable par lien. Formulaire de recherche en tête de la page d'accueil.
- Dons par Paystack (`/soutenir`) : « Offrez un garba à l'équipe », montant au choix, Wave, Orange Money, MTN ou carte. Chaque paiement est vérifié côté serveur auprès de Paystack et par webhook signé, suivi dans l'onglet « Dons » du tableau de bord, et salué par une animation de remerciement (`/soutenir/merci`).
- Référencement : balises Open Graph et Twitter mises à jour sur chaque page, données structurées (WebSite, Organization, BreadcrumbList, BusStop), nouvelle image de partage.
- Bandeau des chiffres refait (cartes, icônes, compteurs animés) et icône du projet animée dans le hero.
- Suivi du trajet en direct : avec la localisation active, la carte et la liste des arrêts suivent votre position, un bandeau indique le prochain arrêt, et une fenêtre annonce l'arrivée.
- Fiche ligne en deux colonnes sur ordinateur (carte fixe à droite) ; cartes de résultats entièrement cliquables.
- Indicateurs sur l'accueil (lignes, arrêts ; recherches et visites au-delà de 1 000) et section « Derrière le projet ».
- Tableau de bord privé (`/connexion`, `/admin`) : visites et recherches par jour, signalements, retours des inscrits. Connexion par jeton Laravel Sanctum, comptes créés avec `php artisan admin:create`.
- Comptage anonyme des visites et des recherches par jour (`daily_stats`), sans cookie ni donnée personnelle.
- Carte de la ligne (Leaflet, © OpenStreetMap contributors) : tracé, arrêts, et en venant d'une recherche votre position, l'arrêt de montée (vert) et de descente (orange), avec la marche en pointillés.
- Signalement d'erreur sur les pages de ligne et d'arrêt (`POST /api/reports`, export `php artisan reports:export`) et page « À propos » (sources, licence, limites, non-affiliation).
- Accueil : hero sombre avec le formulaire de recherche, sans l'écran d'exemple.
- Pages des lignes (`/lignes`, `/lignes/:slug`) et des arrêts (`/arrets/:slug`) : arrêts dans l'ordre pour chaque sens, trajet de la recherche surligné, lignes qui passent à un arrêt, arrêts proches. Titre et description propres à chaque page.
- API `GET /api/lines`, `GET /api/lines/{slug}`, `GET /api/stops/{slug}` et commande `php artisan sitemap:generate`.
- API `GET /api/search` (recherche) et `GET /api/suggest` (autocomplétion des arrêts, sans tenir compte des accents).
- Fichiers communautaires : licence, code de conduite, guide de contribution, politique de sécurité, modèles d'issues et de pull request, intégration continue.

[Non publié]: https://github.com/Tostenn/Quelbus/commits/main
