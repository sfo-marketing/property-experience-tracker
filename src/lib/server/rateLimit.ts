import 'server-only';

/**
 * In-memory sliding-window limiter. Per serverless instance: it resets on cold start and is
 * not shared across instances. It slows casual guessing — it is not a security boundary,
 * and a PIN is a courtesy gate, not protection for confidential data.
 */
export interface Limit {
  windowMs: number;
  maxAttempts: number;
}

const buckets = new Map<string, Map<string, { start: number; count: number }>>();
const store = (bucket: string) => {
  let m = buckets.get(bucket);
  if (!m) buckets.set(bucket, (m = new Map()));
  return m;
};

export function isRateLimited(bucket: string, key: string, { windowMs, maxAttempts }: Limit): boolean {
  const e = store(bucket).get(key);
  return !!e && Date.now() - e.start <= windowMs && e.count >= maxAttempts;
}

export function recordFailure(bucket: string, key: string, { windowMs }: Pick<Limit, 'windowMs'>): void {
  const now = Date.now();
  const m = store(bucket);
  const e = m.get(key);
  if (!e || now - e.start > windowMs) m.set(key, { start: now, count: 1 });
  else e.count += 1;
}

export const clearAttempts = (bucket: string, key: string) => store(bucket).delete(key);

export function requestIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
}
