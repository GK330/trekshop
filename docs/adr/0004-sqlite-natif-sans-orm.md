# ADR 0004 — Stockage SQLite natif sans ORM

- Statut : Accepté
- Date : 17/12/2026

## Contexte

L'API doit persister produits, paniers et commandes, et les tests e2e doivent aller « de la requête HTTP jusqu'au stockage »
sans dépendre d'un serveur de base de données externe. Le projet doit s'installer avec un simple `npm install`.

## Décision

- Utiliser le module **`node:sqlite`** intégré à Node.js (≥ 22.13) : aucune dépendance native à compiler.
- **Pas d'ORM** : 3 repositories écrits à la main avec des requêtes **paramétrées**.
- `products` est normalisée (colonnes + contraintes `CHECK`). Les agrégats **panier** et **commande** sont stockés en JSON
  (colonne `data`) car ils sont toujours lus et écrits d'un bloc.
- `DB_PATH=:memory:` donne une base éphémère : chaque test e2e a la sienne.
- Exécution TypeScript via `tsx` (pas d'étape de compilation).

## Alternatives écartées

- **PostgreSQL + Prisma / TypeORM** : nécessite un serveur (ou Testcontainers) et alourdit l'installation pour un TP.
  Reste possible plus tard **sans toucher aux use cases** (ADR 0002).
- **better-sqlite3** : module natif, la compilation échoue sur certains postes.
- **Repositories en mémoire en production** : les données seraient perdues à chaque redémarrage.

## Conséquences

- ✅ Installation en une commande, tests e2e réalistes (vraies requêtes SQL) et rapides.
- ⚠️ `node:sqlite` affiche un `ExperimentalWarning` au démarrage : sans impact, documenté dans le dépannage.
- ⚠️ Pas de requêtes SQL sur le contenu des paniers et commandes (JSON). Acceptable : aucun besoin de reporting à ce stade.
- ⚠️ Pas de migrations versionnées (`CREATE TABLE IF NOT EXISTS`). À introduire au premier changement de schéma.
