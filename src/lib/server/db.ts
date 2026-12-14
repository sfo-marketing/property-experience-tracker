import 'server-only';
import { neon } from '@neondatabase/serverless';

/** Server-only. The connection is created lazily so importing never needs a live DATABASE_URL. */
let client: ReturnType<typeof neon> | undefined;

function connect() {
  if (!client) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set — cannot reach the database.');
    client = neon(process.env.DATABASE_URL);
  }
  return client;
}

/** Tagged template: sql`select ...` → rows. */
export async function sql<T = Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T[]> {
  return (await connect()(strings, ...values)) as T[];
}

/** Parameterised query with a dynamic statement (callers must whitelist identifiers themselves). */
export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await connect().query(text, params)) as T[];
}
