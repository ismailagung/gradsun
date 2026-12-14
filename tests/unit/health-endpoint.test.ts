import { beforeEach, describe, expect, it, vi } from "vitest";

const { pingDatabaseMock } = vi.hoisted(() => ({
  pingDatabaseMock: vi.fn(),
}));

vi.mock("@/infrastructure/prisma/health", () => ({
  pingDatabase: pingDatabaseMock,
}));

import { dynamic, GET } from "@/app/api/health/route";

describe("GET /api/health (TDD)", () => {
  beforeEach(() => {
    pingDatabaseMock.mockReset();
  });

  it("forces dynamic execution so health checks are never cached", () => {
    expect(dynamic).toBe("force-dynamic");
  });

  it("returns 200 ok with no-store header when database ping succeeds", async () => {
    pingDatabaseMock.mockResolvedValueOnce(undefined);

    const response = await GET();
    const body = (await response.json()) as {
      status: string;
      database: string;
      timestamp: string;
    };

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(body.status).toBe("ok");
    expect(body.database).toBe("connected");
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
    expect(pingDatabaseMock).toHaveBeenCalledTimes(1);
  });

  it("returns 503 error without leaking details when database ping fails", async () => {
    pingDatabaseMock.mockRejectedValueOnce(new Error("Connection refused: secret-host"));

    const response = await GET();
    const body = (await response.json()) as {
      status: string;
      database: string;
      timestamp: string;
    };

    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(body.status).toBe("error");
    expect(body.database).toBe("disconnected");
    expect(JSON.stringify(body)).not.toContain("secret-host");
  });
});
