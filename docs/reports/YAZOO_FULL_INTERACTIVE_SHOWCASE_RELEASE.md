# Rapport — release YaZoo Full Interactive Showcase

Date de constat : 6 décembre 2026. Branche de code : `demo/yazoo-20261130`.

## Résultat de la release

**La version `e06555a` est déployée sur Render et Cloudflare Pages.** La page d'inscription, les contrôles de santé publics, le proxy API Pages et le CRUD des publications avec contrôle de propriété ont été vérifiés sur les URL publiques. L'inscription complète, WSS entre clients, la persistance R2 après redémarrage et les parcours hébergés Android restent à vérifier.

Commit applicatif : `e06555ac62a0295f991d1c29d57757c1826ab37b`. Image immuable : `5eef/yazoo-api-demo:demo-e06555ac62a0295f991d1c29d57757c1826ab37b`, digest `sha256:cfe1963dd6422756f04a68bd9786336f80b33bcd1328014701f10b8258c21af4`.

## Matrice de vérification

| Fonctionnalité | Web | Android | API | Temps réel | Test local | Test hébergé | Statut constaté |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Inscription classique | Page servie; consentement requis; bouton soumis à validation | Formulaire et consentement dans le code | Flag showcase et stockage du consentement; comptes publics non-admin | — | Tests UI/API et E2E local réussis | Page accessible; POST invalide a renvoyé 422 attendu; aucune inscription complète créée | Disponible; création publique complète non confirmée |
| Authentification/session | Client Sanctum/cookie présent | Token Sanctum et SecureStore présents | Auth API utilisée par les deux clients | — | Tests backend/Web/Mobile CI verts | Deux comptes démo existants connectés avec succès au proxy API Pages | Connexion API hébergée vérifiée; session navigateur/Android non vérifiée |
| Publications CRUD et propriété | Client présent | Client présent | Création, lecture, mise à jour, suppression et policies | Événements non testés | Suites sociales CI/E2E réussies | CRUD hébergé réussi; mutation et suppression par le non-propriétaire refusées en 403; donnée de test supprimée | Vérifié sur l'API publique |
| Likes et commentaires | Clients présents | Clients présents | Routes existantes et suites sociales | Notification hébergée non testée | Parcours social CI réussi | Non testés en direct | Local/CI vérifié; disponibilité complète hébergée non confirmée |
| Stories, vidéo et Reels | Clients présents | Clients présents | Modèles/routes présents | Non testé | Parcours médias CI, stockage simulé | Non testés en direct | Pas de preuve d'upload/persistance hébergée |
| Profils, abonnements, recherche, communautés, favoris | Clients présents selon parcours | Couverture Android variable | Routes existantes | Notifications non testées | Couverture CI partielle/générale | Non testés en direct | Hôte partiellement vérifié |
| Messagerie et accusés de lecture | Client présent | Client présent | API présente | Reverb prêt selon readiness; WSS et livraison entre clients non testés | Tests backend/CI réussis | Aucun test de message WSS | Temps réel de bout en bout non confirmé |
| Notifications durables | Clients présents | Clients présents | API et persistance présentes dans le code | Événements WSS non testés | Parcours notifications CI réussi | Non testées fonctionnellement | Livraison hébergée non confirmée |
| Marketplace et réservations fictives | Client présent | Couverture partielle | Règles API existantes | Événements non testés | Parcours marketplace/vétérinaire CI réussi | Non testés en direct | Réservation publique non confirmée; aucune transaction réelle |
| Rendez-vous vétérinaires | Parcours présent | Parcours présent dans le code | Transitions métier existantes | Notifications non testées | Parcours CI complet réussi | Non testés en direct | Disponibilité hébergée non confirmée |
| Vérification professionnelle | Interface existante | Non établie | Workflow et règles existants | Notifications non testées | Tests généraux CI | Double validation non testée sur l'hôte | Non certifiée dans cette release |
| Suppression de compte | Action de demande avec confirmation | Entrée dans les réglages | Service de suppression/anonymisation existant | — | UI/API/service testés | Non déclenchée sur un compte public | Code couvert localement; hébergé non testé |
| Stockage média | Intégration objet présente | Sélection côté client | Readiness indique R2 prêt | — | Tests avec stockage simulé | Health check seulement; persistance après redémarrage non testée | R2 configuré, durabilité non prouvée |
| Paiements | Parcours de démonstration sans paiement | Idem | `PAYMENTS=false` dans la configuration de release vérifiée en CI | — | Garde CI réussie | Aucun paiement tenté; variables Render protégées/non relues en clair | Code release désactive les paiements |
| Google OAuth | Désactivé dans le profil showcase | Non configuré pour la démo | Garde de release | — | Garde CI réussie | Aucun flux OAuth tenté | Désactivé dans le code de release |

## Tests locaux et CI

- GitHub Actions, workflow `Publish Images to Docker Hub`, run 37 (`47585824853`) : succès.
- Backend : 523 tests réussis, 5 ignorés; un avertissement sur ClamAV lié à l'extension/socket indisponible dans l'environnement local.
- Frontend : 252 tests, typecheck, lint, build et 3 smoke tests Playwright ciblés réussis.
- Mobile : 83 tests, typecheck, lint et export Android réussis.
- Suites CI : parcours vétérinaire/responsive; social, marketplace, médias privés, notifications; concurrence MySQL sur base jetable; GridFS; conteneurs non-root, SBOM, Trivy CRITICAL/HIGH et scan de secrets.
- Image Docker publiée sur Docker Hub avec le tag SHA ci-dessus et le digest immuable indiqué dans ce rapport.

## Vérifications de l'hébergement public

- **Cloudflare Pages** : projet `yazoo-showcase`, production, branche `main`, deployment `2999c9c4-e148-443e-88ec-4a0e7ace0bba`. Le domaine public est resté `https://yazoo-showcase.pages.dev`. La page `/register` a chargé; `/demo-backend-status` a renvoyé `{"status":"ready"}`.
- **Render** : service `yazoo-showcase`, ID `srv-dae5dq1t0dsc738tg0l0`, plan Free. Déploiement `dep-dcaiqcl9el5s739jcq5g` terminé `live` avec l'image de release ci-dessus.
- **Health checks** : `/health/live` a renvoyé `status: ok`, version `e06555ac62a0295f991d1c29d57757c1826ab37b`. `/health/ready` a renvoyé `status: ok`; database `ok`, mediaStorage `ok` (`media_driver: r2`, `media_storage: ready`), Reverb `ok`; Redis, queue et scheduler ont été indiqués comme ignorés.
- **Inscription** : la page publique a chargé. Un POST volontairement incomplet a renvoyé HTTP 422 avec les champs obligatoires; aucun utilisateur n'a été créé. Le formulaire complet n'a pas été soumis sur le site public.
- **CRUD API** : deux comptes de démonstration déjà présents ont été authentifiés via Pages. Un compte a créé, lu, modifié et supprimé sa publication. Le second a reçu 403 sur modification et suppression. La publication de test a été nettoyée et les tokens révoqués/déconnectés.
- **TiDB** : la configuration Render a été vérifiée comme `DB_DATABASE=yazoo_showcase_afwaj`. Les flags `YAZOO_RUN_MIGRATIONS=false` et `YAZOO_RUN_SHOWCASE_BOOTSTRAP=false` ont été observés. La readiness API rapporte la base connectée. Aucune migration ni bootstrap n'a été exécuté et aucune autre base n'a été ciblée.
- **Sauvegarde** : aucune sauvegarde n'a été créée car le déploiement n'a modifié ni schéma ni données historiques. Une sauvegarde vérifiable reste obligatoire avant toute future migration ou opération risquée.
- **WSS** : health check Reverb positif, mais aucune négociation WSS/notification temps réel entre deux sessions n'a été réalisée après déploiement.
- **R2** : health check rapporte `ready`; aucun upload suivi d'un redémarrage du backend n'a été fait. La persistance effective reste à prouver.
- **Cold start** : le service Free a affiché un démarrage à froid avant les contrôles; Render indique que les premières requêtes peuvent être retardées d'environ 50 secondes ou davantage.
- **Android hébergé** : aucune connexion de l'APK à la nouvelle release ni parcours Web-Mobile en direct n'a été exécuté. Les tests locaux/CI Mobile ne constituent pas une preuve de compatibilité de l'APK publié.

## Fichiers et migrations

Les changements applicatifs de la release comprennent les modifications d'inscription et de suppression de compte documentées par le commit `e06555a`, ainsi que les ajustements précédents listés dans les commits poussés `be6bf3f`, `fcda627`, `495b0ab` et `e06555a`. Le présent rapport et `docs/YAZOO_INTERACTIVE_SHOWCASE.md` décrivent le résultat observé après déploiement.

Aucune migration de base n'a été exécutée. La différence entre l'image précédente `db3b0b2c218abd0b136ef1c5f8aa70633f365c16` et cette release ne contenait pas de fichiers de migration backend modifiés. Le bootstrap showcase est resté désactivé.

## Rollback

- **Render** : redeployer le précédent déploiement `dep-dc9a40jrjlhs73bo1d5g` / image `5eef/yazoo-api-demo:demo-db3b0b2c218abd0b136ef1c5f8aa70633f365c16`, digest `sha256:296883de4bb1b385e34f05809cc508a4fe5c647d5b4ef8578c78c3253cff2e81`.
- **Cloudflare Pages** : promouvoir le précédent déploiement de production dans le tableau de bord Pages, après identification de son identifiant dans l'historique. Le déploiement actuel n'a pas modifié le nom de domaine ni les bindings.
- **Base** : aucune migration n'est à annuler. Ne pas réinitialiser la base; avant toute migration future, créer et vérifier une sauvegarde de `yazoo_showcase_afwaj`, puis définir une procédure de retour additive.
- **Code** : si un correctif applicatif est nécessaire, créer un commit de revert relu; préserver les fichiers de travail locaux et non suivis.
