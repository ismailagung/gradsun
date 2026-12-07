import { describe, expect, it } from "vitest";
import {
  normalizeListOrders,
  reorderListItems,
} from "@/modules/content/services/reorder-list.service";

describe("reorder-list.service", () => {
  const sampleItems = [
    { id: "a", title: "First", order: 1 },
    { id: "b", title: "Second", order: 2 },
    { id: "c", title: "Third", order: 3 },
  ];

  it("moves an item forward or backward and re-sequences order values from 1", () => {
    const movedDown = reorderListItems(sampleItems, 0, 2);
    expect(movedDown.map((i) => ({ id: i.id, order: i.order }))).toEqual([
      { id: "b", order: 1 },
      { id: "c", order: 2 },
      { id: "a", order: 3 },
    ]);

    const movedUp = reorderListItems(movedDown, 2, 0);
    expect(movedUp.map((i) => ({ id: i.id, order: i.order }))).toEqual([
      { id: "a", order: 1 },
      { id: "b", order: 2 },
      { id: "c", order: 3 },
    ]);
  });

  it("returns unchanged order when indices are invalid or identical", () => {
    expect(reorderListItems(sampleItems, 1, 1).map((i) => i.id)).toEqual(["a", "b", "c"]);
    expect(reorderListItems(sampleItems, -1, 2).map((i) => i.id)).toEqual(["a", "b", "c"]);
    expect(reorderListItems(sampleItems, 0, 99).map((i) => i.id)).toEqual(["a", "b", "c"]);
  });

  it("normalizes sequential orders after additions or removals", () => {
    const filtered = normalizeListOrders([
      { id: "c", order: 9 },
      { id: "a", order: 5 },
    ]);
    expect(filtered).toEqual([
      { id: "c", order: 1 },
      { id: "a", order: 2 },
    ]);
  });
});
