import { describe, expect, it } from "vitest";
import { checkAdminAccess } from "@/middleware";

describe("Middleware Admin Portal Access Governance", () => {
  it("allows non-admin routes freely", () => {
    expect(checkAdminAccess({ pathname: "/" }).allowed).toBe(true);
    expect(checkAdminAccess({ pathname: "/gallery" }).allowed).toBe(true);
    expect(checkAdminAccess({ pathname: "/packages" }).allowed).toBe(true);
    expect(checkAdminAccess({ pathname: "/login" }).allowed).toBe(true);
  });

  it("blocks unauthenticated access to /admin and redirects to /login", () => {
    const rootResult = checkAdminAccess({
      pathname: "/admin",
      sessionToken: null,
      hasAuthHeader: false,
    });
    expect(rootResult.allowed).toBe(false);
    expect(rootResult.redirectUrl).toBe("/login");

    const nestedResult = checkAdminAccess({
      pathname: "/admin/bookings",
      sessionToken: null,
      hasAuthHeader: false,
    });
    expect(nestedResult.allowed).toBe(false);
    expect(nestedResult.redirectUrl).toBe("/login");
  });

  it("allows admin access when an active Better Auth session token is present", () => {
    const result = checkAdminAccess({
      pathname: "/admin",
      sessionToken: "valid-session-token-xyz",
    });
    expect(result.allowed).toBe(true);
  });

  it("allows admin access when authorization Bearer header is provided", () => {
    const withBearer = checkAdminAccess({
      pathname: "/admin/packages",
      hasAuthHeader: true,
    });
    expect(withBearer.allowed).toBe(true);
  });
});
