export type Verdict = 'true' | 'false' | 'misleading' | 'unverified';

export type Source = {
  name: string;
  date: string;
  url: string;
};

export type MatchResult = {
  verdict: Verdict;
  reason: string;
  sources: Source[];
  claimSummary?: string;
  matchedClaimId?: string;
};
