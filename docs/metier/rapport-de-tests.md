# Rapport de tests

> Page **générée automatiquement** par `npm run test:report` : ne pas la modifier à la main.
> Dernière exécution : **17 décembre 2026 à 16:00**.

## Synthèse

**Résultat : ✅ tous les tests passent** (98 / 98).

| Niveau      | Fichiers | Tests  | Réussis |
| ----------- | -------- | ------ | ------- |
| Unitaire    | 7        | 55     | 55      |
| Intégration | 2        | 10     | 10      |
| E2E         | 6        | 33     | 33      |
| **Total**   | **15**   | **98** | **98**  |

| Couverture   | Valeur   | Seuil bloquant |
| ------------ | -------- | -------------- |
| Lignes       | 100,00 % | 90 %           |
| Instructions | 100,00 % | 90 %           |
| Fonctions    | 100,00 % | 90 %           |
| Branches     | 97,45 %  | 85 %           |

La correspondance entre règles métier et tests est dans le [plan de tests](plan-de-tests.md). Le détail ci-dessous est la liste exhaustive des scénarios exécutés, regroupés par fichier.

## Détail par fichier

### E2E — `src/features/add-to-cart/add-to-cart.e2e.test.ts`

|     | Règle / groupe | Scénario (Given / When / Then)                                                                                            |
| --- | -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| ✅  | —              | Given un nouveau panier, When j'ajoute 2 sacs à 60 €, Then 200 et GET /carts/:id renvoie 2 articles, 120 € et port offert |
| ✅  | —              | R2 - Given un produit hors stock, When je l'ajoute, Then 422 OUT_OF_STOCK                                                 |
| ✅  | —              | R3 - Given un panier de 5 lampes, When j'ajoute un 6e article, Then 422 CART_MAX_ITEMS_EXCEEDED                           |
| ✅  | —              | R3 - Given un panier avec une tente à 299 €, When j'ajoute une 2e tente (598 €), Then 422 CART_MAX_AMOUNT_EXCEEDED        |
| ✅  | —              | Given un corps invalide {"productId":"bag"}, When POST /carts/:id/items, Then 400 VALIDATION_ERROR                        |
| ✅  | —              | Given un corps invalide {"productId":"bag","quantity":0}, When POST /carts/:id/items, Then 400 VALIDATION_ERROR           |
| ✅  | —              | Given un corps invalide {"productId":"bag","quantity":1.5}, When POST /carts/:id/items, Then 400 VALIDATION_ERROR         |
| ✅  | —              | Given un corps invalide {"productId":"bag","quantity":"2"}, When POST /carts/:id/items, Then 400 VALIDATION_ERROR         |
| ✅  | —              | Given un corps invalide {"quantity":1}, When POST /carts/:id/items, Then 400 VALIDATION_ERROR                             |
| ✅  | —              | Given un JSON mal formé, When POST /carts/:id/items, Then 400 VALIDATION_ERROR                                            |
| ✅  | —              | Given un panier inexistant, When GET /carts/inconnu, Then 404 CART_NOT_FOUND                                              |

### Unitaire — `src/features/add-to-cart/add-to-cart.unit.test.ts`

|     | Règle / groupe                                     | Scénario (Given / When / Then)                                                                                   |
| --- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| ✅  | Ajout nominal                                      | Given un panier vide, When j'ajoute 2 sacs à 60 €, Then le panier contient 2 articles pour 120 €                 |
| ✅  | Ajout nominal                                      | Given un panier qui contient déjà le produit, When je le rajoute, Then sa quantité est cumulée                   |
| ✅  | R2 - un produit hors stock ne peut pas être ajouté | Given un produit à stock 0, When je l'ajoute, Then l'ajout est refusé (OUT_OF_STOCK) et le panier ne change pas  |
| ✅  | R2 - un produit hors stock ne peut pas être ajouté | Given un produit avec 2 en stock, When j'en ajoute 3, Then l'ajout est refusé (INSUFFICIENT_STOCK)               |
| ✅  | R3 - panier limité à 5 articles et 500 €           | Given un panier de 4 articles, When j'ajoute 1 article, Then le 5e article est accepté (limite incluse)          |
| ✅  | R3 - panier limité à 5 articles et 500 €           | Given un panier de 5 articles, When j'ajoute un 6e article, Then l'ajout est refusé (CART_MAX_ITEMS_EXCEEDED)    |
| ✅  | R3 - panier limité à 5 articles et 500 €           | Given un panier à 400 €, When j'ajoute un produit à 100 €, Then le panier atteint 500 € (limite incluse)         |
| ✅  | R3 - panier limité à 5 articles et 500 €           | Given un panier à 400 €, When j'ajoute un produit à 100,01 €, Then l'ajout est refusé (CART_MAX_AMOUNT_EXCEEDED) |
| ✅  | Scénarios d'erreur                                 | Given un panier inexistant, When j'ajoute un produit, Then CART_NOT_FOUND                                        |
| ✅  | Scénarios d'erreur                                 | Given un produit inexistant, When je l'ajoute, Then PRODUCT_NOT_FOUND                                            |
| ✅  | Scénarios d'erreur                                 | Given un panier déjà commandé, When j'ajoute un produit, Then CART_ALREADY_ORDERED                               |

### E2E — `src/features/apply-discount-code/apply-discount-code.e2e.test.ts`

|     | Règle / groupe | Scénario (Given / When / Then)                                                                                     |
| --- | -------------- | ------------------------------------------------------------------------------------------------------------------ |
| ✅  | —              | R4 - Given un panier de 60 €, When j'applique RANDO10, Then 200, remise de 6 € et total 58,90 € (port inclus)      |
| ✅  | —              | R4 - Given un panier de 49 € (2 lampes), When j'applique RANDO10, Then 422 DISCOUNT_MIN_AMOUNT_NOT_REACHED         |
| ✅  | —              | R4 - Given un panier avec RANDO10 déjà appliqué, When je saisis un 2e code, Then 422 DISCOUNT_CODE_ALREADY_APPLIED |
| ✅  | —              | Given un corps sans code, When POST /carts/:id/discount-code, Then 400 VALIDATION_ERROR                            |

### Unitaire — `src/features/apply-discount-code/apply-discount-code.unit.test.ts`

|     | Règle / groupe                            | Scénario (Given / When / Then)                                                                                            |
| --- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| ✅  | R4 - RANDO10 donne -10 % à partir de 50 € | Given un panier de 50 € pile, When j'applique RANDO10, Then la remise de 5 € est appliquée (seuil inclus)                 |
| ✅  | R4 - RANDO10 donne -10 % à partir de 50 € | Given un panier de 49,99 €, When j'applique RANDO10, Then le code est refusé (DISCOUNT_MIN_AMOUNT_NOT_REACHED)            |
| ✅  | R4 - RANDO10 donne -10 % à partir de 50 € | Given un panier de 80 €, When je saisis " rando10 " en minuscules avec espaces, Then le code est reconnu                  |
| ✅  | R4 - RANDO10 donne -10 % à partir de 50 € | Given un panier de 80 €, When j'applique un code inconnu, Then le code est refusé (INVALID_DISCOUNT_CODE)                 |
| ✅  | R4 - un seul code par panier              | Given un panier qui a déjà RANDO10, When j'applique à nouveau un code, Then il est refusé (DISCOUNT_CODE_ALREADY_APPLIED) |
| ✅  | Scénarios d'erreur                        | Given un panier inexistant, When j'applique un code, Then CART_NOT_FOUND                                                  |
| ✅  | Scénarios d'erreur                        | Given un panier déjà commandé, When j'applique un code, Then CART_ALREADY_ORDERED                                         |

### E2E — `src/features/cancel-order/cancel-order.e2e.test.ts`

|     | Règle / groupe | Scénario (Given / When / Then)                                                                                                 |
| --- | -------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| ✅  | —              | R9 - Given une commande payée il y a 23 h, When je l'annule, Then 200 CANCELLED et le stock est remis                          |
| ✅  | —              | R9 - Given une commande payée il y a 25 h, When je l'annule, Then 422 CANCELLATION_WINDOW_EXPIRED et le stock reste décrémenté |
| ✅  | —              | Given une commande déjà annulée, When je l'annule à nouveau, Then 422 ORDER_ALREADY_CANCELLED                                  |
| ✅  | —              | Given une commande inexistante, When je l'annule, Then 404 ORDER_NOT_FOUND                                                     |

### Unitaire — `src/features/cancel-order/cancel-order.unit.test.ts`

|     | Règle / groupe                            | Scénario (Given / When / Then)                                                                                                  |
| --- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| ✅  | R9 - annulable dans les 24 h, stock remis | Given une commande payée il y a 2 h, When je l'annule, Then elle est CANCELLED, remboursée et le stock est remis                |
| ✅  | R9 - annulable dans les 24 h, stock remis | Given une commande payée il y a exactement 24 h, When je l'annule, Then l'annulation est acceptée (borne incluse)               |
| ✅  | R9 - annulable dans les 24 h, stock remis | Given une commande payée il y a 24 h et 1 ms, When je l'annule, Then CANCELLATION_WINDOW_EXPIRED et le stock ne bouge pas       |
| ✅  | Scénarios d'erreur                        | Given une commande déjà annulée, When je l'annule à nouveau, Then ORDER_ALREADY_CANCELLED et le stock n'est pas remis deux fois |
| ✅  | Scénarios d'erreur                        | Given un remboursement qui échoue, When j'annule, Then REFUND_FAILED, la commande reste PAID et le stock ne bouge pas           |
| ✅  | Scénarios d'erreur                        | Given une commande inexistante, When je l'annule, Then ORDER_NOT_FOUND                                                          |

### E2E — `src/features/checkout/checkout.e2e.test.ts`

|     | Règle / groupe | Scénario (Given / When / Then)                                                                                                  |
| --- | -------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| ✅  | —              | R5 - Given un panier rempli, When je paie avec un email invalide, Then 422 INVALID_EMAIL                                        |
| ✅  | —              | R5 - Given un panier vide, When je paie, Then 422 EMPTY_CART                                                                    |
| ✅  | —              | R7 - Given un paiement refusé par la banque, When je paie, Then 402 PAYMENT_REFUSED, stock et panier inchangés                  |
| ✅  | —              | R6 + R8 - Given 2 sacs avec RANDO10, When le paiement est accepté, Then 201, 108 € débités, stock décrémenté et facture envoyée |
| ✅  | —              | Given un panier déjà payé, When je relance le paiement, Then 422 CART_ALREADY_ORDERED (pas de double débit)                     |
| ✅  | —              | Given un corps sans paymentToken, When je paie, Then 400 VALIDATION_ERROR                                                       |

### Unitaire — `src/features/checkout/checkout.unit.test.ts`

|     | Règle / groupe                                              | Scénario (Given / When / Then)                                                                                                                           |
| --- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅  | R5 - email valide et panier non vide                        | Given un panier rempli, When je paie avec l'email "", Then le paiement est refusé (INVALID_EMAIL) sans débit                                             |
| ✅  | R5 - email valide et panier non vide                        | Given un panier rempli, When je paie avec l'email "client", Then le paiement est refusé (INVALID_EMAIL) sans débit                                       |
| ✅  | R5 - email valide et panier non vide                        | Given un panier rempli, When je paie avec l'email "client@", Then le paiement est refusé (INVALID_EMAIL) sans débit                                      |
| ✅  | R5 - email valide et panier non vide                        | Given un panier rempli, When je paie avec l'email "client@example", Then le paiement est refusé (INVALID_EMAIL) sans débit                               |
| ✅  | R5 - email valide et panier non vide                        | Given un panier rempli, When je paie avec l'email "cli ent@example.com", Then le paiement est refusé (INVALID_EMAIL) sans débit                          |
| ✅  | R5 - email valide et panier non vide                        | Given un panier vide, When je paie, Then le paiement est refusé (EMPTY_CART) sans débit                                                                  |
| ✅  | R6 + R4 - montant débité                                    | Given un panier de 2 x 60 € avec RANDO10, When je paie, Then 108 € sont débités (remise 12 €, port offert)                                               |
| ✅  | R6 + R4 - montant débité                                    | Given un panier de 1 x 60 €, When je paie, Then 64,90 € sont débités (port inclus)                                                                       |
| ✅  | R7 - paiement refusé : stock et panier inchangés            | Given un panier de 2 sacs, When la banque refuse le paiement, Then PAYMENT_REFUSED, le stock et le panier ne changent pas et aucune commande n'est créée |
| ✅  | R8 - paiement accepté : stock décrémenté et facture envoyée | Given un panier de 2 sacs (stock 10), When le paiement est accepté, Then le stock passe à 8, la commande est PAID et le panier est clos                  |
| ✅  | R8 - paiement accepté : stock décrémenté et facture envoyée | Given un panier payable, When le paiement est accepté, Then une facture est envoyée à l'email du client avec le total                                    |
| ✅  | R8 - paiement accepté : stock décrémenté et facture envoyée | Given un serveur mail en panne, When le paiement est accepté, Then la commande reste payée et invoiceSent vaut false                                     |
| ✅  | Scénarios d'erreur                                          | Given un stock tombé à 1 depuis l'ajout au panier, When je paie 2 sacs, Then INSUFFICIENT_STOCK sans débit                                               |
| ✅  | Scénarios d'erreur                                          | Given un panier déjà commandé, When je paie à nouveau, Then CART_ALREADY_ORDERED (pas de double débit)                                                   |
| ✅  | Scénarios d'erreur                                          | Given un panier inexistant, When je paie, Then CART_NOT_FOUND                                                                                            |
| ✅  | Scénarios d'erreur                                          | Given un produit du panier supprimé du catalogue, When je paie, Then PRODUCT_NOT_FOUND sans débit                                                        |

### Unitaire — `src/features/create-cart/create-cart.unit.test.ts`

|     | Règle / groupe | Scénario (Given / When / Then)                                                     |
| --- | -------------- | ---------------------------------------------------------------------------------- |
| ✅  | —              | Given aucun panier, When je crée un panier, Then il est vide, ouvert et enregistré |

### E2E — `src/features/list-catalog/list-catalog.e2e.test.ts`

|     | Règle / groupe | Scénario (Given / When / Then)                                                                                                           |
| --- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| ✅  | —              | R1 - Given le catalogue, When GET /products?sort=price_asc, Then 200 et produits triés par prix croissant                                |
| ✅  | —              | R1 - Given le catalogue, When GET /products?category=accessoires&sort=price_desc, Then seuls les accessoires, du plus cher au moins cher |
| ✅  | —              | R2 - Given un produit hors stock, When GET /products, Then il est listé avec available=false                                             |
| ✅  | —              | Given un tri invalide, When GET /products?sort=name, Then 400 VALIDATION_ERROR                                                           |
| ✅  | —              | Given un paramètre répété, When GET /products?category=a&category=b, Then 400 VALIDATION_ERROR                                           |

### Unitaire — `src/features/list-catalog/list-catalog.unit.test.ts`

|     | Règle / groupe                                             | Scénario (Given / When / Then)                                                                           |
| --- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| ✅  | R1 - catalogue triable par prix et filtrable par catégorie | Given un catalogue, When je trie par prix croissant, Then les produits sont du moins cher au plus cher   |
| ✅  | R1 - catalogue triable par prix et filtrable par catégorie | Given un catalogue, When je trie par prix décroissant, Then les produits sont du plus cher au moins cher |
| ✅  | R1 - catalogue triable par prix et filtrable par catégorie | Given un catalogue, When je filtre sur "accessoires", Then seuls les accessoires sont retournés          |
| ✅  | R1 - catalogue triable par prix et filtrable par catégorie | Given un catalogue, When je filtre et trie en même temps, Then le filtre et le tri sont combinés         |
| ✅  | R1 - catalogue triable par prix et filtrable par catégorie | Given un catalogue, When je filtre sur une catégorie inconnue, Then la liste est vide                    |
| ✅  | R2 - un produit hors stock est affiché                     | Given un produit à stock 0, When je liste le catalogue, Then il est présent et marqué indisponible       |

### Unitaire — `src/features/view-cart/view-cart.unit.test.ts`

|     | Règle / groupe                                            | Scénario (Given / When / Then)                                                                                                                         |
| --- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ✅  | R4 - calcul de la remise RANDO10                          | Given un panier de 80 € avec RANDO10, When je consulte le panier, Then la remise est de 8 €                                                            |
| ✅  | R4 - calcul de la remise RANDO10                          | Given un panier de 55,55 € avec RANDO10, When je consulte le panier, Then la remise est arrondie au centime (5,56 €)                                   |
| ✅  | R6 - frais de port 4,90 €, offerts dès 100 € après remise | Given un panier de 99,99 €, When je consulte le panier, Then le port est de 4,90 €                                                                     |
| ✅  | R6 - frais de port 4,90 €, offerts dès 100 € après remise | Given un panier de 100 € pile, When je consulte le panier, Then le port est offert (seuil inclus)                                                      |
| ✅  | R6 - frais de port 4,90 €, offerts dès 100 € après remise | Given un panier de 105 € avec RANDO10 (94,50 € après remise), When je consulte le panier, Then le port est payant car le seuil s'apprécie après remise |
| ✅  | R6 - frais de port 4,90 €, offerts dès 100 € après remise | Given un panier de 120 € avec RANDO10 (108 € après remise), When je consulte le panier, Then le port est offert                                        |
| ✅  | R6 - frais de port 4,90 €, offerts dès 100 € après remise | Given un panier vide, When je consulte le panier, Then aucun frais de port n'est compté                                                                |
| ✅  | —                                                         | Given un panier inexistant, When je le consulte, Then CART_NOT_FOUND                                                                                   |

### Intégration — `src/infrastructure/adapters.int.test.ts`

|     | Règle / groupe          | Scénario (Given / When / Then)                                                                                       |
| --- | ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| ✅  | SimulatedPaymentGateway | Given le jeton tok_accepted, When je débite, Then le paiement est accepté avec un id de transaction                  |
| ✅  | SimulatedPaymentGateway | Given le jeton tok_refused, When je débite, Then le paiement est refusé                                              |
| ✅  | SimulatedPaymentGateway | Given le jeton tok_inconnu, When je débite, Then le paiement est refusé                                              |
| ✅  | SimulatedPaymentGateway | Given une transaction, When je rembourse, Then le remboursement est accepté                                          |
| ✅  | seedCatalogIfEmpty      | Given une base vide, When je lance le seed deux fois, Then le catalogue de démo est inséré une seule fois            |
| ✅  | Services système        | Given les services système, When je les utilise, Then ils renvoient une date, des ids uniques et le mail ne lève pas |

### Intégration — `src/infrastructure/sqlite/sqlite-repositories.int.test.ts`

|     | Règle / groupe | Scénario (Given / When / Then)                                                                                 |
| --- | -------------- | -------------------------------------------------------------------------------------------------------------- |
| ✅  | —              | Given un produit enregistré, When je modifie son stock et le relis, Then la mise à jour est persistée (upsert) |
| ✅  | —              | Given une base vide, When je cherche un id inconnu, Then chaque repository renvoie null                        |
| ✅  | —              | Given un stock négatif, When je l'enregistre, Then la contrainte CHECK de la base le refuse                    |
| ✅  | —              | Given une commande annulée, When je la sauvegarde puis la relis, Then les dates redeviennent des objets Date   |

### E2E — `src/shared/http/http.e2e.test.ts`

|     | Règle / groupe | Scénario (Given / When / Then)                                                                        |
| --- | -------------- | ----------------------------------------------------------------------------------------------------- |
| ✅  | —              | Given l'API démarrée, When GET /health, Then 200 {status: "ok"}                                       |
| ✅  | —              | Given un corps JSON qui est un tableau, When POST /carts/:id/items, Then 400 VALIDATION_ERROR         |
| ✅  | —              | Given une base de données en panne, When GET /products, Then 500 INTERNAL_ERROR sans détail technique |
