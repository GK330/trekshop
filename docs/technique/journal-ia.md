# Journal IA

Le projet a été développé avec un assistant de code IA (Claude Code), guidé par [CLAUDE.md](claude-md.md).
Ce journal consigne les erreurs de l'IA **détectées et corrigées**, comment elles l'ont été, et ce qui a été mis en place
pour qu'elles ne se reproduisent pas.

---

## Erreur 1 : assertion non-null `!` dans le paiement

|                  |                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| **Où**           | `src/features/checkout/checkout.use-case.ts`, première version                                         |
| **Gravité**      | Élevée : chemin du paiement, exécuté **après** le débit du client                                      |
| **Détectée par** | ESLint (`@typescript-eslint/no-non-null-assertion`, configuration `strict`), au premier `npm run lint` |

**Ce que l'IA avait écrit**

```ts
const products = await this.loadProductsWithEnoughStock(cart); // Map<string, Product>
// ...
for (const line of cart.lines) {
  const product = products.get(line.productId)!; // « je te promets que ça existe »
  await this.products.save({ ...product, stock: product.stock - line.quantity });
}
```

**Pourquoi c'est une erreur** : le `!` fait taire le compilateur sans rien vérifier. Le code fonctionnait par hasard,
car la `Map` était remplie avec les mêmes lignes. Mais la moindre évolution (filtrer une ligne, changer la clé) aurait produit
un `undefined` à l'exécution, **après** le débit de la carte : un client débité sans commande.
Les tests ne l'auraient pas vu, puisque le cas n'arrive pas aujourd'hui.

**Correction** : la méthode renvoie directement des paires `{ line, product }`. Il n'y a plus de recherche dans une `Map`
ni d'assertion, et le compilateur garantit que chaque ligne a son produit.

```ts
const stock = await this.loadProductsWithEnoughStock(cart); // LineWithProduct[]
for (const { line, product } of stock) {
  await this.products.save({ ...product, stock: product.stock - line.quantity });
}
```

**Prévention** : la règle `no-non-null-assertion` reste bloquante dans le code de production (autorisée seulement dans les
tests), et `CLAUDE.md` interdit explicitement `!` et `any`.

---

## Erreur 2 : script `build` qui ne compile rien

|                  |                                                                              |
| ---------------- | ---------------------------------------------------------------------------- |
| **Où**           | `package.json`                                                               |
| **Gravité**      | Moyenne : outillage trompeur, découvert seulement au moment d'un déploiement |
| **Détectée par** | Relecture de `package.json` face à `tsconfig.json` pendant la revue de code  |

**Ce que l'IA avait écrit** : un script `"build": "tsc -p tsconfig.json"` alors qu'elle avait elle-même mis
`"noEmit": true` dans `tsconfig.json`. La commande réussissait sans rien produire : un `npm run build` vert,
mais pas de dossier `dist/`. Par ailleurs, l'IA avait créé un projet de tests `integration` dans `vitest.config.ts`
sans le script npm correspondant, alors que les projets `unit` et `e2e` en avaient un.

**Pourquoi c'est une erreur** : un script dont le nom ment est pire qu'un script absent. Une CI ou un collègue
aurait cru disposer d'un artefact compilé, et l'incohérence entre les scripts rendait la suite d'intégration invisible.

**Correction** : suppression du script `build` (l'application s'exécute via `tsx`, décision documentée dans l'ADR 0004),
ajout de `test:integration`, documentation du rôle de chaque script dans [Démarrage](../guide/demarrage.md#scripts-npm).

**Prévention** : `CLAUDE.md` demande de vérifier qu'un script npm fait réellement ce que son nom annonce, et la table des scripts
fait partie de la checklist de revue « Documentation ».

---

## Bilan

|                            | Erreur 1                                                                     | Erreur 2                                                             |
| -------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Détection                  | Outil d'analyse statique (ESLint)                                            | Revue humaine                                                        |
| Les tests l'auraient vue ? | Non (cas non atteignable aujourd'hui)                                        | Non                                                                  |
| Enseignement               | Outiller les règles : ESLint `strict` attrape ce que les tests ne voient pas | Relire la configuration et l'outillage, pas seulement le code métier |

## Autres erreurs de l'IA relevées

Les deux erreurs ci-dessus sont détaillées comme demandé. D'autres ont été détectées et corrigées au cours du projet :

| Erreur de l'IA                                                                                           | Détection                                                            | Correction                                                          |
| -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Adaptateurs (paiement simulé, seed) et chemin d'erreur 500 laissés sans test                             | Couverture à 93,6 % au premier passage                               | Tests d'intégration et e2e ajoutés (revue RC-04)                    |
| Un test d'intégration écrit en `// When / Then` fusionné, malgré la consigne « tous les tests en GWT »   | Vérificateur `npm run lint:tests` ajouté pendant la revue            | Test découpé ; contrôle ajouté au quality gate (revue RC-10)        |
| Archive de livraison créée avec des chemins Windows (`\`), inutilisable sous macOS ou Linux              | Extraction et `npm ci` dans un dossier vierge                        | Archive reconstruite avec des chemins `/` (revue RC-09)             |
| Ancres de titres générées avec l'apostrophe échappée (`jusqu39au`) : lien interne vers une section cassé | Capture d'écran du site : la page ne défilait pas jusqu'à la section | Identifiants d'ancre explicites (`{#id}`) sur les titres référencés |

**Le code généré par l'IA passe par exactement le même quality gate que le code humain**, et chaque livrable est vérifié
comme le ferait son destinataire.
