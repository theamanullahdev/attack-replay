/** Index of the first item with t > value. Items must be sorted by t. */
export function upperBound(items: { t: number }[], value: number): number {
  let lo = 0;
  let hi = items.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (items[mid].t <= value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
