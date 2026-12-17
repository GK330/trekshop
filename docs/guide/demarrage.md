# Démarrage : installation, configuration, exploitation

> Public : développeurs et exploitation. En cas de problème, voir [Dépannage](depannage.md).

## 1. Prérequis

| Outil   | Version minimale | Pourquoi                                                              |
| ------- | ---------------- | --------------------------------------------------------------------- |
| Node.js | **22.13**        | Le module natif `node:sqlite` y est disponible sans option (ADR 0004) |
| npm     | 10               | Installation des dépendances                                          |

Aucune base de données à installer : SQLite est intégré à Node.js.

## 2. Installation

```bash
# depuis la racine du projet (dossier contenant package.json)
npm install
npm run quality   # vérifie que tout est vert : types, lint, format, tests + couverture
npm start         # démarre l'API sur http://localhost:3000
```

Vérification rapide :

```bash
curl http://localhost:3000/health
# {"status":"ok"}
```

Au premier démarrage, la base `data/trekshop.db` est créée et un **catalogue de démonstration** (7 produits,
dont un hors stock) est inséré automatiquement s'il n'y a aucun produit.

## 3. Configuration {#configuration}

La configuration se fait par variables d'environnement, lues uniquement dans `src/server.ts`.

| Variable  | Défaut             | Description                                                             |
| --------- | ------------------ | ----------------------------------------------------------------------- |
| `PORT`    | `3000`             | Port HTTP d'écoute                                                      |
| `DB_PATH` | `data/trekshop.db` | Chemin du fichier SQLite. `:memory:` = base éphémère (perdue à l'arrêt) |

Exemples :

```bash
# Linux / macOS / Git Bash
PORT=8080 DB_PATH=/var/lib/trekshop/trekshop.db npm start

# PowerShell
$env:PORT = "8080"; $env:DB_PATH = ":memory:"; npm start
```

### Services externes (adaptateurs)

| Port (interface) | Implémentation par défaut | Comportement                                                           |
| ---------------- | ------------------------- | ---------------------------------------------------------------------- |
| `PaymentGateway` | `SimulatedPaymentGateway` | `tok_accepted` → accepté, `tok_refused` → refusé, autre jeton → refusé |
| `Mailer`         | `ConsoleMailer`           | Affiche la facture dans la console au lieu de l'envoyer                |
| `Clock`          | `SystemClock`             | Heure système                                                          |
| `IdGenerator`    | `UuidGenerator`           | UUID v4                                                                |

Pour brancher un vrai prestataire (Stripe, SMTP…), voir [Contribuer › Remplacer un adaptateur](contribuer.md#remplacer-un-adaptateur).

## 4. Scripts npm {#scripts-npm}

| Commande                   | Rôle                                                             |
| -------------------------- | ---------------------------------------------------------------- |
| `npm start`                | Démarre l'API                                                    |
| `npm run dev`              | Démarre l'API avec rechargement automatique                      |
| `npm test`                 | Lance tous les tests (unitaires, intégration, e2e)               |
| `npm run test:unit`        | Tests unitaires des use cases (fakes, sans Express)              |
| `npm run test:integration` | Tests d'intégration des adaptateurs (SQLite, paiement simulé…)   |
| `npm run test:e2e`         | Tests e2e HTTP avec supertest                                    |
| `npm run test:coverage`    | Tous les tests + rapport de couverture (`coverage/index.html`)   |
| `npm run typecheck`        | Vérification TypeScript stricte                                  |
| `npm run lint`             | ESLint, dont la règle d'architecture (ADR 0002)                  |
| `npm run format`           | Formate le code avec Prettier                                    |
| `npm run quality`          | **Quality gate** : typecheck + lint + format + tests avec seuils |
| `npm run docs:dev`         | Site de documentation en local, rechargement à chaud (VitePress) |
| `npm run docs:build`       | Génère le site statique dans `docs/.vitepress/dist/`             |
| `npm run test:report`      | Régénère le [rapport de tests](../metier/rapport-de-tests.md)    |

## 5. Exploitation

- **Sauvegarde** : copier le fichier `DB_PATH` (et les fichiers `-wal` / `-shm` associés) à chaud est déconseillé ;
  arrêter l'API ou utiliser la commande `sqlite3 trekshop.db ".backup backup.db"`.
- **Réinitialiser les données** : arrêter l'API, supprimer le dossier `data/`, redémarrer (le catalogue de démo est réinséré).
- **Logs** : sortie standard. Une erreur inattendue est journalisée avec sa pile (`console.error`) et renvoyée au client
  sous la forme neutre `500 INTERNAL_ERROR`, sans détail technique.
- **Santé** : `GET /health` renvoie `200 {"status":"ok"}`, utilisable par une sonde de supervision.
