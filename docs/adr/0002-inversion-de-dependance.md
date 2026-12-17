# ADR 0002 — Inversion de dépendance : use cases et ports

- Statut : Accepté
- Date : 17/12/2026

## Contexte

Si un use case importe directement le repository SQLite, Express ou un client de paiement, il est prisonnier de ces
détails : impossible de le tester sans base ni serveur, et changer de base ou de prestataire oblige à toucher au métier.
Le cahier des charges impose que le use case « dépende d'interfaces (repository, paiement, mail, horloge) qui lui
sont injectées » et « n'importe jamais Express, l'ORM ni une implémentation concrète ».

## Décision

1. Les interfaces (**ports**) sont définies côté métier, dans `src/shared/ports/index.ts` :
   `ProductRepository`, `CartRepository`, `OrderRepository`, `PaymentGateway`, `Mailer`, `Clock`, `IdGenerator`.
2. Chaque use case reçoit ses ports **par son constructeur** (`private readonly`) et ne connaît que ces interfaces.
3. Les implémentations vivent dans `src/infrastructure/` (production) et `test/fakes/` (tests).
4. L'injection est **manuelle**, dans un seul endroit : `createApp(deps)` (`src/app.ts`) instancie les use cases ;
   `src/server.ts` choisit les implémentations de production, `test/e2e-app.ts` celles des tests.
5. La règle est **vérifiée par ESLint** (`no-restricted-imports` sur `*.use-case.ts`, `shared/domain`, `shared/ports`) :
   un import de `express`, `node:sqlite`, `infrastructure/**`, `http/**` ou `*.controller` fait échouer `npm run lint`.

## Alternatives écartées

- **Conteneur d'injection** (tsyringe, InversifyJS) : décorateurs et configuration en plus, pour 7 use cases.
  L'injection manuelle est explicite et suffit. À reconsidérer au-delà d'une trentaine de use cases.
- **Règle d'architecture uniquement documentée** : une règle non outillée finit toujours par être violée.

## Conséquences

- ✅ Tests unitaires sans base ni HTTP : 55 tests en moins de 2 secondes.
- ✅ Changer SQLite pour PostgreSQL, ou la passerelle simulée pour Stripe, revient à écrire un adaptateur
  et à modifier `server.ts`. **Aucun use case n'est touché.**
- ✅ Le temps (`Clock`) est injectable : la règle des 24 h (R9) se teste à la milliseconde près.
- ⚠️ Chaque nouveau service externe demande un port et au moins deux implémentations (réelle + fake).
