# Rapport — release YaZoo Full Interactive Showcase

Date de constat : 6 décembre 2026. Branche de code : `demo/yazoo-20261130`.

## Résultat de la release

**La release `2c1433e` est publiée sur GitHub, Docker Hub, Cloudflare Pages et Render.** La CI complète et le scan de l'image ont réussi. Les health checks publics sont verts et WSS a passé le handshake/authentification après déploiement. Les événements métier entre comptes, les uploads persistants et le parcours Android connecté restent à tester de bout en bout.

Commit de release : `2c1433ee7f5e421abbeab7134abe6b9b6f8f469f`. Image immuable : `5eef/yazoo-api-demo:demo-2c1433ee7f5e421abbeab7134abe6b9b6f8f469f`, digest `sha256:01044c28cec3973335f740e76b33452de1bf118f396e575a7f1fb741ddb21f0e`.

## Matrice de vérification

| Fonctionnalité | Web | Android | API | Temps réel | Test local | Test hébergé | Statut constaté |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Inscription classique | Page servie; consentement requis; bouton soumis à validation | Formulaire et consentement dans le code; export Android réussi | Flag showcase et stockage du consentement; comptes publics non-admin | — | Tests UI/API unitaires; E2E local interrompu faute d'API locale | Un compte QA a été créé; le scénario complet s'est interrompu et une demande de suppression est en attente | Création publique réussie; scénario complet non confirmé |
| Authentification/session | Client Sanctum/cookie présent | Token Sanctum et SecureStore présents | Auth API utilisée par les deux clients | — | Tests backend/Web/Mobile CI verts | Deux comptes démo existants connectés avec succès au proxy API Pages | Connexion API hébergée vérifiée; session navigateur/Android non vérifiée |
| Publications CRUD et propriété | Client présent | Client présent | Création, lecture, mise à jour, suppression et policies | Événements non testés | Suites sociales CI/E2E réussies | CRUD hébergé réussi; mutation et suppression par le non-propriétaire refusées en 403; donnée de test supprimée | Vérifié sur l'API publique |
| Likes et commentaires | Clients présents | Clients présents | Routes existantes et suites sociales | Notification hébergée non testée | Parcours social CI réussi | Non testés en direct | Local/CI vérifié; disponibilité complète hébergée non confirmée |
| Stories, vidéo et Reels | Clients présents | Clients présents | Modèles/routes présents | Non testé | Parcours médias CI, stockage simulé | Non testés en direct | Pas de preuve d'upload/persistance hébergée |
| Profils, abonnements, recherche, communautés, favoris | Clients présents selon parcours | Couverture Android variable | Routes existantes | Notifications non testées | Couverture CI partielle/générale | Non testés en direct | Hôte partiellement vérifié |
| Messagerie et accusés de lecture | Client présent; bundle Reverb activé | App autonome démarre dans l'AVD; connexion utilisateur et message non testés | API présente | Handshake TLS, autorisation privée et deux abonnements WSS testés; événement inter-compte non testé | Tests backend/CI réussis | WSS et abonnements réussis; message/accusé entre comptes non testés | Temps réel de bout en bout partiellement vérifié |
| Notifications durables | Client présent; bundle Reverb activé | Client présent; parcours non lancé dans l'AVD | API et persistance présentes dans le code | Abonnement WSS testé; aucun événement métier inter-compte | Parcours notifications CI réussi | Notifications métier non testées entre comptes | Livraison hébergée non confirmée |
| Marketplace et réservations fictives | Client présent | Couverture partielle | Règles API existantes | Événements non testés | Parcours marketplace/vétérinaire CI réussi | Non testés en direct | Réservation publique non confirmée; aucune transaction réelle |
| Rendez-vous vétérinaires | Parcours présent | Parcours présent dans le code | Transitions métier existantes | Notifications non testées | Parcours CI complet réussi | Non testés en direct | Disponibilité hébergée non confirmée |
| Vérification professionnelle | Interface existante | Non établie | Workflow et règles existants | Notifications non testées | Tests généraux CI | Double validation non testée sur l'hôte | Non certifiée dans cette release |
| Suppression de compte | Action de demande avec confirmation | Entrée dans les réglages | Service de suppression/anonymisation existant | — | UI/API/service testés | Non déclenchée sur un compte public | Code couvert localement; hébergé non testé |
| Stockage média | Intégration objet présente | Sélection côté client | Readiness indique R2 prêt | — | Tests avec stockage simulé | Health check seulement; persistance après redémarrage non testée | R2 configuré, durabilité non prouvée |
| Paiements | Parcours de démonstration sans paiement | Idem | `PAYMENTS=false` dans la configuration de release vérifiée en CI | — | Garde CI réussie | Aucun paiement tenté; variables Render protégées/non relues en clair | Code release désactive les paiements |
| Google OAuth | Désactivé dans le profil showcase | Non configuré pour la démo | Garde de release | — | Garde CI réussie | Aucun flux OAuth tenté | Désactivé dans le code de release |

## Tests locaux et CI

- GitHub Actions, workflow `Publish Images to Docker Hub`, run 37 (`47585824853`) : succès.
- GitHub Actions, workflow `Publish Images to Docker Hub`, run `47653105601` sur `2c1433e` : tous les jobs CI et la publication d'image ont réussi.
- Backend : 523 tests réussis, 5 ignorés; un avertissement sur ClamAV lié à l'extension/socket indisponible dans l'environnement local.
- PHPUnit n'a pas tourné sur le poste local : PHP/Composer ne sont pas installés et le socket Docker local est indisponible. La suite backend a réussi dans GitHub Actions avec SQLite en mémoire et une base MySQL jetable pour les tests de concurrence.
- Frontend : 252 tests, typecheck, lint, build et 3 smoke tests Playwright ciblés réussis.
- Mobile : 83 tests, typecheck, lint et export Android réussis.
- Suites CI : Playwright smoke, parcours vétérinaire/responsive, parcours social/médias privés/notifications, concurrence MySQL sur base jetable, GridFS, build et démarrage conteneur, SBOM, Trivy CRITICAL/HIGH et scan de secrets.
- En local : Web 252 tests, lint, typecheck, build public, SEO, i18n et Tailwind réussis; Android 83 tests, lint, typecheck, Expo Doctor 21/21, export Android réussis. Le E2E Web local a été interrompu car aucune API locale n'écoutait sur `127.0.0.1:8000`; ces scénarios complets ont réussi dans la CI isolée.
- Image Docker publiée sur Docker Hub avec le tag et le digest immuables ci-dessus.

## Vérifications de l'hébergement public

- **Cloudflare Pages** : projet `yazoo-showcase`, production, branche `main`. Le build public Reverb est publié sous `https://2ed790ce.yazoo-showcase.pages.dev`; le domaine partagé reste `https://yazoo-showcase.pages.dev`, qui a répondu HTTP 200 après publication.
- **Render** : service `yazoo-showcase`, ID `srv-dae5dq1t0dsc738tg0l0`, plan Free. Déploiement `dep-dcamasu7bikc73d0d0h0` terminé `live` avec l'image immuable de release ci-dessus.
- **Health checks après déploiement** : `/health/live` et `/health/ready` ont répondu HTTP 200, version `2c1433ee7f5e421abbeab7134abe6b9b6f8f469f`. La base, R2 (`media_driver: r2`, `media_storage: ready`) et Reverb sont `ok`; Redis, queue, scheduler et stockage persistant local sont explicitement ignorés.
- **Inscription** : un compte QA a été créé sur le site public. Le scénario s'est interrompu avant le test CRUD/social complet. Une demande de suppression a été soumise et reste à traiter; aucun identifiant n'est publié dans ce rapport.
- **CRUD API** : deux comptes de démonstration déjà présents ont été authentifiés via Pages. Un compte a créé, lu, modifié et supprimé sa publication. Le second a reçu 403 sur modification et suppression. La publication de test a été nettoyée et les tokens révoqués/déconnectés.
- **TiDB** : la configuration Render a été vérifiée comme `DB_DATABASE=yazoo_showcase_afwaj`. Les flags `YAZOO_RUN_MIGRATIONS=false` et `YAZOO_RUN_SHOWCASE_BOOTSTRAP=false` ont été observés. La readiness API rapporte la base connectée. Aucune migration ni bootstrap n'a été exécuté et aucune autre base n'a été ciblée.
- **Sauvegarde** : aucune sauvegarde n'a été créée car le déploiement n'a modifié ni schéma ni données historiques. Une sauvegarde vérifiable reste obligatoire avant toute future migration ou opération risquée.
- **WSS/Web** : le bundle JavaScript public contient le host Render et la clé publique Reverb attendus. Le contrôle `hosted WSS PASS` après le nouveau déploiement confirme le handshake et l'autorisation des connexions de test; aucun événement métier entre deux comptes n'a été envoyé.
- **R2** : health check rapporte `ready`; aucun upload suivi d'un redémarrage du backend n'a été fait. La persistance effective reste à prouver.
- **Cold start** : le service Free a affiché un démarrage à froid avant les contrôles; Render indique que les premières requêtes peuvent être retardées d'environ 50 secondes ou davantage.
- **Android** : l'APK de validation autonome a été construit en local, signé avec une clé QA temporaire et installé dans l'AVD. L'écran de connexion s'affiche et le logo correspond au visuel Web; aucun login réel dans l'app n'a encore été exécuté. Ce n'est pas un APK de distribution signé par EAS.

## Vérification complémentaire du 6 décembre 2026

- **Web et marque** : le bundle public sur `https://yazoo-showcase.pages.dev` indique `realtimeEnabled=true`, l'hôte `yazoo-showcase.onrender.com` et la clé publique Reverb attendue. Le logo d'icône Web (`frontend/public/brand/yazoo-inapp-2026.png`) et le logo mobile de référence (`mobile/assets/brand/yazoo-inapp-logo.png`) ont le même SHA-256. Le Web est conservé comme référence visuelle.
- **Correction mobile locale** : l'écran de démarrage natif et l'écran d'attente de restauration pointaient vers `yazoo-symbol.png`, un ancien visuel. Ils utilisent maintenant `yazoo-inapp-logo.png`. Les tests mobile (83), lint, typecheck, `assembleDebug` et `assembleRelease` en mode validation réussissent. L'APK autonome affiche l'écran de connexion et le logo YaZoo sur l'AVD; le Dev Launcher reste inutilisable avec son bundle local.
- **Cloudflare** : le build public a été republié sur le projet existant et la branche `main`, sous l'URL de déploiement `https://7abe52a7.yazoo-showcase.pages.dev`; l'URL partagée `https://yazoo-showcase.pages.dev` reste inchangée. Le probe public confirme la nouvelle configuration Reverb.
- **WSS** : handshake WSS, authentification du canal privé et deux abonnements simultanés réussis. L'événement inter-compte n'a pas été prouvé.
- **Compte QA** : compte créé pendant le test d'inscription interrompu; demande de suppression créée, en attente de traitement. Les données de ce compte et la conversation test associée restent à nettoyer par le workflow autorisé.
- **R2** : aucun upload de test ni redémarrage post-upload n'a été effectué; la persistance durable n'est pas confirmée.
- **Release finale** : l'URL Pages de déploiement est `https://2ed790ce.yazoo-showcase.pages.dev`; le service Render est `dep-dcamasu7bikc73d0d0h0`, `live`, sur le tag `demo-2c1433ee7f5e421abbeab7134abe6b9b6f8f469f` et le digest `sha256:01044c28cec3973335f740e76b33452de1bf118f396e575a7f1fb741ddb21f0e`. GitHub Actions run `47653105601` est vert. L'APK QA local n'est pas un binaire EAS distribuable.

## Fichiers et migrations

Les changements applicatifs de la release comprennent les modifications d'inscription et de suppression de compte documentées par le commit `e06555a`, ainsi que les ajustements précédents listés dans les commits poussés `be6bf3f`, `fcda627`, `495b0ab` et `e06555a`. Le présent rapport et `docs/YAZOO_INTERACTIVE_SHOWCASE.md` décrivent le résultat observé après déploiement.

Le commit `3873fdb` a corrigé le logo Android et la configuration de build. Le commit de documentation `2c1433e` a été publié sur la branche `demo/yazoo-20261130`; son run CI `47653105601` a passé et a publié l'image Docker Hub après scan. Le backend applicatif n'a pas introduit de migration dans cette release.

Aucune migration de base n'a été exécutée. La différence entre l'image précédente `db3b0b2c218abd0b136ef1c5f8aa70633f365c16` et cette release ne contenait pas de fichiers de migration backend modifiés. Le bootstrap showcase est resté désactivé.

## Rollback

- **Render** : le dernier déploiement connu avant cette release est `dep-dcaiqcl9el5s739jcq5g`, image `5eef/yazoo-api-demo:demo-e06555ac62a0295f991d1c29d57757c1826ab37b`, digest `sha256:cfe1963dd6422756f04a68bd9786336f80b33bcd1328014701f10b8258c21af4`.
- **Cloudflare Pages** : redéployer le dernier build vérifié précédent, `https://7abe52a7.yazoo-showcase.pages.dev`, sur la branche `main`; le domaine partagé et les bindings sont inchangés.
- **Base** : aucune migration n'est à annuler. Ne pas réinitialiser la base; avant toute migration future, créer et vérifier une sauvegarde de `yazoo_showcase_afwaj`, puis définir une procédure de retour additive.
- **Code** : si un correctif applicatif est nécessaire, créer un commit de revert relu; préserver les fichiers de travail locaux et non suivis.
