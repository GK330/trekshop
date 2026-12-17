# Guide de bonnes pratiques : revue de code, tests automatisés, documentation

> Public : toute l'équipe de développement, relecteurs, lead technique. But : fixer les règles communes de qualité.

Ce guide fixe les règles de qualité de l'équipe TrekShop. Il s'applique à toute modification du dépôt,
qu'elle soit écrite par un humain ou générée par une IA. Chaque règle est **outillée** quand c'est possible :
ce qu'une machine peut vérifier ne doit pas dépendre de la vigilance d'un relecteur.

## 1. Objectifs qualité

| Objectif                          | Mesure                                                                  | Outil                                       |
| --------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------- |
| Les règles métier sont respectées | Chaque règle R1–R9 a des tests unitaires **et** e2e                     | [Plan de tests](../metier/plan-de-tests.md) |
| Le code reste facile à modifier   | Une fonctionnalité = un dossier ; le métier ne dépend d'aucun framework | ESLint (règle d'architecture)               |
| Pas de régression                 | 100 % des tests verts, couverture ≥ seuils                              | Vitest + `npm run quality`                  |
| Code homogène                     | 0 erreur de type, de lint, de format                                    | `tsc --strict`, ESLint, Prettier            |
| Connaissance partagée             | Doc à jour dans la même livraison que le code                           | Checklist de revue (§ 3.3)                  |

## 2. Standards de développement

### 2.1 Architecture (non négociable)

1. **Une fonctionnalité = un dossier** dans `src/features/<verbe-métier>/`, nommé avec un verbe métier
   (`add-to-cart`, `checkout`), jamais avec un nom technique (`services`, `utils`, `managers`).
2. **Le use case porte les règles métier.** Le contrôleur ne contient aucune règle : il valide la _forme_ de la requête,
   appelle `useCase.execute()`, met en forme la réponse.
3. **Le use case ne dépend que d'interfaces** (`src/shared/ports`), reçues dans son constructeur.
   Interdit dans un use case : `express`, `node:sqlite`, tout import depuis `infrastructure/`, `http/` ou un contrôleur.
   _Vérifié par ESLint (`no-restricted-imports`)_.
4. **Les paramètres métier sont centralisés** dans `shared/domain/business-rules.ts` : pas de « nombre magique »
   (`5`, `50000`, `490`) dans le code.
5. **L'assemblage se fait uniquement** dans `src/app.ts` et `src/server.ts` (composition root).

### 2.2 Code

| Règle                                                                                       | Pourquoi                                                      | Vérification     |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ---------------- |
| TypeScript `strict` + `noUncheckedIndexedAccess`                                            | Les `undefined` oubliés deviennent des erreurs de compilation | `tsc`            |
| Pas de `any`, pas d'assertion non-null `!` dans le code de production                       | Ne pas masquer un cas non géré                                | ESLint `strict`  |
| `import type` pour les types                                                                | Sépare dépendances d'exécution et de typage                   | ESLint           |
| Montants en **centimes entiers** (`priceCents`)                                             | Pas d'erreur d'arrondi flottant (ADR 0003)                    | Revue            |
| Erreurs métier typées (`BusinessRuleError('CODE', message)`)                                | Code stable pour les clients, statut HTTP centralisé          | Revue + tests    |
| Données immuables (`readonly`, copies `{ ...cart, lines }`)                                 | Pas d'effet de bord caché, R7 garantie                        | Revue            |
| Fonction ≤ 60 lignes, complexité cyclomatique ≤ 10                                          | Lisibilité, testabilité                                       | ESLint (warning) |
| Nommage : fichiers `kebab-case`, classes `PascalCase` suffixées (`…UseCase`, `…Repository`) | Navigation prévisible                                         | Revue            |
| Formatage automatique                                                                       | Aucune discussion de style en revue                           | Prettier         |

### 2.3 Quality gate

```bash
npm run quality   # typecheck → lint → lint:tests (Given/When/Then) → format:check → tests + seuils de couverture
```

Une demande de revue n'est ouverte **que si `npm run quality` est vert**. En intégration continue, la même commande
bloque la fusion. Recommandation pour la suite : ajouter **SonarQube / SonarCloud** à la CI pour suivre la dette technique,
la duplication et les _code smells_ dans le temps, ainsi que `npm audit --audit-level=high` pour les dépendances.

## 3. Revue de code

### 3.1 Objectifs

La revue sert à : (1) vérifier que le changement fait ce qui est demandé, règles métier comprises ;
(2) protéger l'architecture et la maintenabilité ; (3) **partager la connaissance**, ce qui veut dire qu'au moins
deux personnes connaissent chaque partie du code. Elle ne sert **pas** à discuter du style, qui est délégué à Prettier et ESLint.

### 3.2 Processus

```mermaid
flowchart LR
    A[Développement<br/>+ tests] --> B[Auto-revue<br/>npm run quality]
    B -->|vert| C[Demande de revue<br/>description + règles impactées]
    C --> D[Revue<br/>checklist § 3.3]
    D -->|bloquant| A
    D -->|approuvé| E[Fusion]
    E --> F[Doc publiée<br/>avec le code]
```

| Règle de processus                                  | Détail                                                           |
| --------------------------------------------------- | ---------------------------------------------------------------- |
| Petites demandes                                    | ≤ 400 lignes modifiées, une seule fonctionnalité                 |
| Description obligatoire                             | Quoi, pourquoi, règles R* impactées, comment tester              |
| Auto-revue d'abord                                  | L'auteur relit son diff et lance `npm run quality`               |
| Au moins 1 relecteur                                | 2 si le changement touche `shared/` ou une règle métier          |
| Délai de première réponse                           | Une demi-journée ouvrée maximum                                  |
| Le code généré par IA est relu comme du code humain | Mêmes exigences, et l'auteur doit pouvoir expliquer chaque ligne |

### 3.3 Checklist du relecteur {#checklist-relecteur}

**Métier**

- ☐ Le comportement correspond à la règle métier (relire l'énoncé R*, pas seulement le code).
- ☐ Les bornes sont traitées et testées (≤ ou < ? 24 h incluses ?).
- ☐ Les scénarios d'erreur sont gérés : que se passe-t-il si le paiement, le mail ou la base échoue ?
- ☐ Aucun effet de bord avant une étape qui peut échouer (ex. R7 : rien n'est écrit avant le paiement).

**Architecture et maintenabilité**

- ☐ La règle métier est dans le use case, pas dans le contrôleur ni dans le repository.
- ☐ Le use case ne dépend que de ports ; un nouveau service externe = un nouveau port + un adaptateur.
- ☐ Pas de duplication : un calcul partagé va dans `shared/domain` (ex. `computeTotals`).
- ☐ Les noms disent l'intention métier ; une fonction fait une seule chose.

**Tests**

- ☐ Chaque nouvelle règle ou correction de bug a un test qui échouait avant.
- ☐ Tests en Given / When / Then, nom = phrase du scénario.
- ☐ Tests unitaires avec fakes (pas de base, pas d'Express) ; e2e pour le contrat HTTP.
- ☐ Les assertions portent sur l'état observable, pas sur les appels internes.

**Sécurité et robustesse**

- ☐ Toute entrée HTTP est validée (type, présence, entier positif…).
- ☐ Aucune information technique (pile, SQL) n'est renvoyée au client.
- ☐ Requêtes SQL paramétrées (`?`), jamais de concaténation.
- ☐ Pas de secret dans le code ; configuration par variables d'environnement.

**Documentation**

- ☐ `docs/guide/api.md` à jour si une route, un champ ou un code d'erreur change.
- ☐ `docs/metier/plan-de-tests.md` à jour si une règle ou un test change, et rapport régénéré (`npm run test:report`).
- ☐ Un ADR si une décision structurante est prise.
- ☐ `CLAUDE.md` à jour si une convention change.

### 3.4 Rédiger les commentaires de revue

Préfixer chaque commentaire pour lever toute ambiguïté (convention _Conventional Comments_) :

| Préfixe       | Sens                                            | Bloque la fusion ? |
| ------------- | ----------------------------------------------- | ------------------ |
| `bloquant:`   | Bug, règle métier violée, faille, test manquant | Oui                |
| `suggestion:` | Amélioration proposée, l'auteur décide          | Non                |
| `question:`   | Besoin de comprendre                            | Non                |
| `nit:`        | Détail mineur                                   | Non                |
| `bravo:`      | Ce qui est bien fait (à dire aussi)             | Non                |

Commenter **le code, jamais la personne**, et proposer une solution : « `bloquant:` le stock est décrémenté avant le paiement,
ce qui viole R7 si la banque refuse. Proposition : déplacer la boucle après le `charge()` ».

### 3.5 Outils d'analyse

| Outil                                        | Ce qu'il détecte                                                | Commande                |
| -------------------------------------------- | --------------------------------------------------------------- | ----------------------- |
| TypeScript `strict`                          | Erreurs de type, `undefined` non gérés                          | `npm run typecheck`     |
| ESLint + typescript-eslint (`strict`)        | `any`, `!`, imports inutilisés, `==`, complexité                | `npm run lint`          |
| ESLint `no-restricted-imports` (maison)      | **Violations d'architecture** (use case → Express/SQLite/infra) | `npm run lint`          |
| Prettier                                     | Formatage                                                       | `npm run format:check`  |
| `scripts/check-given-when-then.mjs` (maison) | Test sans Given / When / Then dans le titre ou le corps         | `npm run lint:tests`    |
| Vitest + couverture v8                       | Régressions, code non testé (seuils bloquants)                  | `npm run test:coverage` |
| _Recommandé en CI_ : SonarCloud, `npm audit` | Dette, duplication, vulnérabilités des dépendances              | —                       |

Exemple réel : la revue de ce projet a trouvé 6 problèmes corrigés et 5 points de dette documentés,
voir le [rapport de revue de code](../technique/revue-de-code.md).

## 4. Tests automatisés

### 4.1 Quoi tester, où

| Je veux vérifier…                              | Niveau      | Doublures                         |
| ---------------------------------------------- | ----------- | --------------------------------- |
| Une règle métier, une borne, une erreur métier | Unitaire    | Fakes de tous les ports           |
| Qu'un repository SQL lit et écrit correctement | Intégration | Aucune (SQLite `:memory:`)        |
| Une route : statut, JSON, effet persistant     | E2E         | Paiement, mail, horloge seulement |

Pyramide : **beaucoup** de tests unitaires (rapides, < 2 s pour 55 tests), **moins** d'e2e (contrat HTTP et parcours).

### 4.2 Règles d'écriture

1. **Given / When / Then** dans le nom et dans le corps (`// Given`, `// When`, `// Then`).
2. **Un comportement par test** ; un `describe` par règle métier (`R9 - annulable dans les 24 h`).
3. **Tester le comportement, pas l'implémentation** : on appelle le use case comme le ferait le contrôleur, et on
   vérifie le résultat et l'état des fakes. Un refactoring interne ne doit casser aucun test.
4. **Fakes plutôt que mocks** : implémentations en mémoire réutilisables (`InMemoryCartRepository`, `FakePaymentGateway.willRefuse()`),
   plus lisibles et moins fragiles qu'une suite de `mockReturnValueOnce`.
5. **Déterministe** : jamais de `new Date()` ni d'aléatoire dans un use case, mais un port `Clock` / `IdGenerator`, remplacé par un fake.
6. **Bornes** : tester la valeur limite **et** la valeur juste au-delà (100,00 € / 99,99 €).
7. **Erreurs** : vérifier le **code** d'erreur et l'**absence d'effet de bord** (pas de débit, stock inchangé).
8. **Builders** (`aProduct({ stock: 0 })`) : le Given ne montre que ce qui compte pour le scénario.
9. **Isolation** : aucun état partagé entre tests ; chaque test e2e a sa propre base en mémoire.

### 4.3 Couverture

Seuils bloquants : 90 % lignes, instructions et fonctions, 85 % branches. La couverture est un **indicateur**, pas un objectif :
un test sans assertion utile augmente la couverture sans rien protéger. Les branches non couvertes sont listées et
justifiées dans le plan de tests.

### 4.4 Documenter les tests

- La **matrice règle → tests** du [plan de tests](../metier/plan-de-tests.md) est mise à jour à chaque ajout ou suppression de test.
- Les **résultats** de la dernière exécution (nombre de tests, couverture, branches non couvertes) y sont consignés.
- Le **rapport de tests** (liste de tous les scénarios et statut) est régénéré par `npm run test:report` et publié dans la doc ;
  le rapport HTML de couverture (`coverage/index.html`) est généré par `npm run test:coverage`.

## 5. Documentation technique

### 5.1 Principes

1. **Docs-as-code** : la documentation vit dans `docs/` en Markdown, versionnée avec le code et relue dans la même revue.
   Une doc dans un outil séparé, que personne ne met à jour, devient fausse.
2. **Écrire pour un lecteur précis** : chaque page commence par son public et son but (tableau « Par où commencer ? » de l'accueil).
3. **Montrer plutôt que décrire** : commandes copiables, exemples de requête et réponse réels, schémas Mermaid
   (versionnés en texte, donc relisibles en revue).
4. **Une information à un seul endroit** : les autres pages pointent vers elle par un lien.
5. **Une arborescence par usage** : `docs/guide/` (utiliser, exploiter, contribuer), `docs/metier/` (règles, tests),
   `docs/technique/` (architecture, flux, revue, IA), `docs/adr/` (décisions). Une nouvelle page va dans le dossier de son public.
6. **Accessible** : site VitePress avec navigation, recherche plein texte, mode clair/sombre et lecture mobile.

### 5.2 Quelle documentation, pour qui

| Document                                                                     | Public                   | Mis à jour quand…                                                         |
| ---------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------- |
| [Démarrage](demarrage.md)                                                    | Dev, exploitation        | Nouvelle variable, nouveau script                                         |
| [Dépannage](depannage.md)                                                    | Support, exploitation    | **Chaque incident résolu** (symptôme → cause → solution)                  |
| [Règles métier](../metier/regles.md)                                         | Métier, QA, dev          | Règle ajoutée ou modifiée                                                 |
| [Architecture](../technique/architecture.md) et [flux](../technique/flux.md) | Dev, lead                | Nouveau slice, nouveau port, changement de flux                           |
| [Mode d'emploi de l'API](api.md)                                             | Front, intégrateurs      | Route, champ ou code d'erreur modifié                                     |
| [Plan de tests](../metier/plan-de-tests.md)                                  | QA, dev                  | Règle ou test ajouté, modifié, supprimé                                   |
| [Rapport de tests](../metier/rapport-de-tests.md)                            | QA, lead                 | Généré à chaque livraison (`npm run test:report`)                         |
| [ADR](../adr/index.md)                                                       | Lead, futurs mainteneurs | Décision structurante (jamais modifiés : un nouvel ADR remplace l'ancien) |
| [Contribuer](contribuer.md)                                                  | Nouveaux arrivants       | Processus modifié                                                         |
| [CLAUDE.md](../technique/claude-md.md)                                       | Agents IA                | Convention ou commande modifiée                                           |
| Commentaires dans le code                                                    | Dev                      | Expliquent le **pourquoi** (règle, choix), jamais le _quoi_               |

### 5.3 Règles de rédaction

- Phrases courtes, voix active, présent. Un paragraphe = une idée.
- Termes métier constants : _panier_, _commande_, _article_ (= une unité), _code promo_. Les termes sont définis dans l'ADR 0006.
- Tableaux pour les références (routes, codes d'erreur, variables) ; listes numérotées pour les procédures.
- Toute commande est testée avant d'être publiée.
- Dater les résultats mesurés (tests, couverture).

### 5.4 Gouvernance et partage

- **Responsable** : l'auteur d'un changement met à jour la doc ; le relecteur vérifie (checklist § 3.3).
- **Definition of Done** : une fonctionnalité n'est pas terminée tant que sa doc n'est pas à jour.
- **Publication** : le site VitePress est généré depuis `docs/` (`npm run docs:build`, qui **échoue si un lien est mort**)
  et redéployé automatiquement par Vercel à chaque push sur `main` (configuration dans `vercel.json`) ; tout membre peut proposer une modification
  de n'importe quelle page (voir [Contribuer](contribuer.md#maintenir-la-documentation)).
- **Versionnement** : la doc suit les versions du code (même dépôt, même revue) ; le journal des versions est dans [Contribuer](contribuer.md).
- **Revue trimestrielle** : relire le dépannage et les ADR, archiver ce qui est obsolète.

## 6. Utilisation de l'IA

1. L'IA propose, le développeur **décide et relit** : même revue, mêmes tests, même quality gate.
2. Donner le contexte à l'IA par `CLAUDE.md` (architecture, conventions, commandes) plutôt que de le répéter.
3. Faire écrire ou relire les **tests d'abord** : ils servent de spécification et détectent les erreurs de l'IA.
4. Consigner les erreurs de l'IA détectées et leur correction dans le [journal IA](../technique/journal-ia.md) : c'est une source
   d'amélioration des consignes (`CLAUDE.md`) et des règles outillées (ESLint).

## 7. Definition of Done

- ☐ Règle métier implémentée dans le use case du slice concerné.
- ☐ Tests unitaires (cas nominal, bornes, erreurs) et au moins un test e2e, en Given / When / Then.
- ☐ `npm run quality` vert.
- ☐ Revue approuvée sans commentaire `bloquant:` ouvert.
- ☐ Documentation mise à jour (API, plan de tests, ADR si besoin, CLAUDE.md si besoin).
