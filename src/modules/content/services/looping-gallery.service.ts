export interface LoopingSlideEntry<T> {
  key: string;
  item: T;
  realIndex: number;
}

export interface LoopingSlideBuffer<T> {
  entries: LoopingSlideEntry<T>[];
  baseOffset: number;
  cycleLength: number;
  canLoopDesktop: boolean;
}

/**
 * Repeats slides into a 3x buffer (`[tail-copy, real, head-copy]`) when 3+
 * items exist so multi-card desktop views and single-card mobile views can
 * wrap infinitely in either direction without exposing blank gaps.
 */
export function buildLoopingSlideEntries<T>(items: T[]): LoopingSlideBuffer<T> {
  const cycleLength = items.length;
  if (cycleLength === 0) {
    return {
      entries: [],
      baseOffset: 0,
      cycleLength: 0,
      canLoopDesktop: false,
    };
  }

  if (cycleLength === 1) {
    return {
      entries: [{ key: "loop-0-0", item: items[0], realIndex: 0 }],
      baseOffset: 0,
      cycleLength: 1,
      canLoopDesktop: false,
    };
  }

  const copies = 3;
  const entries: LoopingSlideEntry<T>[] = [];
  for (let copy = 0; copy < copies; copy++) {
    for (let index = 0; index < cycleLength; index++) {
      entries.push({
        key: `loop-${copy}-${index}`,
        item: items[index],
        realIndex: index,
      });
    }
  }

  return {
    entries,
    baseOffset: cycleLength,
    cycleLength,
    canLoopDesktop: cycleLength >= 3,
  };
}

/**
 * Maps any out-of-center-band virtual index back into the center copy
 * (`[cycleLength, 2 * cycleLength - 1]`) so the silent snap matches visually.
 */
export function normalizeLoopVirtualIndex(virtualIndex: number, cycleLength: number): number {
  if (cycleLength <= 1) {
    return 0;
  }

  const realOffset = (((virtualIndex - cycleLength) % cycleLength) + cycleLength) % cycleLength;
  return cycleLength + realOffset;
}

export function getRealIndexFromVirtual(
  virtualIndex: number,
  baseOffset: number,
  cycleLength: number,
): number {
  if (cycleLength <= 0) {
    return 0;
  }
  return (((virtualIndex - baseOffset) % cycleLength) + cycleLength) % cycleLength;
}
