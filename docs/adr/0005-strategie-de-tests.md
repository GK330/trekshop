# ADR 0005 — Stratégie de tests : Vitest, fakes, Given/When/Then

- Statut : Accepté
- Date : 17/12/2026

## Contexte

Le cahier des charges demande des tests unitaires des use cases **avec des fakes, sans Express**, des tests e2e
**avec supertest**, et que **tous** les tests soient écrits en Given / When / Then. Les tests doivent rester valides
quand on refactorise l'intérieur d'un use case.

## Décision

- **Vitest** : support TypeScript natif (pas de ts-jest), rapide, couverture v8 intégrée. Trois projets :
  `unit` (`*.unit.test.ts`), `integration` (`*.int.test.ts`), `e2e` (`*.e2e.test.ts`).
- **Point d'entrée des tests unitaires = le use case**, appelé comme le ferait le contrôleur. On teste le
  comportement (« un 6e article est refusé »), pas les méthodes privées.
- **Fakes plutôt que mocks** : `test/fakes/index.ts` fournit des implémentations en mémoire de chaque port,
  pilotables (`FakePaymentGateway.willRefuse()`, `FakeClock.advanceBy()`, `FakeMailer.willFail()`).
  Les assertions portent sur l'état final, pas sur la séquence d'appels.
- **E2E = vraie application** : Express + vrais repositories SQLite (`:memory:`). Seuls paiement, mail et horloge
  sont des fakes, car ce sont des services externes non déterministes.
- **Given / When / Then** : dans le nom du test (phrase complète) et dans le corps (commentaires).
- **Seuils de couverture bloquants** : 90 % lignes, instructions et fonctions, 85 % branches.

## Alternatives écartées

- **Jest + ts-jest** : configuration plus lourde, plus lent sur TypeScript.
- **Mocks (`vi.fn()`) à la place des fakes** : couplent le test à l'implémentation (ordre et nombre d'appels), et
  doivent être réécrits à chaque refactoring.
- **Cucumber / Gherkin** : Given/When/Then formel, mais une couche d'indirection de plus. Le nommage des tests suffit ici.
- **E2E avec toutes les dépendances réelles** : le paiement et le mail réels rendraient les tests lents, payants et non déterministes.

## Conséquences

- ✅ 98 tests en environ 8 s ; les rapports se lisent comme la spécification.
- ✅ Les fakes sont réutilisés par les tests e2e (paiement, mail, horloge).
- ⚠️ Un fake peut diverger du vrai adaptateur. Les tests d'intégration des adaptateurs
  (`*.int.test.ts`) vérifient que les implémentations réelles respectent le même contrat.
