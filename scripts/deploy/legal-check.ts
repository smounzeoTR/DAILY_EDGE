// node scripts/deploy/legal-check.ts — fails while docs/legal/*.md still holds a placeholder
// ("[…]") or the draft notice. Run before publishing the production site (site.yml).
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { checkLegalDrafts } from './plan.ts';

const dir = resolve(import.meta.dirname, '../../docs/legal');
const files = readdirSync(dir)
  .filter((name) => name.endsWith('.md'))
  .map((name) => ({ name, text: readFileSync(join(dir, name), 'utf8') }));
const errors = checkLegalDrafts(files);
if (files.length === 0 || errors.length > 0) {
  console.error(`❌ pages légales non finalisées (${errors.length} point(s)) :`);
  for (const error of errors) console.error(`   ${error}`);
  process.exit(1);
}
console.log(`✅ pages légales finalisées (${files.length} fichiers)`);
