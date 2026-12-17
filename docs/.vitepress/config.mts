import { defineConfig } from 'vitepress';
import { withMermaid } from 'vitepress-plugin-mermaid';

/**
 * Site de documentation TrekShop (VitePress).
 * - dev :   npm run docs:dev
 * - build : npm run docs:build  → docs/.vitepress/dist (site statique à déployer)
 * Un lien interne cassé fait échouer le build (ignoreDeadLinks: false).
 */
export default withMermaid(
  defineConfig({
    lang: 'fr-FR',
    title: 'TrekShop',
    description: "Documentation technique de l'API e-commerce TrekShop",
    cleanUrls: false,
    ignoreDeadLinks: false,
    lastUpdated: false,
    markdown: { lineNumbers: false },
    themeConfig: {
      nav: [
        { text: 'Guide', link: '/guide/demarrage' },
        { text: 'Métier & tests', link: '/metier/regles' },
        { text: 'Technique', link: '/technique/architecture' },
        { text: 'ADR', link: '/adr/' },
      ],
      sidebar: [
        {
          text: 'Guide',
          items: [
            { text: 'Démarrage', link: '/guide/demarrage' },
            { text: "Mode d'emploi de l'API", link: '/guide/api' },
            { text: 'Dépannage', link: '/guide/depannage' },
            { text: 'Guide de bonnes pratiques', link: '/guide/bonnes-pratiques' },
            { text: 'Contribuer & maintenir', link: '/guide/contribuer' },
            { text: 'Conformité au cahier des charges', link: '/guide/conformite' },
          ],
        },
        {
          text: 'Métier & tests',
          items: [
            { text: 'Règles métier R1–R9', link: '/metier/regles' },
            { text: 'Plan de tests (règle → tests)', link: '/metier/plan-de-tests' },
            { text: 'Rapport de tests', link: '/metier/rapport-de-tests' },
          ],
        },
        {
          text: 'Technique',
          items: [
            { text: 'Architecture', link: '/technique/architecture' },
            { text: 'Schéma du flux HTTP → stockage', link: '/technique/flux' },
            { text: 'Rapport de revue de code', link: '/technique/revue-de-code' },
            { text: 'Journal IA', link: '/technique/journal-ia' },
            { text: 'CLAUDE.md', link: '/technique/claude-md' },
          ],
        },
        {
          text: "Décisions d'architecture (ADR)",
          collapsed: false,
          items: [
            { text: 'Index et modèle', link: '/adr/' },
            { text: '0001 Vertical slices', link: '/adr/0001-vertical-slices' },
            { text: '0002 Inversion de dépendance', link: '/adr/0002-inversion-de-dependance' },
            { text: '0003 Montants en centimes', link: '/adr/0003-montants-en-centimes' },
            { text: '0004 SQLite sans ORM', link: '/adr/0004-sqlite-natif-sans-orm' },
            { text: '0005 Stratégie de tests', link: '/adr/0005-strategie-de-tests' },
            {
              text: '0006 Règles métier ambiguës',
              link: '/adr/0006-interpretation-des-regles-metier',
            },
          ],
        },
      ],
      search: { provider: 'local' },
      outline: { level: [2, 3], label: 'Sur cette page' },
      docFooter: { prev: 'Page précédente', next: 'Page suivante' },
      darkModeSwitchLabel: 'Thème',
      sidebarMenuLabel: 'Menu',
      returnToTopLabel: 'Haut de page',
      footer: {
        message: 'Documentation versionnée avec le code (dossier docs/). Version 1.0.0.',
      },
    },
    mermaid: { theme: 'neutral' },
  }),
);
