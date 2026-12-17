// @ts-check
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Règle d'architecture (ADR 0002) : le cœur métier (use cases, domaine, ports)
 * ne dépend JAMAIS d'Express, de la base, d'une implémentation concrète ni d'un contrôleur.
 * Une violation casse `npm run lint`, donc la CI.
 */
const CORE_FORBIDDEN_IMPORTS = {
  paths: [
    { name: 'express', message: 'Le cœur métier ne doit pas dépendre d’Express (ADR 0002).' },
    {
      name: 'node:sqlite',
      message: 'Passer par un port (repository), pas par la base (ADR 0002).',
    },
    { name: 'supertest', message: 'Réservé aux tests e2e.' },
  ],
  patterns: [
    {
      group: ['**/infrastructure/**'],
      message: 'Dépendre d’une interface de src/shared/ports, pas d’une implémentation (ADR 0002).',
    },
    { group: ['**/*.controller'], message: 'Un use case ne connaît pas la couche HTTP.' },
    { group: ['**/http/**'], message: 'Un use case ne connaît pas la couche HTTP.' },
  ],
};

export default tseslint.config(
  {
    ignores: [
      'node_modules',
      'coverage',
      'reports',
      'data',
      'docs/.vitepress/dist',
      'docs/.vitepress/cache',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      eqeqeq: 'error',
      'no-console': ['warn', { allow: ['info', 'error'] }],
      complexity: ['warn', 10],
      'max-lines-per-function': ['warn', { max: 60, skipComments: true, skipBlankLines: true }],
    },
  },
  {
    files: [
      'src/features/**/*.use-case.ts',
      'src/shared/domain/**/*.ts',
      'src/shared/ports/**/*.ts',
    ],
    rules: { 'no-restricted-imports': ['error', CORE_FORBIDDEN_IMPORTS] },
  },
  {
    files: ['**/*.test.ts', 'test/**/*.ts'],
    rules: {
      'max-lines-per-function': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
);
