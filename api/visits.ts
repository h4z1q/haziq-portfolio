import { Redis } from '@upstash/redis';
import { metric } from '@vercel/functions';

const VISIT_KEY = process.env.VISIT_COUNTER_KEY || 'portfolio:visits';

const JSON_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

let redisClient: Redis | null = null;

/** Lazily initialize the Upstash Redis client from Vercel-provisioned env vars. */
function getRedisClient(): Redis {
  if (redisClient) return redisClient;

  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

  if (!url || !token) {
    throw new Error('Missing Upstash Redis environment variables');
  }

  redisClient = new Redis({ url, token });
  return redisClient;
}

function jsonResponse(
  body: Record<string, unknown>,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

export default {
  /** Handle GET (read count) and POST (increment and return count) for /api/visits. */
  async fetch(request: Request): Promise<Response> {
    const startedAt = performance.now();
    const method = request.method.toUpperCase();

    if (method !== 'GET' && method !== 'POST') {
      metric('portfolio.visits.request', 1, { method, outcome: 'method_not_allowed' });
      return jsonResponse({ error: 'Method not allowed' }, 405, { Allow: 'GET, POST' });
    }

    try {
      const redis = getRedisClient();
      const rawCount =
        method === 'POST'
          ? await redis.incr(VISIT_KEY)
          : await redis.get<number | string>(VISIT_KEY);

      const visits = typeof rawCount === 'number' ? rawCount : Number(rawCount ?? 0) || 0;

      metric('portfolio.visits.request', 1, { method, outcome: 'success' });
      return jsonResponse({ visits });
    } catch (error) {
      console.error('Visit counter error:', error);
      metric('portfolio.visits.request', 1, { method, outcome: 'error' });
      return jsonResponse({ error: 'Visit counter unavailable' }, 500);
    } finally {
      metric('portfolio.visits.duration_ms', performance.now() - startedAt, { method });
    }
  },
};
