import { describe, expect, it, vi } from "vitest";
import type {
  ITestimonialRepository,
  TestimonialRecord,
} from "@/modules/testimonials/repositories/testimonial.repository";
import {
  extractTestimonialInitials,
  partitionTestimonialsByStatus,
  requiresTestimonialDeleteKeyword,
} from "@/modules/testimonials/services/testimonial-moderation.service";
import { ApproveTestimonialsUseCase } from "@/modules/testimonials/use-cases/approve-testimonials.use-case";
import { CreateAdminTestimonialUseCase } from "@/modules/testimonials/use-cases/create-admin-testimonial.use-case";
import { DeleteTestimonialsUseCase } from "@/modules/testimonials/use-cases/delete-testimonials.use-case";
import { GetAllTestimonialsUseCase } from "@/modules/testimonials/use-cases/get-all-testimonials.use-case";
import { GetApprovedTestimonialsUseCase } from "@/modules/testimonials/use-cases/get-approved-testimonials.use-case";
import { SubmitTestimonialUseCase } from "@/modules/testimonials/use-cases/submit-testimonial.use-case";

function buildMockRecord(overrides: Partial<TestimonialRecord> = {}): TestimonialRecord {
  return {
    id: "t-1",
    authorName: "Adinda Prameswari",
    university: "Stanford University",
    comment:
      "The photography team was warm, punctual, and framed every family portrait beautifully.",
    rating: 5,
    status: "PENDING",
    approvedAt: null,
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
    updatedAt: new Date("2026-12-01T10:00:00.000Z"),
    ...overrides,
  };
}

function createMockRepository(initial: TestimonialRecord[] = []): ITestimonialRepository {
  let store = [...initial];
  return {
    createPending: vi.fn(async (input) => {
      const created = buildMockRecord({
        id: `t-${store.length + 1}`,
        authorName: input.authorName,
        university: input.university,
        comment: input.comment,
        status: "PENDING",
        approvedAt: null,
      });
      store.unshift(created);
      return created;
    }),
    createByAdmin: vi.fn(async (input) => {
      const created = buildMockRecord({
        id: `t-${store.length + 1}`,
        authorName: input.authorName,
        university: input.university,
        comment: input.comment,
        status: input.publishImmediately ? "APPROVED" : "PENDING",
        approvedAt: input.publishImmediately ? new Date("2026-12-08T01:00:00.000Z") : null,
      });
      store.unshift(created);
      return created;
    }),
    findApproved: vi.fn(async () => store.filter((item) => item.status === "APPROVED")),
    findAll: vi.fn(async () => [...store]),
    findByIds: vi.fn(async (ids) => store.filter((item) => ids.includes(item.id))),
    approveByIds: vi.fn(async (ids) => {
      let count = 0;
      const now = new Date();
      store = store.map((item) => {
        if (!ids.includes(item.id)) return item;
        count += 1;
        return { ...item, status: "APPROVED", approvedAt: item.approvedAt ?? now };
      });
      return count;
    }),
    deleteByIds: vi.fn(async (ids) => {
      const before = store.length;
      store = store.filter((item) => !ids.includes(item.id));
      return before - store.length;
    }),
  };
}

describe("Testimonial Moderation Service & Use Cases (TDD)", () => {
  describe("testimonial-moderation.service", () => {
    it("extracts two-letter initials cleanly from full names and single words", () => {
      expect(extractTestimonialInitials("Adinda Prameswari")).toBe("AP");
      expect(extractTestimonialInitials("Clara Aurelia Parker")).toBe("CP");
      expect(extractTestimonialInitials("Nadia")).toBe("NA");
      expect(extractTestimonialInitials("   ")).toBe("GS");
    });

    it("requires HAPUS confirmation keyword only when deleting approved testimonials", () => {
      expect(requiresTestimonialDeleteKeyword([{ status: "PENDING" }])).toBe(false);
      expect(requiresTestimonialDeleteKeyword([{ status: "APPROVED" }])).toBe(true);
      expect(
        requiresTestimonialDeleteKeyword([{ status: "PENDING" }, { status: "APPROVED" }]),
      ).toBe(true);
    });

    it("partitions pending and approved testimonials", () => {
      const pending = buildMockRecord({ id: "p-1", status: "PENDING" });
      const approved = buildMockRecord({
        id: "a-1",
        status: "APPROVED",
        approvedAt: new Date("2026-12-02T10:00:00.000Z"),
      });

      const partitioned = partitionTestimonialsByStatus([pending, approved]);
      expect(partitioned.pending).toEqual([pending]);
      expect(partitioned.approved).toEqual([approved]);
    });
  });

  describe("SubmitTestimonialUseCase", () => {
    it("creates a PENDING testimonial with trimmed author name, university, and comment", async () => {
      const repo = createMockRepository();
      const useCase = new SubmitTestimonialUseCase(repo);

      const created = await useCase.execute({
        authorName: "  Nadia Parker  ",
        university: "  Universitas Indonesia  ",
        comment:
          "  Super friendly photographer and crisp graduation prints for the whole family.  ",
      });

      expect(created.status).toBe("PENDING");
      expect(created.authorName).toBe("Nadia Parker");
      expect(created.university).toBe("Universitas Indonesia");
      expect(repo.createPending).toHaveBeenCalledTimes(1);
    });

    it("rejects spam submissions that populate the honeypot field", async () => {
      const repo = createMockRepository();
      const useCase = new SubmitTestimonialUseCase(repo);

      await expect(
        useCase.execute({
          authorName: "Bot User",
          university: "Spam University",
          comment: "Buy cheap links right now on external website!",
          website: "https://spam.example",
        }),
      ).rejects.toThrow(/spam/i);
      expect(repo.createPending).not.toHaveBeenCalled();
    });
  });

  describe("ApproveTestimonialsUseCase & Queries", () => {
    it("approves pending testimonials so they appear in public approved listings", async () => {
      const repo = createMockRepository([
        buildMockRecord({ id: "t-1", status: "PENDING" }),
        buildMockRecord({ id: "t-2", status: "PENDING" }),
      ]);
      const approveUseCase = new ApproveTestimonialsUseCase(repo);
      const getApproved = new GetApprovedTestimonialsUseCase(repo);
      const getAll = new GetAllTestimonialsUseCase(repo);

      expect(await getApproved.execute()).toHaveLength(0);

      const res = await approveUseCase.execute({ ids: ["t-1"] });
      expect(res.approvedCount).toBe(1);

      const approvedList = await getApproved.execute();
      expect(approvedList).toHaveLength(1);
      expect(approvedList[0]?.id).toBe("t-1");

      const allList = await getAll.execute();
      expect(allList).toHaveLength(2);
    });
  });

  describe("DeleteTestimonialsUseCase (Reject & Remove)", () => {
    it("permanently deletes rejected PENDING testimonials without requiring confirmation keyword", async () => {
      const repo = createMockRepository([buildMockRecord({ id: "p-1", status: "PENDING" })]);
      const useCase = new DeleteTestimonialsUseCase(repo);

      const res = await useCase.execute({ ids: ["p-1"] });
      expect(res.deletedCount).toBe(1);
      expect(await repo.findAll()).toHaveLength(0);
    });

    it("requires HAPUS confirmation when removing APPROVED testimonials", async () => {
      const repo = createMockRepository([
        buildMockRecord({ id: "a-1", status: "APPROVED", approvedAt: new Date() }),
      ]);
      const useCase = new DeleteTestimonialsUseCase(repo);

      await expect(useCase.execute({ ids: ["a-1"] })).rejects.toThrow(/HAPUS/);
      expect(repo.deleteByIds).not.toHaveBeenCalled();

      const res = await useCase.execute({ ids: ["a-1"], confirmationText: "HAPUS" });
      expect(res.deletedCount).toBe(1);
      expect(await repo.findAll()).toHaveLength(0);
    });
  });

  describe("CreateAdminTestimonialUseCase", () => {
    it("creates an APPROVED testimonial immediately when publishImmediately is true", async () => {
      const repo = createMockRepository();
      const useCase = new CreateAdminTestimonialUseCase(repo);

      const created = await useCase.execute({
        authorName: "  Clara Aurelia  ",
        university: "  Bandung Institute of Technology  ",
        comment: "  Super smooth portrait session and attentive photographer guidance!  ",
        publishImmediately: true,
      });

      expect(created.status).toBe("APPROVED");
      expect(created.approvedAt).not.toBeNull();
      expect(created.authorName).toBe("Clara Aurelia");
      expect(repo.createByAdmin).toHaveBeenCalledTimes(1);
    });

    it("queues as PENDING when publishImmediately is false", async () => {
      const repo = createMockRepository();
      const useCase = new CreateAdminTestimonialUseCase(repo);

      const created = await useCase.execute({
        authorName: "Daniel Mercer",
        university: "Stanford University",
        comment: "Wonderful candid shots right after the commencement ceremony.",
        publishImmediately: false,
      });

      expect(created.status).toBe("PENDING");
      expect(created.approvedAt).toBeNull();
    });
  });

  describe("Route & Action Wiring Integrity", () => {
    it("wires public homepage to approved testimonials only and admin route to moderation page", async () => {
      const fs = await import("node:fs");
      const path = await import("node:path");

      const homePage = fs.readFileSync(path.join(process.cwd(), "src/app/page.tsx"), "utf-8");
      expect(homePage).toContain("GetApprovedTestimonialsUseCase");
      expect(homePage).toContain("HomeTestimonialsSection");

      const homeSection = fs.readFileSync(
        path.join(
          process.cwd(),
          "src/modules/testimonials/components/home-testimonials-section.tsx",
        ),
        "utf-8",
      );
      expect(homeSection).not.toContain("<Star");
      expect(homeSection).not.toContain("size-10 rounded-full");

      const adminPage = fs.readFileSync(
        path.join(process.cwd(), "src/app/admin/content/testimonials/page.tsx"),
        "utf-8",
      );
      expect(adminPage).toContain("GetAllTestimonialsUseCase");
      expect(adminPage).toContain("AdminTestimonialsManager");
    });

    it("wraps testimonial actions with next-safe-action", async () => {
      const fs = await import("node:fs");
      const path = await import("node:path");

      const actionFiles = [
        "src/modules/testimonials/actions/submit-testimonial.action.ts",
        "src/modules/testimonials/actions/create-admin-testimonial.action.ts",
        "src/modules/testimonials/actions/approve-testimonials.action.ts",
        "src/modules/testimonials/actions/delete-testimonials.action.ts",
      ];

      for (const relPath of actionFiles) {
        const content = fs.readFileSync(path.join(process.cwd(), relPath), "utf-8");
        expect(content).toContain("createSafeActionClient");
      }
    });
  });
});
