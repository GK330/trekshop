# ADR 0006 — Interprétation des règles métier ambiguës

- Statut : Accepté (à confirmer avec le métier)
- Date : 17/12/2026

## Contexte

Plusieurs règles du cahier des charges laissent des points ouverts (bornes incluses ou non, définition d'un « article »…).
Un choix implicite dans le code est invisible et non testé. On les rend explicites ici, et chacun est couvert par un test.

## Décision

| Règle | Question                                                | Choix retenu                                                                                         |
| ----- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| R2    | Peut-on ajouter plus que le stock ?                     | Non : `INSUFFICIENT_STOCK`. Le stock est revérifié au paiement.                                      |
| R3    | « 5 articles » = 5 lignes ou 5 unités ?                 | **5 unités** (somme des quantités). 2 sacs + 3 lampes = 5 articles.                                  |
| R3    | 500 € pile autorisé ?                                   | Oui, limite **incluse** ; 500,01 € refusé. Plafond sur le sous-total avant remise.                   |
| R4    | « à partir de 50 € » : 50 € inclus ?                    | Oui, **inclus**, sur le sous-total avant remise.                                                     |
| R4    | Code saisi sous 50 € ?                                  | **Refusé** avec `DISCOUNT_MIN_AMOUNT_NOT_REACHED` (retour immédiat au client).                       |
| R4    | « Un seul code » : et le même code 2 fois ?             | Refusé aussi : `DISCOUNT_CODE_ALREADY_APPLIED` dès qu'un code est présent.                           |
| R4    | Casse du code                                           | Insensible à la casse et aux espaces (`rando10` → `RANDO10`).                                        |
| R4    | Arrondi de la remise                                    | Au centime le plus proche (55,55 € → 5,56 €).                                                        |
| R6    | « dès 100 € » : inclus ? sur quel montant ?             | **Inclus**, sur le montant **après remise** (texte explicite). Panier vide : pas de port.            |
| R7    | Que signifie « ne changent pas » ?                      | Aucune écriture avant la réponse du paiement : stock, panier, commandes et mails intacts.            |
| R8    | Échec d'envoi de la facture ?                           | La commande reste payée (le client a été débité) ; `invoiceSent: false` pour la renvoyer.            |
| R8    | Le panier après paiement ?                              | Passe à `ORDERED` : il ne peut plus être modifié ni repayé (pas de double débit).                    |
| R9    | 24 h pile ?                                             | **Incluses** ; refus à 24 h + 1 ms.                                                                  |
| R9    | Et l'argent ?                                           | Le paiement est **remboursé** avant la remise en stock ; si le remboursement échoue, rien ne change. |
| —     | Prix d'un article déjà au panier si le catalogue change | Prix **figé** à l'ajout (point à valider, voir revue RC-08).                                         |

## Alternatives écartées

- Laisser ces choix implicites dans le code : impossibles à valider avec le métier et à relire en revue.

## Conséquences

- ✅ Chaque choix est couvert par un test nommé (voir le [plan de tests](../metier/plan-de-tests.md)).
- ⚠️ Si le métier tranche autrement, il suffit de modifier la constante ou la condition dans le use case
  concerné et le test correspondant.
