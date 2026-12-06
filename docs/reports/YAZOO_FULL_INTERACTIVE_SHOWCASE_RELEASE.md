# Rapport — release YaZoo Full Interactive Showcase

Date de constat : 6 décembre 2026. Branche : `demo/yazoo-20261130`.

## Résultat

**Inscription et parcours de suppression corrigés dans le code; CI et publication d'image réussies; release publique non réalisée.** Le run 37 du workflow de release a réussi sur le commit `e06555ac62a0295f991d1c29d57757c1826ab37b`. L'image immuable `5eef/yazoo-api-demo:demo-e06555ac62a0295f991d1c29d57757c1826ab37b` a été publiée après scan Trivy; le digest est consigné dans le résumé du job. Aucun déploiement Render/Cloudflare, changement de configuration distante ou migration n'a eu lieu.

Le propriétaire a confirmé que `DB_DATABASE` et `YAZOO_EXPECTED_DB_NAME` visent `yazoo_showcase_afwaj`. Sans accès SQL vérifiable, sauvegarde exploitable et lecture en mode sûr du schéma et de l'état des migrations, aucune opération distante n'a été entreprise. Les health checks publics, WSS et persistance R2 n'ont pas pu être testés depuis l'environnement disponible.

## Matrice de vérification

| Fonctionnalité | Web | Android | API | Temps réel | Test local | Test hébergé | Statut constaté |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Inscription classique | Formulaire avec consentement obligatoire | Formulaire avec consentement obligatoire | Flag showcase, consentements stockés, compte non-admin | — | API Web/Android, validation et UI testées | Non exécuté | Code prêt; hôte non déployé |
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
| Suppression de compte | Demande utilisateur et action admin avec confirmation irréversible | Demande depuis les réglages | Blocage des accès, anonymisation et purge des médias via le service existant | — | UI et API/service testés | Non exécuté | Action opérationnelle dans le code |
| Stockage médias | Uploads non activés par l'exemple | Sélection côté client | Intégration objet présente | — | S3 mocké CI testé | Non exécuté | R2 persistant non vérifié |
| Paiements | Paramétrage de démo désactivé | Paramétrage de démo désactivé | Garde PAYMENTS vérifiée par CI | — | Garde de release CI réussie | Non exécuté | Désactivés dans la démo |
| Google OAuth | Désactivé dans l'exemple | Non configuré pour la démo | Aucun secret dans l'exemple | — | Garde de release CI réussie | Configuration distante non relue | Désactivé dans le profil de code |

La colonne « test hébergé » décrit exclusivement des tests exécutés sur les URL publiques, pas les environnements isolés créés par la CI. Aucun parcours public n'est revendiqué comme réussi.

## Vérifications locales et CI

- CI run 37 `47585824853` : qualité, Mobile, MySQL concurrence, conteneurs/secrets et publication Docker réussis.
- Backend local : 523 tests réussis, 5 ignorés et un avertissement dans le test ClamAV lié aux extensions/socket indisponibles dans l'environnement.
- Frontend local : 252 tests, typecheck, lint et build réussis; 3 smoke tests Playwright d'inscription et de destination réussis.
- Mobile local : 83 tests, typecheck, lint et export Android réussis.
- Parcours CI : vétérinaire/responsive; social, marketplace, médias privés et notifications; concurrence MySQL sur base jetable; GridFS.
- Conteneurs CI : démarrage isolé, smoke non-root, SBOM, scan Trivy CRITICAL/HIGH et scan de secrets réussis.
- Publication Docker Hub : run 37 `47585824853`, conclusion `success`; tag SHA du commit ci-dessus publié, digest consigné dans le résumé du job `publish`.
- Déploiement Render : non réalisé. Déploiement Cloudflare Pages : non réalisé. Smoke tests hébergés : non exécutés.

## Fichiers modifiés

- `backend/.env.showcase.example` : cible déclarée `yazoo_showcase_afwaj`; bootstrap showcase automatique désactivé.
- `backend/routes/api.php` et `backend/tests/Feature/PublicFeatureConfigTest.php` : retrait et test de non-divulgation des adresses internes du endpoint public de configuration légale.
- `mobile/eslint.config.js` : globals Node limités aux tests `.mjs`.
- `mobile/eas.json` et `mobile/tests/distributed-config.test.mjs` : URL API fixée et vérifiée dans le profil Android production.
- `mobile/package.json`, `mobile/package-lock.json`, `frontend/package.json`, `frontend/package-lock.json` : dépendances vulnérables transitives mises à niveau par overrides/lockfile.
- `backend/config/operations.php`, le middleware et le formulaire d'inscription : inscription showcase activable, consentement CGU/confidentialité requis et enregistré; les comptes publics ne sont pas administrateurs.
- `frontend/src/pages/RegisterPage.jsx`, `mobile/App.tsx` et `mobile/src/components/auth/MobileAuthEntry.tsx` : consentement requis dans les formulaires Web et Android; retrait du popup de refus d'inscription au profit d'une erreur de formulaire.
- `frontend/src/components/admin/AdditionalModeration.jsx` et `frontend/src/lib/locales/demoIntegration.js` : action admin réelle d'anonymisation/suppression avec confirmation et retrait de l'ancien message qui disait cette action désactivée.
- Tests d'inscription, d'interface/modération, d'entrée Mobile et helpers E2E Web mis à jour.
- `scripts/validate-showcase-deployment.mjs` : garde sur la base attendue et le bootstrap.
- `docs/YAZOO_INTERACTIVE_SHOWCASE.md` et le présent rapport : description et limites constatées.

Commits de code poussés : `be6bf3f` (préparation), `fcda627` (audit Mobile), `495b0ab` (audit Frontend), `e06555a` (inscription et suppression de compte). Le commit documentaire suit ces changements.

## État des ressources hébergées

- **TiDB** : nom cible confirmé par le propriétaire : `yazoo_showcase_afwaj`; aucune connexion en lecture seule, sauvegarde exploitable ou migration n'a été réalisée. Aucun autre nom de base n'a été ciblé.
- **Migrations** : aucune appliquée. Schéma et migrations en attente non inspectés.
- **Render** : service `yazoo-showcase` observé `live`, plan Free, image actuellement déclarée `5eef/yazoo-api-demo:demo-db3b0b2c218abd0b136ef1c5f8aa70633f365c16` avec digest `sha256:296883de4bb1b385e34f05809cc508a4fe5c647d5b4ef8578c78c3253cff2e81`. Cette image n'a pas été remplacée.
- **Health checks** : `/health/live` et `/health/ready` n'ont pas renvoyé de résultat exploitable depuis cet environnement.
- **Reverb/WSS** : variables associées observées côté Render, valeurs et connexion socket non vérifiées; le fichier showcase d'exemple utilise `BROADCAST_CONNECTION=log`.
- **Stockage** : variables R2 observées côté Render, valeur/readiness/persistance après redémarrage non vérifiées; les uploads sont désactivés dans l'exemple.
- **Cloudflare Pages** : URL connue; déploiement et smoke test après cette préparation non exécutés.
- **Inscription** : le nouveau code active l'inscription showcase et impose l'enregistrement du consentement; le service Render utilise encore l'ancienne image. Le nouveau parcours hébergé n'a pas été vérifié ni ouvert.

## Blocages avant release publique

1. Fournir un moyen sûr de faire et vérifier une sauvegarde TiDB, puis inspecter en lecture seule la base `yazoo_showcase_afwaj`, les tables et migrations en attente, et les comptes déjà présents.
2. Confirmer la configuration Render effective pour Reverb/WSS, stockage persistant et paramètres d'inscription/paiement/OAuth sans partager de secret dans le dépôt ou le rapport.
3. Rendre les URL publiques joignables depuis un environnement de validation, puis tester health/readiness, WSS, stockage après redémarrage et parcours Web/Android hébergés.
4. Vérifier la notice de confidentialité et le contact public avant de déployer l'inscription sur l'instance réelle.

La publication d'image Docker est une étape de livraison du conteneur, pas le déploiement de cette version. Aucune réussite Render/Cloudflare n'est affirmée.

## Rollback

- **État distant actuel** : aucune migration, modification de variables ou déploiement n'a été appliqué; aucune restauration distante n'est nécessaire.
- **Code** : revenir au commit précédant `e06555a` par un commit de revert relu; préserver tous les fichiers locaux non suivis. Les commits de publication et de documentation précédents ne doivent être annulés que si leur contenu est aussi visé.
- **Image** : en cas de déploiement futur, revenir au digest Render précédent indiqué ci-dessus. Les migrations additives futures devront avoir une procédure de retour testée avant application; aucune migration actuelle n'est à annuler.
