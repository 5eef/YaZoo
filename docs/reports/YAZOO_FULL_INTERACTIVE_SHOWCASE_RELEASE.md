# Rapport de préparation — YaZoo Full Interactive Showcase

Date de vérification : 2026-12-05. Branche locale : `demo/yazoo-20261130`.

## Résultat

**Publication bloquée avant déploiement.** Aucune migration, sauvegarde distante, publication Docker, modification Render ou déploiement Cloudflare n’a été effectué. Le service Render est déclaré `live` par l’API Render, mais les URLs de santé publiques n’ont pas été joignables depuis l’environnement courant. La cible de base a été confirmée par le propriétaire comme `yazoo_showcase_afwaj`; aucune connexion SQL indépendante n’a été ouverte.

## Matrice de fonctionnalités

| Fonctionnalité | Web | Android | API | Temps réel | Test local | Test hébergé | Statut |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Inscription classique | Écran présent; API la refuse en profil showcase | Écran présent; API la refuse en profil showcase | Routes présentes, garde de refus active | Sans objet | Tests backend non exécutables ici | Non vérifié | Fermée |
| Connexion et session | Sanctum/cookie dans le code | Token et SecureStore dans le code | Routes présentes | Sans objet | Frontend 252 tests; Mobile 83 tests | Non vérifié | Code présent |
| Feed, publications et commentaires | Écrans et clients présents | Écrans et clients présents | Routes CRUD présentes | Événements à vérifier | Frontend/Mobile unitaires réussis | Non vérifié | Disponibilité inconnue |
| Stories et Reels | Écrans présents | Écrans présents | Stories présentes; Reels s’appuient sur les médias vidéo | À vérifier | Unitaires présents dans les suites | Non vérifié | Disponibilité inconnue |
| Profils et abonnements | Client présent | Client présent | Routes présentes | Notifications à vérifier | Tests unitaires partiels | Non vérifié | Disponibilité inconnue |
| Messagerie et accusés de lecture | Client présent | Client présent | Routes présentes | Reverb/WSS non testés | Tests unitaires partiels | Non vérifié | Temps réel non confirmé |
| Notifications durables | Client présent | Client présent | API présente | Reverb/WSS non testés | Tests backend non exécutables ici | Non vérifié | Non confirmé |
| Communautés et favoris | Client présent | Disponibilité non établie | Routes présentes | Sans objet | Tests unitaires partiels | Non vérifié | Disponibilité inconnue |
| Marketplace et réservations fictives | Client présent | Disponibilité non établie | Routes présentes; paiements configurés désactivés par défaut | Événements non testés | Tests backend non exécutables ici | Non vérifié | Non confirmé |
| Rendez-vous vétérinaires | Écrans présents | Parcours présent dans le code | Routes présentes | Notifications non testées | Suites locales existantes non exécutées côté backend | Non vérifié | Non confirmé |
| Vérification professionnelle | Écrans existants | Disponibilité non établie | Contrôleur et routes présents | Notifications non testées | Tests backend non exécutables ici | Non vérifié | Non confirmé |
| Uploads et stockage média | Formulaires présents | Sélection de médias présente | Intégration de stockage objet présente | Sans objet | Build réussi, persistance non testée | Non vérifié | Désactivé dans l’exemple |
| Google OAuth | Exemple frontend désactivé | Aucun parcours d’auth Google dans l’exemple | Secrets absents de l’exemple; désactivation hébergée non relue | Sans objet | Non testé sur hébergement | Non vérifié | À confirmer en production |

La matrice distingue les fichiers présents des parcours réellement disponibles; aucune réussite hébergée n’est revendiquée.

## Vérifications locales

- Frontend : 64 fichiers de tests, 252 tests réussis.
- Frontend : TypeScript et ESLint réussis.
- Frontend : build Vite, génération de 17 pages SEO et contrôle des placeholders juridiques réussis.
- Mobile : 83 tests réussis; TypeScript réussi; export Android réussi.
- Mobile ESLint : trois erreurs `Buffer` corrigées en déclarant les globals Node pour les tests; le lint passe désormais avec quatre avertissements préexistants.
- Backend PHPUnit/Pint : non exécutés, car PHP n’est pas installé. Docker n’est pas démarré.
- Smoke tests Web, Android, API, WSS et stockage sur l’hébergement : non exécutés.

## Configuration et changements

- `backend/.env.showcase.example` est aligné sur la cible déclarée `yazoo_showcase_afwaj` pour les trois noms de base concernés et désactive le bootstrap automatique pour préserver le contenu existant.
- `backend/routes/api.php` ne renvoie plus les champs d’adresse interne de contact et de confidentialité sur `/api/legal/config`.
- `backend/tests/Feature/PublicFeatureConfigTest.php` ajoute une assertion de non-divulgation pour ces champs.
- `mobile/eslint.config.js` déclare les globals Node uniquement pour les tests `.mjs`.
- `mobile/eas.json` fixe l’URL de l’API showcase dans le profil Android production.
- `mobile/tests/distributed-config.test.mjs` vérifie la présence de cette URL dans le profil EAS production.
- `scripts/validate-showcase-deployment.mjs` vérifie la cible TiDB showcase attendue et que le bootstrap automatique reste désactivé.
- Aucun autre fichier suivi n’a été modifié intentionnellement; les fichiers locaux non suivis préexistants ont été préservés.
- Migrations : aucune.
- Sauvegarde TiDB : aucune, faute d’accès SQL distant vérifiable.
- Commit final : aucun.
- Image Docker Hub publiée : aucune.
- Déploiement Render / Cloudflare : aucun.

## État d’hébergement observé

- Render : service `yazoo-showcase` sur le plan Free, statut `live`; image `5eef/yazoo-api-demo:demo-db3b0b2c218abd0b136ef1c5f8aa70633f365c16` et digest `sha256:296883de4bb1b385e34f05809cc508a4fe5c647d5b4ef8578c78c3253cff2e81`.
- Base : le propriétaire confirme `DB_DATABASE` et `YAZOO_EXPECTED_DB_NAME` égaux à `yazoo_showcase_afwaj`; aucune connexion SQL ni sauvegarde n’a été faite.
- Health endpoints : requêtes directes non abouties dans cet environnement; aucune réponse publique n’est revendiquée.
- Reverb/WSS : noms de variables Reverb présents sur le service, mais valeurs et disponibilité du socket non vérifiées.
- R2 : noms de variables de stockage présents sur le service; readiness et persistance après redémarrage non vérifiées.
- Cloudflare Pages : URL publique connue; statut du dernier déploiement non vérifié.

## Blocages avant release

1. Obtenir une sauvegarde TiDB exploitable et vérifier en lecture seule le schéma, les migrations en attente et les comptes historiques sur la seule base `yazoo_showcase_afwaj`.
2. Exécuter PHPUnit et les contrôles PHP dans un environnement avec PHP; examiner les migrations additives avant de les appliquer.
3. Vérifier les valeurs d’activation Reverb et R2 sans exposer les secrets, puis valider readiness, WSS, notifications et persistance après redémarrage.
4. Compléter les coordonnées publiques et les notices de confidentialité/suppression avant d’ouvrir l’inscription. La garde de refus showcase reste active.
5. Exécuter les parcours E2E avec comptes de test isolés, puis publier l’image immuable et déployer seulement si les contrôles critiques passent.

## Rollback

Aucune opération distante ni migration n’ayant été appliquée, aucune restauration de base n’est nécessaire. Pour annuler uniquement les changements locaux de cette préparation, restaurer les sept fichiers listés dans la section Configuration depuis la révision de départ. Après un futur déploiement, revenir à l’image Render précédente identifiée par son digest; ne lancer aucune migration destructive ou reset de base.
