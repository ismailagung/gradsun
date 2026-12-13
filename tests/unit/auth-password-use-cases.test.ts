import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { PERMISSIONS, STAFF_OPERATIONAL_PERMISSIONS } from "@/infrastructure/auth/permissions";
import type { AuthUserAccount, IAuthRepository } from "@/modules/auth/repositories/auth.repository";
import { ChangeOwnPasswordUseCase } from "@/modules/auth/use-cases/change-own-password.use-case";
import { ResetAdminPasswordUseCase } from "@/modules/auth/use-cases/reset-admin-password.use-case";

describe("Admin & Superadmin Password Management Use Cases (TDD)", () => {
  const superadminAccount: AuthUserAccount = {
    id: "user-superadmin-1",
    email: "superadmin@gradsun.studio",
    name: "Superadmin Gradsun",
    permissions: [...STAFF_OPERATIONAL_PERMISSIONS, PERMISSIONS.CAN_RESET_ADMIN_PASSWORD],
    passwordHash: "hashed-superadmin-pw",
  };

  const adminAccount: AuthUserAccount = {
    id: "user-admin-1",
    email: "admin@gradsun.studio",
    name: "Admin Gradsun",
    permissions: [...STAFF_OPERATIONAL_PERMISSIONS, PERMISSIONS.CAN_CHANGE_OWN_PASSWORD],
    passwordHash: "hashed-admin-pw",
  };

  const createMockRepo = (
    accounts: AuthUserAccount[] = [superadminAccount, adminAccount],
  ): IAuthRepository => ({
    findUserWithCredentialsById: vi.fn(
      async (id: string) => accounts.find((a) => a.id === id) ?? null,
    ),
    updateCredentialPassword: vi.fn(async () => {}),
    updateUserName: vi.fn(async () => {}),
    revokeUserSessions: vi.fn(async () => {}),
    listResettableAdminUsers: vi.fn(async () =>
      accounts
        .filter(
          (a) =>
            a.permissions.includes(PERMISSIONS.CAN_CHANGE_OWN_PASSWORD) &&
            !a.permissions.includes(PERMISSIONS.CAN_RESET_ADMIN_PASSWORD),
        )
        .map(({ id, email, name }) => ({ id, email, name })),
    ),
  });

  describe("ChangeOwnPasswordUseCase", () => {
    it("allows admin to change own password after verifying current password", async () => {
      const repo = createMockRepo();
      const verifyPassword = vi.fn().mockResolvedValue(true);
      const hashPassword = vi.fn().mockResolvedValue("new-hashed-admin-pw");

      const useCase = new ChangeOwnPasswordUseCase(repo, { verifyPassword, hashPassword });
      const result = await useCase.execute({
        actorId: adminAccount.id,
        currentPassword: "OldPassword#1",
        newPassword: "NewSecure#2027",
        confirmPassword: "NewSecure#2027",
      });

      expect(result.updatedUserId).toBe(adminAccount.id);
      expect(verifyPassword).toHaveBeenCalledWith({
        hash: "hashed-admin-pw",
        password: "OldPassword#1",
      });
      expect(hashPassword).toHaveBeenCalledWith("NewSecure#2027");
      expect(repo.updateCredentialPassword).toHaveBeenCalledWith(
        adminAccount.id,
        "new-hashed-admin-pw",
      );
    });

    it("rejects password change for protected superadmin account", async () => {
      const repo = createMockRepo();
      const verifyPassword = vi.fn().mockResolvedValue(true);
      const hashPassword = vi.fn().mockResolvedValue("should-not-run");

      const useCase = new ChangeOwnPasswordUseCase(repo, { verifyPassword, hashPassword });

      await expect(
        useCase.execute({
          actorId: superadminAccount.id,
          currentPassword: "OldPassword#1",
          newPassword: "NewSecure#2027",
          confirmPassword: "NewSecure#2027",
        }),
      ).rejects.toThrow("Protected recovery account password cannot be changed");

      expect(repo.updateCredentialPassword).not.toHaveBeenCalled();
    });

    it("rejects change when current password is incorrect", async () => {
      const repo = createMockRepo();
      const verifyPassword = vi.fn().mockResolvedValue(false);
      const hashPassword = vi.fn();

      const useCase = new ChangeOwnPasswordUseCase(repo, { verifyPassword, hashPassword });

      await expect(
        useCase.execute({
          actorId: adminAccount.id,
          currentPassword: "WrongPassword",
          newPassword: "NewSecure#2027",
          confirmPassword: "NewSecure#2027",
        }),
      ).rejects.toThrow("Current password is incorrect");

      expect(repo.updateCredentialPassword).not.toHaveBeenCalled();
    });
  });

  describe("ResetAdminPasswordUseCase", () => {
    it("allows superadmin to reset admin password and revokes stale sessions", async () => {
      const repo = createMockRepo();
      const hashPassword = vi.fn().mockResolvedValue("reset-hashed-admin-pw");

      const useCase = new ResetAdminPasswordUseCase(repo, { hashPassword });
      const result = await useCase.execute({
        actorId: superadminAccount.id,
        targetUserId: adminAccount.id,
        newPassword: "Recovered#2027",
        confirmPassword: "Recovered#2027",
      });

      expect(result).toEqual({
        updatedUserId: adminAccount.id,
        targetEmail: adminAccount.email,
      });
      expect(hashPassword).toHaveBeenCalledWith("Recovered#2027");
      expect(repo.updateCredentialPassword).toHaveBeenCalledWith(
        adminAccount.id,
        "reset-hashed-admin-pw",
      );
      expect(repo.revokeUserSessions).toHaveBeenCalledWith(adminAccount.id);
    });

    it("blocks regular admin from resetting another account password", async () => {
      const repo = createMockRepo();
      const hashPassword = vi.fn();

      const useCase = new ResetAdminPasswordUseCase(repo, { hashPassword });

      await expect(
        useCase.execute({
          actorId: adminAccount.id,
          targetUserId: adminAccount.id,
          newPassword: "Recovered#2027",
          confirmPassword: "Recovered#2027",
        }),
      ).rejects.toThrow("Unauthorized: missing permission to reset admin password");

      expect(repo.updateCredentialPassword).not.toHaveBeenCalled();
    });

    it("prevents superadmin from resetting protected recovery account password", async () => {
      const repo = createMockRepo();
      const hashPassword = vi.fn();

      const useCase = new ResetAdminPasswordUseCase(repo, { hashPassword });

      await expect(
        useCase.execute({
          actorId: superadminAccount.id,
          targetUserId: superadminAccount.id,
          newPassword: "Recovered#2027",
          confirmPassword: "Recovered#2027",
        }),
      ).rejects.toThrow("Protected recovery account password cannot be reset");

      expect(repo.updateCredentialPassword).not.toHaveBeenCalled();
    });
  });

  describe("Session Wiring, Guards & Password Visibility Controls", () => {
    const repoRoot = process.cwd();

    it("wires real Better Auth signIn.email and signOut in LoginForm and NavUser", () => {
      const loginContent = fs.readFileSync(
        path.join(repoRoot, "src/common/components/login-form.tsx"),
        "utf-8",
      );
      const navUserContent = fs.readFileSync(
        path.join(repoRoot, "src/common/components/nav-user.tsx"),
        "utf-8",
      );

      expect(loginContent).toContain("authClient.signIn.email");
      expect(navUserContent).toContain("authClient.signOut");
      expect(navUserContent).toContain('href="/admin/password"');
    });

    it("enforces server session verification in AdminLayout and AdminPasswordPage", () => {
      const adminLayoutContent = fs.readFileSync(
        path.join(repoRoot, "src/app/admin/layout.tsx"),
        "utf-8",
      );
      const passwordPageContent = fs.readFileSync(
        path.join(repoRoot, "src/app/admin/password/page.tsx"),
        "utf-8",
      );
      const authServerContent = fs.readFileSync(
        path.join(repoRoot, "src/infrastructure/auth/auth-server.ts"),
        "utf-8",
      );

      expect(adminLayoutContent).toContain("getAuthenticatedStaffContext");
      expect(adminLayoutContent).toContain('redirect("/login")');
      expect(passwordPageContent).toContain("getAuthenticatedStaffContext");
      expect(authServerContent).toContain("emailAndPassword");
      expect(authServerContent).toContain("disableSignUp: true");
      expect(authServerContent).toContain('"/change-password"');
    });

    it("includes show/hide password toggles in PasswordManagementForm", () => {
      const formContent = fs.readFileSync(
        path.join(repoRoot, "src/modules/auth/components/password-management-form.tsx"),
        "utf-8",
      );

      expect(formContent).toContain("Lightbulb");
      expect(formContent).toContain("LightbulbOff");
      expect(formContent).toContain('type={visible ? "text" : "password"}');
      expect(formContent).toContain("changeOwnPasswordAction");
      expect(formContent).toContain("resetAdminPasswordAction");
    });
  });
});
