# Contribuer et maintenir

Cette page explique comment faire évoluer TrekShop sans casser l'existant, et comment la documentation est maintenue.

## Ajouter une fonctionnalité (nouveau slice)

Exemple : « consulter une commande » (`GET /orders/:orderId`).

1. **Écrire les scénarios** en Given / When / Then avec le métier (ex. « Given une commande payée, When je la consulte, Then je vois son statut et ses montants »).
2. **Créer le dossier** `src/features/view-order/` (verbe métier, kebab-case).
3. **Écrire les tests unitaires d'abord** : `view-order.unit.test.ts` avec les fakes de `test/fakes`.
4. **Écrire le use case** `view-order.use-case.ts` :
   - une classe `ViewOrderUseCase` avec une méthode `execute(query)` ;
   - les dépendances sont des **ports** (`OrderRepository`) reçus dans le constructeur ;
   - les erreurs sont typées (`NotFoundError('ORDER_NOT_FOUND', …)`).
5. **Écrire le contrôleur** `view-order.controller.ts` : `viewOrderRouter(useCase)`, validation de forme uniquement.
6. **Brancher** le slice dans `src/app.ts` (une ligne `app.use(...)`).
7. **Écrire le test e2e** `view-order.e2e.test.ts` avec `givenRunningApp()`.
8. **Documenter** : route dans [api.md](api.md), lignes dans la matrice du [plan de tests](../metier/plan-de-tests.md),
   arborescence dans [architecture.md](../technique/architecture.md).
9. `npm run quality`, puis demande de revue.

## Modifier une règle métier

1. Modifier d'abord le **test** qui décrit la règle (il doit échouer).
2. Modifier la constante dans `src/shared/domain/business-rules.ts` ou la condition dans le use case.
3. Mettre à jour l'[ADR 0006](../adr/0006-interpretation-des-regles-metier.md) si l'interprétation change, et le plan de tests.

Exemple : passer le plafond du panier à 8 articles revient à modifier `CART_MAX_ITEMS = 8`, plus les tests de bornes de R3.

## Ajouter un code promo

Ajouter une entrée dans `DISCOUNT_CODES` (`business-rules.ts`) : `{ percent, minSubtotalCents }`.
Le calcul (`computeTotals`) et la validation (`ApplyDiscountCodeUseCase`) sont génériques. Ajouter les tests de seuil.

## Remplacer un adaptateur (paiement, mail) {#remplacer-un-adaptateur}

1. Créer une classe dans `src/infrastructure/` qui **implémente le port** (`PaymentGateway`, `Mailer`).
2. Écrire son test d'intégration `*.int.test.ts` (contrat : accepté, refusé, erreur réseau).
3. L'injecter dans `src/server.ts` à la place de l'adaptateur simulé, avec ses secrets lus depuis l'environnement.
4. **Aucun use case ni test unitaire n'est à modifier** (ADR 0002). Si c'est le cas, l'abstraction fuit : en discuter en revue.

## Changer de base de données

Écrire 3 repositories qui implémentent `ProductRepository`, `CartRepository` et `OrderRepository`, les faire passer
sur les mêmes scénarios que `sqlite-repositories.int.test.ts`, puis les injecter dans `server.ts`.

## Maintenir la documentation {#maintenir-la-documentation}

| Règle                           | Comment                                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| La doc vit avec le code         | Dossier `docs/`, Markdown, modifiée dans la **même livraison** que le code qu'elle décrit                                 |
| La doc est relue                | Elle fait partie de la revue de code (checklist du [guide](bonnes-pratiques.md#checklist-relecteur))                      |
| La doc est publiée              | `npm run docs:build` génère le site VitePress (`docs/.vitepress/dist`), republié par Vercel à chaque push (`vercel.json`) |
| Tout le monde peut contribuer   | Modifier le `.md` concerné dans `docs/` et le proposer en revue, comme du code                                            |
| Les décisions sont tracées      | Nouvel ADR (modèle dans [l'index des ADR](../adr/index.md)), jamais de réécriture d'un ADR accepté                        |
| Les schémas restent modifiables | Schémas **Mermaid** en texte dans le Markdown : modifiables et relisibles en revue, sans outil de dessin                  |
| Les résultats sont datés        | Tests et couverture du plan de tests datés à chaque mise à jour                                                           |

### Générer et prévisualiser le site

```bash
npm run docs:dev        # serveur local avec rechargement à chaud
npm run docs:build      # site statique dans docs/.vitepress/dist (échoue si un lien interne est mort)
npm run docs:preview    # prévisualise le site construit
```

Le site est un ensemble de fichiers HTML statiques : il peut être publié sur n'importe quel hébergement statique
(GitHub Pages, Netlify, GitLab Pages, serveur interne) ou importé dans un wiki (Notion, Confluence importent le Markdown).

## Journal des versions

| Version | Date       | Changements                                                                         |
| ------- | ---------- | ----------------------------------------------------------------------------------- |
| 1.0.0   | 17/12/2026 | 7 fonctionnalités (R1–R9), 98 tests, documentation complète, revue de code initiale |
