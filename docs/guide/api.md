# Mode d'emploi de l'API

- **URL de base** : `http://localhost:3000` (configurable, voir [Démarrage](demarrage.md#configuration))
- **Format** : JSON en entrée et en sortie (`Content-Type: application/json`)
- **Montants** : toujours en **centimes d'euro** (entiers). `6490` = 64,90 €
- **Authentification** : aucune (périmètre du TP)

## Récapitulatif des routes

| Méthode | Route                          | Rôle                                 | Succès | Règles         |
| ------- | ------------------------------ | ------------------------------------ | ------ | -------------- |
| GET     | `/health`                      | Sonde de santé                       | 200    | —              |
| GET     | `/products`                    | Lister le catalogue (tri, filtre)    | 200    | R1, R2         |
| POST    | `/carts`                       | Créer un panier vide                 | 201    | —              |
| GET     | `/carts/:cartId`               | Consulter un panier et ses montants  | 200    | R4, R6         |
| POST    | `/carts/:cartId/items`         | Ajouter un produit au panier         | 200    | R2, R3         |
| POST    | `/carts/:cartId/discount-code` | Appliquer un code promo              | 200    | R4             |
| POST    | `/carts/:cartId/checkout`      | Payer le panier et créer la commande | 201    | R5, R6, R7, R8 |
| POST    | `/orders/:orderId/cancel`      | Annuler une commande                 | 200    | R9             |

## Format des erreurs

Toutes les erreurs ont la même forme :

```json
{ "error": { "code": "CART_MAX_ITEMS_EXCEEDED", "message": "Un panier est limité à 5 articles" } }
```

Le champ `code` est stable et destiné aux programmes ; `message` est lisible par un humain et peut évoluer.

| Statut | Code(s)                                                                                                                                                                                                                                                                                                                    | Signification                    |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| 400    | `VALIDATION_ERROR`                                                                                                                                                                                                                                                                                                         | Requête mal formée               |
| 402    | `PAYMENT_REFUSED`                                                                                                                                                                                                                                                                                                          | Paiement refusé (R7)             |
| 404    | `CART_NOT_FOUND`, `PRODUCT_NOT_FOUND`, `ORDER_NOT_FOUND`                                                                                                                                                                                                                                                                   | Ressource inexistante            |
| 422    | `OUT_OF_STOCK`, `INSUFFICIENT_STOCK`, `CART_MAX_ITEMS_EXCEEDED`, `CART_MAX_AMOUNT_EXCEEDED`, `CART_ALREADY_ORDERED`, `INVALID_DISCOUNT_CODE`, `DISCOUNT_CODE_ALREADY_APPLIED`, `DISCOUNT_MIN_AMOUNT_NOT_REACHED`, `INVALID_EMAIL`, `EMPTY_CART`, `ORDER_ALREADY_CANCELLED`, `CANCELLATION_WINDOW_EXPIRED`, `REFUND_FAILED` | Une règle métier refuse l'action |
| 500    | `INTERNAL_ERROR`                                                                                                                                                                                                                                                                                                           | Erreur inattendue (journalisée)  |

---

## GET /products

Liste le catalogue. Les produits hors stock **sont affichés** avec `available: false` (R2).

| Paramètre  | Valeurs                       | Effet                                |
| ---------- | ----------------------------- | ------------------------------------ |
| `category` | texte (insensible à la casse) | Ne garde que la catégorie demandée   |
| `sort`     | `price_asc` \| `price_desc`   | Tri par prix croissant / décroissant |

```bash
curl "http://localhost:3000/products?category=accessoires&sort=price_asc"
```

```json
{
  "products": [
    {
      "id": "headlamp",
      "name": "Lampe frontale 400 lm",
      "category": "accessoires",
      "priceCents": 2450,
      "stock": 30,
      "available": true
    },
    {
      "id": "poles-carbon",
      "name": "Bâtons carbone (paire)",
      "category": "accessoires",
      "priceCents": 3990,
      "stock": 20,
      "available": true
    }
  ]
}
```

Erreurs : `400 VALIDATION_ERROR` si `sort` a une autre valeur ou si un paramètre est répété.

## POST /carts

Crée un panier vide.

```bash
curl -X POST http://localhost:3000/carts
```

```json
{
  "cart": {
    "id": "d91ac47d-523c-43c8-9946-9fe54ca8d805",
    "status": "OPEN",
    "lines": [],
    "discountCode": null,
    "totals": {
      "itemCount": 0,
      "subtotalCents": 0,
      "discountCents": 0,
      "shippingCents": 0,
      "totalCents": 0
    }
  }
}
```

## GET /carts/:cartId

Renvoie le panier et ses montants calculés :

| Champ de `totals` | Calcul                                                                  |
| ----------------- | ----------------------------------------------------------------------- |
| `itemCount`       | somme des quantités                                                     |
| `subtotalCents`   | somme de `prix unitaire × quantité`                                     |
| `discountCents`   | 10 % du sous-total si RANDO10 et sous-total ≥ 50 € (arrondi au centime) |
| `shippingCents`   | 0 si (sous-total − remise) ≥ 100 € ou panier vide, sinon 490            |
| `totalCents`      | sous-total − remise + port                                              |

Erreur : `404 CART_NOT_FOUND`.

## POST /carts/:cartId/items

Ajoute un produit. Si le produit est déjà dans le panier, la quantité est cumulée. Le prix est figé au moment de l'ajout.

| Champ       | Type       | Obligatoire |
| ----------- | ---------- | ----------- |
| `productId` | chaîne     | oui         |
| `quantity`  | entier ≥ 1 | oui         |

```bash
curl -X POST http://localhost:3000/carts/$CART_ID/items \
  -H "Content-Type: application/json" \
  -d '{"productId": "bag-30l", "quantity": 1}'
```

Réponse `200 { "cart": { … } }` (même format que `GET /carts/:cartId`).

| Erreur                                     | Quand                                                      |
| ------------------------------------------ | ---------------------------------------------------------- |
| `400 VALIDATION_ERROR`                     | champ manquant, quantité ≤ 0, non entière ou non numérique |
| `404 CART_NOT_FOUND` / `PRODUCT_NOT_FOUND` | ressource inexistante                                      |
| `422 OUT_OF_STOCK`                         | produit à stock 0 (R2)                                     |
| `422 INSUFFICIENT_STOCK`                   | quantité totale demandée > stock                           |
| `422 CART_MAX_ITEMS_EXCEEDED`              | plus de 5 articles au total (R3)                           |
| `422 CART_MAX_AMOUNT_EXCEEDED`             | sous-total > 500 € (R3)                                    |
| `422 CART_ALREADY_ORDERED`                 | panier déjà payé                                           |

## POST /carts/:cartId/discount-code

| Champ  | Type   | Obligatoire | Remarque                             |
| ------ | ------ | ----------- | ------------------------------------ |
| `code` | chaîne | oui         | insensible à la casse et aux espaces |

```bash
curl -X POST http://localhost:3000/carts/$CART_ID/discount-code \
  -H "Content-Type: application/json" -d '{"code": "RANDO10"}'
```

| Erreur                                | Quand                                               |
| ------------------------------------- | --------------------------------------------------- |
| `422 INVALID_DISCOUNT_CODE`           | code inconnu                                        |
| `422 DISCOUNT_MIN_AMOUNT_NOT_REACHED` | sous-total < 50 € (R4)                              |
| `422 DISCOUNT_CODE_ALREADY_APPLIED`   | un code est déjà appliqué : un seul par panier (R4) |

## POST /carts/:cartId/checkout

Paie le panier. Avec la passerelle simulée : `tok_accepted` = paiement accepté, `tok_refused` = refusé.

| Champ          | Type   | Obligatoire |
| -------------- | ------ | ----------- |
| `email`        | chaîne | oui         |
| `paymentToken` | chaîne | oui         |

```bash
curl -X POST http://localhost:3000/carts/$CART_ID/checkout \
  -H "Content-Type: application/json" \
  -d '{"email": "client@example.com", "paymentToken": "tok_accepted"}'
```

Réponse `201` :

```json
{
  "order": {
    "id": "0b33a0d4-…",
    "cartId": "d91ac47d-…",
    "email": "client@example.com",
    "lines": [
      {
        "productId": "bag-30l",
        "productName": "Sac à dos 30 L",
        "unitPriceCents": 6490,
        "quantity": 1
      }
    ],
    "totals": {
      "itemCount": 1,
      "subtotalCents": 6490,
      "discountCents": 649,
      "shippingCents": 490,
      "totalCents": 6331
    },
    "status": "PAID",
    "transactionId": "sim_…",
    "paidAt": "2026-12-17T14:29:24.334Z",
    "cancelledAt": null,
    "invoiceSent": true
  }
}
```

Effets : stock décrémenté, panier passé à `ORDERED`, facture envoyée à `email` (R8).
`invoiceSent: false` signale que la commande est payée mais que l'email n'a pas pu partir (à renvoyer).

| Erreur                     | Quand                                      | Effet                     |
| -------------------------- | ------------------------------------------ | ------------------------- |
| `402 PAYMENT_REFUSED`      | la banque refuse (R7)                      | stock et panier inchangés |
| `422 INVALID_EMAIL`        | email invalide (R5)                        | aucun débit               |
| `422 EMPTY_CART`           | panier vide (R5)                           | aucun débit               |
| `422 INSUFFICIENT_STOCK`   | le stock a baissé depuis l'ajout au panier | aucun débit               |
| `422 CART_ALREADY_ORDERED` | panier déjà payé                           | pas de double débit       |

## POST /orders/:orderId/cancel

Annule une commande payée depuis **24 h au plus** (R9) : remboursement, puis remise en stock.

```bash
curl -X POST http://localhost:3000/orders/$ORDER_ID/cancel
```

Réponse `200 { "order": { …, "status": "CANCELLED", "cancelledAt": "…" } }`.

| Erreur                            | Quand                                             |
| --------------------------------- | ------------------------------------------------- |
| `404 ORDER_NOT_FOUND`             | commande inexistante                              |
| `422 CANCELLATION_WINDOW_EXPIRED` | paiement il y a plus de 24 h                      |
| `422 ORDER_ALREADY_CANCELLED`     | déjà annulée (le stock n'est pas remis deux fois) |
| `422 REFUND_FAILED`               | le remboursement a échoué : commande inchangée    |

---

## Scénario complet (copier-coller)

```bash
API=http://localhost:3000
CART_ID=$(curl -s -X POST $API/carts | node -pe "JSON.parse(require('fs').readFileSync(0)).cart.id")
curl -s -X POST $API/carts/$CART_ID/items -H "Content-Type: application/json" -d '{"productId":"bag-50l","quantity":1}'
curl -s -X POST $API/carts/$CART_ID/discount-code -H "Content-Type: application/json" -d '{"code":"RANDO10"}'
curl -s $API/carts/$CART_ID                       # 119 € - 11,90 € = 107,10 € → port offert
ORDER_ID=$(curl -s -X POST $API/carts/$CART_ID/checkout -H "Content-Type: application/json" \
  -d '{"email":"client@example.com","paymentToken":"tok_accepted"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).order.id")
curl -s -X POST $API/orders/$ORDER_ID/cancel      # stock remis
```
