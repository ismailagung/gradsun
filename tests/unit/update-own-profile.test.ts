import { describe, expect, it, vi } from "vitest";
import { PERMISSIONS, STAFF_OPERATIONAL_PERMISSIONS } from "@/infrastructure/auth/permissions";
import type { AuthUserAccount, IAuthRepository } from "@/modules/auth/repositories/auth.repository";
import { UpdateOwnProfileUseCase } from "@/modules/auth/use-cases/update-own-profile.use-case";

describe("UpdateOwnProfileUseCase (TDD)", () => {
  const adminAccount: AuthUserAccount = {
    id: "user-admin-1",
    email: "admin@gradsun.studio",
    name: "Admin Gradsun",
    permissions: [...STAFF_OPERATIONAL_PERMISSIONS, PERMISSIONS.CAN_CHANGE_OWN_PASSWORD],
    passwordHash: "hashed-admin-pw",
  };

  const superadminAccount: AuthUserAccount = {
    id: "user-superadmin-1",
    email: "superadmin@gradsun.studio",
    name: "Superadmin Gradsun",
    permissions: [...STAFF_OPERATIONAL_PERMISSIONS, PERMISSIONS.CAN_RESET_ADMIN_PASSWORD],
    passwordHash: "hashed-superadmin-pw",
  };

  const customerAccount: AuthUserAccount = {
    id: "user-customer-1",
    email: "customer@example.com",
    name: "Customer User",
    permissions: [],
    passwordHash: "hashed-customer-pw",
  };

  const createMockRepo = (
    accounts: AuthUserAccount[] = [adminAccount, superadminAccount, customerAccount],
  ): IAuthRepository => ({
    findUserWithCredentialsById: vi.fn(
      async (id: string) => accounts.find((a) => a.id === id) ?? null,
    ),
    updateCredentialPassword: vi.fn(async () => {}),
    updateUserName: vi.fn(async () => {}),
    revokeUserSessions: vi.fn(async () => {}),
    listResettableAdminUsers: vi.fn(async () => []),
  });

  it("allows an authenticated admin to update their own display name and trims whitespace", async () => {
    const repo = createMockRepo();
    const useCase = new UpdateOwnProfileUseCase(repo);

    const result = await useCase.execute({
      actorId: adminAccount.id,
      name: "  Alex Morgan  ",
    });

    expect(result).toEqual({
      updatedUserId: adminAccount.id,
      name: "Alex Morgan",
    });
    expect(repo.updateUserName).toHaveBeenCalledWith(adminAccount.id, "Alex Morgan");
  });

  it("allows a superadmin recovery account to customize their own display name", async () => {
    const repo = createMockRepo();
    const useCase = new UpdateOwnProfileUseCase(repo);

    const result = await useCase.execute({
      actorId: superadminAccount.id,
      name: "Lead Studio Owner",
    });

    expect(result).toEqual({
      updatedUserId: superadminAccount.id,
      name: "Lead Studio Owner",
    });
    expect(repo.updateUserName).toHaveBeenCalledWith(superadminAccount.id, "Lead Studio Owner");
  });

  it("rejects empty or too-short display names", async () => {
    const repo = createMockRepo();
    const useCase = new UpdateOwnProfileUseCase(repo);

    await expect(
      useCase.execute({
        actorId: adminAccount.id,
        name: "   A   ",
      }),
    ).rejects.toThrow("Display name must be at least 2 characters");

    expect(repo.updateUserName).not.toHaveBeenCalled();
  });

  it("rejects display names exceeding 80 characters", async () => {
    const repo = createMockRepo();
    const useCase = new UpdateOwnProfileUseCase(repo);

    await expect(
      useCase.execute({
        actorId: adminAccount.id,
        name: "A".repeat(81),
      }),
    ).rejects.toThrow("Display name must not exceed 80 characters");

    expect(repo.updateUserName).not.toHaveBeenCalled();
  });

  it("throws when the authenticated user account is not found", async () => {
    const repo = createMockRepo([]);
    const useCase = new UpdateOwnProfileUseCase(repo);

    await expect(
      useCase.execute({
        actorId: "missing-user",
        name: "Studio Admin",
      }),
    ).rejects.toThrow("Authenticated user account was not found");

    expect(repo.updateUserName).not.toHaveBeenCalled();
  });

  it("rejects users without admin portal permissions", async () => {
    const repo = createMockRepo();
    const useCase = new UpdateOwnProfileUseCase(repo);

    await expect(
      useCase.execute({
        actorId: customerAccount.id,
        name: "Unauthorized Name",
      }),
    ).rejects.toThrow("Unauthorized: staff account permission required");

    expect(repo.updateUserName).not.toHaveBeenCalled();
  });
});
