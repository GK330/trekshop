// Génère docs/metier/rapport-de-tests.md à partir des résultats Vitest (JSON) et de la couverture.
// Usage : npm run test:report
import { readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const results = JSON.parse(readFileSync(join(ROOT, 'reports/vitest-results.json'), 'utf8'));
const coverage = JSON.parse(
  readFileSync(join(ROOT, 'coverage/coverage-summary.json'), 'utf8'),
).total;

const LEVEL = { '.unit.test.ts': 'Unitaire', '.int.test.ts': 'Intégration', '.e2e.test.ts': 'E2E' };
const levelOf = (file) =>
  Object.entries(LEVEL).find(([suffix]) => file.endsWith(suffix))?.[1] ?? '?';
const icon = (status) => (status === 'passed' ? '✅' : status === 'failed' ? '❌' : '⏭️');
const pct = (n) => `${n.toFixed(2).replace('.', ',')} %`;

const files = results.testResults
  .map((f) => ({ path: relative(ROOT, f.name).replaceAll('\\', '/'), tests: f.assertionResults }))
  .sort((a, b) => a.path.localeCompare(b.path));

const byLevel = {};
for (const f of files) {
  const level = levelOf(f.path);
  byLevel[level] ??= { files: 0, tests: 0, passed: 0 };
  byLevel[level].files += 1;
  byLevel[level].tests += f.tests.length;
  byLevel[level].passed += f.tests.filter((t) => t.status === 'passed').length;
}

const date = new Date(results.startTime).toLocaleString('fr-FR', {
  dateStyle: 'long',
  timeStyle: 'short',
});
const ok = results.numFailedTests === 0;
const out = [];
out.push('# Rapport de tests');
out.push('');
out.push(
  '> Page **générée automatiquement** par `npm run test:report` : ne pas la modifier à la main.',
);
out.push(`> Dernière exécution : **${date}**.`);
out.push('');
out.push('## Synthèse');
out.push('');
out.push(
  `**Résultat : ${ok ? '✅ tous les tests passent' : '❌ des tests échouent'}** (${results.numPassedTests} / ${results.numTotalTests}).`,
);
out.push('');
out.push('| Niveau | Fichiers | Tests | Réussis |');
out.push('| --- | --- | --- | --- |');
for (const level of ['Unitaire', 'Intégration', 'E2E']) {
  const l = byLevel[level] ?? { files: 0, tests: 0, passed: 0 };
  out.push(`| ${level} | ${l.files} | ${l.tests} | ${l.passed} |`);
}
out.push(
  `| **Total** | **${files.length}** | **${results.numTotalTests}** | **${results.numPassedTests}** |`,
);
out.push('');
out.push('| Couverture | Valeur | Seuil bloquant |');
out.push('| --- | --- | --- |');
out.push(`| Lignes | ${pct(coverage.lines.pct)} | 90 % |`);
out.push(`| Instructions | ${pct(coverage.statements.pct)} | 90 % |`);
out.push(`| Fonctions | ${pct(coverage.functions.pct)} | 90 % |`);
out.push(`| Branches | ${pct(coverage.branches.pct)} | 85 % |`);
out.push('');
out.push(
  'La correspondance entre règles métier et tests est dans le [plan de tests](plan-de-tests.md). Le détail ci-dessous est la liste exhaustive des scénarios exécutés, regroupés par fichier.',
);
out.push('');
out.push('## Détail par fichier');
for (const f of files) {
  out.push('');
  out.push(`### ${levelOf(f.path)} — \`${f.path}\``);
  out.push('');
  out.push('| | Règle / groupe | Scénario (Given / When / Then) |');
  out.push('| --- | --- | --- |');
  for (const t of f.tests) {
    const group = t.ancestorTitles.slice(1).join(' › ') || '—';
    out.push(
      `| ${icon(t.status)} | ${group.replaceAll('|', '\\|')} | ${t.title.replaceAll('|', '\\|')} |`,
    );
  }
}
out.push('');
writeFileSync(join(ROOT, 'docs/metier/rapport-de-tests.md'), out.join('\n'));
console.info(
  `Rapport de tests écrit : docs/metier/rapport-de-tests.md (${results.numTotalTests} tests)`,
);
