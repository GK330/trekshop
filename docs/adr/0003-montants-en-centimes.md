# ADR 0003 — Montants en centimes entiers

- Statut : Accepté
- Date : 17/12/2026

## Contexte

Les règles R3, R4 et R6 comparent des montants à des seuils exacts (500 €, 50 €, 100 €) et calculent une remise de 10 %.
En virgule flottante, `0.1 + 0.2 === 0.30000000000000004` : un panier à 100,00 € pourrait être évalué à 99,99999 €
et facturer à tort les frais de port.

## Décision

- Tous les montants sont des **entiers en centimes** (type `Cents`), suffixés `Cents` dans les noms (`priceCents`, `totalCents`).
- La remise est calculée puis **arrondie au centime le plus proche** (`Math.round`).
- La conversion en euros n'a lieu qu'à l'affichage (`formatEuros`, factures). L'API expose des centimes.
- Les constantes sont écrites avec séparateur : `500_00` (500,00 €), `4_90` (4,90 €).

## Alternatives écartées

- **Nombres décimaux JS** (`59.9`) : erreurs d'arrondi sur les seuils.
- **Bibliothèque décimale** (decimal.js, dinero.js) : dépendance en plus pour des additions et un pourcentage.

## Conséquences

- ✅ Comparaisons de seuils exactes, testées à 1 centime près (49,99 € / 50,00 €).
- ⚠️ Les clients de l'API doivent diviser par 100 pour afficher. C'est documenté dans le [mode d'emploi](../guide/api.md).
