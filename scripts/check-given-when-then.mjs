// Vérifie que TOUS les tests respectent la convention Given / When / Then (ADR 0005) :
// - le titre du test contient "Given", "When" et "Then" ;
// - le corps contient les commentaires "// Given", "// When" et "// Then".
// Usage : npm run lint:tests (inclus dans npm run quality). Code de sortie 1 en cas de violation.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dirname, '..');

function* testFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* testFiles(path);
    else if (entry.name.endsWith('.test.ts')) yield path;
  }
}

const violations = [];
let count = 0;

for (const file of testFiles(join(ROOT, 'src'))) {
  const source = readFileSync(file, 'utf8');
  // Chaque segment commence à un appel it( ou it.each( et va jusqu'au suivant.
  const segments = source.split(/\bit(?=\(|\.each\()/).slice(1);
  for (const segment of segments) {
    count += 1;
    const header = segment.slice(0, segment.indexOf('=>'));
    const title =
      (header.match(/(['"`])((?:(?!\1).)*(?:Given|When|Then)(?:(?!\1).)*)\1/s) ?? [])[2] ??
      header.trim().slice(0, 80);
    const missing = [
      ...['Given', 'When', 'Then']
        .filter((w) => !new RegExp(`\\b${w}\\b`).test(header))
        .map((w) => `titre sans "${w}"`),
      ...['Given', 'When', 'Then']
        .filter((w) => !new RegExp(`//\\s*${w}\\b`).test(segment))
        .map((w) => `pas de "// ${w}"`),
    ];
    if (missing.length > 0) {
      violations.push(`${relative(ROOT, file)} › ${title}\n    → ${missing.join(', ')}`);
    }
  }
}

if (violations.length > 0) {
  console.error(`Given/When/Then manquant dans ${violations.length} test(s) :\n`);
  console.error(violations.join('\n'));
  process.exit(1);
}
console.info(
  `Given/When/Then : ${count} déclarations de test vérifiées (it.each compris), 0 violation.`,
);
