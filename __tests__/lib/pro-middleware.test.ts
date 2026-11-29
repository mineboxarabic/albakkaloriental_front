// @vitest-environment node
import { beforeAll, describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";

const SECRET = "middleware-test-secret";
const BASE = "https://portal.test";

async function token(extra: Record<string, unknown> = {}) {
  return new SignJWT({ name: "Buyer", email: "buyer@example.test", customerId: "c1", ...extra })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("u1")
    .setIssuedAt()
    .sign(new TextEncoder().encode(SECRET));
}

function request(path: string, session?: string) {
  const req = new NextRequest(new URL(path, BASE));
  if (session) req.cookies.set("b2b_session", session);
  return req;
}

function redirectPath(res: Response) {
  const location = res.headers.get("location");
  return location ? new URL(location).pathname + new URL(location).search : null;
}

beforeAll(() => {
  process.env.AUTH_SECRET = SECRET;
});

describe("pro middleware", () => {
  it("lets a normal session through", async () => {
    const res = await middleware(request("/pro/orders", await token()));
    expect(redirectPath(res)).toBeNull();
  });

  it("sends a session that still has its temporary password to the password change page", async () => {
    const session = await token({ mustChangePassword: true });
    for (const path of ["/pro/orders", "/pro/products", "/pro/account"]) {
      const res = await middleware(request(path, session));
      expect(redirectPath(res)).toBe("/pro/change-password");
    }
  });

  it("does not loop on the password change page itself", async () => {
    const res = await middleware(request("/pro/change-password", await token({ mustChangePassword: true })));
    expect(redirectPath(res)).toBeNull();
  });

  it("still sends visitors without a session to the login page", async () => {
    const res = await middleware(request("/pro/change-password"));
    expect(redirectPath(res)).toBe("/pro/login?next=%2Fpro%2Fchange-password");
  });

  it("keeps the public catalogue open to visitors", async () => {
    const res = await middleware(request("/pro/products"));
    expect(redirectPath(res)).toBeNull();
  });
});

describe("pro host (pro.lebakkaloriental.fr)", () => {
  const PRO = "https://pro.lebakkaloriental.fr";
  const onPro = (path: string, session?: string) => {
    const req = new NextRequest(new URL(path, PRO));
    if (session) req.cookies.set("b2b_session", session);
    return req;
  };

  it("sends the home page and retail pages to the pro portal", async () => {
    for (const path of ["/", "/products", "/cart", "/account", "/livraison"]) {
      const res = await middleware(onPro(path));
      expect(redirectPath(res)).toBe("/pro");
    }
  });

  it("sends the retail sign-in buttons to the retail shop", async () => {
    for (const path of ["/login", "/register"]) {
      const res = await middleware(onPro(path));
      expect(res.headers.get("location")).toBe("https://lebakkaloriental.fr/");
    }
  });

  it("keeps the account pages that emails link to", async () => {
    for (const path of ["/set-password?token=abc", "/reset-password?token=abc", "/verify-email?token=abc", "/forgot-password?role=pro", "/register/entreprise"]) {
      const res = await middleware(onPro(path));
      expect(redirectPath(res)).toBeNull();
    }
  });

  it("still applies the portal rules under /pro", async () => {
    expect(redirectPath(await middleware(onPro("/pro/products")))).toBeNull();
    expect(redirectPath(await middleware(onPro("/pro/orders")))).toBe("/pro/login?next=%2Fpro%2Forders");
    expect(redirectPath(await middleware(onPro("/pro/orders", await token())))).toBeNull();
  });

  it("asks search engines not to index anything on the pro host", async () => {
    for (const path of ["/", "/pro", "/pro/products", "/set-password"]) {
      const res = await middleware(onPro(path));
      expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    }
  });

  it("leaves the main site untouched", async () => {
    for (const path of ["/", "/products", "/cart", "/set-password"]) {
      const res = await middleware(request(path));
      expect(redirectPath(res)).toBeNull();
      expect(res.headers.get("x-robots-tag")).toBeNull();
    }
  });
});
