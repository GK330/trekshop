---
layout: home

hero:
  name: TrekShop
  text: Documentation technique
  tagline: API e-commerce d'une boutique de randonnée. Express + TypeScript, vertical slices, inversion de dépendance, 98 tests en Given / When / Then.
  actions:
    - theme: brand
      text: Démarrer
      link: /guide/demarrage
    - theme: alt
      text: Guide de bonnes pratiques
      link: /guide/bonnes-pratiques
    - theme: alt
      text: Mode d'emploi de l'API
      link: /guide/api

features:
  - title: Guide
    details: Installation, configuration, mode d'emploi de l'API, dépannage, bonnes pratiques (revue de code, tests, documentation), contribution.
    link: /guide/demarrage
  - title: Métier & tests
    details: Règles R1–R9, plan de tests qui relie chaque règle à ses tests, rapport de la dernière exécution.
    link: /metier/regles
  - title: Technique
    details: Architecture, schéma du flux de la requête HTTP jusqu'au stockage, rapport de revue de code, journal IA, CLAUDE.md.
    link: /technique/architecture
  - title: ADR
    details: 6 décisions d'architecture tracées (contexte, décision, alternatives, conséquences).
    link: /adr/
---

## Par où commencer ?

| Vous êtes…                         | Lisez d'abord                                                                                         |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Nouveau développeur                | [Démarrage](guide/demarrage.md) puis [Architecture](technique/architecture.md)                        |
| Développeur front / intégrateur    | [Mode d'emploi de l'API](guide/api.md)                                                                |
| Métier / product owner             | [Règles métier R1–R9](metier/regles.md)                                                               |
| Testeur / QA                       | [Plan de tests](metier/plan-de-tests.md) et [rapport de tests](metier/rapport-de-tests.md)            |
| Relecteur de code / lead technique | [Guide de bonnes pratiques](guide/bonnes-pratiques.md) et [revue de code](technique/revue-de-code.md) |
| Exploitation / support             | [Démarrage](guide/demarrage.md) et [Dépannage](guide/depannage.md)                                    |
| Agent IA (Claude Code…)            | [CLAUDE.md](technique/claude-md.md)                                                                   |
| Correcteur                         | [Conformité au cahier des charges](guide/conformite.md)                                               |

## Organisation de cette documentation

| Dossier `docs/` | Contenu                                                                            |
| --------------- | ---------------------------------------------------------------------------------- |
| `guide/`        | Utiliser, exploiter et faire évoluer l'application ; règles de qualité de l'équipe |
| `metier/`       | Règles métier, plan de tests, rapport de tests                                     |
| `technique/`    | Architecture, schéma du flux, revue de code, journal IA, CLAUDE.md                 |
| `adr/`          | Décisions d'architecture                                                           |
| `.vitepress/`   | Configuration du site (navigation, recherche, schémas)                             |

La documentation est **versionnée avec le code** : toute modification de comportement met à jour la page concernée
dans la même livraison (voir [Contribuer](guide/contribuer.md)). Version en ligne : <https://trekshop-docs-snowy.vercel.app>, republiée automatiquement
par Vercel à chaque modification.

## État qualité (17/12/2026)

| Indicateur                               | Valeur                                                    |
| ---------------------------------------- | --------------------------------------------------------- |
| Tests automatisés                        | **98** (55 unitaires, 10 intégration, 33 e2e), tous verts |
| Couverture lignes / branches / fonctions | **100 % / 97,45 % / 100 %**                               |
| `tsc --strict`, ESLint, Prettier         | 0 erreur                                                  |
| Règle d'architecture (ESLint)            | 0 violation                                               |
| Convention Given / When / Then           | 0 violation (vérifiée par `npm run lint:tests`)           |

Commande unique pour tout vérifier : `npm run quality`.
