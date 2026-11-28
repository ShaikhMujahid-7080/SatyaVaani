import { NextResponse } from 'next/server';
import { matchClaim } from '@/lib/claimMatcher';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || !('text' in body) || typeof body.text !== 'string') {
    return NextResponse.json({ error: 'A text string is required.' }, { status: 400 });
  }

  if (process.env.GOOGLE_FACTCHECK_API_KEY) {
    // TODO (Phase 2): Call the Google Fact Check Tools API using the server-side key.
    // Keep the local matcher as the fallback when the real API is introduced.
  }

  const result = matchClaim(body.text);
  return NextResponse.json({
    verdict: result.verdict,
    reason: result.reason,
    sources: result.sources,
    source: 'mock',
  });
}
