# Rapport de revue de code

| Élément     | Valeur                                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------------------ |
| Date        | 17/12/2026                                                                                                         |
| Périmètre   | Totalité de `src/` et `test/` (première version complète de l'API)                                                 |
| Méthode     | Outils d'analyse (§ 1) puis lecture avec la [checklist du guide](../guide/bonnes-pratiques.md#checklist-relecteur) |
| Référentiel | [Guide de bonnes pratiques](../guide/bonnes-pratiques.md), ADR 0001 à 0006                                         |

## 1. Analyse outillée

| Outil                            | Avant revue                                                                                                       | Après corrections                                 |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `tsc --strict`                   | 0 erreur                                                                                                          | 0 erreur                                          |
| ESLint (`strict` + architecture) | **1 erreur** (`no-non-null-assertion`)                                                                            | 0 erreur                                          |
| Prettier                         | **18 fichiers** non conformes                                                                                     | 0                                                 |
| Tests                            | 89 / 89 verts                                                                                                     | 98 / 98 verts                                     |
| Couverture lignes / branches     | **93,6 % / 90,7 %**                                                                                               | **100 % / 97,45 %**                               |
| Convention Given / When / Then   | non vérifiée automatiquement                                                                                      | **1 violation** trouvée puis corrigée (RC-10) → 0 |
| `npm audit` (production)         | 0 vulnérabilité                                                                                                   | 0 vulnérabilité                                   |
| `npm audit` (outils de dev)      | non mesuré                                                                                                        | 6 alertes, outillage de doc uniquement (RC-11)    |
| Règle d'architecture             | 0 violation (vérifiée en injectant volontairement un import `express` dans un use case : l'erreur est bien levée) | 0 violation                                       |

## 2. Constats et corrections

Gravité : 🔴 bloquant · 🟠 majeur · 🟡 mineur.

### RC-01 🔴 Assertion non-null masquant un cas non géré (corrigé)

- **Fichier** : `src/features/checkout/checkout.use-case.ts`
- **Constat** (ESLint `@typescript-eslint/no-non-null-assertion`) : les produits étaient rangés dans une `Map`, puis relus
  avec `products.get(line.productId)!`. Le `!` affirme au compilateur que la valeur existe, sans aucune vérification :
  si le code évolue (ex. une ligne filtrée), on obtient un `undefined` à l'exécution **après** le débit du client.
- **Correction** : `loadProductsWithEnoughStock()` renvoie directement des paires `{ line, product }`. Plus de recherche,
  plus d'assertion : le compilateur garantit que chaque ligne a son produit.
- **Gain de maintenabilité** : moins d'état intermédiaire, et le typage protège désormais les évolutions futures.

### RC-02 🟡 Formatage hétérogène (corrigé)

- **Constat** : 18 fichiers non conformes à Prettier (longueur de ligne, retours à la ligne).
- **Correction** : `npm run format`, et `format:check` ajouté au quality gate (`npm run quality`) pour que le style
  ne soit plus jamais un sujet de revue.

### RC-03 🟠 Scripts npm trompeurs (corrigé)

- **Fichier** : `package.json`
- **Constat** : un script `build` lançait `tsc` alors que `tsconfig.json` contient `noEmit: true` : il ne produisait rien,
  tout en laissant croire à un artefact compilé. Le projet Vitest `integration` n'avait pas de script dédié.
- **Correction** : suppression de `build` (l'exécution passe par `tsx`, voir ADR 0004), ajout de `test:integration`.
  La [table des scripts](../guide/demarrage.md#scripts-npm) documente le rôle de chacun.

### RC-04 🟠 Adaptateurs et chemin d'erreur 500 non testés (corrigé)

- **Constat** : la couverture montrait 0 % sur `SimulatedPaymentGateway`, `seed-catalog`, `ConsoleMailer`, et le
  chemin `500 INTERNAL_ERROR` du gestionnaire d'erreurs n'était jamais exécuté.
- **Correction** : `infrastructure/adapters.int.test.ts` (jetons accepté, refusé, inconnu, remboursement, seed idempotent)
  et `shared/http/http.e2e.test.ts` (base en panne → 500 **sans fuite** du message SQLite, `/health`, corps en tableau).
- **Résultat** : couverture lignes de 93,6 % à 100 %, branches de 90,7 % à 97,45 %.

### RC-09 🟠 Archive de livraison illisible hors Windows (corrigé)

- **Constat** : la première archive `trekshop-code.zip` avait été créée avec `Compress-Archive` (PowerShell 5.1), qui écrit
  des chemins avec `\`. Extraite dans un dossier vierge, l'archive donnait des noms de fichiers erronés et `npm ci` échouait.
- **Détection** : vérification systématique du livrable (extraction dans un dossier vide, `npm ci`, `npm run quality`).
- **Correction** : archive reconstruite avec des chemins `/` standard, puis revérifiée de la même façon : installation et 98 tests verts.

### RC-10 🟡 Test sans étape « Then » distincte (corrigé)

- **Fichier** : `src/infrastructure/sqlite/sqlite-repositories.int.test.ts`
- **Constat** : un test fusionnait When et Then (`// When / Then`), contrairement à la convention imposée à **tous** les tests.
  Aucun outil ne le vérifiait.
- **Correction** : le test est découpé (When = les 3 lectures, Then = une seule assertion), et la convention est désormais
  **outillée** : `scripts/check-given-when-then.mjs` (`npm run lint:tests`), ajouté au quality gate.

### Points vérifiés conformes

- ✅ Aucune règle métier dans les contrôleurs ; validation de forme uniquement.
- ✅ Les 7 use cases ne dépendent que de `shared/ports` (vérifié par ESLint).
- ✅ R7 : aucun appel d'écriture avant `payment.charge()` (lecture du code + test « stock et panier identiques »).
- ✅ Requêtes SQL toutes paramétrées ; contraintes `CHECK` sur prix et stock en base.
- ✅ Paramètres métier centralisés dans `business-rules.ts` ; aucun nombre magique dans les use cases.
- ✅ Tests en Given / When / Then, un `describe` par règle.

## 3. Dette technique acceptée {#dette-technique}

Points identifiés, **non corrigés** dans cette version, documentés pour la suite :

| ID    | Gravité | Constat                                                                                                                                                                                  | Risque                                                                                              | Proposition                                                                                                                                                |
| ----- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RC-05 | 🟠      | **Atomicité** : après un paiement accepté, le checkout enchaîne plusieurs écritures (stock, panier, commande) sans transaction. Même chose pour l'annulation (remboursement puis stock). | Une panne entre deux écritures laisse un état incohérent (client débité sans commande enregistrée). | Ajouter un port `UnitOfWork` (`runInTransaction(fn)`) implémenté par `BEGIN/COMMIT` SQLite et injecté dans les use cases concernés.                        |
| RC-06 | 🟠      | **Concurrence sur le stock** : deux paiements simultanés du dernier article peuvent tous deux passer la vérification de stock.                                                           | Survente ; la contrainte `CHECK (stock >= 0)` lève alors une erreur 500 **après** le débit.         | Décrément conditionnel atomique `UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?` exposé par le repository, avec remboursement si échec. |
| RC-07 | 🟡      | Le catalogue est filtré et trié en mémoire après `findAll()`.                                                                                                                            | Performance si le catalogue dépasse quelques milliers de produits.                                  | Ajouter des critères à `ProductRepository.findAll(criteria)` ; les tests unitaires du use case restent inchangés.                                          |
| RC-08 | 🟡      | Le prix est figé à l'ajout au panier : une baisse de prix ultérieure ne profite pas au client.                                                                                           | Question métier, pas technique.                                                                     | À valider avec le métier (voir ADR 0006).                                                                                                                  |
| RC-11 | 🟡      | `npm audit` signale 6 alertes (dont 1 critique sur `vite`) dans les **outils de documentation** (VitePress, Mermaid). Aucune dans les dépendances de production.                         | Concerne le serveur de développement de la doc, pas l'API ni le site statique publié.               | Ne jamais exposer `npm run docs:dev` sur le réseau ; passer à VitePress 2 dès sa version stable.                                                           |

## 4. Recommandations

1. Traiter RC-05 et RC-06 **avant une mise en production réelle** (paiement réel).
2. Vérifier chaque livrable comme le ferait son destinataire (archive extraite dans un dossier vide, `npm ci`, `npm run quality`) : c'est ce contrôle qui a révélé RC-09.
3. Brancher `npm run quality` en intégration continue, bloquant pour la fusion.
4. Ajouter SonarCloud pour suivre la dette (duplication, complexité) dans le temps.
