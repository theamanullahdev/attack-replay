import type { FindingKind } from "./types.ts";

/**
 * Plain-English notes for each attack. Owner: Fahad.
 * Shown under a finding when it is selected. A kind with no entry shows nothing.
 */
export interface Explanation {
  what: string;
  defend: string;
}

export const EXPLAIN: Partial<Record<FindingKind, Explanation>> = {};
