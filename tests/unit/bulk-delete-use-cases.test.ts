import { describe, expect, it, vi } from "vitest";
import { DeleteGalleriesUseCase } from "@/modules/galleries/use-cases/delete-galleries.use-case";
import { DeletePackagesUseCase } from "@/modules/packages/use-cases/delete-packages.use-case";
import { DeleteCustomersUseCase } from "@/modules/reservations/use-cases/delete-customers.use-case";

describe("Bulk & Single Delete Use Cases with HAPUS confirmation (TDD)", () => {
  describe("DeleteCustomersUseCase", () => {
    it("requires typing HAPUS and delegates customer deletion for single or bulk keys", async () => {
      const repo = {
        deleteCustomersByIds: vi.fn().mockResolvedValue(2),
      };
      const useCase = new DeleteCustomersUseCase(repo);

      await expect(
        useCase.execute({ customerIds: ["cust-0812"], confirmationText: "" }),
      ).rejects.toThrow("Confirmation text 'HAPUS' is required");
      expect(repo.deleteCustomersByIds).not.toHaveBeenCalled();

      const res = await useCase.execute({
        customerIds: ["cust-0812", "cust-0813", "cust-0812"],
        confirmationText: " hapus ",
      });

      expect(repo.deleteCustomersByIds).toHaveBeenCalledWith(["cust-0812", "cust-0813"]);
      expect(res).toEqual({
        deletedCustomerIds: ["cust-0812", "cust-0813"],
        deletedReservationsCount: 2,
      });
    });
  });

  describe("DeletePackagesUseCase", () => {
    it("requires HAPUS and blocks deletion when selected packages still have bookings", async () => {
      const repo = {
        countReservationsByPackageIds: vi.fn().mockResolvedValue(3),
        deleteByIds: vi.fn().mockResolvedValue(1),
      };
      const useCase = new DeletePackagesUseCase(repo);

      await expect(useCase.execute({ ids: ["pkg-1"], confirmationText: "wrong" })).rejects.toThrow(
        "Confirmation text 'HAPUS' is required",
      );

      await expect(useCase.execute({ ids: ["pkg-1"], confirmationText: "HAPUS" })).rejects.toThrow(
        "Cannot delete package(s) linked to existing reservations",
      );
      expect(repo.deleteByIds).not.toHaveBeenCalled();
    });

    it("deletes unlinked packages in bulk when HAPUS is confirmed", async () => {
      const repo = {
        countReservationsByPackageIds: vi.fn().mockResolvedValue(0),
        deleteByIds: vi.fn().mockResolvedValue(2),
      };
      const useCase = new DeletePackagesUseCase(repo);

      const res = await useCase.execute({
        ids: ["pkg-1", "pkg-2"],
        confirmationText: "HAPUS",
      });

      expect(repo.deleteByIds).toHaveBeenCalledWith(["pkg-1", "pkg-2"]);
      expect(res).toEqual({ deletedIds: ["pkg-1", "pkg-2"], deletedCount: 2 });
    });
  });

  describe("DeleteGalleriesUseCase", () => {
    it("requires typing HAPUS before deleting single or multiple proofing galleries", async () => {
      const repo = {
        deleteByIds: vi.fn().mockResolvedValue(2),
      };
      const useCase = new DeleteGalleriesUseCase(repo);

      await expect(useCase.execute({ ids: ["gal-1"], confirmationText: "" })).rejects.toThrow(
        "Confirmation text 'HAPUS' is required",
      );

      const res = await useCase.execute({
        ids: ["gal-1", "gal-2"],
        confirmationText: "HAPUS",
      });

      expect(repo.deleteByIds).toHaveBeenCalledWith(["gal-1", "gal-2"]);
      expect(res).toEqual({ deletedIds: ["gal-1", "gal-2"], deletedCount: 2 });
    });
  });
});
