import { PERMISSIONS } from "@/infrastructure/auth/permissions";
import { prisma } from "@/infrastructure/prisma/client";

export interface AuthUserAccount {
  id: string;
  email: string;
  name: string | null;
  permissions: string[];
  passwordHash: string | null;
}

export interface ResettableAdminUser {
  id: string;
  email: string;
  name: string | null;
}

export interface IAuthRepository {
  findUserWithCredentialsById(userId: string): Promise<AuthUserAccount | null>;
  updateCredentialPassword(userId: string, hashedPassword: string): Promise<void>;
  updateUserName(userId: string, name: string): Promise<void>;
  revokeUserSessions(userId: string): Promise<void>;
  listResettableAdminUsers(): Promise<ResettableAdminUser[]>;
}

/**
 * Extracts flattened unique permission keys from UserRole -> RolePermission -> Permission relations.
 */
function flattenUserPermissions(
  roles: { role: { permissions: { permission: { key: string } }[] } }[],
): string[] {
  const keys = new Set<string>();
  for (const userRole of roles) {
    for (const rolePerm of userRole.role.permissions) {
      keys.add(rolePerm.permission.key);
    }
  }
  return Array.from(keys);
}

export class AuthRepository implements IAuthRepository {
  async findUserWithCredentialsById(userId: string): Promise<AuthUserAccount | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
        accounts: {
          where: { providerId: "credential" },
          select: { id: true, accountId: true, password: true },
        },
      },
    });

    if (!user) return null;

    const credentialAccount =
      user.accounts.find((acc) => acc.accountId === user.id) ?? user.accounts[0] ?? null;

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      permissions: flattenUserPermissions(user.roles),
      passwordHash: credentialAccount?.password ?? null,
    };
  }

  async updateCredentialPassword(userId: string, hashedPassword: string): Promise<void> {
    const existing = await prisma.account.findFirst({
      where: {
        userId,
        providerId: "credential",
      },
      select: { id: true },
    });

    if (existing) {
      await prisma.account.update({
        where: { id: existing.id },
        data: {
          accountId: userId,
          password: hashedPassword,
        },
      });
      return;
    }

    await prisma.account.create({
      data: {
        userId,
        accountId: userId,
        providerId: "credential",
        password: hashedPassword,
      },
    });
  }

  async updateUserName(userId: string, name: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { name },
    });
  }

  async revokeUserSessions(userId: string): Promise<void> {
    await prisma.session.deleteMany({
      where: { userId },
    });
  }

  async listResettableAdminUsers(): Promise<ResettableAdminUser[]> {
    const candidates = await prisma.user.findMany({
      where: {
        roles: {
          some: {
            role: {
              permissions: {
                some: {
                  permission: {
                    key: PERMISSIONS.CAN_CHANGE_OWN_PASSWORD,
                  },
                },
              },
            },
          },
        },
      },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
      orderBy: { email: "asc" },
    });

    return candidates
      .filter((user) => {
        const perms = flattenUserPermissions(user.roles);
        return (
          perms.includes(PERMISSIONS.CAN_CHANGE_OWN_PASSWORD) &&
          !perms.includes(PERMISSIONS.CAN_RESET_ADMIN_PASSWORD)
        );
      })
      .map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
      }));
  }
}
