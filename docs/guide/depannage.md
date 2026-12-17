# Dépannage

> Public : développeurs, support, exploitation. Chaque entrée suit le format **symptôme → cause → solution**.
> Un problème résolu qui n'est pas dans cette page doit y être ajouté (voir [Contribuer](contribuer.md#maintenir-la-documentation)).

## Diagnostiquer en 4 étapes

1. **L'API répond-elle ?** `curl http://localhost:3000/health` doit renvoyer `{"status":"ok"}`.
   Si la réponse n'est pas ce JSON (page HTML, redirection), **un autre programme occupe le port** : relancer avec `PORT=3001`.
2. **Quel est le code d'erreur ?** Toutes les erreurs ont la forme `{"error":{"code":"…","message":"…"}}`.
   Le `code` renvoie au tableau du [mode d'emploi de l'API](api.md#format-des-erreurs).
3. **Que disent les logs ?** Une erreur `500 INTERNAL_ERROR` est toujours journalisée avec sa pile dans la sortie standard.
4. **Les tests passent-ils ?** `npm run quality` sur le poste concerné isole un problème d'environnement d'un problème de code.

## Installation et démarrage

| Symptôme                                                             | Cause probable                                     | Solution                                                                                   |
| -------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `ExperimentalWarning: SQLite is an experimental feature`             | Avertissement normal de `node:sqlite`              | Sans impact. Voir [ADR 0004](../adr/0004-sqlite-natif-sans-orm.md)                         |
| `No such built-in module: node:sqlite`                               | Node.js trop ancien                                | Installer Node.js ≥ 22.13 (`node --version`)                                               |
| `Error: listen EADDRINUSE :::3000`                                   | Port déjà utilisé                                  | Arrêter l'autre processus ou lancer avec `PORT=3001`                                       |
| `curl /health` renvoie du HTML ou une redirection (ex. `/connexion`) | Une **autre application** écoute déjà sur ce port  | Lancer TrekShop sur un port libre (`PORT=3457 npm start`)                                  |
| `npm ci` échoue après extraction d'une archive                       | Archive créée avec des chemins Windows (`\`)       | Recréer l'archive avec des chemins `/` (voir [revue RC-09](../technique/revue-de-code.md)) |
| Les données disparaissent au redémarrage                             | `DB_PATH=:memory:`                                 | Utiliser un chemin de fichier                                                              |
| `database is locked`                                                 | Deux instances de l'API sur le même fichier SQLite | Une seule instance par fichier `DB_PATH`                                                   |

## Appels à l'API

| Symptôme                                                  | Cause probable                                | Solution                                                                        |
| --------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------- |
| `400 VALIDATION_ERROR` « Corps de requête JSON invalide » | JSON mal formé ou en-tête manquant            | Envoyer `Content-Type: application/json` et un JSON valide                      |
| `400 VALIDATION_ERROR` sur `quantity`                     | Quantité envoyée en texte (`"2"`) ou décimale | Envoyer un entier JSON ≥ 1 (`"quantity": 2`)                                    |
| `402 PAYMENT_REFUSED` « jeton de paiement inconnu »       | Jeton différent de `tok_accepted`             | Utiliser `tok_accepted` avec la passerelle simulée                              |
| `422 CART_ALREADY_ORDERED`                                | Le panier a déjà été payé                     | Créer un nouveau panier (`POST /carts`)                                         |
| `422 DISCOUNT_MIN_AMOUNT_NOT_REACHED`                     | Sous-total < 50 € (R4)                        | Ajouter des articles **puis** appliquer le code                                 |
| `422 CANCELLATION_WINDOW_EXPIRED`                         | Paiement il y a plus de 24 h (R9)             | Comportement attendu : l'annulation n'est plus possible                         |
| Montants « 100 fois trop grands »                         | L'API renvoie des **centimes**                | Diviser par 100 à l'affichage ([ADR 0003](../adr/0003-montants-en-centimes.md)) |
| Facture non reçue, commande `invoiceSent: false`          | Le serveur mail était indisponible            | La commande est payée et valide ; renvoyer la facture                           |

## Qualité et tests

| Symptôme                                                   | Cause probable                                  | Solution                                                                             |
| ---------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| `npm run test:coverage` échoue alors que les tests passent | Seuil de couverture non atteint                 | Ajouter les tests manquants (voir `coverage/index.html`). Ne pas baisser les seuils  |
| `npm run lint` : « import is restricted … ADR 0002 »       | Un use case importe Express, la base ou l'infra | Passer par une interface de `src/shared/ports` injectée dans le constructeur         |
| `npm run lint:tests` : « Given/When/Then manquant »        | Un test ne respecte pas la convention           | Nommer le test `Given …, When …, Then …` et ajouter les commentaires `// Given` etc. |
| `npm run format:check` échoue                              | Fichier non formaté                             | `npm run format`                                                                     |
| Un test e2e dépend de l'heure ou d'un autre test           | Usage de `new Date()` ou état partagé           | Utiliser `FakeClock` et `givenRunningApp()` (une base par test)                      |

## Documentation

| Symptôme                             | Cause probable                       | Solution                                                    |
| ------------------------------------ | ------------------------------------ | ----------------------------------------------------------- |
| `npm run docs:build` : « dead link » | Lien vers une page inexistante       | Corriger le lien (VitePress refuse de publier un lien mort) |
| Les schémas ne s'affichent pas       | Bloc non déclaré en `mermaid`        | Ouvrir le bloc par ` ```mermaid `                           |
| `vitepress: command not found`       | Dépendances de la doc non installées | `npm --prefix docs install`                                 |
