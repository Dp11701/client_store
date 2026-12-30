import { timingSafeEqual } from 'node:crypto';
import { revalidatePath } from 'next/cache';

/**
 * Called by the API (inside the server's private network) after the catalog
 * changes, and by deploy.sh after a new version starts. Marks every cached page
 * as stale; each is rebuilt on its next visit.
 *
 * Not reachable from the internet: Caddy answers 404 for /internal/*. The shared
 * secret is a second lock, and without one configured the route does not exist.
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET ?? '';
  const given = request.headers.get('x-revalidate-secret') ?? '';
  const a = Buffer.from(secret);
  const b = Buffer.from(given);
  if (a.length === 0 || a.length !== b.length || !timingSafeEqual(a, b)) {
    return new Response(null, { status: 404 });
  }
  revalidatePath('/', 'layout');
  return Response.json({ revalidated: true });
}
