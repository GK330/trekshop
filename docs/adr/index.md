# Décisions d'architecture (ADR)

Un ADR (_Architecture Decision Record_) garde la trace d'une décision structurante : son contexte, la décision,
les alternatives écartées et ses conséquences. Un ADR accepté **n'est jamais réécrit** : si la décision change,
on crée un nouvel ADR qui le remplace (statut « Remplacé par ADR XXXX »).

| N°   | Titre                                                                                 | Statut  | Date       |
| ---- | ------------------------------------------------------------------------------------- | ------- | ---------- |
| 0001 | [Organisation en vertical slices](0001-vertical-slices.md)                            | Accepté | 17/12/2026 |
| 0002 | [Inversion de dépendance : use cases et ports](0002-inversion-de-dependance.md)       | Accepté | 17/12/2026 |
| 0003 | [Montants en centimes entiers](0003-montants-en-centimes.md)                          | Accepté | 17/12/2026 |
| 0004 | [Stockage SQLite natif sans ORM](0004-sqlite-natif-sans-orm.md)                       | Accepté | 17/12/2026 |
| 0005 | [Stratégie de tests : Vitest, fakes, Given/When/Then](0005-strategie-de-tests.md)     | Accepté | 17/12/2026 |
| 0006 | [Interprétation des règles métier ambiguës](0006-interpretation-des-regles-metier.md) | Accepté | 17/12/2026 |

## Modèle

```markdown
# ADR XXXX — Titre court à l'infinitif ou nominal

- Statut : Proposé | Accepté | Remplacé par ADR YYYY
- Date : JJ/MM/AAAA

## Contexte

Le problème, les contraintes, ce qui force à décider.

## Décision

Ce qui est décidé, formulé de façon vérifiable.

## Alternatives écartées

Chaque option et pourquoi elle n'a pas été retenue.

## Conséquences

Positives, négatives, et ce qu'il faudra surveiller.
```
