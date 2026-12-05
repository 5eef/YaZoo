# Rapport — release YaZoo Full Interactive Showcase

Date de constat : 5 décembre 2026. Branche : `demo/yazoo-20261130`.

## Résultat

**Préparation du code et publication d'image réussies; release publique non réalisée.** Tous les jobs CI obligatoires ont réussi sur le commit `495b0abf11734e254eb94b548c78881e159bb72a`. L'image immuable `5eef/yazoo-api-demo:demo-495b0abf11734e254eb94b548c78881e159bb72a` a été publiée après scan Trivy. Aucun déploiement Render/Cloudflare, changement de configuration distante ou migration n'a eu lieu.

Le propriétaire a confirmé que `DB_DATABASE` et `YAZOO_EXPECTED_DB_NAME` visent `yazoo_showcase_afwaj`. Sans accès SQL vérifiable, sauvegarde exploitable et lecture en mode sûr du schéma et de l'état des migrations, aucune opération distante n'a été entreprise. Les health checks publics, WSS et persistance R2 n'ont pas pu être testés depuis l'environnement disponible.

## Matrice de vérification

| Fonctionnalité | Web | Android | API | Temps réel | Test local | Test hébergé | Statut constaté |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Inscription classique | Écran présent; garde showcase refuse l'inscription | Écran présent; garde showcase refuse l'inscription | Refus contrôlé par backend | — | Garde de release vérifiée en CI | Non exécuté | Fermée |
| Authentification/session | Client Sanctum/cookie présent | Token Sanctum et SecureStore présents | Routes et tests backend | — | CI backend/Web/Mobile verte | Non exécuté | Code et tests CI |
| Profil, avatar et préférences | Clients présents | Clients présents | Routes présentes | — | Tests et build général CI | Non exécuté | Hôte non vérifié |
| Fil, publications, likes et commentaires | Clients présents | Clients présents | Routes CRUD couvertes par suites | Événements hébergés non confirmés | Parcours social CI réussi | Non exécuté | E2E isolé réussi |
| Stories, vidéo et Reels | Clients présents | Clients présents | Modèles/routes médias présents | — | Parcours médias CI réussi en S3 mocké | Non exécuté | Persistance hébergée non vérifiée |
| Abonnements, profils et recherche | Clients présents | Clients présents | Routes présentes | Notifications hébergées non confirmées | Contrôles CI généraux | Non exécuté | Hôte non vérifié |
| Communautés, favoris et modération | Clients présents selon le parcours | Couverture Android variable | Routes présentes | — | Couverture unitaire/CI partielle | Non exécuté | Disponibilité publique inconnue |
| Messagerie et accusés de lecture | Client présent | Client présent | API couverte partiellement | Reverb/WSS hébergé non vérifié | Suite backend/CI réussie | Non exécuté | Instantané non confirmé |
| Notifications durables | Client présent | Client présent | Persistance API présente | WSS hébergé non vérifié | Parcours notification CI réussi | Non exécuté | Hôte non vérifié |
| Marketplace et réservations fictives | Client présent | Couverture disponible partiellement | Règles API testées en E2E isolé | Événements hébergés non confirmés | Parcours marketplace/vétérinaire CI réussi | Non exécuté | Démonstration locale CI |
| Rendez-vous vétérinaires | Parcours présent | Parcours présent dans le code | Contrôle des parcours métier | Notifications hébergées non confirmées | Parcours complet CI réussi | Non exécuté | E2E isolé réussi |
| Vérification professionnelle | Interfaces existantes | Couverture non établie | Workflow existant; double validation hébergée non vérifiée | Notifications non vérifiées | Tests CI généraux | Non exécuté | Non activée/confirmée |
| Stockage médias | Uploads non activés par l'exemple | Sélection côté client | Intégration objet présente | — | S3 mocké CI testé | Non exécuté | R2 persistant non vérifié |
| Paiements | Paramétrage de démo désactivé | Paramétrage de démo désactivé | Garde PAYMENTS vérifiée par CI | — | Garde de release CI réussie | Non exécuté | Désactivés dans la démo |
| Google OAuth | Désactivé dans l'exemple | Non configuré pour la démo | Aucun secret dans l'exemple | — | Garde de release CI réussie | Configuration distante non relue | Désactivé dans le profil de code |

La colonne « test hébergé » décrit exclusivement des tests exécutés sur les URL publiques, pas les environnements isolés créés par la CI. Aucun parcours public n'est revendiqué comme réussi.

## Vérifications locales et CI

- Backend CI : 527 tests PHPUnit réussis, 4 304 assertions; syntaxe et formatage validés.
- Frontend : 252 tests locaux; CI a également validé tests, typecheck, lint, audit dépendances, build et smoke Playwright.
- Mobile : 83 tests locaux; typecheck et export Android réussis; CI Mobile et audit dépendances réussis. ESLint local passe avec quatre avertissements existants.
- Parcours complets CI : vétérinaire/responsive; social, marketplace, médias privés et notifications; tests MySQL concurrence sur base éphémère; GridFS.
- Conteneurs CI : validation de configuration, démarrage isolé, smoke non-root, SBOM, Trivy CRITICAL/HIGH et scan de secrets réussis.
- Publication Docker Hub : run 36 `47579462001`, conclusion `success`; tag SHA du commit ci-dessus publié, digest consigné dans le résumé du job `publish`.
- Déploiement Render : non réalisé. Déploiement Cloudflare Pages : non réalisé. Smoke tests hébergés : non exécutés.

## Fichiers modifiés

- `backend/.env.showcase.example` : cible déclarée `yazoo_showcase_afwaj`; bootstrap showcase automatique désactivé.
- `backend/routes/api.php` et `backend/tests/Feature/PublicFeatureConfigTest.php` : retrait et test de non-divulgation des adresses internes du endpoint public de configuration légale.
- `mobile/eslint.config.js` : globals Node limités aux tests `.mjs`.
- `mobile/eas.json` et `mobile/tests/distributed-config.test.mjs` : URL API fixée et vérifiée dans le profil Android production.
- `mobile/package.json`, `mobile/package-lock.json`, `frontend/package.json`, `frontend/package-lock.json` : dépendances vulnérables transitives mises à niveau par overrides/lockfile.
- `scripts/validate-showcase-deployment.mjs` : garde sur la base attendue et le bootstrap.
- `docs/YAZOO_INTERACTIVE_SHOWCASE.md` et le présent rapport : description et limites constatées.

Commits de code poussés : `be6bf3f` (préparation), `fcda627` (audit Mobile), `495b0ab` (audit Frontend et publication Docker). Le commit documentaire suit ces changements.

## État des ressources hébergées

- **TiDB** : nom cible confirmé par le propriétaire : `yazoo_showcase_afwaj`; aucune connexion en lecture seule, sauvegarde exploitable ou migration n'a été réalisée. Aucun autre nom de base n'a été ciblé.
- **Migrations** : aucune appliquée. Schéma et migrations en attente non inspectés.
- **Render** : service `yazoo-showcase` observé `live`, plan Free, image actuellement déclarée `5eef/yazoo-api-demo:demo-db3b0b2c218abd0b136ef1c5f8aa70633f365c16` avec digest `sha256:296883de4bb1b385e34f05809cc508a4fe5c647d5b4ef8578c78c3253cff2e81`. Cette image n'a pas été remplacée.
- **Health checks** : `/health/live` et `/health/ready` n'ont pas renvoyé de résultat exploitable depuis cet environnement.
- **Reverb/WSS** : variables associées observées côté Render, valeurs et connexion socket non vérifiées; le fichier showcase d'exemple utilise `BROADCAST_CONNECTION=log`.
- **Stockage** : variables R2 observées côté Render, valeur/readiness/persistance après redémarrage non vérifiées; les uploads sont désactivés dans l'exemple.
- **Cloudflare Pages** : URL connue; déploiement et smoke test après cette préparation non exécutés.
- **Inscription** : reste fermée en profil showcase; les obligations de notice publique, contact et suppression de compte doivent être confirmées avant ouverture.

## Blocages avant release publique

1. Fournir un moyen sûr de faire et vérifier une sauvegarde TiDB, puis inspecter en lecture seule la base `yazoo_showcase_afwaj`, les tables et migrations en attente, et les comptes déjà présents.
2. Confirmer la configuration Render effective pour Reverb/WSS, stockage persistant et paramètres d'inscription/paiement/OAuth sans partager de secret dans le dépôt ou le rapport.
3. Rendre les URL publiques joignables depuis un environnement de validation, puis tester health/readiness, WSS, stockage après redémarrage et parcours Web/Android hébergés.
4. Vérifier la notice de confidentialité, le contact public et la suppression de compte avant d'ouvrir l'inscription.

La publication d'image Docker est une étape de livraison du conteneur, pas le déploiement de cette version. Aucune réussite Render/Cloudflare n'est affirmée.

## Rollback

- **État distant actuel** : aucune migration, modification de variables ou déploiement n'a été appliqué; aucune restauration distante n'est nécessaire.
- **Code** : revenir aux commits `495b0ab`, `fcda627` et `be6bf3f` par des commits de revert relus; préserver tous les fichiers locaux non suivis.
- **Image** : en cas de déploiement futur, revenir au digest Render précédent indiqué ci-dessus. Les migrations additives futures devront avoir une procédure de retour testée avant application; aucune migration actuelle n'est à annuler.
