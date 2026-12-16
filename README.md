# Myha Companion 2.5.0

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

Le pictogramme maison est celui de la V1. Le générateur local qr.js est adapté des modules QRCode de qrcode-terminal. Voir NOTICE.txt.

## Notices du 22 novembre 2026

Le guide local notices.js reprend des exemples et des adaptations des manuels Radio et Mixte fournis par Domethic System. Les références sont les numéros imprimés. Les PDF complets ne sont pas publiés. Le guide est sélectif et ne couvre ni le câblage, ni les procédures administrateur, ni la remise à zéro.

Les anciennes installations passent à « À préciser ». Choisir le modèle dans la configuration de chaque centrale. Seules les commandes communes sont proposées dans le guide en attendant ce choix. Les anciennes commandes restent inchangées, y compris les fiches fil pilote et les scénarios personnalisés. Pour adopter les nouveaux modèles, modifier la fiche et choisir Régénérer après vérification des textes à conserver.

Les actions de scénario sont reliées par « et ». Pour définir une macro, saisir son nom et ses ordres puis envoyer la définition avec « = ». Le numéro d’une macro ou d’un programme doit être lu dans la réponse de la centrale, jamais déduit de la position de la fiche. L’envoi des commandes reste manuel. Vérifier les retours sur le matériel installé.
