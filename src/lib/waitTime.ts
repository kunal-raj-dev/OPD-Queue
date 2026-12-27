import type { Language, QueueToken } from '../types/queue';

export const DEFAULT_AVG_MINS = 6;
export const MIN_AVG_MINS = 3;
export const MAX_AVG_MINS = 15;

export function sortWaitingQueue(tokens: readonly QueueToken[]): QueueToken[] {
  return tokens
    .filter((token) => token.status === 'WAITING')
    .sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority === 'URGENT' ? -1 : 1;
      }
      return a.token_number - b.token_number;
    });
}

export function calculateRollingAvgMins(
  tokens: readonly QueueToken[],
  fallbackMins: number = DEFAULT_AVG_MINS,
): number {
  const completedDurationsMins = tokens
    .filter((token) => token.status === 'DONE' && token.served_at !== null && token.completed_at !== null)
    .map((token) => {
      const servedMs = Date.parse(token.served_at ?? '');
      const completedMs = Date.parse(token.completed_at ?? '');
      if (Number.isNaN(servedMs) || Number.isNaN(completedMs) || completedMs <= servedMs) {
        return null;
      }
      return {
        completedMs,
        durationMins: (completedMs - servedMs) / 60_000,
      };
    })
    .filter((entry): entry is { completedMs: number; durationMins: number } => entry !== null)
    .sort((a, b) => b.completedMs - a.completedMs)
    .slice(0, 5);

  if (completedDurationsMins.length === 0) {
    return Math.min(MAX_AVG_MINS, Math.max(MIN_AVG_MINS, Math.round(fallbackMins)));
  }

  const total = completedDurationsMins.reduce((sum, item) => sum + item.durationMins, 0);
  const average = Math.round(total / completedDurationsMins.length);
  return Math.min(MAX_AVG_MINS, Math.max(MIN_AVG_MINS, average));
}

export interface TokenAheadInfo {
  token: QueueToken | null;
  positionsAhead: number;
  estimatedWaitMins: number;
  progressPercent: number;
}

export function getTokenAheadInfo(
  tokens: readonly QueueToken[],
  waitingQueue: readonly QueueToken[],
  _servingToken: QueueToken | null,
  tokenNumber: number,
  avgMinsPerPatient: number,
): TokenAheadInfo {
  const token = tokens.find((item) => item.token_number === tokenNumber) ?? null;

  if (!token) {
    return {
      token: null,
      positionsAhead: 0,
      estimatedWaitMins: 0,
      progressPercent: 0,
    };
  }

  if (token.status === 'SERVING') {
    return {
      token,
      positionsAhead: 0,
      estimatedWaitMins: 0,
      progressPercent: 100,
    };
  }

  if (token.status === 'DONE' || token.status === 'SKIPPED') {
    return {
      token,
      positionsAhead: 0,
      estimatedWaitMins: 0,
      progressPercent: token.status === 'DONE' ? 100 : 0,
    };
  }

  // Strictly the index inside waitingQueue (URGENT first, then token_number ASC).
  // Never compute token_number - current_token.
  const waitingIndex = waitingQueue.findIndex((item) => item.token_number === tokenNumber);
  const positionsAhead = waitingIndex >= 0 ? waitingIndex : waitingQueue.length;
  const safeAvg = Math.min(MAX_AVG_MINS, Math.max(MIN_AVG_MINS, avgMinsPerPatient));
  const estimatedWaitMins = positionsAhead * safeAvg;

  const queueLength = waitingQueue.length;
  const rawPercent =
    queueLength > 0 ? Math.round(((queueLength - positionsAhead) / queueLength) * 100) : 0;
  const progressPercent = Math.min(96, Math.max(10, rawPercent));

  return {
    token,
    positionsAhead,
    estimatedWaitMins,
    progressPercent,
  };
}

export function formatRelativeSeconds(isoTimestamp: string, lang: Language, nowMs: number = Date.now()): string {
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) {
    return lang === 'hi' ? 'अभी' : 'just now';
  }
  const diffSeconds = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSeconds < 3) {
    return lang === 'hi' ? 'अभी' : 'just now';
  }
  if (diffSeconds < 60) {
    return lang === 'hi' ? `${diffSeconds} सेकंड पहले` : `${diffSeconds}s ago`;
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return lang === 'hi' ? `${diffMinutes} मिनट पहले` : `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  return lang === 'hi' ? `${diffHours} घंटे पहले` : `${diffHours}h ago`;
}

export function formatElapsedMinutes(isoTimestamp: string | null, lang: Language, nowMs: number = Date.now()): string {
  if (!isoTimestamp) {
    return '';
  }
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) {
    return '';
  }
  const diffMins = Math.max(0, Math.floor((nowMs - parsed) / 60_000));
  if (diffMins === 0) {
    return lang === 'hi' ? '< 1 मिनट से' : '< 1 min';
  }
  return lang === 'hi' ? `${diffMins} मिनट से` : `${diffMins} min`;
}
