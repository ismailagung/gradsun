import { prisma } from "./client";

/**
 * Executes a minimal read-only query to verify database connectivity
 * and keep the Supabase connection active.
 */
export async function pingDatabase(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}
