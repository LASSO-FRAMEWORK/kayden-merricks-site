// Vercel Function (Node runtime, Web Request/Response) serving the MaxPreps
// snapshot. GET/HEAD only, no writes. The committed last-good snapshot is
// statically imported so the Vercel bundler includes it; on any transient
// failure it is returned verbatim with fresh:false.
import lastGood from '../src/content/maxpreps.json' with { type: 'json' };
import { fetchSnapshot } from '../scripts/maxpreps-refresh.mjs';

const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 's-maxage=3600, stale-while-revalidate=86400',
  'X-Robots-Tag': 'noindex, nofollow',
};

async function handler(request, { fetchImpl, lastGood: override } = {}) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(JSON.stringify({ error: 'method not allowed' }), {
      status: 405,
      headers: { ...HEADERS, Allow: 'GET, HEAD' },
    });
  }
  const base = override ?? lastGood;
  let status = 200;
  let payload;
  try {
    const { snapshot, fresh } = await fetchSnapshot(base, fetchImpl ? { fetchImpl } : {});
    if (snapshot) {
      payload = { ...snapshot, fresh };
    } else {
      status = 503;
      payload = { error: 'snapshot unavailable', fresh: false };
    }
  } catch (err) {
    console.error('maxpreps snapshot fetch failed, serving committed last-good', err);
    payload = { ...base, fresh: false };
  }
  const body = JSON.stringify(payload);
  return new Response(request.method === 'HEAD' ? null : body, { status, headers: HEADERS });
}

export default { fetch: handler };
