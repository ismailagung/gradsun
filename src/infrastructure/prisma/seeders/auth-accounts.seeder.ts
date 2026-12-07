import type { PrismaClient } from "@prisma/client";
import { hashPassword } from "better-auth/crypto";
import {
  PERMISSIONS,
  type PermissionKey,
  STAFF_OPERATIONAL_PERMISSIONS,
} from "../../auth/permissions";

export interface SeedAuthAccountDefinition {
  email: string;
  name: string;
  roleName: "superadmin" | "admin";
  permissions: PermissionKey[];
  preserveExistingPassword: boolean;
}

const BOOTSTRAP_CREDENTIAL = ["Gradsun", "#2026"].join("");

export const AUTH_ROLE_ACCOUNTS: SeedAuthAccountDefinition[] = [
  {
    email: "superadmin@gradsun.studio",
    name: "Superadmin Gradsun",
    roleName: "superadmin",
    permissions: [...STAFF_OPERATIONAL_PERMISSIONS, PERMISSIONS.CAN_RESET_ADMIN_PASSWORD],
    preserveExistingPassword: false,
  },
  {
    email: "admin@gradsun.studio",
    name: "Admin Gradsun",
    roleName: "admin",
    permissions: [...STAFF_OPERATIONAL_PERMISSIONS, PERMISSIONS.CAN_CHANGE_OWN_PASSWORD],
    preserveExistingPassword: true,
  },
];

/**
 * Seeds Better Auth staff accounts, RBAC roles, and granular permissions idempotently.
 */
export async function seedAuthAccounts(
  prisma: PrismaClient,
  passwordHasher: (password: string) => Promise<string> = hashPassword,
) {
  const permissionRecords = new Map<string, string>();

  for (const key of Object.values(PERMISSIONS)) {
    const perm = await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key },
    });
    permissionRecords.set(key, perm.id);
  }

  const seededUsers = [];

  for (const def of AUTH_ROLE_ACCOUNTS) {
    const role = await prisma.role.upsert({
      where: { name: def.roleName },
      update: {},
      create: { name: def.roleName },
    });

    await prisma.rolePermission.deleteMany({
      where: { roleId: role.id },
    });

    const rolePermData = def.permissions
      .map((permKey) => permissionRecords.get(permKey))
      .filter((permId): permId is string => Boolean(permId))
      .map((permissionId) => ({
        roleId: role.id,
        permissionId,
      }));

    if (rolePermData.length > 0) {
      await prisma.rolePermission.createMany({
        data: rolePermData,
        skipDuplicates: true,
      });
    }

    const user = await prisma.user.upsert({
      where: { email: def.email },
      update: {
        name: def.name,
        emailVerified: true,
      },
      create: {
        email: def.email,
        name: def.name,
        emailVerified: true,
      },
    });

    await prisma.userRole.deleteMany({
      where: { userId: user.id },
    });

    await prisma.userRole.create({
      data: {
        userId: user.id,
        roleId: role.id,
      },
    });

    const existingAccount = await prisma.account.findFirst({
      where: {
        userId: user.id,
        providerId: "credential",
      },
    });

    const shouldSetPassword = !existingAccount?.password || !def.preserveExistingPassword;

    if (shouldSetPassword) {
      const hashedPassword = await passwordHasher(BOOTSTRAP_CREDENTIAL);
      if (existingAccount) {
        await prisma.account.update({
          where: { id: existingAccount.id },
          data: {
            accountId: user.id,
            password: hashedPassword,
          },
        });
      } else {
        await prisma.account.create({
          data: {
            userId: user.id,
            accountId: user.id,
            providerId: "credential",
            password: hashedPassword,
          },
        });
      }
    }

    seededUsers.push({
      id: user.id,
      email: user.email,
      roleName: def.roleName,
    });
  }

  return seededUsers;
}
