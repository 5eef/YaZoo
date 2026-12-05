# YaZoo — démonstration interactive

YaZoo est un projet de réseau social et de services autour des animaux. Cette page décrit l’architecture présente dans le dépôt et distingue les capacités du code de celles qui ont été vérifiées sur l’hébergement.

> **YaZoo — Démonstration interactive. Aucune transaction financière ou consultation vétérinaire réelle.**

## Liens

- [Démonstration Web](https://yazoo-showcase.pages.dev)
- [API Laravel sur Render](https://yazoo-showcase.onrender.com)
- [Health check — liveness](https://yazoo-showcase.onrender.com/health/live)
- [Health check — readiness](https://yazoo-showcase.onrender.com/health/ready)

L’instance API relevée pendant la préparation utilise le plan Render Free et une image Docker épinglée par digest. Les démarrages à froid et la disponibilité permanente doivent être pris en compte. L’accessibilité HTTP publique n’a pas pu être confirmée depuis l’environnement de préparation.

## Architecture

```mermaid
flowchart LR
    Browser[Web React] -->|HTTPS /api| Pages[Cloudflare Pages]
    Android[Android Expo / React Native] -->|HTTPS /api| API[Laravel API]
    Pages -->|HTTPS| API
    API --> Sanctum[Laravel Sanctum]
    API --> SQL[(TiDB compatible MySQL)]
    API -. Laravel Echo / Reverb, configuration à vérifier .-> WS[Laravel Reverb / WSS]
    API -. stockage objet configuré à vérifier .-> R2[Cloudflare R2]
    GH[GitHub Actions] --> Image[Image Docker immuable]
    Image --> Render[Render]
    Render --> API
```

Le frontend Web utilise React et Vite. L’application Android utilise React Native, Expo Router et Expo SecureStore; le profil de build EAS production pointe vers l’API showcase. Le backend Laravel expose les routes API et utilise Sanctum pour les sessions Web et les tokens Mobile. Les canaux privés déclarés couvrent les notifications utilisateur et les conversations, avec contrôle d’accès par propriétaire ou participant.

## Fonctionnalités présentes dans le code

Les routes et écrans existants couvrent le fil social, les publications et commentaires, les Stories, les profils et abonnements, les communautés, les favoris, la recherche, la messagerie, les notifications, la marketplace, les réservations et les rendez-vous vétérinaires. Les permissions doivent être vérifiées par les règles métier du backend; la présence d’une route ne garantit pas à elle seule sa disponibilité sur l’instance publique.

L’inscription classique Web et Mobile est actuellement refusée par une garde backend lorsque le profil `showcase` est actif. Les connexions classiques restent distinctes des parcours Google OAuth. Google OAuth doit rester désactivé pour cette démonstration.

Les paiements sont désactivés par défaut dans la configuration des fonctionnalités. Toute réservation montrée dans la démo est fictive et ne doit pas demander de coordonnées bancaires.

## API, SQL et sécurité

- Les routes sont définies dans `backend/routes/api.php` et les canaux privés dans `backend/routes/channels.php`.
- Les mutations API utilisent l’authentification Sanctum, la protection CSRF pour les cookies Web, des limites de débit et les politiques d’autorisation existantes.
- La configuration de déploiement possède un garde-fou de cible SQL qui compare l’hôte, le port et le nom de base attendus avant les opérations de démarrage.
- Le profil d’exemple est maintenant aligné sur `yazoo_showcase_afwaj`. Aucun état de schéma, sauvegarde ou migration TiDB n’a été inspecté ou modifié pendant cette préparation.
- L’API publique de configuration ne doit pas exposer les adresses internes de contact ou de confidentialité.

## Temps réel et médias

Laravel Reverb, Laravel Echo et un client WebSocket Mobile existent dans le code. Le fichier d’exemple showcase utilise toutefois `BROADCAST_CONNECTION=log`, et les connexions WSS de l’instance hébergée n’ont pas pu être testées. La messagerie et les notifications instantanées ne sont donc pas annoncées comme vérifiées en direct.

Le backend contient une intégration de stockage objet compatible avec R2. L’exemple showcase désactive les uploads et configure le stockage local; la persistance des médias après redémarrage n’a pas été vérifiée. Les médias persistants ne sont pas annoncés comme opérationnels tant que le stockage de l’instance et sa readiness ne sont pas confirmés.

## CI/CD et tests

GitHub Actions définit des contrôles backend, Web et Mobile ainsi qu’un workflow manuel de publication d’image Docker par SHA. Cloudflare Pages et Render sont les destinations configurées. Aucun workflow CI, publication Docker ni nouveau déploiement n’a été déclenché pendant cette préparation.

Les tests Mobile locaux et l’export Android passent. Les tests frontend, le typecheck, le lint et le build public passent. Les tests Laravel n’ont pas pu être exécutés dans cet environnement, faute de PHP et de daemon Docker.

## Limites actuelles

- L’inscription publique reste fermée en profil showcase jusqu’à ce que les coordonnées publiques, les notices de confidentialité et le parcours de suppression de compte soient prêts.
- Le service Render observé est sur le plan Free; les cold starts peuvent retarder la première requête après une période d’inactivité.
- Les connexions WSS, la readiness de la base, la persistance R2, les parcours complets Android/Web et les migrations ne sont pas validés sur l’instance publique.
- L’administration et la validation professionnelle restent réservées aux comptes et autorisations préexistants; aucun badge n’équivaut à une certification légale.
