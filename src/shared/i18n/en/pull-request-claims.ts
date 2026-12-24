import type { PullRequestClaimTexts } from '../de/pull-request-claims'

export const pullRequestClaims: PullRequestClaimTexts = {
  title: 'Claimed by',
  own: 'this computer',
  unknown: 'unknown computer',
  claimedBy: (machine) => `claimed by ${machine}`,
  limit: 'no free place',
  claimedByUnknown: 'claimed by an unknown computer',
  release: 'Release',
  question: (pull) => `Release the claim on PR ${pull}?`,
  stale: 'The claim has changed',
  reasons: {
    offline: 'offline',
    'signed-out': 'not signed in',
    'rate-limit': 'rate limit reached',
    'no-repository': 'no repository',
    unavailable: 'unreachable',
    forbidden: 'no write access'
  }
}
