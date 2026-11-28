import mockClaims from '@/data/mockClaims.json';
import type { MatchResult, Verdict } from '@/lib/types';

type MockClaim = {
  id: string;
  keywords: string[];
  claimSummary: string;
  verdict: Verdict;
  reason: string;
  sources: MatchResult['sources'];
};

// Source names and .example URLs in this prototype dataset are fictional placeholders.
const claims = mockClaims as MockClaim[];
const fallbackResult: MatchResult = {
  verdict: 'unverified',
  reason: 'Abhi koi bharosemand source nahi mila. Ise aage forward na karein.',
  sources: [],
};

function normalize(value: string): string {
  return value
    .toLocaleLowerCase()
    .normalize('NFKC')
    .replace(/[\u2000-\u206F\u2E00-\u2E7F\u0964\u0965.,!?;:()[\]{}"'`~@#$%^&*+=<>\\/|_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchClaim(transcriptOrText: string): MatchResult {
  const input = normalize(transcriptOrText);
  if (!input) return { ...fallbackResult };

  let bestClaim: MockClaim | undefined;
  let bestScore = 0;

  for (const claim of claims) {
    const score = claim.keywords.reduce((total, keyword) => {
      const normalizedKeyword = normalize(keyword);
      return normalizedKeyword && input.includes(normalizedKeyword) ? total + 1 : total;
    }, 0);

    if (score > bestScore) {
      bestScore = score;
      bestClaim = claim;
    }
  }

  if (!bestClaim || bestScore < 1) return { ...fallbackResult };

  return {
    verdict: bestClaim.verdict,
    reason: bestClaim.reason,
    sources: bestClaim.sources,
    claimSummary: bestClaim.claimSummary,
    matchedClaimId: bestClaim.id,
  };
}
