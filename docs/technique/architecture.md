# Architecture

> Public : développeurs et lead technique. But : comprendre où se trouve chaque chose et pourquoi.

## 1. Principes

1. **Vertical slices (screaming architecture)** : en ouvrant `src/features/`, on lit les fonctionnalités de la boutique,
   pas les frameworks. Chaque dossier contient tout ce qui concerne une fonctionnalité : use case, contrôleur, tests. → [ADR 0001](../adr/0001-vertical-slices.md)
2. **Le use case porte les règles métier** : un use case = une action utilisateur = une méthode `execute(command)`.
3. **Inversion de dépendance** : le use case dépend d'**interfaces** (ports) injectées dans son constructeur :
   repositories, paiement, mail, horloge, générateur d'id. Il n'importe jamais Express, SQLite ni une implémentation
   concrète. Cette règle est **vérifiée automatiquement par ESLint**. → [ADR 0002](../adr/0002-inversion-de-dependance.md)
4. **Contrôleur mince** : il valide la _forme_ de la requête (types, champs présents), appelle le use case, met en forme
   la réponse. Aucune règle métier.
5. **Composition root unique** : `src/app.ts` (assemblage) et `src/server.ts` (choix des implémentations de production).

## 2. Arborescence

```text
src/
├─ features/                         ← une fonctionnalité = un dossier (vertical slice)
│  ├─ list-catalog/                  R1, R2
│  │  ├─ list-catalog.use-case.ts        règles métier
│  │  ├─ list-catalog.controller.ts      GET /products
│  │  ├─ list-catalog.unit.test.ts       tests unitaires (fakes)
│  │  └─ list-catalog.e2e.test.ts        tests e2e (supertest)
│  ├─ create-cart/                   POST /carts
│  ├─ view-cart/                     GET /carts/:id           (affiche R4, R6)
│  ├─ add-to-cart/                   POST /carts/:id/items    R2, R3
│  ├─ apply-discount-code/           POST /carts/:id/discount-code   R4
│  ├─ checkout/                      POST /carts/:id/checkout R5, R6, R7, R8 (+ invoice.ts)
│  └─ cancel-order/                  POST /orders/:id/cancel  R9
├─ shared/
│  ├─ domain/                        types métier, calcul du panier, paramètres des règles, erreurs
│  │  ├─ business-rules.ts               5 articles, 500 €, RANDO10, 4,90 €, 100 €, 24 h
│  │  ├─ cart.ts                         computeTotals() : remise R4 + port R6
│  │  ├─ errors.ts                       ValidationError, NotFoundError, BusinessRuleError, PaymentRefusedError
│  │  ├─ money.ts / product.ts / order.ts
│  ├─ ports/index.ts                  interfaces : ProductRepository, CartRepository, OrderRepository,
│  │                                  PaymentGateway, Mailer, Clock, IdGenerator
│  └─ http/                          error-handler.ts (erreur → statut HTTP), validation.ts (forme des requêtes)
├─ infrastructure/                   implémentations concrètes des ports (production)
│  ├─ sqlite/                        database.ts (schéma) + 3 repositories SQLite
│  ├─ payment/                       SimulatedPaymentGateway
│  ├─ mail/                          ConsoleMailer
│  ├─ system/                        SystemClock, UuidGenerator
│  └─ seed-catalog.ts                catalogue de démonstration
├─ app.ts                            composition root : use cases + contrôleurs + gestion d'erreurs
└─ server.ts                         choix des implémentations de production + démarrage
test/
├─ fakes/index.ts                    fakes en mémoire des ports + builders de données (aProduct, aCart…)
└─ e2e-app.ts                        monte l'app complète avec SQLite en mémoire pour les tests e2e
```

## 3. Règle de dépendance

Les flèches pleines sont des imports. Le cœur métier (au centre) n'importe rien de l'extérieur :
c'est l'infrastructure qui **implémente** ses interfaces (flèche pointillée).

```mermaid
flowchart LR
    subgraph Entrée
        HTTP[Requête HTTP] --> EXP[Express<br/>app.ts]
        EXP --> CTRL[Contrôleur du slice<br/>*.controller.ts]
    end
    subgraph Cœur métier
        UC[Use case<br/>*.use-case.ts]
        DOM[Domaine<br/>shared/domain]
        PORTS{{Ports<br/>shared/ports}}
    end
    subgraph Infrastructure
        SQL[Repositories SQLite]
        PAY[Passerelle de paiement]
        MAIL[Mailer]
        CLK[Horloge / Id]
    end
    CTRL --> UC
    UC --> DOM
    UC --> PORTS
    SQL -. implémente .-> PORTS
    PAY -. implémente .-> PORTS
    MAIL -. implémente .-> PORTS
    CLK -. implémente .-> PORTS
    SQL --> DB[(SQLite<br/>data/trekshop.db)]
    SRV[server.ts<br/>composition root] --> EXP
    SRV --> SQL & PAY & MAIL & CLK
```

**Contrôle automatique** : `eslint.config.js` interdit, dans `*.use-case.ts`, `shared/domain` et `shared/ports`,
les imports de `express`, `node:sqlite`, `supertest`, de tout fichier sous `infrastructure/`, `http/` ou `*.controller`.

## 4. Schéma du flux

Le trajet complet d'une requête, du client HTTP jusqu'à la base SQLite, est détaillé sur une page dédiée :
**[Schéma du flux HTTP → stockage](flux.md)** (vue d'ensemble, paiement R5–R8, gestion des erreurs).

## 5. Modèle de données (SQLite)

| Table      | Colonnes                                                  | Remarque                                                       |
| ---------- | --------------------------------------------------------- | -------------------------------------------------------------- |
| `products` | `id`, `name`, `category`, `price_cents`, `stock`          | Contraintes `CHECK (price_cents >= 0)` et `CHECK (stock >= 0)` |
| `carts`    | `id`, `data` (JSON : statut, lignes, code promo)          | Agrégat lu et écrit d'un bloc                                  |
| `orders`   | `id`, `data` (JSON : lignes, montants, statut, dates ISO) | Agrégat lu et écrit d'un bloc                                  |

Tous les montants sont des **entiers en centimes** ([ADR 0003](../adr/0003-montants-en-centimes.md)).

## 6. Cycle de vie

```mermaid
stateDiagram-v2
    direction LR
    state "Panier" as cart {
        [*] --> OPEN: POST /carts
        OPEN --> OPEN: ajout d'article, code promo
        OPEN --> ORDERED: paiement accepté (R8)
        OPEN --> OPEN: paiement refusé (R7)
    }
    state "Commande" as order {
        [*] --> PAID: paiement accepté
        PAID --> CANCELLED: annulation ≤ 24 h (R9)
    }
```

## 7. Limites connues

Voir le [rapport de revue de code](revue-de-code.md#dette-technique) : atomicité des écritures du checkout
et de l'annulation, accès concurrents au stock, filtrage du catalogue en mémoire.
