# Myha Companion V1

Application statique en français, sans compilation ni dépendance distante.

## Publication

1. Décompresser et déposer le contenu de myha-companion à la racine du dépôt GitHub. index.html doit être à la racine.
2. Dans Settings → Pages, sélectionner Deploy from a branch, main, / (root), puis Save.
3. Ouvrir l’URL HTTPS de Pages avec sa barre finale. Suivre le guide Installer avant de saisir les données.

Pour tester localement, lancer python3 -m http.server 8000 depuis ce dossier puis ouvrir http://localhost:8000/ sur le même ordinateur. Le double-clic sur index.html ne permet pas le fonctionnement du service worker.

## Utilisation

Une centrale par stockage de navigateur. Créer une fiche par équipement ou zone et adapter le texte de chaque bouton. Les modèles sont des exemples. Vérifier les libellés, les scénarios, la version de Myha et la compatibilité du fil pilote. Une fiche ne programme pas la centrale. La messagerie demande une confirmation. Les réponses arrivent par SMS. L’application ne lit ni les messages ni les alertes et ne confirme aucun état.

Le cache contient uniquement les ressources statiques. Les réglages sont dans localStorage sous domethic.myha.v1. Les sites hébergés sur la même origine partagent ce stockage. Privilégier un domaine dédié pour la production. Le fichier JSON est en clair. Ne jamais le publier dans Git. Une restauration remplace les réglages après confirmation. Éviter les codes secrets.

## Recette sur iPhone et Android

- Installer, ouvrir depuis l’icône en ligne puis enregistrer un numéro de test autorisé.
- Créer une fiche avec accents, espaces et &. Vérifier destinataire et corps dans la messagerie sans envoyer.
- Modifier, exporter, supprimer puis restaurer. Vérifier le refus d’un fichier invalide.
- Couper Internet, fermer et relancer depuis l’icône. Vérifier les fiches et le brouillon. L’envoi nécessite le réseau SMS.
- Pour chaque publication, changer la version du cache dans sw.js et actualiser la liste des fichiers. Fermer toutes les fenêtres de l’application après chargement de la mise à jour puis rouvrir.

L’icône maison est une proposition graphique pour la V1.
