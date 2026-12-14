/**
 * Applies neon/*.sql in order using DATABASE_URL (from .env.local or the environment).
 *   node --env-file=.env.local scripts/apply-schema.mjs
 */
import { readdirSync, readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);
// Optional filter: node scripts/apply-schema.mjs 0003  → only files starting with 0003
const only = process.argv[2];
for (const file of readdirSync('neon').filter((f) => f.endsWith('.sql') && (!only || f.startsWith(only))).sort()) {
  const text = readFileSync(`neon/${file}`, 'utf8');
  // Neon's HTTP driver runs one statement per call; split on semicolons at line ends.
  const statements = text.split(/;\s*$/m).map((s) => s.trim()).filter((s) => s && !/^(--.*\n?)*$/.test(s));
  for (const statement of statements) await sql.query(statement);
  console.log(`applied ${file} (${statements.length} statements)`);
}
