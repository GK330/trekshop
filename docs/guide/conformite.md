# Conformité au cahier des charges

> Public : correcteur, lead technique. But : retrouver en un clic la **preuve** de chaque exigence.
> Vérification effectuée le 17/12/2026 sur la version 1.0.0.

## 1. Livrables du TP

| Exigence                                                                               | Statut | Preuve                                                                                                                                          |
| -------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| API e-commerce Express + TypeScript                                                    | ✅     | `src/app.ts` (Express 5), TypeScript `strict` ([Démarrage](demarrage.md))                                                                       |
| Règles métier R1 à R9                                                                  | ✅     | [Règles métier](../metier/regles.md), chaque règle testée ([plan de tests](../metier/plan-de-tests.md))                                         |
| Organisation en **vertical slices**, un use case par fonctionnalité                    | ✅     | `src/features/` : 7 dossiers, 7 use cases ([Architecture](../technique/architecture.md), [ADR 0001](../adr/0001-vertical-slices.md))            |
| Le use case **porte les règles métier**                                                | ✅     | Contrôleurs limités à la validation de forme ; règles dans `*.use-case.ts` ; seuils dans `business-rules.ts`                                    |
| **Inversion de dépendance** : interfaces repository, paiement, mail, horloge injectées | ✅     | `src/shared/ports/index.ts` ; injection par constructeur dans `src/app.ts` ([ADR 0002](../adr/0002-inversion-de-dependance.md))                 |
| Le use case n'importe jamais Express, l'ORM ni une implémentation concrète             | ✅     | **Vérifié par ESLint** (`no-restricted-imports`), 0 violation ; test volontaire de violation documenté ([revue](../technique/revue-de-code.md)) |
| Tests unitaires des use cases **avec des fakes, sans Express**                         | ✅     | 7 fichiers `*.unit.test.ts`, 55 tests, fakes dans `test/fakes/index.ts`                                                                         |
| Tests **e2e avec supertest**                                                           | ✅     | 6 fichiers `*.e2e.test.ts`, 33 tests (Express + SQLite en mémoire)                                                                              |
| **Tous** les tests en Given / When / Then                                              | ✅     | 98/98, **vérifié automatiquement** par `npm run lint:tests` ([rapport de tests](../metier/rapport-de-tests.md))                                 |
| Doc : plan de tests reliant chaque règle à ses tests                                   | ✅     | [Plan de tests](../metier/plan-de-tests.md) § 2 (une table par règle R1–R9)                                                                     |
| Doc : schéma du flux de la requête HTTP jusqu'au stockage                              | ✅     | [Schéma du flux](../technique/flux.md) (vue d'ensemble + séquence détaillée jusqu'aux requêtes SQL)                                             |
| Doc : au moins 3 ADR                                                                   | ✅     | [6 ADR](../adr/index.md)                                                                                                                        |
| Doc : mode d'emploi de l'API                                                           | ✅     | [Mode d'emploi de l'API](api.md) : routes, exemples `curl`, codes d'erreur, scénario complet testé                                              |
| Doc : CLAUDE.md                                                                        | ✅     | `CLAUDE.md` à la racine, reproduit dans [la doc](../technique/claude-md.md)                                                                     |
| Doc : journal IA, 2 erreurs de l'IA corrigées                                          | ✅     | [Journal IA](../technique/journal-ia.md) : 2 erreurs détaillées + 4 autres relevées                                                             |
| Doc déployée et accessible par une URL                                                 | ✅     | Site VitePress statique (`npm run docs:build`) déployé sur un hébergement statique                                                              |
| Rendu : zip du code + URL de la doc, **anonymes**                                      | ✅     | Aucun nom, email ni nom d'école dans le code, la doc, les métadonnées (`package.json`) ou l'archive (vérifié par recherche)                     |
| Bonus : front React                                                                    | ➖     | Non réalisé (bonus facultatif) : l'effort a porté sur la qualité, les tests et la documentation                                                 |

## 2. Grille d'évaluation

### C33 : revues de code

| Critère                                                                                     | Preuves                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **C33.1** Conformité aux standards : le code révisé respecte les standards de l'entreprise  | Standards écrits ([bonnes pratiques § 2](bonnes-pratiques.md)) **et outillés** : `tsc --strict`, ESLint `strict` + règle d'architecture, Prettier, convention GWT, seuils de couverture, tous réunis dans `npm run quality`. Checklist de revue ([§ 3.3](bonnes-pratiques.md#checklist-relecteur)) et convention de commentaires (§ 3.4). |
| **C33.2** Maintenabilité : les modifications issues des revues améliorent la maintenabilité | [Rapport de revue](../technique/revue-de-code.md) : 6 constats corrigés (assertion `!` remplacée par un typage sûr, scripts trompeurs, tests manquants, archive, convention outillée…) avec mesures avant/après ; 5 points de dette documentés avec risque et solution.                                                                   |

### C34 : tests automatisés

| Critère                                                                 | Preuves                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **C34.1** Couverture : fonctionnalités, cas limites, scénarios d'erreur | 98 tests ; 100 % des lignes et 97,45 % des branches couvertes ; chaque seuil testé à la borne et juste au-delà (5/6 articles, 500 €/500,01 €, 49,99 €/50 €, 99,99 €/100 €, 24 h/24 h + 1 ms) ; chaque code d'erreur testé avec absence d'effet de bord ; panne de base, de mail et de remboursement simulées.   |
| **C34.2** Meilleures pratiques de test                                  | Pyramide unitaire / intégration / e2e ; GWT vérifié automatiquement ; fakes plutôt que mocks ; tests déterministes (`FakeClock`, une base par test) ; builders ; tests du comportement et non de l'implémentation ([ADR 0005](../adr/0005-strategie-de-tests.md), [bonnes pratiques § 4](bonnes-pratiques.md)). |
| **C34.3** Documentation des tests : procédures et résultats             | [Plan de tests](../metier/plan-de-tests.md) (stratégie, traçabilité, procédure d'exécution, résultats datés, branches non couvertes justifiées) ; [rapport de tests](../metier/rapport-de-tests.md) généré automatiquement (98 scénarios avec statut).                                                          |

### C35 : documentation technique

| Critère                                                         | Preuves                                                                                                                                                                                                                                                                                                  |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **C35.1** Exhaustivité : configurations, utilisation, dépannage | [Démarrage](demarrage.md) (prérequis, configuration, scripts, exploitation), [API](api.md) (utilisation), [Dépannage](depannage.md) (diagnostic en 4 étapes + tableaux symptôme → cause → solution), [architecture](../technique/architecture.md), [flux](../technique/flux.md), [ADR](../adr/index.md). |
| **C35.2** Clarté et accessibilité                               | Chaque page annonce son public et son but ; parcours « Par où commencer ? » ; glossaire ([règles métier](../metier/regles.md)) ; commandes copiables testées ; schémas ; recherche plein texte, navigation, mode sombre, lecture mobile.                                                                 |
| **C35.3** Plateformes collaboratives                            | Docs-as-code : Markdown versionné avec le code, relu en revue, publié en site par une commande ; procédure de contribution et gouvernance ([Contribuer](contribuer.md#maintenir-la-documentation), [bonnes pratiques § 5.4](bonnes-pratiques.md)) ; site hébergé et accessible par URL.                  |
| **C35.4** Support à la maintenance et à l'évolutivité           | [Contribuer](contribuer.md) : ajouter une fonctionnalité, modifier une règle, ajouter un code promo, remplacer un adaptateur, changer de base ; 6 ADR ; dette technique chiffrée ; [CLAUDE.md](../technique/claude-md.md) pour les agents IA ; journal des versions.                                     |

## 3. Épreuve EC10 : guide de bonnes pratiques

| Contenu attendu                              | Où                                                                                                                           |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Recommandations relatives aux revues de code | [Bonnes pratiques § 3](bonnes-pratiques.md) : objectifs, processus, checklist, commentaires, outils                          |
| Méthodes de contrôle qualité                 | [Bonnes pratiques § 1–2](bonnes-pratiques.md) : objectifs mesurables, standards, quality gate, outils d'analyse              |
| Tests automatisés                            | [Bonnes pratiques § 4](bonnes-pratiques.md) + [plan de tests](../metier/plan-de-tests.md)                                    |
| Documentation technique des applications     | [Bonnes pratiques § 5](bonnes-pratiques.md) : principes, types de documents, rédaction, gouvernance                          |
| Recommandations adaptées au contexte         | Appliquées à TrekShop et mesurées : [revue de code](../technique/revue-de-code.md), [journal IA](../technique/journal-ia.md) |

## 4. Vérifier soi-même

```bash
npm ci
npm run quality      # typecheck + lint (architecture) + Given/When/Then + format + 98 tests + couverture
npm run docs:build   # construit la doc ; échoue si un lien interne est mort
```
