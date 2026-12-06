# YaZoo — démonstration interactive

YaZoo est un réseau social et un espace de services autour des animaux. Cette page présente l'architecture du dépôt et distingue les contrôles locaux des vérifications faites sur les services publics.

> **YaZoo — Démonstration interactive. Aucune transaction financière ou consultation vétérinaire réelle.**

## Liens publics

- [Démonstration Web](https://yazoo-showcase.pages.dev)
- [API Laravel sur Render](https://yazoo-showcase.onrender.com)
- [Health check — liveness](https://yazoo-showcase.onrender.com/health/live)
- [Health check — readiness](https://yazoo-showcase.onrender.com/health/ready)

Le frontend est publié sur Cloudflare Pages et l'API tourne sur Render Free. Render Free peut démarrer à froid; une requête après inactivité peut attendre 50 secondes ou plus et la disponibilité permanente n'est pas garantie.

## Architecture

```mermaid
flowchart LR
    Browser[Web React / Vite] -->|HTTPS| Pages[Cloudflare Pages]
    Android[Android React Native / Expo] -->|HTTPS API| API[Laravel API sur Render]
    Pages -->|Proxy HTTPS API| API
    API --> Auth[Sanctum]
    API --> SQL[(TiDB compatible MySQL)]
    API -->|WSS vérifié; livraison des événements entre comptes à confirmer| WS[Laravel Reverb]
    API -->|Stockage objet configuré| Media[Cloudflare R2]
    Actions[GitHub Actions] -->|CI et publication SHA| Image[Docker Hub]
    Image -->|déploiement Render| API
```

Le backend est une API Laravel; le Web utilise React et Vite; Android utilise React Native, Expo et Expo SecureStore. Sanctum gère les sessions/cookies Web et les tokens Mobile. Docker assemble l'API. GitHub Actions exécute les contrôles et publie une image associée à un commit.

## Fonctionnalités et parcours

Le code comprend le fil, les publications et leurs interactions, les Stories, les profils et abonnements, la recherche, les communautés, les favoris, la messagerie, les notifications, la marketplace, les réservations et les rendez-vous vétérinaires. La couverture dépend des parcours et des clients; consulter le [rapport de release](reports/YAZOO_FULL_INTERACTIVE_SHOWCASE_RELEASE.md) pour les résultats exacts.

L'inscription email/mot de passe du profil showcase exige l'accord aux conditions et à la politique de confidentialité. Les consentements sont enregistrés avec leurs empreintes de contexte, sans adresse IP brute. Les comptes créés publiquement ne sont pas administrateurs. Les formulaires Web et Android utilisent les APIs existantes. Une inscription synthétique a été créée sur l'hôte, mais le scénario de QA s'est interrompu avant les parcours sociaux; une demande de suppression a été soumise et reste à traiter.

La récupération par e-mail/SMS n'est pas annoncée comme opérationnelle sans fournisseur configuré. Google OAuth et les paiements restent désactivés. Aucune carte bancaire ni transaction n'est demandée. Les réservations sont fictives.

## API, base SQL et sécurité

- Routes API : `backend/routes/api.php`; autorisations des canaux : `backend/routes/channels.php`.
- Les contrôles incluent Sanctum, CSRF pour les cookies Web, limites de débit et autorisations backend.
- La base configurée dans Render a été vérifiée comme `yazoo_showcase_afwaj`. Le déploiement a gardé les migrations et le bootstrap showcase automatiques désactivés; aucune migration distante n'a été appliquée.
- Le smoke test hébergé a utilisé deux comptes de démonstration existants et a confirmé création, lecture, modification et suppression d'une publication, ainsi que le refus d'une modification/suppression par le non-propriétaire. La publication temporaire de test a été supprimée.
- L'API publique ne renvoie pas les champs internes de contact et de confidentialité.

## Temps réel et médias

Le build Cloudflare Pages public active le client Reverb et référence l'hôte Render. Le contrôle hébergé confirme la négociation WSS, l'autorisation d'un canal privé et l'abonnement de deux connexions simultanées. La livraison d'un message ou d'une notification entre deux comptes et le parcours Web-Mobile restent à confirmer; le polling éventuel ne doit pas être présenté comme du WebSocket.

Le health check rapporte le stockage média R2 configuré et prêt. La persistance des fichiers après redémarrage, les uploads de chaque type et l'accès aux médias privés n'ont pas été vérifiés dans cette release. Render Free peut redémarrer son conteneur; le disque éphémère ne doit pas être traité comme stockage durable.

## CI/CD et tests

Le workflow GitHub Actions run 37 (`47585824853`) a réussi sur le commit `e06555ac62a0295f991d1c29d57757c1826ab37b`. L'image `5eef/yazoo-api-demo:demo-e06555ac62a0295f991d1c29d57757c1826ab37b` a été publiée après les contrôles Trivy CRITICAL/HIGH. Son digest est `sha256:cfe1963dd6422756f04a68bd9786336f80b33bcd1328014701f10b8258c21af4`.

Le backend a passé 523 tests (5 ignorés; un avertissement lié au ClamAV local indisponible), le frontend 252 tests et le mobile 83 tests; les vérifications TypeScript, lint et builds associés ont réussi. Voir le rapport pour les contrôles CI et l'hébergement.

Le backend `e06555a` est déployé sur Render (`dep-dcaiqcl9el5s739jcq5g`). Le frontend a depuis été republié sur Cloudflare Pages (`https://7abe52a7.yazoo-showcase.pages.dev`); le domaine partagé reste inchangé. Les health checks, le proxy API Pages et le CRUD hébergé ont répondu correctement lors des contrôles précédents. Les liens publics n'ont pas pu être revalidés depuis l'environnement local pendant la mise à jour du 6 décembre.

## Limites du showcase

- La négociation WSS, l'autorisation du canal privé et deux abonnements simultanés ont réussi. Les événements entre comptes et le parcours Web-Mobile ne sont pas validés de bout en bout.
- R2 est déclaré prêt; la persistance après redémarrage et tous les parcours d'upload ne sont pas testés.
- Une inscription de QA a bien créé un compte sur l'hôte public; le scénario complet s'est interrompu avant les parcours sociaux et la demande de suppression de ce compte reste à traiter.
- Les rendez-vous et réservations restent fictifs. La démonstration ne fournit aucun soin vétérinaire ni paiement réel.
- Les workflows de vérification professionnelle et double approbation administrative ne sont pas certifiés par les tests hébergés de cette release.
- Le plan gratuit Render peut occasionner des cold starts.

## Contrôle complémentaire du 6 décembre 2026

Le build Cloudflare Pages a été republié avec `VITE_REALTIME_ENABLED=true`; la configuration de bundle récupérée sur l'URL publique confirme Reverb activé, l'hôte WSS Render et la clé publique du client. Le contrôle WSS confirme le handshake TLS, l'autorisation d'un canal privé avec une session de démonstration et l'abonnement de deux connexions. Aucun événement inter-compte n'a été envoyé dans ce contrôle.

Le logo Web de référence est `frontend/public/brand/yazoo-inapp-2026.png`. Son SHA-256 est identique à `mobile/assets/brand/yazoo-inapp-logo.png`. Le splash et l'écran d'attente Android pointaient vers l'ancien `yazoo-symbol.png`; leurs références utilisent maintenant le logo Web. Un APK autonome local de validation a démarré dans l'AVD et affiche le logo et l'écran de connexion. Aucun login Mobile contre le compte de démonstration n'a été réalisé. Cet APK est signé avec une clé QA temporaire et n'est pas un binaire EAS distribuable.

Le test d'inscription hébergé a créé un compte de QA mais son scénario s'est interrompu avant le parcours social complet; une demande de suppression a été soumise et reste à traiter. Aucun identifiant de compte de QA n'est publié ici. Les uploads n'étant pas activés pour ce test, la persistance R2 après redémarrage reste non vérifiée.

Le commit `3873fdb` (`fix: align showcase mobile branding and realtime config`) est poussé sur `demo/yazoo-20261130`. Les tests mobile (83), lint, typecheck et builds Android locaux de validation ont réussi. Aucun run GitHub Actions n'a été déclenché pour ce commit; Render continue de servir l'image backend publiée précédemment. Le shell de cette session n'a pas pu joindre les URLs publiques le 6 décembre, donc leur état n'a pas été vérifié à nouveau à cette date.
