# Plan de tests

> Public : QA, développeurs, métier. But : savoir **quel test vérifie quelle règle**, comment les lancer et où lire
> les résultats. Les résultats détaillés test par test sont dans le [rapport de tests](rapport-de-tests.md), généré automatiquement.

## 1. Stratégie

On teste **le comportement métier**, pas la structure du code : chaque test part d'un scénario
(Étant donné / Quand / Alors) issu d'une règle métier. Un test ne casse donc pas lors d'un refactoring interne.

```mermaid
flowchart TB
    E2E["E2E — 33 tests<br/>supertest → Express → use case → SQLite en mémoire<br/>contrat HTTP, statuts, enchaînements"]
    INT["Intégration — 10 tests<br/>adaptateurs réels : repositories SQLite, paiement simulé, seed"]
    UNIT["Unitaires — 55 tests<br/>use cases + fakes en mémoire, sans Express ni base<br/>toutes les règles R1–R9, bornes, erreurs"]
    E2E --- INT --- UNIT
    style UNIT fill:#d4edda
    style INT fill:#fff3cd
    style E2E fill:#f8d7da
```

| Niveau      | Ce qu'on vérifie                                                        | Outils                     | Doublures                                                               | Fichiers         |
| ----------- | ----------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------- | ---------------- |
| Unitaire    | Toutes les règles métier et leurs cas limites, via le use case          | Vitest                     | **Fakes** en mémoire de tous les ports (`test/fakes`)                   | `*.unit.test.ts` |
| Intégration | Les adaptateurs respectent le contrat des ports                         | Vitest + SQLite `:memory:` | Aucune                                                                  | `*.int.test.ts`  |
| E2E         | Le contrat HTTP de bout en bout (routes, statuts, JSON, effets en base) | Vitest + supertest         | Seulement paiement, mail, horloge (services externes non déterministes) | `*.e2e.test.ts`  |

### Règles d'écriture

- **Given / When / Then partout** : le nom du test est la phrase du scénario
  (`Given un panier de 5 articles, When j'ajoute un 6e article, Then l'ajout est refusé (CART_MAX_ITEMS_EXCEEDED)`)
  et le corps est découpé par les commentaires `// Given`, `// When`, `// Then`.
  **Vérifié automatiquement** par `npm run lint:tests` (inclus dans le quality gate) : un test non conforme bloque la livraison.
- **Un `describe` par règle** (`R3 - panier limité à 5 articles et 500 €`) : le rapport de test se lit comme la spécification.
- **Fakes plutôt que mocks** : un fake est une vraie implémentation simplifiée du port (Map en mémoire). Les tests vérifient
  l'**état final** (stock, panier, commande, mails envoyés) et non la séquence d'appels internes. → [ADR 0005](../adr/0005-strategie-de-tests.md)
- **Déterminisme** : l'heure vient d'un `FakeClock` (`advanceBy(24 * HOUR_MS)`), les ids d'un `SequentialIdGenerator`,
  chaque test e2e a sa propre base `:memory:`. Aucun test ne dépend d'un autre ni du réseau.
- **Cas limites systématiques** : chaque seuil est testé **à la borne et juste au-delà** (5/6 articles, 500 €/500,01 €,
  49,99 €/50 €, 99,99 €/100 €, 24 h/24 h + 1 ms).
- **Scénarios d'erreur** : chaque erreur levée par un use case a au moins un test qui vérifie le **code d'erreur** et
  l'**absence d'effet de bord** (pas de débit, stock inchangé…).

## 2. Matrice de traçabilité : règle → tests

Légende des fichiers : `U` = `src/features/<slice>/<slice>.unit.test.ts`, `E` = `…e2e.test.ts`.

### R1 — Catalogue triable par prix et filtrable par catégorie

| Scénario                              | Niveau | Fichier        |
| ------------------------------------- | ------ | -------------- |
| Tri par prix croissant                | U, E   | `list-catalog` |
| Tri par prix décroissant              | U      | `list-catalog` |
| Filtre par catégorie                  | U      | `list-catalog` |
| Filtre + tri combinés (casse ignorée) | U, E   | `list-catalog` |
| Catégorie inconnue → liste vide       | U      | `list-catalog` |
| `sort` invalide → 400                 | E      | `list-catalog` |
| Paramètre répété → 400                | E      | `list-catalog` |

### R2 — Hors stock : affiché mais non ajoutable

| Scénario                                                       | Niveau | Fichier        |
| -------------------------------------------------------------- | ------ | -------------- |
| Produit à stock 0 listé avec `available: false`                | U, E   | `list-catalog` |
| Ajout d'un produit à stock 0 → `OUT_OF_STOCK`, panier inchangé | U, E   | `add-to-cart`  |
| Quantité > stock → `INSUFFICIENT_STOCK`                        | U      | `add-to-cart`  |

### R3 — Panier limité à 5 articles et 500 €

| Scénario                                              | Niveau | Fichier       | Borne          |
| ----------------------------------------------------- | ------ | ------------- | -------------- |
| 5e article accepté                                    | U      | `add-to-cart` | limite incluse |
| 6e article refusé → `CART_MAX_ITEMS_EXCEEDED`         | U, E   | `add-to-cart` | limite + 1     |
| Panier à 500,00 € accepté                             | U      | `add-to-cart` | limite incluse |
| Panier à 500,01 € refusé → `CART_MAX_AMOUNT_EXCEEDED` | U      | `add-to-cart` | limite + 1 ct  |
| 2 tentes (598 €) refusées                             | E      | `add-to-cart` |                |
| Quantité cumulée si produit déjà présent              | U      | `add-to-cart` |                |

### R4 — RANDO10 : -10 % dès 50 €, un seul code par panier

| Scénario                                             | Niveau | Fichier               | Borne        |
| ---------------------------------------------------- | ------ | --------------------- | ------------ |
| Panier à 50,00 € → remise de 5 €                     | U      | `apply-discount-code` | seuil inclus |
| Panier à 49,99 € → `DISCOUNT_MIN_AMOUNT_NOT_REACHED` | U      | `apply-discount-code` | seuil − 1 ct |
| Panier à 49 € → 422                                  | E      | `apply-discount-code` |              |
| Code en minuscules avec espaces reconnu              | U      | `apply-discount-code` |              |
| Code inconnu → `INVALID_DISCOUNT_CODE`               | U      | `apply-discount-code` |              |
| 2e code → `DISCOUNT_CODE_ALREADY_APPLIED`            | U, E   | `apply-discount-code` |              |
| Remise de 8 € sur 80 €                               | U      | `view-cart`           |              |
| Arrondi : 55,55 € → remise 5,56 €                    | U      | `view-cart`           | arrondi      |
| Montant débité avec remise (108 € pour 120 €)        | U, E   | `checkout`            |              |

### R5 — Email valide et panier non vide pour payer

| Scénario                                                                                                     | Niveau | Fichier    |
| ------------------------------------------------------------------------------------------------------------ | ------ | ---------- |
| 5 emails invalides (`""`, `client`, `client@`, `client@example`, avec espace) → `INVALID_EMAIL`, aucun débit | U      | `checkout` |
| Email invalide → 422                                                                                         | E      | `checkout` |
| Panier vide → `EMPTY_CART`, aucun débit                                                                      | U, E   | `checkout` |
| `paymentToken` absent → 400                                                                                  | E      | `checkout` |

### R6 — Port 4,90 €, offert dès 100 € après remise

| Scénario                                                            | Niveau | Fichier               | Borne        |
| ------------------------------------------------------------------- | ------ | --------------------- | ------------ |
| 99,99 € → port 4,90 €                                               | U      | `view-cart`           | seuil − 1 ct |
| 100,00 € → port offert                                              | U      | `view-cart`           | seuil inclus |
| 105 € avec RANDO10 = 94,50 € → port payant (seuil **après** remise) | U      | `view-cart`           | piège métier |
| 120 € avec RANDO10 = 108 € → port offert                            | U      | `view-cart`           |              |
| Panier vide → pas de port                                           | U      | `view-cart`           |              |
| 60 € avec RANDO10 → total 58,90 € port inclus                       | E      | `apply-discount-code` |              |
| 1 × 60 € → 64,90 € débités                                          | U      | `checkout`            |              |

### R7 — Paiement refusé : stock et panier inchangés

| Scénario                                                                                  | Niveau | Fichier    |
| ----------------------------------------------------------------------------------------- | ------ | ---------- |
| Refus → `PAYMENT_REFUSED`, stock identique, panier identique, aucune commande, aucun mail | U      | `checkout` |
| Refus → 402, stock relu via `GET /products`, panier relu via `GET /carts/:id` identiques  | E      | `checkout` |

### R8 — Paiement accepté : stock décrémenté, facture envoyée

| Scénario                                                              | Niveau | Fichier    |
| --------------------------------------------------------------------- | ------ | ---------- |
| Stock 10 → 8, commande `PAID`, panier `ORDERED`                       | U      | `checkout` |
| Facture envoyée à l'email du client avec le total                     | U      | `checkout` |
| Serveur mail en panne → commande payée, `invoiceSent: false`          | U      | `checkout` |
| 201, 108 € débités, stock décrémenté, mail envoyé                     | E      | `checkout` |
| Double paiement du même panier → `CART_ALREADY_ORDERED`, 1 seul débit | U, E   | `checkout` |
| Stock tombé à 1 depuis l'ajout → `INSUFFICIENT_STOCK`, aucun débit    | U      | `checkout` |
| Produit supprimé du catalogue → `PRODUCT_NOT_FOUND`, aucun débit      | U      | `checkout` |

### R9 — Annulation dans les 24 h, stock remis

| Scénario                                                                  | Niveau | Fichier        | Borne         |
| ------------------------------------------------------------------------- | ------ | -------------- | ------------- |
| Annulation à 2 h → `CANCELLED`, remboursement, stock 8 → 10               | U      | `cancel-order` |               |
| Annulation à 24 h pile → acceptée                                         | U      | `cancel-order` | borne incluse |
| Annulation à 24 h + 1 ms → `CANCELLATION_WINDOW_EXPIRED`, stock inchangé  | U      | `cancel-order` | borne + 1 ms  |
| Annulation à 23 h → 200, stock remis (relu via HTTP)                      | E      | `cancel-order` |               |
| Annulation à 25 h → 422, stock toujours décrémenté                        | E      | `cancel-order` |               |
| Double annulation → `ORDER_ALREADY_CANCELLED`, stock non remis deux fois  | U, E   | `cancel-order` |               |
| Remboursement en échec → `REFUND_FAILED`, commande `PAID`, stock inchangé | U      | `cancel-order` |               |

### Transverse (robustesse HTTP et adaptateurs)

| Scénario                                                                                 | Niveau | Fichier                                                 |
| ---------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------- |
| Ressources inexistantes → 404 (`CART_NOT_FOUND`, `PRODUCT_NOT_FOUND`, `ORDER_NOT_FOUND`) | U, E   | tous les slices                                         |
| Corps invalides (5 variantes), JSON mal formé, tableau au lieu d'objet → 400             | E      | `add-to-cart`, `shared/http/http.e2e.test.ts`           |
| Base en panne → 500 `INTERNAL_ERROR` sans fuite de détail technique                      | E      | `shared/http/http.e2e.test.ts`                          |
| `GET /health` → 200                                                                      | E      | `shared/http/http.e2e.test.ts`                          |
| Upsert, `null` si absent, contrainte `CHECK stock >= 0`, dates restaurées                | I      | `infrastructure/sqlite/sqlite-repositories.int.test.ts` |
| Passerelle simulée : accepté / refusé / jeton inconnu / remboursement                    | I      | `infrastructure/adapters.int.test.ts`                   |
| Seed idempotent                                                                          | I      | `infrastructure/adapters.int.test.ts`                   |

## 3. Procédure d'exécution

```bash
npm test                    # les 98 tests
npm run test:unit           # 55 tests, < 2 s
npm run test:integration    # 10 tests
npm run test:e2e            # 33 tests
npm run test:coverage       # + rapport HTML dans coverage/index.html
npm run lint:tests          # vérifie la convention Given / When / Then de tous les tests
npm run test:report         # exécute tout et régénère le rapport de tests (docs/metier/rapport-de-tests.md)
npm run quality             # quality gate complet (à lancer avant toute demande de revue)
```

**Seuils bloquants** (dans `vitest.config.ts`) : lignes 90 %, instructions 90 %, fonctions 90 %, branches 85 %.
Sous ces seuils, `npm run test:coverage` et donc `npm run quality` échouent.

## 4. Résultats de la dernière exécution (17/12/2026)

Synthèse ci-dessous ; liste exhaustive des 98 scénarios et de leur statut : [rapport de tests](rapport-de-tests.md).

| Suite       | Fichiers | Tests  | Résultat       |
| ----------- | -------- | ------ | -------------- |
| Unitaires   | 7        | 55     | ✅ 55 / 55     |
| Intégration | 2        | 10     | ✅ 10 / 10     |
| E2E         | 6        | 33     | ✅ 33 / 33     |
| **Total**   | **15**   | **98** | **✅ 98 / 98** |

| Couverture   | Valeur  | Seuil |
| ------------ | ------- | ----- |
| Lignes       | 100 %   | 90 %  |
| Instructions | 100 %   | 90 %  |
| Fonctions    | 100 %   | 90 %  |
| Branches     | 97,45 % | 85 %  |

Branches non couvertes (3), jugées acceptables :

- `add-to-cart.use-case.ts` l. 60 : `?? 0` défensif, inatteignable car la ligne vient d'être fusionnée ;
- `add-to-cart.use-case.ts` l. 99 : cumul de quantité quand le panier contient _plusieurs_ produits différents ;
- `cancel-order.use-case.ts` l. 46 : produit supprimé du catalogue entre le paiement et l'annulation.

Évolution : la première exécution donnait 93,6 % de lignes. Les adaptateurs (paiement simulé, seed) et le chemin
d'erreur 500 n'étaient pas testés. Voir le [rapport de revue](../technique/revue-de-code.md), constat RC-04.

## 5. Hypothèses métier testées

Les règles du cahier des charges laissent quelques points ouverts. Les choix retenus, et testés, sont détaillés dans
l'[ADR 0006](../adr/0006-interpretation-des-regles-metier.md) : « 5 articles » = somme des quantités ; seuils 500 €,
50 €, 100 € et 24 h **inclus** ; le seuil de port s'apprécie **après** remise ; remise arrondie au centime ;
code promo insensible à la casse.

## 6. Ajouter un test

1. Identifier la règle concernée et son `describe` dans `<slice>.unit.test.ts`.
2. Écrire le scénario en une phrase Given / When / Then : c'est le nom du test.
3. Construire le Given avec les builders (`aProduct`, `aCart`, `aCartLine`) et les fakes ; jamais de base réelle en unitaire.
4. Vérifier l'**état** observable (retour, stock, panier, mails), pas les appels internes.
5. Ajouter une ligne dans la matrice ci-dessus.
