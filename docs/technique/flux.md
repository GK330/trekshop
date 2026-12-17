# Schéma du flux : de la requête HTTP jusqu'au stockage

> Public : développeurs. But : suivre une requête à travers chaque couche, et savoir où intervenir.

## 1. Vue d'ensemble (toutes les routes)

Toutes les routes suivent le même trajet. Seuls le contrôleur et le use case changent d'une fonctionnalité à l'autre.

```mermaid
flowchart LR
    C([Client HTTP]) -->|1. requête JSON| E[Express<br/>app.ts<br/>express.json]
    E -->|2. route| CT[Contrôleur du slice<br/>features/x/x.controller.ts<br/>validation de forme]
    CT -->|3. execute command| UC[Use case<br/>features/x/x.use-case.ts<br/>règles métier R1–R9]
    UC -->|4. calculs| D[Domaine<br/>shared/domain<br/>computeTotals, règles]
    UC -->|5. appels via interfaces| P{{Ports<br/>shared/ports}}
    P -.->|6. implémentés par| R[Repositories SQLite<br/>infrastructure/sqlite]
    P -.-> X[Paiement / Mail / Horloge<br/>infrastructure/...]
    R -->|7. SQL paramétré| DB[(SQLite<br/>data/trekshop.db)]
    UC -->|8. résultat ou erreur typée| CT
    CT -->|9. JSON + statut| C
    E -.->|erreur levée| H[error-handler.ts<br/>erreur → statut HTTP]
    H -.-> C
```

| Étape  | Fichier                                      | Responsabilité                                              | Ce qu'il ne fait **pas**              |
| ------ | -------------------------------------------- | ----------------------------------------------------------- | ------------------------------------- |
| 1–2    | `src/app.ts`                                 | Parse le JSON, aiguille vers le bon slice                   | Aucune logique                        |
| 2–3    | `src/features/<slice>/<slice>.controller.ts` | Vérifie la **forme** (types, champs), construit la commande | Aucune règle métier                   |
| 3–5    | `src/features/<slice>/<slice>.use-case.ts`   | Applique les **règles métier**, orchestre les ports         | N'importe ni Express ni SQLite        |
| 6–7    | `src/infrastructure/sqlite/*.repository.ts`  | Traduit les objets métier en lignes SQL et inversement      | Aucune règle métier                   |
| erreur | `src/shared/http/error-handler.ts`           | Traduit l'erreur typée en statut HTTP                       | Ne renvoie jamais de détail technique |

## 2. Exemple détaillé : paiement d'un panier

`POST /carts/:cartId/checkout` est la route la plus riche (règles R5 à R8). Les numéros correspondent aux appels réels du code.

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant EXP as Express (app.ts)
    participant CTRL as checkout.controller
    participant UC as CheckoutUseCase
    participant CR as CartRepository
    participant PR as ProductRepository
    participant PG as PaymentGateway
    participant M as Mailer
    participant OR as OrderRepository
    participant DB as SQLite

    Client->>EXP: POST /carts/:cartId/checkout {email, paymentToken}
    EXP->>EXP: express.json() : parse le corps (400 si JSON invalide)
    EXP->>CTRL: route du slice
    CTRL->>CTRL: valide la forme (email et paymentToken = chaînes non vides)
    CTRL->>UC: execute({cartId, email, paymentToken})
    UC->>CR: findById(cartId)
    CR->>DB: SELECT data FROM carts WHERE id = ?
    UC->>UC: panier OPEN ? R5 : email valide, panier non vide
    loop pour chaque ligne du panier
        UC->>PR: findById(productId)
        PR->>DB: SELECT * FROM products WHERE id = ?
        UC->>UC: stock suffisant ?
    end
    UC->>UC: computeTotals() : remise R4 + port R6
    UC->>PG: charge({amountCents: total, paymentToken})
    alt Paiement refusé (R7)
        PG-->>UC: REFUSED
        UC-->>CTRL: throw PaymentRefusedError (rien n'a été écrit)
        CTRL-->>Client: 402 {error: {code: "PAYMENT_REFUSED"}}
    else Paiement accepté (R8)
        PG-->>UC: ACCEPTED (transactionId)
        UC->>PR: save(stock - quantité)
        PR->>DB: UPDATE products SET stock = ...
        UC->>CR: save(status = ORDERED)
        CR->>DB: UPDATE carts
        UC->>M: send(facture)
        UC->>OR: save(order PAID, invoiceSent)
        OR->>DB: INSERT INTO orders
        UC-->>CTRL: Order
        CTRL-->>Client: 201 {order}
    end
```

Points clés :

- **R7** : aucune écriture (stock, panier, commande) n'a lieu avant la réponse de `PaymentGateway.charge()`. Un refus n'a donc rien à annuler.
- **R8** : le stock n'est décrémenté qu'après un paiement accepté ; un échec d'envoi du mail ne remet pas la commande en cause (`invoiceSent: false`).
- Les repositories sont des **interfaces** : en test unitaire, les mêmes appels vont vers des fakes en mémoire, sans base.

## 3. Exemple simple : lecture du catalogue

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant CTRL as list-catalog.controller
    participant UC as ListCatalogUseCase
    participant PR as ProductRepository
    participant DB as SQLite
    Client->>CTRL: GET /products?category=sacs&sort=price_asc
    CTRL->>CTRL: sort ∈ {price_asc, price_desc} ? sinon 400
    CTRL->>UC: execute({category: "sacs", sort: "price_asc"})
    UC->>PR: findAll()
    PR->>DB: SELECT * FROM products ORDER BY id
    DB-->>PR: lignes
    PR-->>UC: Product[]
    UC->>UC: R1 filtre + tri, R2 available = stock > 0
    UC-->>CTRL: CatalogItem[]
    CTRL-->>Client: 200 {products: [...]}
```

## 4. Gestion des erreurs

Les use cases lèvent des erreurs typées ; un seul middleware (`shared/http/error-handler.ts`) les traduit en HTTP.

```mermaid
flowchart LR
    E[Erreur levée] --> V{Type ?}
    V -->|ValidationError| S400[400]
    V -->|NotFoundError| S404[404]
    V -->|BusinessRuleError| S422[422]
    V -->|PaymentRefusedError| S402[402]
    V -->|JSON mal formé| S400
    V -->|autre| S500[500 INTERNAL_ERROR<br/>détail journalisé, jamais renvoyé]
```
