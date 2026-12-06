# YaZoo — démonstration interactive

YaZoo est un réseau social et un espace de services autour des animaux. Cette page décrit l'architecture du dépôt et sépare les vérifications locales/CI des capacités qui restent à confirmer sur l'hébergement public.

> **YaZoo — Démonstration interactive. Aucune transaction financière ou consultation vétérinaire réelle.**

## Liens

- [Démonstration Web](https://yazoo-showcase.pages.dev)
- [API Laravel sur Render](https://yazoo-showcase.onrender.com)
- [Health check — liveness](https://yazoo-showcase.onrender.com/health/live)
- [Health check — readiness](https://yazoo-showcase.onrender.com/health/ready)

Le service Render observé est sur le plan Free. Il peut connaître des démarrages à froid et n'offre pas une disponibilité permanente. Les health checks publics et les parcours utilisateur n'ont pas pu être confirmés depuis l'environnement de préparation.

## Architecture

```mermaid
flowchart LR
    Browser[Web React / Vite] -->|HTTPS| Pages[Cloudflare Pages]
    Android[Android React Native / Expo] -->|HTTPS API| API[Laravel API sur Render]
    Pages -->|HTTPS API| API
    API --> Auth[Sanctum]
    API --> SQL[(TiDB compatible MySQL)]
    API -. configuration et WSS à confirmer .-> WS[Laravel Reverb]
    API -. persistance hébergée à confirmer .-> Media[Stockage objet / R2]
    Actions[GitHub Actions] -->|CI et publication SHA| Image[Docker Hub]
    Image -. image publiée, déploiement non confirmé .-> API
```

Le backend est une API Laravel; le Web utilise React et Vite; le client Mobile s'appuie sur React Native, Expo et Expo SecureStore. Sanctum gère les sessions/cookies Web et les tokens Mobile. Les routes et canaux privés contrôlent les ressources utilisateur et conversations. Docker assemble l'API; GitHub Actions exécute les contrôles et publie une image associée à un commit.

## Parcours présents dans le code

Le dépôt contient des parcours pour le fil, les publications, les commentaires, les Stories, les profils et abonnements, la recherche, les communautés, les favoris, la messagerie, les notifications, la marketplace, les réservations et les rendez-vous vétérinaires. Les contrôles CI couvrent les parcours backend, Web, Mobile, vétérinaires, sociaux, médias privés et notifications dans des environnements isolés. Cela ne prouve pas leur activation ni leur disponibilité sur l'instance publique.

Le code du commit `e06555a` autorise l'inscription email/mot de passe en profil showcase via `YAZOO_SHOWCASE_PUBLIC_REGISTRATION_ENABLED` (activé par le profil showcase et l'exemple de configuration). L'inscription exige l'accord aux conditions et à la politique de confidentialité; les consentements sont enregistrés avec des empreintes de contexte, sans adresse IP brute. Les nouveaux comptes restent non administrateurs. L'instance publique n'a pas encore reçu cette version: l'inscription hébergée n'est donc pas confirmée. La récupération email/SMS n'est pas annoncée comme opérationnelle sans fournisseur configuré. Google OAuth reste désactivé dans le profil de démonstration. Les paiements sont désactivés; aucune carte ou transaction ne doit être demandée.

## API, base SQL et sécurité

- Routes API : `backend/routes/api.php`; autorisations des canaux : `backend/routes/channels.php`.
- Les contrôles existants incluent Sanctum, CSRF pour les cookies Web, limites de débit et autorisations backend.
- La validation de configuration vérifie la base attendue et interdit le bootstrap automatique du contenu showcase.
- La cible configurée et confirmée par le propriétaire est `yazoo_showcase_afwaj`. Aucune connexion SQL distante, lecture de schéma, sauvegarde ou migration n'a été faite pendant cette préparation.
- L'API publique ne renvoie plus les champs internes de contact et de confidentialité.

## WebSocket et médias

Laravel Reverb, Laravel Echo et un client WebSocket Mobile sont présents dans le code. Le fichier d'exemple showcase utilise `BROADCAST_CONNECTION=log`; les valeurs effectives de Render et un test WSS hébergé n'ont pas été vérifiés. Il ne faut donc pas présenter les notifications ou messages comme instantanés sur l'instance publique.

Une intégration de stockage objet compatible avec R2 est présente. L'exemple showcase désactive les uploads; la readiness du stockage effectif et la persistance après redémarrage n'ont pas été vérifiées. Aucun média persistant n'est annoncé comme opérationnel en production.

## CI/CD et tests

GitHub Actions, run 37 du workflow `Publish Images to Docker Hub`, a terminé avec succès sur le commit `e06555ac62a0295f991d1c29d57757c1826ab37b`. Les jobs qualité, tests MySQL concurrency/GridFS, conteneurs/secrets et Mobile sont verts. Le workflow a publié `5eef/yazoo-api-demo:demo-e06555ac62a0295f991d1c29d57757c1826ab37b` après le scan Trivy CRITICAL/HIGH; son résumé consigne le digest immuable.

La CI a exécuté 527 tests PHPUnit, les tests Web et Mobile, les smoke tests Playwright, les parcours isolés vétérinaires et sociaux/médias/notifications, les tests de concurrence MySQL sur une base jetable, les scans de dépendances/secrets/images et les builds Docker. Frontend local : 252 tests; Mobile local : 83 tests, vérification TypeScript et export Android.

Cette publication d'image n'est pas un déploiement Render. Aucun déploiement Render ou Cloudflare, changement de variables d'environnement, migration distante, validation WSS hébergée ou smoke test de l'instance publique n'a été fait.

## Limites connues

- Le code d'inscription du nouveau commit est prêt, mais son activation sur le service public et les informations de confidentialité/contact restent à vérifier avant ouverture effective.
- Render Free peut démarrer à froid; le service ne garantit pas une disponibilité permanente.
- Les health checks publics, Reverb/WSS, R2 persistant et les parcours Web/Android hébergés restent à tester.
- L'état de schéma/migration et la sauvegarde TiDB doivent être vérifiés avant toute opération distante.
- La vérification interne de profils professionnels, si elle est activée, ne constitue pas une certification légale d'un vétérinaire.
