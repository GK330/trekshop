# ADR 0001 — Organisation en vertical slices

- Statut : Accepté
- Date : 17/12/2026

## Contexte

Une organisation par couche technique (`controllers/`, `services/`, `repositories/`) disperse une même fonctionnalité
dans 3 ou 4 dossiers. Pour comprendre ou modifier « appliquer un code promo », il faut naviguer partout, et rien
dans l'arborescence ne dit ce que fait l'application. Le cahier des charges demande « une organisation en vertical
slices, avec un use case par fonctionnalité ».

## Décision

- `src/features/<fonctionnalité>/` contient **tout** ce qui concerne une fonctionnalité : `*.use-case.ts` (règles métier),
  `*.controller.ts` (HTTP), `*.unit.test.ts`, `*.e2e.test.ts`.
- Les dossiers portent un **verbe métier** : `list-catalog`, `create-cart`, `view-cart`, `add-to-cart`,
  `apply-discount-code`, `checkout`, `cancel-order`. L'arborescence « crie » les cas d'usage (_screaming architecture_).
- Ce qui est réellement partagé va dans `src/shared/` (types et calculs métier, ports, utilitaires HTTP) ;
  les implémentations techniques dans `src/infrastructure/`.

## Alternatives écartées

- **Couches techniques** (`controllers/services/repositories`) : couplage entre fonctionnalités, faible lisibilité métier.
- **Regroupement par entité** (`cart/`, `order/`) : un dossier `cart/` finirait par contenir 4 cas d'usage et redeviendrait un « service » fourre-tout.

## Conséquences

- ✅ Une user story = un dossier : on sait immédiatement où modifier et quoi tester.
- ✅ Ajouter une fonctionnalité ne modifie que son dossier et une ligne de `app.ts`.
- ⚠️ Risque de duplication entre slices : tout calcul utilisé par 2 slices ou plus doit remonter dans `shared/domain`
  (ex. `computeTotals`, utilisé par `view-cart`, `apply-discount-code`, `checkout`). Point vérifié en revue.
