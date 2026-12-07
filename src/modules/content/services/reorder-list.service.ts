/** Re-sequences list items with sequential 1-based `order` values matching array order. */
export function normalizeListOrders<T extends { order: number }>(items: T[]): T[] {
  return items.map((item, index) => ({
    ...item,
    order: index + 1,
  }));
}

/** Moves an item from `fromIndex` to `toIndex` and normalizes 1-based `order` fields. */
export function reorderListItems<T extends { order: number }>(
  items: T[],
  fromIndex: number,
  toIndex: number,
): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items;
  }

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) return items;
  next.splice(toIndex, 0, moved);
  return normalizeListOrders(next);
}
