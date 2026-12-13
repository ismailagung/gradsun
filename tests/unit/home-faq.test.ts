import { describe, expect, it } from "vitest";
import {
  DEFAULT_HOME_CONTENT,
  DEFAULT_HOME_FAQ_ITEMS,
  DEFAULT_HOME_FAQ_SECTION,
  homeCmsSchema,
  sortHomeFaqItems,
} from "@/modules/content/schemas/content-settings.schema";
import idMessages from "../../messages/id-ID.json";

describe("Home FAQ CMS schema & defaults", () => {
  it("provides 8 default FAQ items ordered 1 through 8", () => {
    expect(DEFAULT_HOME_FAQ_ITEMS).toHaveLength(8);
    expect(DEFAULT_HOME_FAQ_ITEMS.map((item) => item.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(DEFAULT_HOME_FAQ_ITEMS[0]?.question).toBe(idMessages.defaults.homeFaq1Question);
    expect(DEFAULT_HOME_FAQ_ITEMS[7]?.answer).toBe(idMessages.defaults.homeFaq8Answer);
  });

  it("populates default faqSection when parsing legacy home CMS payload without faqSection", () => {
    const { faqSection: _omitted, ...legacyHome } = DEFAULT_HOME_CONTENT;
    const parsed = homeCmsSchema.parse(legacyHome);

    expect(parsed.faqSection).toEqual(DEFAULT_HOME_FAQ_SECTION);
    expect(parsed.faqSection.items).toHaveLength(8);
  });

  it("rejects FAQ items with blank question or answer", () => {
    const invalid = {
      ...DEFAULT_HOME_CONTENT,
      faqSection: {
        ...DEFAULT_HOME_FAQ_SECTION,
        items: [{ id: "faq-1", question: "   ", answer: "Valid answer", order: 1 }],
      },
    };

    expect(() => homeCmsSchema.parse(invalid)).toThrow();
  });

  it("sorts FAQ items by order ascending", () => {
    const unsorted = [
      { id: "faq-3", question: "Q3", answer: "A3", order: 3 },
      { id: "faq-1", question: "Q1", answer: "A1", order: 1 },
      { id: "faq-2", question: "Q2", answer: "A2", order: 2 },
    ];

    expect(sortHomeFaqItems(unsorted).map((item) => item.id)).toEqual(["faq-1", "faq-2", "faq-3"]);
  });
});
