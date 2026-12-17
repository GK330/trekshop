# Règles métier R1–R9

> Public : toute l'équipe (métier, QA, développeurs). But : savoir **ce que fait** la boutique, **où** chaque règle est
> codée et **comment** elle est vérifiée.

## Glossaire

| Terme      | Définition                                                                                     |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Produit    | Article du catalogue : nom, catégorie, prix, stock. Stock 0 = **hors stock**.                  |
| Panier     | Sélection de produits d'un client avant paiement. Statut `OPEN` puis `ORDERED` après paiement. |
| Article    | **Une unité** de produit dans le panier. 2 sacs + 3 lampes = 5 articles.                       |
| Sous-total | Somme de `prix unitaire × quantité` des lignes du panier, avant remise et port.                |
| Code promo | Code saisi par le client. Seul `RANDO10` existe aujourd'hui.                                   |
| Commande   | Créée par un paiement accepté. Statut `PAID`, puis `CANCELLED` en cas d'annulation.            |

## Les règles

| Règle  | Énoncé                                                                                     | Où dans le code                                                       | Erreurs possibles                                                                           |
| ------ | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **R1** | Catalogue triable par prix et filtrable par catégorie                                      | `features/list-catalog/list-catalog.use-case.ts`                      | `VALIDATION_ERROR` (tri inconnu)                                                            |
| **R2** | Un produit hors stock est affiché mais ne peut pas être ajouté au panier                   | `list-catalog.use-case.ts` (`available`), `add-to-cart.use-case.ts`   | `OUT_OF_STOCK`, `INSUFFICIENT_STOCK`                                                        |
| **R3** | Panier limité à 5 articles et à 500 €                                                      | `features/add-to-cart/add-to-cart.use-case.ts`                        | `CART_MAX_ITEMS_EXCEEDED`, `CART_MAX_AMOUNT_EXCEEDED`                                       |
| **R4** | Le code RANDO10 donne -10 % à partir de 50 €. Un seul code par panier                      | `features/apply-discount-code/…use-case.ts` + `shared/domain/cart.ts` | `INVALID_DISCOUNT_CODE`, `DISCOUNT_MIN_AMOUNT_NOT_REACHED`, `DISCOUNT_CODE_ALREADY_APPLIED` |
| **R5** | Le paiement exige un email valide et un panier non vide                                    | `features/checkout/checkout.use-case.ts`                              | `INVALID_EMAIL`, `EMPTY_CART`                                                               |
| **R6** | Frais de port de 4,90 €, offerts dès 100 € (montant après remise)                          | `shared/domain/cart.ts` (`computeTotals`), appelé par les use cases   | —                                                                                           |
| **R7** | Si le paiement est refusé, le stock et le panier ne changent pas                           | `checkout.use-case.ts` (aucune écriture avant `charge()`)             | `PAYMENT_REFUSED` (402)                                                                     |
| **R8** | Si le paiement est accepté, le stock est décrémenté et une facture est envoyée par mail    | `checkout.use-case.ts` + `checkout/invoice.ts`                        | `CART_ALREADY_ORDERED` (pas de double paiement)                                             |
| **R9** | Une commande est annulable dans les 24 h suivant le paiement, et son stock est alors remis | `features/cancel-order/cancel-order.use-case.ts`                      | `CANCELLATION_WINDOW_EXPIRED`, `ORDER_ALREADY_CANCELLED`, `REFUND_FAILED`                   |

Tous les seuils (5 articles, 500 €, 50 €, 10 %, 4,90 €, 100 €, 24 h) sont définis **une seule fois** dans
`src/shared/domain/business-rules.ts`. Pour en changer un, voir [Contribuer](../guide/contribuer.md).

## Exemples chiffrés

| Panier              | Code    | Sous-total | Remise  | Port   | **Total**    | Règles          |
| ------------------- | ------- | ---------- | ------- | ------ | ------------ | --------------- |
| 1 sac à 60 €        | —       | 60,00 €    | 0       | 4,90 € | **64,90 €**  | R6              |
| 1 sac à 60 €        | RANDO10 | 60,00 €    | 6,00 €  | 4,90 € | **58,90 €**  | R4, R6          |
| 2 sacs à 60 €       | RANDO10 | 120,00 €   | 12,00 € | 0      | **108,00 €** | R4, R6          |
| Panier à 105 €      | RANDO10 | 105,00 €   | 10,50 € | 4,90 € | **99,40 €**  | R6 après remise |
| Panier à 100 € pile | —       | 100,00 €   | 0       | 0      | **100,00 €** | R6 seuil inclus |
| 2 lampes à 24,50 €  | RANDO10 | 49,00 €    | refusé  | —      | —            | R4 < 50 €       |

## Cas limites et interprétations

Les points que l'énoncé laisse ouverts (bornes incluses, définition d'un « article », arrondi, échec du mail…) sont
tranchés et justifiés dans l'[ADR 0006](../adr/0006-interpretation-des-regles-metier.md). Chaque choix est couvert par un test.

## Vérification

- Correspondance **règle → tests** : [Plan de tests](plan-de-tests.md).
- Résultat de la dernière exécution : [Rapport de tests](rapport-de-tests.md).
