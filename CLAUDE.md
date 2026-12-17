# CLAUDE.md

Consignes pour les agents IA (Claude Code et autres) qui travaillent sur ce dépôt. À lire avant toute modification.

## Projet

TrekShop : API e-commerce d'une boutique de randonnée. Express 5 + TypeScript (strict), SQLite natif (`node:sqlite`),
tests Vitest + supertest. Les règles métier R1 à R9 sont listées dans `docs/metier/regles.md`, et leurs interprétations dans
`docs/adr/0006-interpretation-des-regles-metier.md`.

## Commandes

```bash
npm install
npm start                  # API sur http://localhost:3000 (PORT, DB_PATH configurables)
npm test                   # tous les tests
npm run test:unit          # tests unitaires des use cases (rapides, à lancer souvent)
npm run test:e2e           # tests HTTP supertest
npm run quality            # OBLIGATOIRE avant de déclarer une tâche terminée : typecheck + lint + format + tests + couverture
npm run lint:tests         # vérifie la convention Given / When / Then de tous les tests
npm run test:report        # régénère docs/metier/rapport-de-tests.md
npm run docs:dev           # site de documentation VitePress en local
npm run docs:build         # site statique dans docs/.vitepress/dist (échoue si un lien est mort)
```

## Architecture (règles non négociables)

- **Vertical slices** : une fonctionnalité = `src/features/<verbe-metier>/` contenant
  `<slice>.use-case.ts`, `<slice>.controller.ts`, `<slice>.unit.test.ts`, `<slice>.e2e.test.ts`.
- **Le use case porte les règles métier.** Le contrôleur valide seulement la forme de la requête (`shared/http/validation.ts`).
- **Le use case dépend uniquement des interfaces** de `src/shared/ports/index.ts`, reçues par le constructeur.
  Ne JAMAIS importer dans un use case, `shared/domain` ou `shared/ports` : `express`, `node:sqlite`, `infrastructure/**`,
  `http/**`, `*.controller`. ESLint le bloque : ne pas désactiver la règle, corriger la conception.
- Paramètres métier (5 articles, 500 €, RANDO10, 4,90 €, 100 €, 24 h) : uniquement dans `src/shared/domain/business-rules.ts`.
- Calculs partagés entre slices : `src/shared/domain` (ex. `computeTotals` dans `cart.ts`).
- Assemblage : uniquement `src/app.ts` (`createApp(deps)`) et `src/server.ts`.
- Nouveau service externe = nouveau port dans `shared/ports` + adaptateur dans `infrastructure/` + fake dans `test/fakes/`.

## Conventions de code

- Montants en **centimes entiers** (`priceCents`, `totalCents`). Jamais de décimales pour l'argent.
- Erreurs : lever `ValidationError`, `NotFoundError`, `BusinessRuleError(code, message)` ou `PaymentRefusedError`.
  Tout nouveau code d'erreur s'ajoute au type `ErrorCode` (`shared/domain/errors.ts`) **et** au tableau de `docs/guide/api.md`.
- Pas de `any`, pas d'assertion non-null `!` dans `src/` (hors tests) : gérer le cas ou restructurer le code.
- `import type` pour les imports de types. Données `readonly`, mises à jour par copie (`{ ...cart, lines }`).
- Jamais de `new Date()` ni d'aléatoire dans un use case : utiliser les ports `Clock` et `IdGenerator`.
- Dans un use case qui paie, **aucune écriture avant `payment.charge()`** (règle R7).
- SQL : toujours paramétré (`?`).
- Fichiers en kebab-case ; classes suffixées `UseCase`, `Repository`, `Gateway`.
- Formatage : Prettier (`npm run format`), ne pas discuter le style.

## Tests

- **Tous les tests en Given / When / Then** : nom = phrase complète `Given …, When …, Then …` et corps découpé par
  les commentaires `// Given`, `// When`, `// Then`.
- Un `describe` par règle métier : `describe('R3 - panier limité à 5 articles et 500 €', …)`.
- Unitaires : on appelle le use case avec les **fakes** de `test/fakes/index.ts` (`InMemory*Repository`,
  `FakePaymentGateway`, `FakeMailer`, `FakeClock`) et les builders (`aProduct`, `aCart`, `aCartLine`). Pas d'Express, pas de base.
- E2E : `givenRunningApp()` de `test/e2e-app.ts` (Express + SQLite `:memory:`, fakes pour paiement, mail, horloge).
- Tester chaque borne **et** la valeur juste au-delà ; pour chaque erreur, vérifier le code **et** l'absence d'effet de bord.
- Vérifier l'état (stock, panier, mails), pas les appels internes. Pas de `vi.fn()` quand un fake existe.
- Ne jamais baisser les seuils de couverture de `vitest.config.ts` pour faire passer la CI.

## Documentation (à mettre à jour dans la même tâche que le code)

| Si vous modifiez…                     | Mettez à jour…                                                     |
| ------------------------------------- | ------------------------------------------------------------------ |
| une route, un champ, un code d'erreur | `docs/guide/api.md`                                                |
| une règle ou un test                  | `docs/metier/plan-de-tests.md` + `npm run test:report`             |
| l'architecture, un slice, un port     | `docs/technique/architecture.md`, `docs/technique/flux.md`         |
| une décision structurante             | nouvel ADR dans `docs/adr/` + `docs/adr/index.md`                  |
| une commande, une variable d'env      | `docs/guide/demarrage.md`, `docs/guide/depannage.md` et ce fichier |

## Pièges connus (tirés du journal IA, `docs/technique/journal-ia.md`)

- Un script npm doit faire ce que son nom annonce (ex. pas de `build` avec `noEmit: true`).
- Ne pas contourner une erreur TypeScript par `!` ou `as` : la restructuration est presque toujours possible.
- Les adaptateurs d'infrastructure et le chemin d'erreur 500 doivent aussi être testés (`*.int.test.ts`, `http.e2e.test.ts`).

## Données

- Ne jamais committer `data/` (base locale), `coverage/`, `reports/`, `docs/.vitepress/dist` et `docs/.vitepress/cache`.
- Aucune donnée personnelle réelle dans les tests ou la doc : utiliser `client@example.com`.
