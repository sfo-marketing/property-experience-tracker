/**
 * Generates a bcrypt hash for ADMIN_PASSWORD_HASH (and client PINs if you want one by hand).
 *   node scripts/hash-password.mjs "your-password-here"
 * Dollar signs are escaped because Next's env loader would otherwise mangle "$2b$12$...".
 */
import bcrypt from 'bcryptjs';

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Usage: node scripts/hash-password.mjs "at-least-8-characters"');
  process.exit(1);
}
const hash = await bcrypt.hash(password, 12);
console.log('\nAdd this to .env.local (dollar signs escaped — required):\n');
console.log(`ADMIN_PASSWORD_HASH=${hash.replace(/\$/g, '\\$')}\n`);
