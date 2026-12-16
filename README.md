# Myha Companion 4.0.0

PWA statique en français pour une ou plusieurs centrales Myha. HTML, CSS, JS natif et générateur QR embarqué. Aucun service applicatif, outil de compilation ou appel à un CDN. Les SMS sont préparés sur le téléphone. La messagerie demande la confirmation de l’utilisateur.

## Mettre à jour la V1

1. Exporter une sauvegarde V1 depuis chaque navigateur ou application installée.
2. Copier le contenu du dossier décompressé dans le dépôt existant, au niveau de index.html. Garder le dossier .git. Ne jamais déposer une sauvegarde personnelle ou un firmware dans le dépôt.
3. Publier sur la branche main. GitHub Pages reste configuré sur main et / (root).
4. Une fois le déploiement terminé, ouvrir l’adresse habituelle en ligne. Laisser le nouveau service worker s’installer, fermer toutes les fenêtres et l’application, puis rouvrir en ligne. Vérifier la version dans Réglages avant de tester sans Internet. Ne pas effacer les données du site.
5. Les données V1 sont lues si la clé domethic.myha.v2 est absente. La première modification enregistre le nouveau format. L’ancienne clé domethic.myha.v1 est conservée. Le fichier JSON V1 peut aussi être restauré. L’import complet remplace toutes les centrales après confirmation.

Pour un test local, lancer python3 -m http.server 8000 dans le dépôt puis ouvrir http://localhost:8000/. Le service worker nécessite HTTPS ou localhost. Pour chaque évolution, modifier le numéro de cache dans sw.js et la version affichée dans app.js. Conserver les chemins relatifs.

## Prise en main

- Sur iPhone, utiliser Safari puis Partager → Sur l’écran d’accueil. Sur Android, utiliser le menu de Chrome puis Installer. Ouvrir une première fois depuis l’icône en ligne avant la configuration.
- Dans la bannière, toucher les réglages pour saisir le numéro de la SIM. Ajouter des centrales dans Réglages et utiliser le sélecteur. Vérifier le destinataire dans Messages avant l’envoi.
- Créer une fiche avec le libellé exact de Myha. Les modèles standards suivent le nom tant qu’ils ne sont pas personnalisés. Déplier les commandes pour les corriger. Les commandes personnelles, les horaires et les scénarios sont indépendants. Après renommage, contrôler leurs textes.
- Filtrer par pièce ou favori. Utiliser le menu de la fiche pour la dupliquer, la modifier, la déplacer ou la supprimer. Glisser les cartes sur ordinateur.
- Scénarios assemble des actions ou rappelle un raccourci déjà connu de la centrale. Enregistrer conserve une fiche locale. Aucun raccourci n’est créé sur Myha par cet enregistrement.
- Automatisations prépare un SMS horaire à partir d’une action. La date précise utilise le jour et le mois sans année. Après modification des champs, le texte est régénéré. Vérifier la réponse de Myha et demander la liste des programmes. Supprimer ou modifier un modèle local laisse intact le programme distant.
- Réglages → Abonnés et alertes sépare le carnet local des demandes envoyées par SMS. Les alertes concernent le téléphone expéditeur. Les droits dépendent de la centrale. Les brouillons issus de ce menu sont exclus de l’historique.
- Réglages → Historique garde jusqu’à 50 préparations par centrale. L’application ne lit ni état, ni réponse, ni preuve d’envoi.
- Le stockage local et les sauvegardes sont en clair. Le masquage est visuel. Ne pas stocker de code secret. Les applications hébergées sur la même origine partagent le stockage. Préférer un domaine dédié en production.
- Un partage ajoute une centrale après confirmation. Le fichier partagé et le QR excluent les contacts et l’historique. Le numéro est facultatif. Relire les SMS personnalisés pour retirer les autres informations privées. Un QR transporte un lien en clair dans le fragment après #. Utiliser l’appareil photo du téléphone, puis vérifier le navigateur d’ouverture. Pour une PWA isolée de Safari, coller le lien dans Sauvegarde et partage. Utiliser le JSON pour les grandes configurations. La première ouverture sur un nouvel appareil nécessite Internet.

## Référence et recette

Modèles établis à partir des fonctions de la V900, notamment interpreteur.cpp (préférences d’alerte, liste, ajout et suppression de téléphones, programmation horaire et règle 12 des dates). Les exemples restent éditables. La longueur en octets UTF-8 est un contrôle préventif, pas un calcul de segments SMS. Le logiciel ne reproduit pas tout le parseur embarqué. Valider notamment les libellés, les modes fil pilote, les scénarios composés et les dates sur le matériel concerné.

Lancer node tests/check.cjs avec Node 20 ou plus récent. Les tests simulent le DOM, le stockage, les liens iOS et Android et le cache. Vérifier sur téléphones la mise à jour depuis V1, l’ouverture hors ligne, l’icône Safari, les commandes avec accents, les sauvegardes et la lecture du QR. Utiliser un numéro de test autorisé et vérifier la réponse de la centrale avant diffusion.

Les icônes proviennent du symbole Domethic System de la page 22 du manuel Radio. Le générateur local qr.js est adapté des modules QRCode de qrcode-terminal. Voir NOTICE.txt.

## Notices du 22 novembre 2026

Le guide local notices.js reprend des exemples et des adaptations des manuels Radio et Mixte fournis par Domethic System. Les références sont les numéros imprimés. Les deux PDF fournis sont servis publiquement dans docs/ après déploiement et mis en cache. Le guide est sélectif et ne couvre ni le câblage, ni les procédures administrateur, ni la remise à zéro.

Les anciennes installations passent à « À préciser ». Choisir le modèle dans la configuration de chaque centrale. Seules les commandes communes sont proposées dans le guide en attendant ce choix. Les anciennes commandes restent inchangées, y compris les fiches fil pilote et les scénarios personnalisés. Pour adopter les nouveaux modèles, modifier la fiche et choisir Régénérer après vérification des textes à conserver.

Les actions de scénario sont reliées par « et ». Pour définir une macro, saisir son nom et ses ordres puis envoyer la définition avec « = ». Le numéro d’une macro ou d’un programme doit être lu dans la réponse de la centrale, jamais déduit de la position de la fiche. L’envoi des commandes reste manuel. Vérifier les retours sur le matériel installé.

## Nouveautés de la version 4

La V4 conserve la clé de données de la V2. Fermer tous les anciens onglets avant de modifier les données dans la nouvelle version. Une ancienne version ne connaît pas les champs V4. Exporter un fichier avant toute migration. La taille du téléchargement initial inclut désormais les deux notices PDF.

- Première ouverture : sélectionner le modèle et renseigner le numéro, envoyer Info puis confirmer la réception. Le parcours d’appairage est guidé, chaque étape reste sous votre contrôle.
- Démonstration : ouvrir Réglages ou ajouter ?open=demo à l’adresse de la PWA. Les liens de simulation ne déclenchent pas Messages. Les modifications restent en mémoire jusqu’à la sortie de démo.
- Import : copier dans la zone de texte les réponses complètes, en conservant les retours à la ligne. Les tests utilisent des exemples reconstitués du code V900. Relire les données, décocher les lignes indésirables et confirmer. Les entrées et récepteurs inconnus utilisent Info par prudence. Les noms d’équipements existants et les macros locales sont préservés. Un alias ne lance que son nom. Les relevés se cumulent jusqu’à 250 entrées et sont datés de l’import. Ils peuvent être périmés. Une suppression effectuée sur Myha n’est pas synchronisée. Pour repartir de zéro, effacer les relevés. Les programmes simples peuvent être adaptés en modèle. Un horaire complexe reste consultable.
- Chauffage : trois zones, consignes favorites et durée. Le fil pilote agit globalement. Contrôler les consignes et le comportement de la durée sur la centrale.
- Planning : jour de début, durée ou heure de fin, parité, doublons et chevauchements indicatifs. Un modèle par jour sélectionné. Consulter la liste des programmes déjà présents. Le nombre affiché est une estimation, pas une lecture de la mémoire. L’envoi des modèles se fait un par un.
- Personnalisation : thème, ordre des onglets, français ou anglais pour les principales commandes de navigation. Les textes techniques et les commandes restent en français. Le mode simplifié privilégie les favoris, dans l’ordre des fiches, dans la limite de six actions. Le mode installateur ajoute la réception de chantier, l’export de modèle et l’impression. Choisir Enregistrer en PDF dans le dialogue système. Vérifier les noms et textes libres avant de partager un modèle.
- Protection : verrou d’interface facultatif au démarrage puis après une minute passée en arrière-plan. Il ne chiffre pas localStorage et ne protège pas contre quelqu’un ayant accès aux outils du navigateur. Les exports chiffrés utilisent le format Myha-AES-GCM-1, AES-256-GCM et PBKDF2-SHA-256 (600000 itérations). Tester la restauration avec le bon mot de passe avant de retirer une ancienne sauvegarde. Aucun service de récupération du mot de passe. Les autres exports et QR restent en clair.
- Raccourcis : ?open=heat, ?open=week, ?open=sms, ?open=demo. Leur présence dans le menu de l’icône dépend du navigateur. Après installation de cette version, la prochaine mise à jour disponible propose de recharger. Les messages peuvent être facturés en plusieurs segments selon le téléphone et l’opérateur.
- Vérification sur appareil avant diffusion : installation, lancement hors ligne, lecture des PDF, impression, QR, chiffrement et restauration, verrou après retour, réception réelle V900 (formats et SMS multiples), appairages et envoi depuis iOS et Android. Les tests Node ne remplacent pas cette recette.

### Modules

- reports.js traite les relevés et le tableau de bord.
- comfort.js gère les consignes et le planning.
- privacy.js contient le verrou, le chiffrement et le décompte des segments.
- journeys.js regroupe la démo, la première installation, les préférences et la mise en service.
